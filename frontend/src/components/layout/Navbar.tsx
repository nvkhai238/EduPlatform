import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Bot, ChevronDown, LogOut, Menu, Settings, Sparkles, User, X } from "lucide-react";

const AUTH_TOKEN_KEY = "access_token";
const USER_KEY = "user";

export default function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(localStorage.getItem(AUTH_TOKEN_KEY)));
  const accountMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const syncAuth = () => {
      setIsAuthenticated(Boolean(localStorage.getItem(AUTH_TOKEN_KEY)));
    };

    const handleClickOutside = (event: MouseEvent) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(event.target as Node)) {
        setIsAccountOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsAccountOpen(false);
      }
    };

    window.addEventListener("auth-changed", syncAuth as EventListener);
    window.addEventListener("click", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("auth-changed", syncAuth as EventListener);
      window.removeEventListener("click", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const closeMobileMenu = () => setIsMenuOpen(false);

  const handleLogout = () => {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    window.dispatchEvent(new Event("auth-changed"));
    setIsAccountOpen(false);
    closeMobileMenu();
    navigate("/login");
  };

  const user = localStorage.getItem(USER_KEY);
  const userName = user ? (JSON.parse(user) as { name?: string; fullName?: string }).name || (JSON.parse(user) as { name?: string; fullName?: string }).fullName || "Account" : "Account";

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="group inline-flex items-center gap-3">
          <div className="rounded-xl bg-gradient-to-br from-sky-100 to-blue-200 p-2 text-blue-700 transition-transform group-hover:rotate-6">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="font-semibold leading-none text-slate-900">EduPlatform</p>
            <p className="text-xs text-slate-500">Learning with momentum</p>
          </div>
        </Link>

        <div className="hidden items-center gap-7 md:flex">
          <Link to="/" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            Home
          </Link>
          <Link to="/courses" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            Courses
          </Link>
          <Link to="/dashboard" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            Dashboard
          </Link>
          <Link to="/ai-assistant" className="text-sm font-medium text-slate-600 hover:text-slate-900">
            AI Assistant
          </Link>
          <div className="h-6 w-px bg-slate-200" />

          {isAuthenticated ? (
            <div ref={accountMenuRef} className="relative">
              <button type="button" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900" onClick={() => setIsAccountOpen((prev) => !prev)} aria-expanded={isAccountOpen} aria-haspopup="menu">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-white">
                  <User className="h-4 w-4" />
                </span>
                <span className="max-w-28 truncate">{userName}</span>
                <ChevronDown className="h-4 w-4" />
              </button>

              {isAccountOpen && (
                <div className="absolute right-0 mt-3 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_20px_60px_-30px_rgba(15,23,42,0.45)]" role="menu">
                  <div className="px-3 py-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Signed in as</p>
                    <p className="mt-1 truncate text-sm font-semibold text-slate-900">{userName}</p>
                  </div>
                  <div className="my-2 h-px bg-slate-200" />
                  <Link to="/dashboard" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100" onClick={() => setIsAccountOpen(false)} role="menuitem">
                    <User className="h-4 w-4" />
                    Dashboard
                  </Link>
                  <Link to="/courses" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100" onClick={() => setIsAccountOpen(false)} role="menuitem">
                    <Sparkles className="h-4 w-4" />
                    My Courses
                  </Link>
                  <Link to="/ai-assistant" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100" onClick={() => setIsAccountOpen(false)} role="menuitem">
                    <Bot className="h-4 w-4" />
                    AI Assistant
                  </Link>
                  <Link to="/dashboard" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-700 hover:bg-slate-100" onClick={() => setIsAccountOpen(false)} role="menuitem">
                    <Settings className="h-4 w-4" />
                    Settings
                  </Link>
                  <button type="button" className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50" onClick={handleLogout} role="menuitem">
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-black">
                <Sparkles className="h-4 w-4" />
                Get Started
              </Link>
              <Link to="/login" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-400 hover:text-slate-900">
                <User className="h-4 w-4" />
                Sign In
              </Link>
            </>
          )}
        </div>

        <button className="rounded-xl border border-slate-300 p-2 text-slate-700 md:hidden" onClick={() => setIsMenuOpen((prev) => !prev)} aria-label="Toggle mobile menu">
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {isMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-sm md:hidden sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            <Link to="/" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100" onClick={closeMobileMenu}>
              Home
            </Link>
            <Link to="/courses" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100" onClick={closeMobileMenu}>
              Courses
            </Link>
            <Link to="/dashboard" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100" onClick={closeMobileMenu}>
              Dashboard
            </Link>
            <Link to="/ai-assistant" className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100" onClick={closeMobileMenu}>
              AI Assistant
            </Link>
            <div className="my-2 h-px bg-slate-200" />

            {isAuthenticated ? (
              <>
                <div className="rounded-xl bg-slate-50 px-3 py-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Signed in</p>
                  <p className="mt-1 text-sm font-semibold text-slate-900">{userName}</p>
                </div>
                <Link to="/dashboard" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100" onClick={closeMobileMenu}>
                  Dashboard
                </Link>
                <Link to="/courses" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100" onClick={closeMobileMenu}>
                  My Courses
                </Link>
                <Link to="/ai-assistant" className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100" onClick={closeMobileMenu}>
                  AI Assistant
                </Link>
                <button type="button" className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-red-600 hover:bg-red-50" onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/register" className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white" onClick={closeMobileMenu}>
                  Get Started
                </Link>
                <Link to="/login" className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700" onClick={closeMobileMenu}>
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
