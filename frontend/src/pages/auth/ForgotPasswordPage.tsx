import { useState } from "react";
import type { FormEvent } from "react";
import { Link } from "react-router-dom";
import api, { mailError } from "@/lib/api";
import AuthShell from "@/components/auth/AuthShell";
import { useLanguage } from "@/lib/i18n";

export default function ForgotPasswordPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(mailError(err, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow={t("Quên mật khẩu", "Forgot password")}
      title={t("Lấy lại mật khẩu", "Reset your password")}
      subtitle={t("Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt mật khẩu mới.", "Enter your account email and we will send you a link to set a new password.")}
    >
      {error && <p className="mb-4 rounded border border-danger-700 bg-danger-100 px-4 py-3 text-sm text-danger-700" role="alert">{error}</p>}
      {sent ? (
        <p className="rounded bg-olive-100 px-4 py-3 text-sm text-olive-700" role="status">
          {t("Nếu email này có tài khoản, liên kết đã được gửi và có hiệu lực trong 30 phút. Hãy kiểm tra cả mục thư rác.", "If this email has an account, a link is on its way and works for 30 minutes. Check your spam folder too.")}
        </p>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink-700">{t("Địa chỉ email", "Email address")}</label>
            <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" required />
          </div>
          <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
            {loading ? t("Đang gửi...", "Sending...") : t("Gửi liên kết", "Send link")}
          </button>
        </form>
      )}
      <p className="pt-5 text-center text-sm">
        <Link to="/login" className="font-semibold text-primary-700 hover:text-primary-900">{t("Quay lại đăng nhập", "Back to sign in")}</Link>
      </p>
    </AuthShell>
  );
}
