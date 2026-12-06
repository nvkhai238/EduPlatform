import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bot, Flame } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Dashboard } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader, ProgressBar } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

function Stat({ label, value, tone = "text-zinc-900" }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-zinc-500">{label}</h3>
      <p className={`mt-2 text-3xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const { t } = useLanguage();
  const user = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get<Dashboard>("/dashboard")).data,
  });

  if (isLoading) return <Loading label={t("Đang tải bảng điều khiển...", "Loading dashboard...")} />;
  if (error || !data) return <ErrorBox message={apiError(error, t("Không thể tải bảng điều khiển.", "Could not load dashboard."))} />;

  const { learning, teaching } = data;
  const active = learning.courses.filter((c) => c.progress < 100);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Không gian học tập", "Learning space")}
        title={`${t("Chào mừng trở lại,", "Welcome back,")} ${user?.name?.split(" ").slice(-1)[0] || t("bạn", "learner")}`}
        description={t("Theo dõi tiến độ học tập và lên kế hoạch cho cột mốc tiếp theo.", "Track your learning progress and plan your next milestone.")}
        actions={
          <Link to="/ai-assistant" className="btn-primary gap-2">
            <Bot className="h-4 w-4" />
            {t("Lập kế hoạch cùng Gia sư AI", "Plan with your AI Tutor")}
          </Link>
        }
      />

      {teaching && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-zinc-900">{t("Giảng dạy", "Teaching")}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={t("Khóa học (đã xuất bản)", "Courses (published)")} value={`${teaching.totalCourses} (${teaching.publishedCourses})`} tone="text-teal-700" />
            <Stat label={t("Học viên", "Students")} value={teaching.totalStudents} tone="text-emerald-600" />
            <Stat label={t("Tiến độ trung bình", "Average progress")} value={`${teaching.averageProgress}%`} tone="text-teal-700" />
            <Stat label={t("Bài viết", "Articles")} value={teaching.articles} />
          </div>
          <Link to="/studio" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700">
            {t("Mở Studio", "Open Studio")} <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label={t("Khóa học đang học", "Courses in progress")} value={learning.enrolled} tone="text-teal-700" />
        <Stat label={t("Khóa học đã hoàn thành", "Courses completed")} value={learning.completedCourses} tone="text-emerald-600" />
        <Stat label={t("Bài học đã hoàn thành", "Lessons completed")} value={learning.completedLessons} tone="text-teal-700" />
        <div className="card">
          <h3 className="text-sm font-semibold text-zinc-500">{t("Chuỗi học tập", "Learning streak")}</h3>
          <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-zinc-900">
            <Flame className={`h-7 w-7 ${learning.streakDays ? "text-orange-500" : "text-stone-300"}`} />
            {learning.streakDays} {t("ngày", "days")}
          </p>
        </div>
      </section>

      <section className="card">
        <h2 className="text-lg font-bold text-zinc-900">{t("Tiếp tục học", "Continue learning")}</h2>
        {active.length ? (
          <ul className="mt-4 space-y-3">
            {active.map((c) => (
              <li key={c.courseId} className="rounded-xl border border-stone-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-zinc-900">{c.title}</p>
                    <p className="text-sm text-zinc-500">
                      {c.completedLessons}/{c.totalLessons} {t("bài học", "lessons")}
                      {c.nextLesson && ` · ${t("Tiếp theo:", "Next:")} ${c.nextLesson.title}`}
                    </p>
                  </div>
                  <Link to={c.nextLesson ? `/learn/${c.courseId}/${c.nextLesson.id}` : `/learn/${c.courseId}`} className="btn-primary">
                    {t("Học tiếp", "Continue")}
                  </Link>
                </div>
                <div className="mt-3">
                  <ProgressBar value={c.progress} label={`${c.title} progress`} />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState title={learning.enrolled ? t("Bạn đã hoàn thành tất cả khóa học", "You have completed all your courses") : t("Bạn chưa đăng ký khóa học nào", "You are not enrolled in any courses yet")}>
              <Link to="/courses" className="font-semibold text-teal-700">
                {t("Khám phá khóa học", "Explore courses")}
              </Link>
            </EmptyState>
          </div>
        )}
      </section>

      {learning.courses.some((c) => c.progress >= 100) && (
        <section className="card">
          <h2 className="text-lg font-bold text-zinc-900">{t("Đã hoàn thành", "Completed")}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {learning.courses
              .filter((c) => c.progress >= 100)
              .map((c) => (
                <li key={c.courseId}>
                  <Link to={`/courses/${c.courseId}`} className="inline-flex rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-semibold text-emerald-700">
                    {c.title}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}
