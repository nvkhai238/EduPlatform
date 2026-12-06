import { useState, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LogIn } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { homeFor, setAuth } from "@/lib/auth";
import type { User } from "@/lib/types";
import GoogleButton, { GOOGLE_ENABLED, RECAPTCHA_SITE_KEY } from "@/components/auth/GoogleButton";
import AuthShell from "@/components/auth/AuthShell";
import ReCAPTCHA from "react-google-recaptcha";
import { useLanguage } from "@/lib/i18n";

const DEMO_ACCOUNTS = [
  { label: "Student", email: "student@edu.dev", password: "Student@123" },
  { label: "Teacher", email: "teacher@edu.dev", password: "Teacher@123" },
  { label: "Admin", email: "admin@edu.dev", password: "Admin@123" },
];

export default function LoginPage() {
  const { t } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const location = useLocation();
  const finish = (token: string, user: User) => {
    setAuth(token, user);
    const from = (location.state as { from?: { pathname: string } } | null)?.from?.pathname;
    navigate(from && from !== "/login" ? from : homeFor(user), { replace: true });
  };

  const handleSignin = async () => {
    try {
      if (loading) {
        return;
      }

      if (!email || !password) {
        setError(t("Vui lòng nhập đầy đủ email và mật khẩu.", "Please enter your email and password."));
        return;
      }

      if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
        setError(t("Vui lòng xác minh reCAPTCHA.", "Please complete the reCAPTCHA verification."));
        return;
      }

      setError(null);
      setLoading(true);

      const response = await api.post("/auth/login", { email, password, recaptchaToken: recaptchaToken || undefined });
      finish(response.data.access_token, response.data.user);
    } catch (err) {
      setError(apiError(err, t("Email hoặc mật khẩu chưa chính xác.", "Email or password is incorrect.")));
      recaptchaRef.current?.reset();
      setRecaptchaToken(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      mode="login"
      eyebrow={t("Chào mừng trở lại", "Welcome back")}
      title={t("Đăng nhập để tiếp tục học", "Sign in to continue learning")}
      subtitle={t("Theo dõi bài học, tiếp tục video đang xem và cập nhật tiến độ khóa học.", "Track lessons, resume videos, and keep your course progress up to date.")}
    >
      {error && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          handleSignin();
        }}
      >
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-zinc-700">
            {t("Địa chỉ email", "Email address")}
          </label>
          <input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-zinc-700">
            Mật khẩu
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder={t("Nhập mật khẩu", "Enter your password")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 pr-11 text-sm text-zinc-800 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/15"
              required
            />
            <button
              type="button"
              className="absolute inset-y-0 right-3 my-auto text-zinc-500 transition hover:text-zinc-800"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t("Ẩn mật khẩu", "Hide password") : t("Hiện mật khẩu", "Show password")}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {RECAPTCHA_SITE_KEY && (
          <div className="flex justify-center py-1">
            <ReCAPTCHA ref={recaptchaRef} sitekey={RECAPTCHA_SITE_KEY} onChange={(token) => setRecaptchaToken(token)} />
          </div>
        )}

        <button type="submit" className="btn-primary w-full gap-2 py-3" disabled={loading}>
          <LogIn className="h-4 w-4" />
          {loading ? t("Đang đăng nhập...", "Signing in...") : t("Đăng nhập", "Sign in")}
        </button>

        {GOOGLE_ENABLED && <GoogleButton label={t("Tiếp tục với Google", "Continue with Google")} onSuccess={finish} onError={setError} />}

        {import.meta.env.DEV && (
          <div className="rounded-xl border border-stone-200 bg-stone-50/90 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{t("Điền nhanh tài khoản dùng thử", "Fill in a demo account")}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.password);
                    setError(null);
                  }}
                  className="rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 transition hover:border-teal-300 hover:bg-[#E8F3F0] hover:text-teal-900"
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="pt-1 text-center text-sm text-zinc-600">
          {t("Chưa có tài khoản?", "Don't have an account?")}{" "}
          <Link to="/register" className="font-semibold text-teal-700 hover:text-teal-900">
            {t("Tạo tài khoản miễn phí", "Create a free account")}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
