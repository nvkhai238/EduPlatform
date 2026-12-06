import { NavLink, Outlet } from "react-router-dom";
import { BookOpen, Database, FileText, LayoutDashboard, Receipt, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";

export default function StudioLayout() {
  const user = useAuth();
  const { t } = useLanguage();
  const isAdmin = user?.role === "ADMIN";
  const links = [
    { to: "/studio", label: t("Tổng quan", "Overview"), icon: LayoutDashboard, end: true },
    { to: "/studio/courses", label: t("Khóa học", "Courses"), icon: BookOpen },
    { to: "/studio/articles", label: t("Bài viết", "Articles"), icon: FileText },
    ...(isAdmin
      ? [
          { to: "/studio/users", label: t("Người dùng", "Users"), icon: Users },
          { to: "/studio/orders", label: t("Đơn hàng", "Orders"), icon: Receipt },
          { to: "/studio/knowledge", label: t("Kho tri thức AI", "AI knowledge base"), icon: Database },
        ]
      : []),
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-12 pt-8 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[220px_1fr] lg:items-start">
        <nav aria-label="Studio" className="lg:sticky lg:top-24">
          <p className="mb-2 hidden px-3 text-xs font-semibold text-zinc-500 lg:block">{isAdmin ? t("Quản trị hệ thống", "Administration") : t("Không gian giảng viên", "Instructor space")}</p>
          <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:gap-1 lg:overflow-visible lg:px-0">
            {links.map(({ to, label, icon: Icon, end }) => (
              <li key={to} className="shrink-0">
                <NavLink to={to} end={end} className={({ isActive }) => `flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? "bg-[#E8F3F0] text-teal-900" : "bg-white text-zinc-600 hover:bg-stone-100 lg:bg-transparent"}`}>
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
    </div>
  );
}
