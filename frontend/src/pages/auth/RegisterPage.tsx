import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import ReCAPTCHA from "react-google-recaptcha";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { homeFor, setAuth } from "@/lib/auth";
import type { User } from "@/lib/types";
import GoogleButton, { GOOGLE_ENABLED, RECAPTCHA_SITE_KEY } from "@/components/auth/GoogleButton";
import AuthShell from "@/components/auth/AuthShell";
import { useLanguage } from "@/lib/i18n";

type RegisterRole = "STUDENT" | "TEACHER";

function RegisterPage() {
  const { t, lang } = useLanguage();
  const canRegisterTeacher = import.meta.env.DEV || import.meta.env.VITE_ENABLE_TEACHER_SIGNUP === "true";
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "STUDENT" as RegisterRole,
  });
  const [error, setError] = useState<string | null>(null);
  const [invalidPasswordField, setInvalidPasswordField] = useState<"password" | "confirmPassword" | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const recaptchaRef = useRef<ReCAPTCHA>(null);
  const [recaptchaToken, setRecaptchaToken] = useState<string | null>(null);
  useEffect(() => setRecaptchaToken(null), [lang]);
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.currentTarget.id === "password" || e.currentTarget.id === "confirmPassword") setInvalidPasswordField(null);
    setFormData({
      ...formData,
      [e.currentTarget.id]: e.currentTarget.value,
    });
  };

  const finish = (token: string, user: User) => {
    setAuth(token, user);
    navigate(homeFor(user), { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (loading) {
      return;
    }

    setError(null);
    setInvalidPasswordField(null);
    if (RECAPTCHA_SITE_KEY && !recaptchaToken) {
      setError(t("Vui lòng xác minh reCAPTCHA.", "Please complete the reCAPTCHA verification."));
      return;
    }

    if (!formData.fullName || !formData.email || !formData.password) {
      setError(t("Vui lòng điền đầy đủ thông tin.", "Please complete all required fields."));
      return;
    }

    if (formData.password.length < 6) {
      setInvalidPasswordField("password");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setInvalidPasswordField("confirmPassword");
      return;
    }

    setLoading(true);

    try {
      const response = await api.post("/auth/register", {
        email: formData.email,
        password: formData.password,
        name: formData.fullName,
        role: formData.role,
        recaptchaToken: recaptchaToken || undefined,
      });

      finish(response.data.access_token, response.data.user);
    } catch (err) {
      setError(apiError(err, t("Đăng ký không thành công.", "Registration failed.")));
      recaptchaRef.current?.reset();
      setRecaptchaToken(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      mode="register"
      eyebrow={t("Tạo tài khoản mới", "Create a new account")}
      title={t("Đăng ký chỉ trong một phút", "Sign up in just a minute")}
      subtitle={t("Mở khóa lộ trình học cá nhân hóa, lưu tiến độ và trò chuyện cùng Gia sư AI.", "Unlock personalized learning paths, save your progress, and chat with an AI Tutor.")}
    >
      {error && (
        <p className="mb-4 rounded border border-danger-700 bg-danger-100 px-4 py-3 text-sm text-danger-700" role="alert">
          {error}
        </p>
      )}

      <form className="space-y-3.5" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="fullName" className="mb-1.5 block text-sm font-semibold text-ink-700">
            {t("Họ và tên", "Full name")}
          </label>
          <input
            id="fullName"
            type="text"
            placeholder={t("Nguyễn Văn An", "Alex Morgan")}
            onChange={handleChange}
            value={formData.fullName}
            className="input"
            required
          />
        </div>

        <div className="grid gap-3.5 sm:grid-cols-[1.4fr_1fr]">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink-700">
              {t("Địa chỉ email", "Email address")}
            </label>
            <input
              id="email"
              type="email"
              placeholder={t("ban@example.com", "you@example.com")}
              onChange={handleChange}
              value={formData.email}
              className="input"
              required
            />
          </div>

          <div>
            <label htmlFor="role" className="mb-1.5 block text-sm font-semibold text-ink-700">
              {t("Loại tài khoản", "Account type")}
            </label>
            <select
              id="role"
              value={formData.role}
              onChange={(e) => {
                const role = e.currentTarget.value as RegisterRole;
                setFormData({
                  ...formData,
                  role,
                });
              }}
              className="input"
            >
              <option value="STUDENT">{t("Học viên", "Student")}</option>
              {canRegisterTeacher && <option value="TEACHER">{t("Giảng viên", "Instructor")}</option>}
            </select>
          </div>
        </div>
        {!canRegisterTeacher && <p className="-mt-2 text-xs text-ink-500">{t("Hiện chưa mở đăng ký tài khoản giảng viên.", "Instructor registration is not currently available.")}</p>}

        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink-700">
              {t("Mật khẩu", "Password")}
            </label>
            <div className="relative">
              <input
                aria-invalid={invalidPasswordField === "password"}
                aria-describedby={invalidPasswordField === "password" ? "password-error" : undefined}
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder={t("Tối thiểu 6 ký tự", "At least 6 characters")}
                onChange={handleChange}
                value={formData.password}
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
            {invalidPasswordField === "password" && <p id="password-error" role="alert" className="mt-1 text-sm text-danger-700">{t("Mật khẩu cần có ít nhất 6 ký tự.", "Password must be at least 6 characters.")}</p>}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-ink-700">
              {t("Xác nhận mật khẩu", "Confirm password")}
            </label>
            <div className="relative">
              <input
                aria-invalid={invalidPasswordField === "confirmPassword"}
                aria-describedby={invalidPasswordField === "confirmPassword" ? "confirmPassword-error" : undefined}
                id="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                placeholder={t("Nhập lại mật khẩu", "Re-enter your password")}
                onChange={handleChange}
                value={formData.confirmPassword}
                className="input pr-11"
                required
              />
              <button
                type="button"
                className="absolute inset-y-0 right-3 my-auto text-ink-500 transition-colors hover:text-ink-900"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={showConfirmPassword ? t("Ẩn mật khẩu", "Hide password") : t("Hiện mật khẩu", "Show password")}
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {invalidPasswordField === "confirmPassword" && <p id="confirmPassword-error" role="alert" className="mt-1 text-sm text-danger-700">{t("Mật khẩu xác nhận chưa khớp.", "Passwords do not match.")}</p>}
          </div>
        </div>

        {RECAPTCHA_SITE_KEY && (
          <div className="flex justify-center py-1">
            <ReCAPTCHA key={lang} hl={lang} ref={recaptchaRef} sitekey={RECAPTCHA_SITE_KEY} onChange={(token) => setRecaptchaToken(token)} />
          </div>
        )}

        <button type="submit" className="btn-primary w-full gap-2 py-3" disabled={loading}>
          <UserPlus className="h-4 w-4" />
          {loading ? t("Đang đăng ký...", "Creating account...") : t("Tạo tài khoản", "Create account")}
        </button>

        {GOOGLE_ENABLED && <GoogleButton label={t("Đăng ký với Google", "Sign up with Google")} onSuccess={finish} onError={setError} />}

        <p className="pt-1 text-center text-sm text-ink-600">
          {t("Bạn đã có tài khoản?", "Already have an account?")}{" "}
          <Link to="/login" className="font-semibold text-primary-700 hover:text-primary-900">
            {t("Đăng nhập", "Sign in")}
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export default RegisterPage;
