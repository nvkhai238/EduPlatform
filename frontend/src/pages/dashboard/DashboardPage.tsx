import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bot, Layers, MessagesSquare, Target } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { CourseCard, Dashboard } from "@/lib/types";
import Achievements from "./Achievements";
import { EmptyState, ErrorBox, Loading, PageHeader, ProgressBar } from "@/components/common";
import SaveButton from "@/components/course/SaveButton";
import { useLanguage } from "@/lib/i18n";

function Stat({ label, value, tone = "text-ink-900" }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="card border-t-2 border-t-accent-500">
      <h3 className="eyebrow">{label}</h3>
      <p className={`mt-3 font-display text-4xl tabular-nums ${tone}`}>{value}</p>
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

  const saved = useQuery({ queryKey: ["saved-courses"], queryFn: async () => (await api.get<CourseCard[]>("/saved-courses")).data });

  if (isLoading) return <Loading label={t("Đang tải bảng điều khiển...", "Loading dashboard...")} />;
  if (error || !data) return <ErrorBox message={apiError(error, t("Không thể tải bảng điều khiển.", "Could not load dashboard."))} />;

  const { learning, teaching } = data;
  const active = learning.courses.filter((c) => c.progress < 100);

  const remainingMinutes = active.reduce((sum, course) => sum + course.remainingMinutes, 0);
  let scheduledMinutes = 0;
  const timeline = active.map((course) => {
    const firstWeek = Math.floor(scheduledMinutes / 300) + 1;
    scheduledMinutes += course.remainingMinutes;
    return { course, firstWeek, lastWeek: Math.max(firstWeek, Math.ceil(scheduledMinutes / 300)) };
  });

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

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <h2 className="sr-only">{t("Tiến độ học tập", "Study progress")}</h2>
        <Stat label={t("Khóa học đang học", "Courses in progress")} value={learning.enrolled} />
        <Stat label={t("Khóa học đã hoàn thành", "Courses completed")} value={learning.completedCourses} />
        <Stat label={t("Bài học đã hoàn thành", "Lessons completed")} value={learning.completedLessons} tone="text-olive-700" />
        <Stat label={t("Chuỗi học tập", "Learning streak")} value={`${learning.streakDays} ${t("ngày", "days")}`} />
        <Stat label={t("Thời gian còn lại", "Time remaining")} value={`${remainingMinutes} ${t("phút", "min")}`} />
      </section>

      {learning.dueCards > 0 && (
        <Link to="/flashcards" className="card flex flex-wrap items-center gap-3 text-ink-900">
          <Layers className="text-accent-700" />
          <span className="min-w-0 flex-1">{t(`Bạn có ${learning.dueCards} thẻ ghi nhớ cần ôn hôm nay.`, `You have ${learning.dueCards} flashcards to review today.`)}</span>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700">{t("Ôn tập ngay", "Review now")} <ArrowRight className="h-4 w-4" /></span>
        </Link>
      )}

      <section aria-label={t("Luyện tập cùng AI", "Practice with AI")} className="grid gap-3 sm:grid-cols-2">
        {([
          ["/practice", Target, t("Luyện chỗ hay sai", "Practice your weak spots"), t("Câu hỏi mới soạn từ chính những câu bạn trả lời sai.", "New questions written from the ones you got wrong.")],
          ["/interview", MessagesSquare, t("Phỏng vấn thử", "Mock interview"), t("Năm câu hỏi, chấm từng câu và nhận xét cuối buổi.", "Five questions, each one scored, and a report at the end.")],
        ] as const).map(([to, Icon, title, text]) => (
          <Link key={to} to={to} className="card flex items-start gap-3">
            <Icon aria-hidden="true" className="mt-1 h-5 w-5 shrink-0 text-accent-700" />
            <span className="min-w-0"><span className="block font-display text-xl font-semibold text-ink-900">{title}</span><span className="block text-sm text-ink-600">{text}</span></span>
          </Link>
        ))}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <section className="card lg:col-span-7">
          <h2 className="font-display text-2xl font-semibold text-ink-900">{t("Tiếp tục học", "Continue learning")}</h2>
          {active.length ? (
            <ul className="mt-3 divide-y divide-paper-300 border-t border-paper-300">
              {active.map((c) => (
                <li key={c.courseId} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-display text-xl font-semibold text-ink-900">{c.title}</p>
                      <p className="text-sm text-ink-500">
                        {c.completedLessons}/{c.totalLessons} {t("bài học", "lessons")}
                        {c.nextLesson && ` · ${t("Tiếp theo:", "Next:")} ${c.nextLesson.title}`}
                      </p>
                    </div>
                    <Link to={c.nextLesson ? `/learn/${c.courseId}/${c.nextLesson.id}` : `/learn/${c.courseId}`} className="btn-primary">
                      {t("Học tiếp", "Continue")}
                    </Link>
                  </div>
                  <div className="mt-3">
                    <ProgressBar value={c.progress} label={t(`Tiến độ: ${c.title}`, `${c.title} progress`)} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState title={learning.enrolled ? t("Bạn đã hoàn thành tất cả khóa học", "You have completed all your courses") : t("Bạn chưa đăng ký khóa học nào", "You are not enrolled in any courses yet")}>
                <Link to="/courses" className="btn-secondary">
                  {t("Khám phá khóa học", "Explore courses")}
                </Link>
              </EmptyState>
            </div>
          )}
        </section>

        <section className="rounded border border-paper-300 bg-paper-100 p-5 lg:col-span-5">
          <h2 className="font-display text-2xl">{t("Lộ trình học", "Learning path")}</h2>
          {timeline.length > 0 ? (
            <>
              <p className="mt-1 text-sm text-ink-600">{t("Ước tính với 5 giờ học mỗi tuần.", "Estimated at 5 hours of study per week.")}</p>
              <ol className="ml-3 mt-5 border-l border-accent-500">
                {timeline.map(({ course, firstWeek, lastWeek }, index) => (
                  <li key={course.courseId} className="relative pb-5 pl-6 last:pb-0">
                    <span aria-hidden="true" className="absolute -left-3 grid h-6 w-6 place-items-center border border-accent-600 bg-card text-sm tabular-nums text-accent-700">{index + 1}</span>
                    <p className="eyebrow">{t("Tuần", "Week")} {firstWeek}{lastWeek > firstWeek && `–${lastWeek}`}</p>
                    <Link className="font-display text-lg text-primary-700 hover:underline" to={`/learn/${course.courseId}`}>{course.title}</Link>
                  </li>
                ))}
              </ol>
            </>
          ) : (
            <div className="mt-5 text-center">
              <div aria-hidden="true" className="ornament mx-auto w-20" />
              <p className="mt-3 font-display italic">{t("Lập kế hoạch cùng Gia sư AI", "Plan with your AI Tutor")}</p>
              <Link to="/ai-assistant" className="btn-secondary mt-3">{t("Tạo lộ trình học", "Create learning path")}</Link>
            </div>
          )}
        </section>
      </div>

      <Achievements activity={learning.activity} badges={learning.badges} />

      {Boolean(saved.data?.length) && (
        <section className="card">
          <h2 className="font-display text-2xl font-semibold text-ink-900">{t("Khóa học đã lưu", "Saved courses")}</h2>
          <ul className="mt-3 divide-y divide-paper-300 border-t border-paper-300">
            {saved.data!.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-3 py-3">
                <Link to={`/courses/${c.id}`} className="min-w-0 flex-1 font-display text-lg text-primary-700 hover:underline">{c.title}</Link>
                <SaveButton courseId={c.id} title={c.title} className="btn-ghost !p-1" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {learning.courses.some((c) => c.progress >= 100) && (
        <section className="card">
          <h2 className="font-display text-2xl font-semibold text-ink-900">{t("Đã hoàn thành", "Completed")}</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {learning.courses
              .filter((c) => c.progress >= 100)
              .map((c) => (
                <li key={c.courseId}>
                  <Link to={`/courses/${c.courseId}`} className="inline-flex rounded-full bg-olive-100 px-3 py-1.5 text-sm font-semibold text-olive-700">
                    {c.title}
                  </Link>
                </li>
              ))}
          </ul>
        </section>
      )}
      {teaching && (
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-ink-900">{t("Giảng dạy", "Teaching")}</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label={t("Khóa học (đã xuất bản)", "Courses (published)")} value={`${teaching.totalCourses} (${teaching.publishedCourses})`} tone="text-primary-700" />
            <Stat label={t("Học viên", "Students")} value={teaching.totalStudents} tone="text-ink-900" />
            <Stat label={t("Tiến độ trung bình", "Average progress")} value={`${teaching.averageProgress}%`} tone="text-primary-700" />
            <Stat label={t("Bài viết", "Articles")} value={teaching.articles} />
          </div>
          <Link to="/studio" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700">
            {t("Mở Studio", "Open Studio")} <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

    </div>
  );
}
