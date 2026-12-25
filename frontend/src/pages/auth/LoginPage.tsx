import { useState, useEffect, useRef } from "react";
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
  { label: "Student", vi: "Học viên", email: "student@edu.dev", password: "Student@123" },
  { label: "Teacher", vi: "Giảng viên", email: "teacher@edu.dev", password: "Teacher@123" },
  { label: "Admin", vi: "Quản trị viên", email: "admin@edu.dev", password: "Admin@123" },
];

export default function LoginPage() {
  const { t, lang } = useLanguage();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => setRecaptchaToken(null), [lang]);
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
        <p className="mb-4 rounded border border-danger-700 bg-danger-100 px-4 py-3 text-sm text-danger-700" role="alert">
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
          <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink-700">
            {t("Địa chỉ email", "Email address")}
          </label>
          <input
            id="email"
            type="email"
            placeholder={t("ban@example.com", "you@example.com")}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="input"
            required
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink-700">
            {t("Mật khẩu", "Password")}
          </label>
          <div className="relative">
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder={t("Nhập mật khẩu", "Enter your password")}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input pr-11"
              required
            />
            <button
              type="button"
              className="absolute inset-y-0 right-3 my-auto text-ink-500 transition-colors hover:text-ink-900"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? t("Ẩn mật khẩu", "Hide password") : t("Hiện mật khẩu", "Show password")}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-2 text-right text-sm">
            <Link to="/forgot-password" className="font-semibold text-primary-700 hover:text-primary-900">{t("Quên mật khẩu?", "Forgot password?")}</Link>
          </p>
        </div>

        {RECAPTCHA_SITE_KEY && (
          <div className="flex justify-center py-1">
            <ReCAPTCHA key={lang} hl={lang} ref={recaptchaRef} sitekey={RECAPTCHA_SITE_KEY} onChange={(token) => setRecaptchaToken(token)} />
          </div>
        )}

        <button type="submit" className="btn-primary w-full gap-2 py-3" disabled={loading}>
          <LogIn className="h-4 w-4" />
          {loading ? t("Đang đăng nhập...", "Signing in...") : t("Đăng nhập", "Sign in")}
        </button>

        {GOOGLE_ENABLED && <GoogleButton label={t("Tiếp tục với Google", "Continue with Google")} onSuccess={finish} onError={setError} />}

        {import.meta.env.DEV && (
          <div className="rounded border border-paper-300 bg-paper-50/90 p-3">
            <p className="eyebrow">{t("Điền nhanh tài khoản dùng thử", "Fill in a demo account")}</p>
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
                  className="rounded border border-paper-300 bg-card px-2.5 py-1 text-xs font-medium text-ink-700 transition-colors hover:border-primary-500 hover:bg-primary-100 hover:text-primary-900"
                >
                  {t(acc.vi, acc.label)}
                </button>
              ))}
            </div>
          </div>
        )}

        <p className="pt-1 text-center text-sm text-ink-600">
          {t("Chưa có tài khoản?", "Don't have an account?")}{" "}
          <Link to="/register" className="font-semibold text-primary-700 hover:text-primary-900">
            {t("Tạo tài khoản miễn phí", "Create a free account")}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
