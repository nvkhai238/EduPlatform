import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Dashboard } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader, ProgressBar } from "@/components/common";

export default function StudioOverview() {
  const { data, isLoading, error } = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get<Dashboard>("/dashboard")).data });

  if (isLoading) return <Loading />;
  if (error || !data?.teaching) return <ErrorBox message={apiError(error, "Could not load studio data.")} />;
  const t = data.teaching;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title="Content overview"
        description="Publish courses and articles, and see where students get stuck."
        actions={
          <>
            <Link to="/studio/courses/new" className="btn-primary gap-2">
              <Plus className="h-4 w-4" /> New course
            </Link>
            <Link to="/studio/articles/new" className="btn-secondary gap-2">
              <Plus className="h-4 w-4" /> New article
            </Link>
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Courses", t.totalCourses],
          ["Published", t.publishedCourses],
          ["Students", t.totalStudents],
          ["Avg. progress", `${t.averageProgress}%`],
        ].map(([label, value]) => (
          <div key={label} className="card">
            <p className="text-sm font-semibold text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </div>

      <section className="card">
        <h2 className="text-lg font-bold text-slate-900">Class insights</h2>
        <p className="mt-1 text-sm text-slate-500">Lessons with the fewest completions are flagged so you can improve them.</p>
        {t.courses.length ? (
          <ul className="mt-4 space-y-3">
            {t.courses.map((c) => (
              <li key={c.courseId} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link to={`/studio/courses/${c.courseId}`} className="font-semibold text-slate-900 hover:text-blue-700">
                    {c.title}
                  </Link>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${c.published ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>{c.published ? "Published" : "Draft"}</span>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {c.students} students - {c.completed} completed - avg {c.averageProgress}%
                </p>
                <div className="mt-2">
                  <ProgressBar value={c.averageProgress} label={`${c.title} average progress`} />
                </div>
                {c.students > 0 && c.weakestLessons.length > 0 && (
                  <p className="mt-2 text-xs text-slate-500">Needs attention: {c.weakestLessons.map((l) => `${l.title} (${l.completions})`).join(", ")}</p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState title="No courses yet">Create your first course to see insights here.</EmptyState>
          </div>
        )}
      </section>
    </div>
  );
}
