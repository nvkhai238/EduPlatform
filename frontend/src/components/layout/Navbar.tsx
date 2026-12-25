import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Bot, ChevronDown, Layers, LayoutDashboard, LogOut, Menu, MessagesSquare, Sparkles, StickyNote, Target, User, X } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { clearAuth, isStaff, useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import NotificationBell from "./NotificationBell";

const NAV_LINKS = [
  { to: "/", vi: "Trang chủ", en: "Home" },
  { to: "/courses", vi: "Khóa học", en: "Courses" },
  { to: "/articles", vi: "Bài viết", en: "Articles" },
  { to: "/dashboard", vi: "Bảng điều khiển", en: "Dashboard" },
  { to: "/ai-assistant", vi: "Gia sư AI", en: "AI Tutor" },
];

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
    <nav aria-label={t("Điều hướng chính", "Main navigation")} className="sticky top-0 z-50 border-b-[5px] print:hidden border-double border-paper-300 bg-paper-50">
      <div className="page-width flex min-h-[72px] items-center justify-between gap-3">
        <Link to="/" className="inline-flex shrink-0 items-center gap-2.5" aria-label={t("EduPlatform — Trang chủ", "EduPlatform — Home")}>
          <BrandLogo size="md" />
          <span className="block">
            <span className="block font-display text-xl font-semibold leading-tight text-ink-900">EduPlatform</span>
            <span className="small-caps block text-xs leading-tight text-accent-700">{t("Học tập mỗi ngày", "Learn every day")}</span>
          </span>
        </Link>

        <ul className="hidden min-w-0 items-center gap-1 lg:flex xl:gap-1.5">
          {links.map((link) => (
            <li key={link.to}>
              <NavLink to={link.to} end={link.to === "/"} className="nav-link">{t(link.vi, link.en)}</NavLink>
            </li>
          ))}
        </ul>

        <div className="hidden shrink-0 items-center gap-2 lg:flex">
          <LanguageSwitcher />
          {isAuthenticated && <NotificationBell />}
          {isAuthenticated ? (
            <div ref={accountMenuRef} className="relative">
              <button type="button" className="inline-flex h-10 items-center gap-2 rounded border border-paper-300 bg-card px-3 text-sm font-medium text-ink-700 hover:bg-paper-50" onClick={() => setIsAccountOpen((prev) => !prev)} aria-expanded={isAccountOpen} aria-haspopup="menu">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-primary-100 text-primary-800"><User className="h-4 w-4" /></span>
                <span className="max-w-28 truncate">{userName}</span><ChevronDown className="h-4 w-4" />
              </button>
              {isAccountOpen && <div className="absolute right-0 top-full mt-2 w-52 rounded border border-paper-300 bg-card p-1.5 shadow-float" role="menu">
                <Link to="/dashboard" className="flex items-center gap-2 rounded px-3 py-2 text-sm text-ink-700 hover:bg-paper-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><LayoutDashboard className="h-4 w-4" /> {t("Bảng điều khiển", "Dashboard")}</Link>
                <Link to="/profile" className="flex items-center gap-2 rounded px-3 py-2 text-sm text-ink-700 hover:bg-paper-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><User className="h-4 w-4" /> {t("Hồ sơ & chứng chỉ", "Profile & certificates")}</Link>
                <Link to="/practice" className="flex items-center gap-2 rounded px-3 py-2 text-sm text-ink-700 hover:bg-paper-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><Target className="h-4 w-4" /> {t("Luyện chỗ hay sai", "Practice")}</Link>
                <Link to="/interview" className="flex items-center gap-2 rounded px-3 py-2 text-sm text-ink-700 hover:bg-paper-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><MessagesSquare className="h-4 w-4" /> {t("Phỏng vấn thử", "Mock interview")}</Link>
                <Link to="/flashcards" className="flex items-center gap-2 rounded px-3 py-2 text-sm text-ink-700 hover:bg-paper-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><Layers className="h-4 w-4" /> {t("Thẻ ghi nhớ", "Flashcards")}</Link>
                <Link to="/notes" className="flex items-center gap-2 rounded px-3 py-2 text-sm text-ink-700 hover:bg-paper-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><StickyNote className="h-4 w-4" /> {t("Ghi chú của tôi", "My notes")}</Link>
                {staff && <Link to="/studio" className="flex items-center gap-2 rounded px-3 py-2 text-sm text-ink-700 hover:bg-paper-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><Sparkles className="h-4 w-4" /> Studio</Link>}
                <Link to="/ai-assistant" className="flex items-center gap-2 rounded px-3 py-2 text-sm text-ink-700 hover:bg-paper-100" onClick={() => setIsAccountOpen(false)} role="menuitem"><Bot className="h-4 w-4" /> {t("Gia sư AI", "AI Tutor")}</Link>
                <button type="button" className="mt-1 flex w-full items-center gap-2 rounded px-3 py-2 text-left text-sm text-danger-700 hover:bg-danger-100" onClick={handleLogout} role="menuitem"><LogOut className="h-4 w-4" /> {t("Đăng xuất", "Sign out")}</button>
              </div>}
            </div>
          ) : <>
            <Link to="/login" className="whitespace-nowrap rounded px-3 py-2 text-sm font-medium text-ink-700 hover:bg-paper-100">{t("Đăng nhập", "Sign in")}</Link>
            <Link to="/register" className="btn-primary whitespace-nowrap">{t("Bắt đầu học", "Get started")}</Link>
          </>}
        </div>

        <div className="flex shrink-0 items-center gap-2 lg:hidden">{isAuthenticated && <NotificationBell />}<button type="button" className="rounded border border-paper-300 p-2 text-ink-700" onClick={() => setIsMenuOpen((prev) => !prev)} aria-label={isMenuOpen ? t("Đóng menu", "Close menu") : t("Mở menu", "Open menu")} aria-expanded={isMenuOpen}>
          {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button></div>
      </div>

      {isMenuOpen && <div className="border-t border-paper-300 bg-paper-50 px-4 py-3 lg:hidden sm:px-6">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-1">
          {links.map((link) => <NavLink key={link.to} to={link.to} end={link.to === "/"} className="nav-link" onClick={closeMobileMenu}>{t(link.vi, link.en)}</NavLink>)}
          <div className="my-2 border-t border-paper-300" />
          <div className="flex items-center justify-between px-2.5 py-1"><span className="text-xs font-medium text-ink-500">{t("Ngôn ngữ", "Language")}</span><LanguageSwitcher /></div>
          {isAuthenticated ? <>
            <p className="px-2.5 py-1 text-sm text-ink-500">{t("Đang đăng nhập:", "Signed in:")} <span className="font-medium text-ink-900">{userName}</span></p>
            <Link to="/profile" className="rounded px-2.5 py-2 text-sm font-medium text-ink-700 hover:bg-paper-100" onClick={closeMobileMenu}>{t("Hồ sơ & chứng chỉ", "Profile & certificates")}</Link>
            <Link to="/practice" className="rounded px-2.5 py-2 text-sm font-medium text-ink-700 hover:bg-paper-100" onClick={closeMobileMenu}>{t("Luyện chỗ hay sai", "Practice")}</Link>
            <Link to="/interview" className="rounded px-2.5 py-2 text-sm font-medium text-ink-700 hover:bg-paper-100" onClick={closeMobileMenu}>{t("Phỏng vấn thử", "Mock interview")}</Link>
            <Link to="/flashcards" className="rounded px-2.5 py-2 text-sm font-medium text-ink-700 hover:bg-paper-100" onClick={closeMobileMenu}>{t("Thẻ ghi nhớ", "Flashcards")}</Link>
            <Link to="/notes" className="rounded px-2.5 py-2 text-sm font-medium text-ink-700 hover:bg-paper-100" onClick={closeMobileMenu}>{t("Ghi chú của tôi", "My notes")}</Link>
            <button type="button" className="rounded px-2.5 py-2 text-left text-sm font-medium text-danger-700 hover:bg-danger-100" onClick={handleLogout}>{t("Đăng xuất", "Sign out")}</button>
          </> : <div className="flex gap-2"><Link to="/login" className="btn-secondary flex-1" onClick={closeMobileMenu}>{t("Đăng nhập", "Sign in")}</Link><Link to="/register" className="btn-primary flex-1" onClick={closeMobileMenu}>{t("Bắt đầu học", "Get started")}</Link></div>}
        </div>
      </div>}
    </nav>
  );
}
