import { useParams } from "react-router-dom";

export default function CourseDetailPage() {
  const { id } = useParams();

  return (
    <div className="space-y-6">
      <header className="rounded-3xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">Course detail</p>
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">Build Production Apps with Confidence</h1>
        <p className="mt-3 max-w-3xl text-sm text-slate-600 sm:text-base">
          Current course key: <span className="font-semibold text-slate-800">{id}</span>. Learn architecture, coding standards, and release practices that teams actually use.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-slate-900">
            <div className="aspect-video bg-[radial-gradient(circle_at_20%_10%,#3b82f6,transparent_40%),radial-gradient(circle_at_90%_80%,#0ea5e9,transparent_35%),#0f172a]" />
          </div>

          <section className="card">
            <h2 className="text-2xl font-bold text-slate-900">About this course</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">This track combines concise video lessons with implementation tasks. You will ship multiple small features, review code quality, and organize your work for maintainability.</p>

            <ul className="mt-5 grid gap-3 text-sm text-slate-700 sm:grid-cols-2">
              <li className="rounded-xl bg-slate-50 px-4 py-3">Feature-driven architecture and folder strategy</li>
              <li className="rounded-xl bg-slate-50 px-4 py-3">Responsive UI implementation with Tailwind</li>
              <li className="rounded-xl bg-slate-50 px-4 py-3">API integration and optimistic updates</li>
              <li className="rounded-xl bg-slate-50 px-4 py-3">Debugging and release checklist</li>
            </ul>
          </section>
        </div>

        <aside className="lg:sticky lg:top-24">
          <div className="card space-y-4">
            <h3 className="text-xl font-bold text-slate-900">Course Info</h3>
            <div className="space-y-2 text-sm text-slate-600">
              <p>
                Instructor: <span className="font-semibold text-slate-800">John Doe</span>
              </p>
              <p>
                Duration: <span className="font-semibold text-slate-800">10 hours</span>
              </p>
              <p>
                Level: <span className="font-semibold text-slate-800">Intermediate</span>
              </p>
            </div>
            <button className="btn-primary w-full">Enroll Now</button>
            <button className="btn-secondary w-full">Preview Syllabus</button>
          </div>
        </aside>
      </div>
    </div>
  );
}
