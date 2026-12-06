import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Search, Users } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Category, CourseCard, Level } from "@/lib/types";
import { EmptyState, ErrorBox, LevelBadge, Loading, PageHeader, inputClass } from "@/components/common";
import { formatPrice } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

const LEVELS: Level[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];
export default function CoursesPage() {
  const { t } = useLanguage();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<Level | "">("");
  const [category, setCategory] = useState("");

  const categories = useQuery({ queryKey: ["categories"], queryFn: async () => (await api.get<Category[]>("/courses/categories")).data });
  const courses = useQuery({
    queryKey: ["courses", search, level, category],
    queryFn: async () => (await api.get<CourseCard[]>("/courses", { params: { q: search || undefined, level: level || undefined, category: category || undefined } })).data,
  });

  const chip = (active: boolean) => `rounded-full px-4 py-2 text-xs font-medium transition ${active ? "bg-[#E8F3F0] text-teal-900" : "border border-stone-300 text-zinc-600 hover:border-stone-400"}`;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("Khám phá", "Explore")} title={t("Danh mục khóa học", "Course catalog")} description={t("Chọn lộ trình phù hợp với trình độ và thời gian học mỗi tuần của bạn.", "Choose a learning path that fits your level and weekly schedule.")} />

      <section className="space-y-4 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(q.trim());
          }}
        >
          <label htmlFor="course-search" className="sr-only">
            {t("Tìm kiếm khóa học", "Search courses")}
          </label>
          <input id="course-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Tìm theo tên khóa học hoặc chủ đề...", "Search by course title or topic...")} className={inputClass} />
          <button type="submit" className="btn-primary gap-2">
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">{t("Tìm kiếm", "Search")}</span>
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(!category)} onClick={() => setCategory("")}>
            {t("Tất cả chủ đề", "All topics")}
          </button>
          {categories.data?.map((c) => (
            <button type="button" key={c.id} className={chip(category === c.name)} onClick={() => setCategory(c.name)}>
              {c.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(!level)} onClick={() => setLevel("")}>
            {t("Mọi trình độ", "All levels")}
          </button>
          {LEVELS.map((l) => (
            <button type="button" key={l} className={chip(level === l)} onClick={() => setLevel(l)}>
              {{ BEGINNER: t("Cơ bản", "Beginner"), INTERMEDIATE: t("Trung cấp", "Intermediate"), ADVANCED: t("Nâng cao", "Advanced") }[l]}
            </button>
          ))}
        </div>
      </section>

      {courses.isLoading ? (
        <Loading label={t("Đang tải khóa học...", "Loading courses...")} />
      ) : courses.error ? (
        <ErrorBox message={apiError(courses.error, t("Không thể tải khóa học.", "Could not load courses."))} />
      ) : !courses.data?.length ? (
        <EmptyState title={t("Chưa tìm thấy khóa học phù hợp", "No matching courses found")}>{t("Thử từ khóa khác hoặc bỏ bớt bộ lọc.", "Try another search or remove some filters.")}</EmptyState>
      ) : (
        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {courses.data.map((course, index) => (
            <article key={course.id} className="card animate-rise-in flex flex-col" style={{ animationDelay: `${index * 60}ms` }}>
              <div className="relative mb-5 flex h-36 items-end overflow-hidden rounded-xl bg-gradient-to-br from-teal-100 via-teal-100 to-teal-100 p-4">
                {course.thumbnail && <img src={course.thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                <span className="relative rounded-full bg-white px-3 py-1 text-xs font-semibold text-zinc-700">{course.category?.name || t("Tổng hợp", "General")}</span>
              </div>
              <h2 className="text-xl font-bold text-zinc-900">{course.title}</h2>
              <p className="mt-1 text-sm text-zinc-500">{t("Giảng viên", "Instructor")} {course.teacher.name}</p>
              <p className="mt-2 line-clamp-3 text-sm text-zinc-600">{course.description}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <LevelBadge level={course.level} />
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 font-semibold text-zinc-600">
                  <BookOpen className="h-3.5 w-3.5" />
                  {course._count.sections} {t("chương", "sections")}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 font-semibold text-zinc-600">
                  <Users className="h-3.5 w-3.5" />
                  {course._count.enrollments}
                </span>
                <span className="ml-auto text-sm font-bold text-zinc-900">{formatPrice(course.price)}</span>
              </div>
              <div className="mt-auto pt-5">
                <Link to={`/courses/${course.id}`} className="btn-primary w-full">
                  {t("Xem khóa học", "View course")}
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
