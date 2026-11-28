import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Search, Users } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Category, CourseCard, Level } from "@/lib/types";
import { EmptyState, ErrorBox, LevelBadge, Loading, PageHeader, inputClass } from "@/components/common";
import { formatPrice } from "@/lib/format";

const LEVELS: Level[] = ["BEGINNER", "INTERMEDIATE", "ADVANCED"];

export default function CoursesPage() {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState<Level | "">("");
  const [category, setCategory] = useState("");

  const categories = useQuery({ queryKey: ["categories"], queryFn: async () => (await api.get<Category[]>("/courses/categories")).data });
  const courses = useQuery({
    queryKey: ["courses", search, level, category],
    queryFn: async () => (await api.get<CourseCard[]>("/courses", { params: { q: search || undefined, level: level || undefined, category: category || undefined } })).data,
  });

  const chip = (active: boolean) => `rounded-full px-4 py-2 text-xs font-semibold transition ${active ? "bg-slate-900 text-white" : "border border-slate-300 text-slate-600 hover:border-slate-400"}`;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Catalog" title="All Courses" description="Choose a learning path that matches your current level and weekly schedule." />

      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setSearch(q.trim());
          }}
        >
          <label htmlFor="course-search" className="sr-only">
            Search courses
          </label>
          <input id="course-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by title or topic, e.g. React, SQL" className={inputClass} />
          <button type="submit" className="btn-primary gap-2">
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Search</span>
          </button>
        </form>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(!category)} onClick={() => setCategory("")}>
            All topics
          </button>
          {categories.data?.map((c) => (
            <button type="button" key={c.id} className={chip(category === c.name)} onClick={() => setCategory(c.name)}>
              {c.name}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(!level)} onClick={() => setLevel("")}>
            All levels
          </button>
          {LEVELS.map((l) => (
            <button type="button" key={l} className={chip(level === l)} onClick={() => setLevel(l)}>
              {l.charAt(0) + l.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </section>

      {courses.isLoading ? (
        <Loading label="Loading courses..." />
      ) : courses.error ? (
        <ErrorBox message={apiError(courses.error, "Could not load courses.")} />
      ) : !courses.data?.length ? (
        <EmptyState title="No courses match your filters">Try another keyword or clear the filters.</EmptyState>
      ) : (
        <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {courses.data.map((course, index) => (
            <article key={course.id} className="card animate-rise-in flex flex-col" style={{ animationDelay: `${index * 60}ms` }}>
              <div className="relative mb-5 flex h-36 items-end overflow-hidden rounded-2xl bg-gradient-to-br from-sky-100 via-blue-100 to-indigo-100 p-4">
                {course.thumbnail && <img src={course.thumbnail} alt="" className="absolute inset-0 h-full w-full object-cover" />}
                <span className="relative rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700">{course.category?.name || "General"}</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">{course.title}</h2>
              <p className="mt-1 text-sm text-slate-500">by {course.teacher.name}</p>
              <p className="mt-2 line-clamp-3 text-sm text-slate-600">{course.description}</p>
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                <LevelBadge level={course.level} />
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600">
                  <BookOpen className="h-3.5 w-3.5" />
                  {course._count.sections} sections
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600">
                  <Users className="h-3.5 w-3.5" />
                  {course._count.enrollments}
                </span>
                <span className="ml-auto text-sm font-bold text-slate-900">{formatPrice(course.price)}</span>
              </div>
              <div className="mt-auto pt-5">
                <Link to={`/courses/${course.id}`} className="btn-primary w-full">
                  View course
                </Link>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
