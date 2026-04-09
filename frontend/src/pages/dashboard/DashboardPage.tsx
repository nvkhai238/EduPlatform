export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-8">
        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">My Dashboard</h1>
        <p className="mt-2 text-sm text-slate-600">Monitor your learning consistency and plan your next milestone.</p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-500">Enrolled Courses</h3>
          <p className="mt-2 text-3xl font-bold text-blue-700">5</p>
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-500">Completed</h3>
          <p className="mt-2 text-3xl font-bold text-emerald-600">2</p>
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-500">Certificates</h3>
          <p className="mt-2 text-3xl font-bold text-cyan-700">2</p>
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-500">Learning Streak</h3>
          <p className="mt-2 text-3xl font-bold text-slate-900">11 days</p>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card">
          <h2 className="text-lg font-bold text-slate-900">This week plan</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="rounded-xl bg-slate-50 px-4 py-3">Finish lesson 7: State management patterns</li>
            <li className="rounded-xl bg-slate-50 px-4 py-3">Submit mini project milestone #2</li>
            <li className="rounded-xl bg-slate-50 px-4 py-3">Take quiz: API integration best practices</li>
          </ul>
        </article>

        <article className="card">
          <h2 className="text-lg font-bold text-slate-900">Recent activity</h2>
          <ul className="mt-4 space-y-3 text-sm text-slate-700">
            <li className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span>Completed: React Routing module</span>
              <span className="text-xs text-slate-500">Yesterday</span>
            </li>
            <li className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span>Started: Backend API module</span>
              <span className="text-xs text-slate-500">2 days ago</span>
            </li>
            <li className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
              <span>Earned: UI Foundations certificate</span>
              <span className="text-xs text-slate-500">4 days ago</span>
            </li>
          </ul>
        </article>
      </section>
    </div>
  );
}
