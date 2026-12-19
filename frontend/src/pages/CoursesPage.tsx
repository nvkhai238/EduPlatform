import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Category, CourseCard, Level } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader, inputClass } from "@/components/common";
import { CourseEntry } from "@/components/catalogue/CourseEntry";
import { useLanguage } from "@/lib/i18n";

const LEVELS: Level[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

function FilterChoices({
  label,
  options,
  selected,
  onChange,
}: {
  label: string;
  options: [string, string][];
  selected: string;
  onChange: (value: string) => void;
}) {
  return (
    <fieldset className="border-t border-paper-300 pb-3">
      <legend className="float-left mb-2 mt-3 w-full font-semibold text-ink-900">{label}</legend>
      <div className="clear-both space-y-0.5">
        {options.map(([value, name]) => (
          <button
            key={value}
            type="button"
            aria-pressed={selected === value}
            onClick={() => onChange(value)}
            className={`flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm ${selected === value ? "bg-primary-50 font-semibold text-primary-700" : "text-ink-600 hover:bg-paper-100"}`}
          >
            <span
              aria-hidden="true"
              className={`h-2.5 w-2.5 shrink-0 rounded-full border ${selected === value ? "border-primary-700 bg-primary-700" : "border-ink-400"}`}
            />
            {name}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function CoursesPage() {
  const { t } = useLanguage();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [expanded, setExpanded] = useState(false);
  const categories = useQuery({ queryKey: ["categories"], queryFn: async () => (await api.get<Category[]>("/courses/categories")).data });
  const courses = useQuery({
    queryKey: ["courses", search, level, category],
    queryFn: async () =>
      (await api.get<CourseCard[]>("/courses", { params: { q: search || undefined, level: level || undefined, category: category || undefined } })).data,
  });
  const results = courses.data?.filter((course) => !price || (price === "free" ? course.price === 0 : course.price > 0));
  const levelNames = { BEGINNER: t("Cơ bản", "Beginner"), INTERMEDIATE: t("Trung cấp", "Intermediate"), ADVANCED: t("Nâng cao", "Advanced") };
  const reset = () => {
    setQ("");
    setSearch("");
    setLevel("");
    setCategory("");
    setPrice("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Khám phá", "Explore")}
        title={t("Danh mục khóa học", "Course catalog")}
        description={t(
          "Chọn lộ trình phù hợp với trình độ và thời gian học mỗi tuần của bạn.",
          "Choose a learning path that fits your level and weekly schedule.",
        )}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(205px,0.85fr)_3fr]">
        <aside className="rounded border border-paper-300 bg-card p-4">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="catalogue-filters"
            className="flex w-full items-center gap-2 font-semibold text-primary-700 lg:hidden"
            onClick={() => setExpanded(!expanded)}
          >
            <SlidersHorizontal size={17} /> {t("Tìm kiếm và bộ lọc", "Search and filters")} <ChevronDown size={16} className="ml-auto" />
          </button>
          <div id="catalogue-filters" className={`${expanded ? "block" : "hidden"} mt-4 lg:mt-0 lg:block`}>
            <form
              className="mb-4"
              onSubmit={(e) => {
                e.preventDefault();
                setSearch(q.trim());
              }}
            >
              <label htmlFor="course-search" className="mb-2 block font-semibold">
                {t("Tìm kiếm khóa học", "Search courses")}
              </label>
              <div className="flex gap-1">
                <input
                  id="course-search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={t("Tìm theo tên khóa học hoặc chủ đề...", "Search by course title or topic...")}
                  className={`${inputClass} min-w-0 flex-1`}
                />
                <button className="btn-primary !px-3" aria-label={t("Tìm kiếm", "Search")}>
                  <Search size={16} />
                </button>
              </div>
            </form>
            <FilterChoices
              label={t("Chủ đề", "Topic")}
              selected={category}
              onChange={setCategory}
              options={[["", t("Tất cả chủ đề", "All topics")], ...(categories.data || []).map((c): [string, string] => [c.name, c.name])]}
            />
            <FilterChoices
              label={t("Trình độ", "Level")}
              selected={level}
              onChange={setLevel}
              options={[["", t("Mọi trình độ", "All levels")], ...LEVELS.map((l): [string, string] => [l, levelNames[l]])]}
            />
            <FilterChoices
              label={t("Học phí", "Price")}
              selected={price}
              onChange={setPrice}
              options={[
                ["", t("Mọi mức giá", "All prices")],
                ["free", t("Miễn phí", "Free")],
                ["paid", t("Có phí", "Paid")],
              ]}
            />
          </div>
        </aside>
        <div className="min-w-0">
          {courses.isLoading ? (
            <Loading label={t("Đang tải khóa học...", "Loading courses...")} />
          ) : courses.error ? (
            <ErrorBox message={apiError(courses.error, t("Không thể tải khóa học.", "Could not load courses."))} />
          ) : (
            <>
              <p aria-live="polite" className="eyebrow mb-4 border-b border-paper-300 pb-2">
                {results?.length || 0} {t("khóa học", results?.length === 1 ? "course" : "courses")}
              </p>
              {!results?.length ? (
                <EmptyState title={t("Chưa tìm thấy khóa học phù hợp", "No matching courses found")}>
                  <p>{t("Thử từ khóa khác hoặc bỏ bớt bộ lọc.", "Try another search or remove some filters.")}</p>
                  <button type="button" className="btn-secondary mt-3" onClick={reset}>
                    {t("Xóa bộ lọc", "Clear filters")}
                  </button>
                </EmptyState>
              ) : (
                <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {results.map((course) => (
                    <CourseEntry key={course.id} course={course} />
                  ))}
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
