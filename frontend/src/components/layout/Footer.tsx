import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white/70 backdrop-blur-sm">
      <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
        <div className="space-y-3">
          <h3 className="text-lg font-bold text-slate-900">EduPlatform</h3>
          <p className="text-sm text-slate-600">Build practical skills with structured lessons, hands-on projects, and progress tracking.</p>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-900">Explore</h3>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <Link to="/courses">Courses</Link>
            </li>
            <li>
              <Link to="/dashboard">Dashboard</Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-900">Account</h3>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>
              <Link to="/login">Sign In</Link>
            </li>
            <li>
              <Link to="/register">Create Account</Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-900">Contact</h3>
          <p className="text-sm text-slate-600">Email: hello@eduplatform.dev</p>
          <p className="text-sm text-slate-600">Support: Mon - Fri, 09:00 - 18:00</p>
        </div>
      </div>

      <div className="border-t border-slate-200/80 py-4">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; 2026 EduPlatform. All rights reserved.</p>
          <div>
            <p>Designed for mobile, tablet, and desktop learning.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
