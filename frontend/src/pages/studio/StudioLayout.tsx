import { NavLink, Outlet } from "react-router-dom";
import { BookOpen, Database, FileText, LayoutDashboard, Receipt, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function StudioLayout() {
  const user = useAuth();
  const isAdmin = user?.role === "ADMIN";
  const links = [
    { to: "/studio", label: "Overview", icon: LayoutDashboard, end: true },
    { to: "/studio/courses", label: "Courses", icon: BookOpen },
    { to: "/studio/articles", label: "Articles", icon: FileText },
    ...(isAdmin
      ? [
          { to: "/studio/users", label: "Users", icon: Users },
          { to: "/studio/orders", label: "Orders", icon: Receipt },
          { to: "/studio/knowledge", label: "AI knowledge", icon: Database },
        ]
      : []),
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr] lg:items-start">
      <nav aria-label="Studio" className="lg:sticky lg:top-24">
        <p className="mb-2 hidden px-3 text-xs font-bold uppercase tracking-wide text-slate-400 lg:block">{isAdmin ? "Admin studio" : "Instructor studio"}</p>
        <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
          {links.map(({ to, label, icon: Icon, end }) => (
            <li key={to} className="shrink-0">
              <NavLink to={to} end={end} className={({ isActive }) => `flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition ${isActive ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-100 lg:bg-transparent"}`}>
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
