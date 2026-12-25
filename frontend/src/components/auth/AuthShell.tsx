import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { useLanguage } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";

interface AuthShellProps {
  mode?: "login" | "register";
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthShell({ mode, eyebrow, title, subtitle, children }: AuthShellProps) {
  const { t } = useLanguage();
  return (
    <main className="page-width flex min-h-screen flex-col justify-center py-6 md:py-12">
      <div className="mb-4 flex items-center justify-between">
        <Link to="/" className="btn-ghost pl-0"><ArrowLeft />{t("Về trang chủ", "Back to home")}</Link>
        <LanguageSwitcher />
      </div>
      <div className="grid overflow-hidden rounded border border-paper-300 bg-card lg:grid-cols-2">
        <aside className="hidden flex-col justify-between gap-12 border-r border-paper-300 bg-paper-100 px-12 py-10 lg:flex">
          <Link to="/" className="flex items-center gap-3 font-display text-2xl text-primary-700"><BrandLogo size="lg" />EduPlatform</Link>
          <div className="border-y-[5px] border-double border-accent-600 py-12">
            <p className="eyebrow">{t("Học tập mỗi ngày", "Learn every day")}</p>
            <blockquote className="my-6 font-display text-4xl italic leading-tight text-ink-900">
              {t("“Làm chủ kỹ năng mới với lộ trình học cá nhân hóa.”", "“Master new skills with a personalized learning path.”")}
            </blockquote>
            <p>{t("Kết hợp khóa học bài bản, bài kiểm tra tương tác và Gia sư AI trích dẫn trực tiếp từ giáo trình giúp bạn tiến bộ đều đặn mỗi tuần.", "Combine structured courses, interactive quizzes, and an AI Tutor that cites your course materials to make steady progress every week.")}</p>
          </div>
          <span className="eyebrow">EduPlatform · {t("Lộ trình học cá nhân hóa", "Personalized learning paths")}</span>
        </aside>
        <section className="mx-auto w-full max-w-xl px-5 py-8 sm:px-10 lg:py-12">
          <nav className="small-caps mb-8 flex gap-6 border-b border-paper-300" aria-label={t("Tài khoản", "Account")}>
            <Link to="/login" className="nav-link" aria-current={mode === "login" ? "page" : undefined}>{t("Đăng nhập", "Sign in")}</Link>
            <Link to="/register" className="nav-link" aria-current={mode === "register" ? "page" : undefined}>{t("Đăng ký", "Create account")}</Link>
          </nav>
          <header className="mb-6">
            <p className="eyebrow">{eyebrow}</p>
            <h1 className="my-2">{title}</h1>
            <p className="text-ink-600">{subtitle}</p>
          </header>
          {children}
        </section>
      </div>
    </main>
  );
}
