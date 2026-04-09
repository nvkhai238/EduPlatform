import { Link } from "react-router-dom";
import { Play, Users, Award, Bot, ArrowRight, Clock3, GaugeCircle } from "lucide-react";

export default function HomePage() {
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-3xl border border-blue-200/70 bg-gradient-to-br from-blue-600 via-sky-600 to-cyan-500 px-6 py-14 text-white shadow-[0_28px_70px_-40px_rgba(3,105,161,0.9)] sm:px-10 lg:px-14">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/20 blur-3xl" />
        <div className="absolute -bottom-16 left-0 h-56 w-56 rounded-full bg-sky-200/30 blur-3xl" />

        <div className="relative z-10 grid items-center gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="animate-rise-in space-y-6">
            <span className="inline-flex items-center rounded-full border border-white/35 bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
              AI-Enhanced Learning Journey
            </span>
            <h1 className="max-w-2xl text-3xl font-extrabold leading-tight sm:text-4xl lg:text-5xl">Learn in sprints, ship real skills, and track progress in one platform.</h1>
            <p className="max-w-2xl text-sm text-blue-100 sm:text-base">Interactive courses, guided projects, and personalized support to help you stay consistent from day 1 to certification.</p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link to="/courses" className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-50">
                Explore Courses
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="inline-flex items-center justify-center rounded-xl border border-white/50 bg-white/10 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/20">
                Start Free
              </Link>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            <div className="rounded-2xl border border-white/30 bg-white/10 p-5 backdrop-blur-md">
              <p className="text-sm text-blue-100">Active learners</p>
              <p className="mt-2 text-3xl font-extrabold">20K+</p>
            </div>
            <div className="rounded-2xl border border-white/30 bg-white/10 p-5 backdrop-blur-md">
              <p className="text-sm text-blue-100">Average completion rate</p>
              <p className="mt-2 text-3xl font-extrabold">87%</p>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="card flex items-start gap-3">
          <div className="rounded-xl bg-blue-100 p-2 text-blue-700">
            <Clock3 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Learn daily</p>
            <p className="text-lg font-bold text-slate-900">15-min pathways</p>
          </div>
        </div>
        <div className="card flex items-start gap-3">
          <div className="rounded-xl bg-cyan-100 p-2 text-cyan-700">
            <GaugeCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Keep momentum</p>
            <p className="text-lg font-bold text-slate-900">Progress analytics</p>
          </div>
        </div>
        <div className="card flex items-start gap-3">
          <div className="rounded-xl bg-emerald-100 p-2 text-emerald-700">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm text-slate-500">Show your growth</p>
            <p className="text-lg font-bold text-slate-900">Verified certificates</p>
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Why learners choose EduPlatform</h2>
            <p className="text-sm text-slate-600">Everything built to reduce friction and increase completion.</p>
          </div>
          <Link to="/courses" className="text-sm font-semibold text-blue-700 hover:text-blue-800">
            Browse all courses
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card animate-rise-in text-center [animation-delay:80ms]">
            <Play className="mx-auto mb-3 h-10 w-10 text-blue-600" />
            <h3 className="text-lg font-semibold text-slate-900">HD Video Courses</h3>
            <p className="mt-2 text-sm text-slate-600">Short, focused lessons crafted by instructors and industry mentors.</p>
          </div>
          <div className="card animate-rise-in text-center [animation-delay:120ms]">
            <Users className="mx-auto mb-3 h-10 w-10 text-blue-600" />
            <h3 className="text-lg font-semibold text-slate-900">Interactive Learning</h3>
            <p className="mt-2 text-sm text-slate-600">Discussion prompts and milestone check-ins keep teams engaged.</p>
          </div>
          <div className="card animate-rise-in text-center [animation-delay:160ms]">
            <Award className="mx-auto mb-3 h-10 w-10 text-blue-600" />
            <h3 className="text-lg font-semibold text-slate-900">Career Certificates</h3>
            <p className="mt-2 text-sm text-slate-600">Exportable certificates you can share directly on your portfolio.</p>
          </div>
          <div className="card animate-rise-in text-center [animation-delay:200ms]">
            <Bot className="mx-auto mb-3 h-10 w-10 text-blue-600" />
            <h3 className="text-lg font-semibold text-slate-900">AI Study Companion</h3>
            <p className="mt-2 text-sm text-slate-600">Summarize lessons, ask questions, and get instant guidance 24/7.</p>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm sm:px-10">
        <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Ready to level up this week?</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-600 sm:text-base">Choose a course path, set your target, and complete your first milestone in under 30 minutes.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link to="/register" className="btn-primary">
            Create Account
          </Link>
          <Link to="/courses" className="btn-secondary">
              Explore Courses
            </Link>
      </section>
    </div>
  );
}
