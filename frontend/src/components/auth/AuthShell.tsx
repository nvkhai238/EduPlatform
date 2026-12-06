import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Compass, GraduationCap, ShieldCheck, Sparkles, Wand2 } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { useLanguage } from "@/lib/i18n";
import LanguageSwitcher from "@/components/LanguageSwitcher";

type AuthMode = "login" | "register";

interface AuthShellProps {
  mode: AuthMode;
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}

export default function AuthShell({ mode, eyebrow, title, subtitle, children }: AuthShellProps) {
  const { t } = useLanguage();
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#F4F6F5] px-4 py-8 sm:px-6 lg:px-8">
      {/* Layered ambient mesh & editorial grid backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(60% 50% at 12% 10%, rgba(15, 118, 110, 0.22), transparent 65%), radial-gradient(50% 45% at 88% 85%, rgba(217, 119, 6, 0.16), transparent 65%), radial-gradient(45% 40% at 78% 12%, rgba(20, 184, 166, 0.14), transparent 60%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(15, 118, 110, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(15, 118, 110, 0.08) 1px, transparent 1px)",
          backgroundSize: "40px 40px",
          maskImage: "radial-gradient(ellipse 80% 75% at 50% 50%, black 40%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 80% 75% at 50% 50%, black 40%, transparent 100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-1/3 h-80 w-80 rounded-full bg-teal-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-amber-400/15 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-5xl">
        {/* Top back link aligned consistently across both pages */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg border border-stone-200/90 bg-white/80 px-3 py-1.5 text-xs font-medium text-zinc-700 backdrop-blur-md transition hover:border-teal-300 hover:bg-white hover:text-teal-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("Về trang chủ", "Back to home")}
          </Link>
          <div className="flex items-center gap-2"><span className="hidden items-center gap-1.5 rounded-full border border-teal-200/80 bg-white/80 px-3 py-1 text-xs font-medium text-teal-800 backdrop-blur-md sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5 text-teal-700" />
            {t("EduPlatform · Học cùng Gia sư AI", "EduPlatform · Learn with an AI Tutor")}
          </span><LanguageSwitcher /></div>
        </div>

        {/* Unified 2-column shell: Left Brand Showcase (fixed), Right Auth Form (fixed) */}
        <div className="grid overflow-hidden rounded-2xl border border-stone-200/90 bg-white/95 shadow-[0_24px_70px_-30px_rgba(6,44,43,0.28)] backdrop-blur-xl lg:min-h-[640px] lg:grid-cols-[1.02fr_1fr]">
          {/* Left Showcase Panel */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#062C2B] via-[#0B4643] to-[#0F5E59] p-8 text-white lg:flex lg:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-20"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.45) 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-teal-300/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -left-16 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl"
            />

            <div className="relative z-10">
              <Link to="/" className="inline-flex items-center gap-3">
                <BrandLogo size="lg" variant="inverse" />
                <div>
                  <span className="block text-base font-bold tracking-tight text-white">EduPlatform</span>
                  <span className="block text-xs text-teal-200/90">{t("Học tập mỗi ngày", "Learn every day")}</span>
                </div>
              </Link>

              <h2 className="mt-8 text-3xl font-bold leading-tight tracking-tight text-white">
                {t("Làm chủ kỹ năng mới với lộ trình học cá nhân hóa", "Master new skills with a personalized learning path")}
              </h2>
              <p className="mt-3 text-sm leading-6 text-teal-100/85">
                {t("Kết hợp khóa học bài bản, bài kiểm tra tương tác và Gia sư AI trích dẫn trực tiếp từ giáo trình giúp bạn tiến bộ đều đặn mỗi tuần.", "Combine structured courses, interactive quizzes, and an AI Tutor that cites your course materials to make steady progress every week.")}
              </p>

              {/* Editorial 3-pillar highlights */}
              <ul className="mt-7 space-y-3">
                <li className="flex items-start gap-3.5 rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-teal-300/20 text-teal-100 ring-1 ring-teal-200/25">
                    <GraduationCap className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{t("Khóa học thực chiến bài bản", "Structured, practical courses")}</p>
                    <p className="mt-0.5 text-xs leading-5 text-teal-100/80">
                      {t("Video bài giảng, ghi chú chi tiết và bài kiểm tra củng cố kiến thức.", "Lesson videos, detailed notes, and quizzes to reinforce what you learn.")}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5 rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-300/20 text-amber-200 ring-1 ring-amber-200/25">
                    <Wand2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{t("Gia sư AI đồng hành 24/7", "Your AI Tutor, available 24/7")}</p>
                    <p className="mt-0.5 text-xs leading-5 text-teal-100/80">
                      {t("Giải đáp thắc mắc ngay trong bài học, bám sát nội dung giáo trình.", "Get answers right in each lesson, grounded in your course materials.")}
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3.5 rounded-xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-300/20 text-emerald-100 ring-1 ring-emerald-200/25">
                    <Compass className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white">{t("Lộ trình học cá nhân hóa", "Personalized learning paths")}</p>
                    <p className="mt-0.5 text-xs leading-5 text-teal-100/80">
                      {t("Gợi ý kế hoạch theo quỹ thời gian mỗi tuần và tự động lưu tiến độ.", "Plan around your weekly schedule and save your progress automatically.")}
                    </p>
                  </div>
                </li>
              </ul>
            </div>

            <div className="relative z-10 mt-8 grid grid-cols-3 gap-3 border-t border-white/15 pt-5 text-xs">
              <div>
                <p className="font-mono text-lg font-bold text-white">120+</p>
                <p className="text-teal-200/80">{t("Bài học thực chiến", "Practical lessons")}</p>
              </div>
              <div>
                <p className="font-mono text-lg font-bold text-white">RAG AI</p>
                <p className="text-teal-200/80">{t("Trích dẫn nguồn", "Cited sources")}</p>
              </div>
              <div className="flex flex-col justify-between">
                <p className="inline-flex items-center gap-1 font-mono text-lg font-bold text-white">
                  <ShieldCheck className="h-4 w-4 text-teal-300" />
                  100%
                </p>
                <p className="text-teal-200/80">{t("Đồng bộ tiến độ", "Synced progress")}</p>
              </div>
            </div>
          </aside>

          {/* Right Form Panel */}
          <section className="flex flex-col justify-start p-6 sm:p-8 lg:p-10">
            {/* Mobile compact brand */}
            <div className="mb-5 flex items-center gap-2.5 lg:hidden">
              <BrandLogo size="md" />
              <div>
                <span className="block text-sm font-bold leading-tight text-zinc-900">EduPlatform</span>
                <span className="block text-[11px] leading-tight text-zinc-500">{t("Học tập mỗi ngày", "Learn every day")}</span>
              </div>
            </div>

            {/* Unified segmented switcher — exact same position on both /login and /register */}
            <div className="mb-6 grid grid-cols-2 rounded-xl border border-stone-200 bg-stone-100/80 p-1">
              <Link
                to="/login"
                className={`rounded-lg py-2 text-center text-sm font-medium transition-colors duration-150 ${
                  mode === "login"
                    ? "bg-white text-teal-800 shadow-sm ring-1 ring-stone-200/80"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {t("Đăng nhập", "Sign in")}
              </Link>
              <Link
                to="/register"
                className={`rounded-lg py-2 text-center text-sm font-medium transition-colors duration-150 ${
                  mode === "register"
                    ? "bg-white text-teal-800 shadow-sm ring-1 ring-stone-200/80"
                    : "text-zinc-600 hover:text-zinc-900"
                }`}
              >
                {t("Đăng ký", "Create account")}
              </Link>
            </div>

            <div className="mb-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">{eyebrow}</p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-zinc-950 sm:text-[26px]">{title}</h1>
              <p className="mt-1.5 text-sm leading-6 text-zinc-600">{subtitle}</p>
            </div>

            {children}
          </section>
        </div>
      </div>
    </div>
  );
}
