import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Dashboard } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader, ProgressBar } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

export default function StudioOverview() {
  const { t } = useLanguage();
  const { data, isLoading, error } = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get<Dashboard>("/dashboard")).data });

  if (isLoading) return <Loading />;
  if (error || !data?.teaching) return <ErrorBox message={apiError(error, t("Không thể tải dữ liệu Studio.", "Could not load Studio data."))} />;
  const teaching = data.teaching;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title={t("Tổng quan nội dung", "Content overview")}
        description={t("Xuất bản khóa học, bài viết và theo dõi những nội dung học viên đang gặp khó khăn.", "Publish courses and articles, and track where learners need help.")}
        actions={
          <>
            <Link to="/studio/courses/new" className="btn-primary gap-2">
              <Plus className="h-4 w-4" /> {t("Khóa học mới", "New course")}
            </Link>
            <Link to="/studio/articles/new" className="btn-secondary gap-2">
              <Plus className="h-4 w-4" /> {t("Bài viết mới", "New article")}
            </Link>
          </>
        }
      />
      <dl className="grid grid-cols-2 border-l border-t border-paper-300 bg-card lg:grid-cols-4">
        {[
          [t("Khóa học", "Courses"), teaching.totalCourses],
          [t("Đã xuất bản", "Published"), teaching.publishedCourses],
          [t("Học viên", "Students"), teaching.totalStudents],
          [t("Tiến độ trung bình", "Average progress"), `${teaching.averageProgress}%`],
        ].map(([label, value]) => (
          <div key={label} className="border-b border-r border-paper-300 px-4 py-4">
            <dt className="eyebrow !text-ink-600">{label}</dt>
            <dd className="mt-1 font-display text-3xl tabular-nums lining-nums text-primary-700">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="card">
        <h2 className="font-display text-2xl font-semibold text-ink-900">{t("Phân tích lớp học", "Class insights")}</h2>
        <p className="mt-1 text-sm text-ink-500">{t("Các bài học có tỷ lệ hoàn thành thấp được đánh dấu để bạn cải thiện.", "Lessons with low completion rates are highlighted for improvement.")}</p>
        {teaching.courses.length ? (
          <ul className="mt-4 divide-y divide-paper-300 border-t border-paper-300">
            {teaching.courses.map((c) => (
              <li key={c.courseId} className="py-4 tabular-nums">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link to={`/studio/courses/${c.courseId}`} className="font-display text-lg font-semibold text-primary-700 underline-offset-4 hover:underline">
                    {c.title}
                  </Link>
                  <span className={`rounded-full tracking-wide [font-variant-caps:all-small-caps] px-2.5 py-0.5 text-xs font-semibold ${c.published ? "bg-olive-100 text-olive-700" : "bg-accent-100 text-accent-700"}`}>{c.published ? t("Đã xuất bản", "Published") : t("Bản nháp", "Draft")}</span>
                </div>
                <p className="mt-1 text-sm text-ink-500">
                  {c.students} {t("học viên", "students")} · {c.completed} {t("đã hoàn thành", "completed")} · {t("trung bình", "average")} {c.averageProgress}%
                </p>
                <div className="mt-2 max-w-xl">
                  <ProgressBar value={c.averageProgress} label={`${t("Tiến độ trung bình:", "Average progress:")} ${c.title}`} />
                </div>
                {c.students > 0 && c.weakestLessons.length > 0 && (
                  <p className="mt-2 text-xs text-ink-500">{t("Cần xem lại:", "Review:")} {c.weakestLessons.map((l) => `${l.title} (${l.completions})`).join(", ")}</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState title={t("Chưa có khóa học", "No courses yet")}>
              <Link to="/studio/courses/new" className="btn-secondary">{t("Khóa học mới", "New course")}</Link>
            </EmptyState>
          </div>
        )}
      </section>
    </div>
  );
}
