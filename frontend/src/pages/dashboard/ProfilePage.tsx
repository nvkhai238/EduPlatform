import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Award, Mail } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Dashboard } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

export default function ProfilePage() {
  const { t } = useLanguage();
  const user = useAuth();
  const { data, isLoading, error } = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get<Dashboard>("/dashboard")).data });

  if (isLoading) return <Loading label={t("Đang tải hồ sơ...", "Loading profile...")} />;
  if (!data || error) return <ErrorBox message={apiError(error, t("Không thể tải hồ sơ.", "Could not load profile."))} />;

  const completed = data.learning.courses.filter((course) => course.progress >= 100);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("Tài khoản", "Account")} title={t("Hồ sơ & chứng nhận", "Profile & certificates")} description={t("Thông tin tài khoản và các khóa học bạn đã hoàn thành.", "Your account details and the courses you have completed.")} />
      <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <section className="card border-t-2 border-t-accent-500 lg:col-span-4">
          <h2 className="font-display text-2xl">{user?.name || t("Người học", "Learner")}</h2>
          <p className="mt-1 flex items-center gap-2 break-all text-sm text-ink-600">
            <Mail aria-hidden="true" className="shrink-0" />{user?.email}
          </p>
          <dl className="mt-5 divide-y divide-paper-300 border-y border-paper-300">
            <div className="flex flex-wrap items-baseline justify-between gap-3 py-3">
              <dt className="eyebrow">{t("Vai trò", "Role")}</dt>
              <dd>{user?.role === "ADMIN" ? t("Quản trị viên", "Administrator") : user?.role === "TEACHER" ? t("Giảng viên", "Instructor") : t("Học viên", "Student")}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-3 py-3">
              <dt className="eyebrow">{t("Khóa học đã đăng ký", "Enrolled courses")}</dt>
              <dd className="tabular-nums">{data.learning.enrolled}</dd>
            </div>
          </dl>
          <p className="eyebrow mt-5">{t("Chuỗi học tập", "Learning streak")}</p>
          <p className="mt-1 font-display text-4xl tabular-nums text-primary-700">
            {data.learning.streakDays} <span className="font-serif text-base text-ink-600">{t("ngày", "days")}</span>
          </p>
          <p className="mt-2 text-sm text-ink-600">{t("Duy trì nhịp học đều đặn mỗi tuần.", "Keep up a steady learning routine each week.")}</p>
        </section>
        <section className="min-w-0 lg:col-span-8">
          <header className="border-b-4 border-double border-paper-300 pb-4">
            <h2 className="font-display text-2xl">{t("Khóa học đã hoàn thành", "Completed courses")} <span className="ml-1 text-accent-700 tabular-nums">({completed.length})</span></h2>
            <p className="mt-1 text-ink-600">{t("Thành tích được tổng hợp từ tiến độ học tập của bạn.", "Achievements are based on your learning progress.")}</p>
          </header>
          {completed.length ? (
            <ul className="divide-y divide-paper-300">
              {completed.map((course) => (
                <li key={course.courseId} className="flex items-center gap-3 py-4">
                  <Award className="shrink-0 text-accent-700" />
                  <p className="font-display text-xl">{course.title}</p>
                  <span className="small-caps ml-auto rounded-full bg-olive-100 px-2 text-sm text-olive-700">{t("Đã hoàn thành", "Completed")}</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t("Hoàn thành một khóa học để xem thành tích của bạn tại đây.", "Complete a course to see your achievements here.")}>
              <Link to="/dashboard" className="btn-secondary">{t("Không gian học tập", "Learning space")}</Link>
            </EmptyState>
          )}
        </section>
      </div>
    </div>
  );
}
