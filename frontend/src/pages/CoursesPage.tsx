import { Link } from "react-router-dom";

export default function CoursesPage() {
  const courses = [
    {
      id: "frontend-bootcamp",
      title: "Frontend Engineering Bootcamp",
      level: "Beginner to Intermediate",
      duration: "24 lessons",
      description: "Master React, Tailwind, and real product workflows with hands-on mini projects.",
      badge: "Popular",
    },
    {
      id: "backend-practical",
      title: "Practical Backend with Node.js",
      level: "Intermediate",
      duration: "18 lessons",
      description: "Build APIs, authentication, and deployment-ready services with production patterns.",
      badge: "New",
    },
    {
      id: "product-data",
      title: "Data Literacy for Product Teams",
      level: "All levels",
      duration: "12 lessons",
      description: "Use analytics to make better product decisions and communicate insights clearly.",
      badge: "Trending",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-8">
        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">All Courses</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">Choose a learning path that matches your current level and weekly schedule.</p>

        <div className="mt-5 flex flex-wrap gap-2">
          <button className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white">All Topics</button>
          <button className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600">Development</button>
          <button className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600">Design</button>
          <button className="rounded-full border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-600">Data</button>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {courses.map((course, index) => (
          <article key={course.id} className="card animate-rise-in flex flex-col [animation-delay:80ms]" style={{ animationDelay: `${index * 80}ms` }}>
            <div className="relative mb-5 overflow-hidden rounded-2xl bg-gradient-to-br from-sky-100 via-blue-100 to-indigo-100 p-5">
              <span className="inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700">{course.badge}</span>
              <div className="mt-8 h-20 rounded-xl border border-white/60 bg-white/70" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">{course.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{course.description}</p>

            <div className="mt-4 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-slate-100 px-3 py-1 font-semibold text-slate-600">{course.level}</span>
              <span className="rounded-full bg-blue-100 px-3 py-1 font-semibold text-blue-700">{course.duration}</span>
            </div>

            <div className="mt-5">
              <Link to={`/courses/${course.id}`} className="btn-primary w-full">
                View Course
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="rounded-3xl border border-slate-200 bg-slate-50 px-6 py-8 text-center sm:px-8">
        <h2 className="text-2xl font-bold text-slate-900">Need a guided recommendation?</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-600">Create an account and we will suggest a weekly learning roadmap based on your goals.</p>
        <Link to="/register" className="btn-primary mt-5">
          Get My Learning Plan
        </Link>
      </section>
    </div>
  );
}
