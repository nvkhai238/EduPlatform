import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import AuthShell from "@/components/auth/AuthShell";
import { useLanguage } from "@/lib/i18n";

export default function ResetPasswordPage() {
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    if (password !== confirm) {
      setError(t("Mật khẩu xác nhận chưa khớp.", "Passwords do not match."));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token: params.get("token") || "", password });
      setDone(true);
    } catch (err) {
      const status = (err as { response?: { status?: number } }).response?.status;
      setError(
        status === 400
          ? t("Liên kết không hợp lệ, đã dùng hoặc đã hết hạn. Hãy yêu cầu liên kết mới.", "This link is invalid, already used, or expired. Please request a new one.")
          : t("Chưa đổi được mật khẩu. Vui lòng thử lại sau.", "Could not change the password. Please try again later."),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow={t("Quên mật khẩu", "Forgot password")}
      title={t("Đặt mật khẩu mới", "Set a new password")}
      subtitle={t("Mật khẩu cần có ít nhất 6 ký tự.", "Use at least 6 characters.")}
    >
      {error && <p className="mb-4 rounded border border-danger-700 bg-danger-100 px-4 py-3 text-sm text-danger-700" role="alert">{error}</p>}
      {done ? (
        <p className="rounded bg-olive-100 px-4 py-3 text-sm text-olive-700" role="status">
          {t("Đã đổi mật khẩu. Bạn có thể đăng nhập bằng mật khẩu mới.", "Password changed. You can now sign in with it.")}
        </p>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-ink-700">{t("Mật khẩu mới", "New password")}</label>
            <input id="password" type="password" autoComplete="new-password" minLength={6} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} className="input" required />
          </div>
          <div>
            <label htmlFor="confirm" className="mb-1.5 block text-sm font-semibold text-ink-700">{t("Xác nhận mật khẩu", "Confirm password")}</label>
            <input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input" required />
          </div>
          <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
            {loading ? t("Đang lưu...", "Saving...") : t("Đổi mật khẩu", "Change password")}
          </button>
        </form>
      )}
      <p className="flex justify-center gap-6 pt-5 text-sm font-semibold text-primary-700">
        <Link to="/login" className="hover:text-primary-900">{t("Đến trang đăng nhập", "Go to sign in")}</Link>
        {!done && <Link to="/forgot-password" className="hover:text-primary-900">{t("Yêu cầu liên kết mới", "Request a new link")}</Link>}
      </p>
    </AuthShell>
  );
}
