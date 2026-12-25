import { NavLink, Outlet } from "react-router-dom";
import { BookOpen, ClipboardCheck, Database, FileText, LayoutDashboard, Receipt, Sparkles, Users } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";

export default function StudioLayout() {
  const user = useAuth();
  const { t } = useLanguage();
  const isAdmin = user?.role === "ADMIN";
  const links = [
    { to: "/studio", label: t("Tổng quan", "Overview"), icon: LayoutDashboard, end: true },
    { to: "/studio/courses", label: t("Khóa học", "Courses"), icon: BookOpen },
    { to: "/studio/ai-course", label: t("Tạo khóa học bằng AI", "Course from a document"), icon: Sparkles },
    { to: "/studio/submissions", label: t("Bài nộp", "Submissions"), icon: ClipboardCheck },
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
    <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 gap-5 px-4 py-5 sm:px-6 lg:grid-cols-12 lg:gap-6 lg:py-8">
      <aside className="min-w-0 self-start border border-paper-300 bg-paper-100 lg:sticky lg:top-24 lg:col-span-3 xl:col-span-2">
        <p className="eyebrow border-b border-paper-300 px-3 py-2.5 lg:py-3">
          {isAdmin ? t("Quản trị hệ thống", "Administration") : t("Không gian giảng viên", "Instructor space")}
        </p>
        <nav aria-label="Studio">
          <ul className="flex overflow-x-auto p-1 lg:flex-col">
            {links.map(({ to, label, icon: Icon, end }) => (
              <li key={to} className="shrink-0">
                <NavLink
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 whitespace-nowrap border-l-[3px] lg:whitespace-normal px-3 py-2 text-sm font-semibold transition-colors ${isActive
                      ? "border-accent-500 bg-card text-primary-700"
                      : "border-transparent text-ink-700 hover:bg-paper-200"}`
                  }
                >
                  <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
      <div className="min-w-0 lg:col-span-9 xl:col-span-10 [&_.ornament]:hidden">
        <Outlet />
      </div>
    </div>
  );
}
