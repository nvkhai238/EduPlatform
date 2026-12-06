import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Bot, ChevronDown, LayoutDashboard, LogOut, Menu, Sparkles, User, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { clearAuth, isStaff, useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";

const NAV_LINKS = [
  { to: "/", vi: "Trang chủ", en: "Home" },
  { to: "/courses", vi: "Khóa học", en: "Courses" },
  { to: "/articles", vi: "Bài viết", en: "Articles" },
  { to: "/dashboard", vi: "Bảng điều khiển", en: "Dashboard" },
  { to: "/ai-assistant", vi: "Gia sư AI", en: "AI Tutor" },
];

const navClass = (isActive: boolean) =>
  `shrink-0 whitespace-nowrap rounded-lg px-2.5 py-2 text-[15px] font-medium transition-colors duration-150 xl:px-3 ${isActive ? "bg-[#E8F3F0] text-[#0F766E]" : "text-zinc-600 hover:text-zinc-950"}`;

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const user = useAuth();
  const { t } = useLanguage();
  const isAuthenticated = Boolean(user);
  const staff = isStaff(user?.role);
  const links = staff ? [...NAV_LINKS, { to: "/studio", vi: "Studio", en: "Studio" }] : NAV_LINKS;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) setIsAccountOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsAccountOpen(false);
    };
    window.addEventListener("click", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("click", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const closeMobileMenu = () => setIsMenuOpen(false);
  const handleLogout = () => {
    clearAuth();
    setIsAccountOpen(false);
    closeMobileMenu();
    navigate("/login");
  };
  const userName = user?.name || t("Tài khoản", "Account");

  return (
    <nav className="sticky top-0 z-50 border-b border-stone-200 bg-[#FAFAF9]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="inline-flex shrink-0 items-center gap-2.5" aria-label={t("EduPlatform — Trang chủ", "EduPlatform — Home")}>
          <BrandLogo size="md" />
          <span className="hidden sm:block">
            <span className="block text-[15px] font-bold leading-tight text-zinc-900">EduPlatform</span>
            <span className="block text-[11px] leading-tight text-zinc-500">{t("Học tập mỗi ngày", "Learn every day")}</span>
          </span>
        </Link>

        <div className="hidden min-w-0 items-center gap-1 lg:flex xl:gap-1.5">
          {links.map((link) => <NavLink key={link.to} to={link.to} end={link.to === "/"} className={({ isActive }) => navClass(isActive)}>{t(link.vi, link.en)}</NavLink>)}
        </div>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <LanguageSwitcher />
          {isAuthenticated ? (
            <div ref={accountMenuRef} className="relative">
              <button type="button" className="inline-flex h-10 items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 text-sm font-medium text-zinc-700 hover:bg-stone-50" onClick={() => setIsAccountOpen((prev) => !prev)} aria-expanded={isAccountOpen} aria-haspopup="menu">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-[#E8F3F0] text-teal-800"><User className="h-4 w-4" /></span>
                <span className="max-w-28 truncate">{userName}</span><ChevronDown className="h-4 w-4" />
              </button>
              {isAccountOpen && <div className="absolute right-0 top-full mt-2 w-52 rounded-xl border border-stone-200 bg-white p-1.5 shadow-sm" role="menu">
                <Link to="/dashboard" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-stone-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><LayoutDashboard className="h-4 w-4" /> {t("Bảng điều khiển", "Dashboard")}</Link>
                <Link to="/profile" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-stone-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><User className="h-4 w-4" /> {t("Hồ sơ & chứng nhận", "Profile & certificates")}</Link>
                {staff && <Link to="/studio" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-stone-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><Sparkles className="h-4 w-4" /> Studio</Link>}
                <Link to="/ai-assistant" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-zinc-700 hover:bg-stone-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><Bot className="h-4 w-4" /> {t("Gia sư AI", "AI Tutor")}</Link>
                <button type="button" className="mt-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-700 hover:bg-red-50" onClick={handleLogout} role="menuitem"><LogOut className="h-4 w-4" /> {t("Đăng xuất", "Sign out")}</button>
              </div>}
            </div>
          ) : <>
            <Link to="/login" className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-stone-100">{t("Đăng nhập", "Sign in")}</Link>
            <Link to="/register" className="whitespace-nowrap rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-teal-900">{t("Bắt đầu học", "Get started")}</Link>
          </>}
        </div>

        <div className="flex shrink-0 items-center gap-2 lg:hidden"><button type="button" className="rounded-lg border border-stone-300 p-2 text-zinc-700" onClick={() => setIsMenuOpen((prev) => !prev)} aria-label={isMenuOpen ? t("Đóng menu", "Close menu") : t("Mở menu", "Open menu")} aria-expanded={isMenuOpen}>
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button></div>
      </div>

      {isMenuOpen && <div className="border-t border-stone-200 bg-[#FAFAF9] px-4 py-3 lg:hidden sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-col gap-1">
          {links.map((link) => <NavLink key={link.to} to={link.to} end={link.to === "/"} className={({ isActive }) => navClass(isActive)} onClick={closeMobileMenu}>{t(link.vi, link.en)}</NavLink>)}
          <div className="my-2 border-t border-stone-200" />
          <div className="flex items-center justify-between px-2.5 py-1"><span className="text-xs font-medium text-zinc-500">{t("Ngôn ngữ", "Language")}</span><LanguageSwitcher /></div>
          {isAuthenticated ? <>
            <p className="px-2.5 py-1 text-sm text-zinc-500">{t("Đang đăng nhập:", "Signed in:")} <span className="font-medium text-zinc-800">{userName}</span></p>
            <Link to="/profile" className="rounded-md px-2.5 py-2 text-sm font-medium text-zinc-700 hover:bg-stone-100" onClick={closeMobileMenu}>{t("Hồ sơ & chứng nhận", "Profile & certificates")}</Link>
            <button type="button" className="rounded-md px-2.5 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50" onClick={handleLogout}>{t("Đăng xuất", "Sign out")}</button>
          </> : <div className="flex gap-2"><Link to="/login" className="btn-secondary flex-1" onClick={closeMobileMenu}>{t("Đăng nhập", "Sign in")}</Link><Link to="/register" className="btn-primary flex-1" onClick={closeMobileMenu}>{t("Bắt đầu học", "Get started")}</Link></div>}
        </div>
      </div>}
    </nav>
  );
}
