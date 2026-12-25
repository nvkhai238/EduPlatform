import { useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";
import AuthShell from "@/components/auth/AuthShell";
import { useLanguage } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";

export default function VerifyEmailPage() {
  const { t } = useLanguage();
  const user = useAuth();
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const { mutate, isSuccess, isError } = useMutation({ mutationFn: () => api.post("/auth/verify-email", { token }) });
  useEffect(() => mutate(), [mutate]);
  return (
    <AuthShell eyebrow={t("Tài khoản", "Account")} title={t("Xác minh email", "Verify your email")} subtitle={t("Tài khoản đã xác minh được dùng đủ hạn mức AI mỗi ngày.", "Verified accounts get the full daily AI quota.")}>
      {isError ? (
        <p role="alert" className="rounded border border-danger-700 bg-danger-100 px-4 py-3 text-sm text-danger-700">{t("Liên kết không hợp lệ hoặc đã hết hạn. Hãy đăng nhập rồi yêu cầu gửi lại.", "This link is invalid or has expired. Sign in and ask for a new one.")}</p>
      ) : (
        <p role="status" className={`rounded px-4 py-3 text-sm ${isSuccess ? "bg-olive-100 text-olive-700" : "bg-paper-100 text-ink-600"}`}>{isSuccess ? t("Email đã được xác minh.", "Your email is verified.") : t("Đang xác minh...", "Verifying...")}</p>
      )}
      <Link to={user ? "/dashboard" : "/login"} className="btn-primary mt-5">{user ? t("Đến bảng điều khiển", "Go to dashboard") : t("Đăng nhập", "Sign in")}</Link>
    </AuthShell>
  );
}
