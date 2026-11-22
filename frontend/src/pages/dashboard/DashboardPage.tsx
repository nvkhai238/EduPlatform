import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Bot, Flame } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Dashboard } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader, ProgressBar } from "@/components/common";

function Stat({ label, value, tone = "text-slate-900" }: { label: string; value: string | number; tone?: string }) {
  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-slate-500">{label}</h3>
      <p className={`mt-2 text-3xl font-bold ${tone}`}>{value}</p>
    </div>
  );
}

export default function DashboardPage() {
  const user = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get<Dashboard>("/dashboard")).data,
  });

  if (isLoading) return <Loading label="Loading dashboard..." />;
  if (error || !data) return <ErrorBox message={apiError(error, "Could not load dashboard.")} />;

  const { learning, teaching } = data;
  const active = learning.courses.filter((c) => c.progress < 100);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Dashboard"
        title={`Welcome back, ${user?.name?.split(" ").slice(-1)[0] || "learner"}`}
        description="Monitor your learning consistency and plan your next milestone."
        actions={
          <Link to="/ai-assistant" className="btn-primary gap-2">
            <Bot className="h-4 w-4" />
            Plan with AI tutor
          </Link>
        }
      />

      {teaching && (
        <section className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Teaching</h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Courses (published)" value={`${teaching.totalCourses} (${teaching.publishedCourses})`} tone="text-blue-700" />
            <Stat label="Students" value={teaching.totalStudents} tone="text-emerald-600" />
            <Stat label="Average progress" value={`${teaching.averageProgress}%`} tone="text-cyan-700" />
            <Stat label="Articles" value={teaching.articles} />
          </div>
          <Link to="/studio" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700">
            Open Studio <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Enrolled courses" value={learning.enrolled} tone="text-blue-700" />
        <Stat label="Completed courses" value={learning.completedCourses} tone="text-emerald-600" />
        <Stat label="Lessons finished" value={learning.completedLessons} tone="text-cyan-700" />
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-500">Learning streak</h3>
          <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-slate-900">
            <Flame className={`h-7 w-7 ${learning.streakDays ? "text-orange-500" : "text-slate-300"}`} />
            {learning.streakDays} {learning.streakDays === 1 ? "day" : "days"}
          </p>
        </div>
      </section>

      <section className="card">
        <h2 className="text-lg font-bold text-slate-900">Continue learning</h2>
        {active.length ? (
          <ul className="mt-4 space-y-3">
            {active.map((c) => (
              <li key={c.courseId} className="rounded-xl border border-slate-200 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">{c.title}</p>
                    <p className="text-sm text-slate-500">
                      {c.completedLessons}/{c.totalLessons} lessons
                      {c.nextLesson && ` - next: ${c.nextLesson.title}`}
                    </p>
                  </div>
                  <Link to={c.nextLesson ? `/learn/${c.courseId}/${c.nextLesson.id}` : `/learn/${c.courseId}`} className="btn-primary">
                    Resume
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
            <EmptyState title={learning.enrolled ? "All enrolled courses completed" : "You have not enrolled in any course yet"}>
              <Link to="/courses" className="font-semibold text-blue-700">
                Browse courses
              </Link>
            </EmptyState>
          </div>
        )}
      </section>

      {learning.courses.some((c) => c.progress >= 100) && (
        <section className="card">
          <h2 className="text-lg font-bold text-slate-900">Completed</h2>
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
