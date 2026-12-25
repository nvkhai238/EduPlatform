import { useMutation, useQuery } from "@tanstack/react-query";
import api, { mailError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useLanguage } from "@/lib/i18n";
import type { AiUsage } from "@/lib/types";

/** Shown while the account still has the small AI quota for unverified addresses. */
export default function VerifyEmailBanner() {
  const { t } = useLanguage();
  const user = useAuth();
  const usage = useQuery({ queryKey: ["ai-usage"], queryFn: async () => (await api.get<AiUsage>("/ai/usage")).data, enabled: Boolean(user) });
  const resend = useMutation({ mutationFn: () => api.post("/auth/verify-email/resend") });
  if (!user || !usage.data?.mustVerify) return null;
  return (
    <div className="border-b border-paper-300 bg-accent-100 text-sm text-ink-900 print:hidden">
      <div className="page-width flex flex-wrap items-center gap-x-4 gap-y-1 py-2">
        <p className="min-w-0 flex-1 basis-64">{t("Xác minh email để dùng đủ hạn mức AI. Liên kết đã được gửi tới", "Verify your email to get the full AI quota. The link was sent to")} <strong className="break-all">{user.email}</strong>.</p>
        <span role="status">{resend.isSuccess ? t("Đã gửi lại.", "Sent again.") : resend.isError ? mailError(resend.error, t) : ""}</span>
        {!resend.isSuccess && <button type="button" className="btn-ghost !px-0 !py-1" disabled={resend.isPending} onClick={() => resend.mutate()}>{t("Gửi lại email", "Resend email")}</button>}
      </div>
    </div>
  );
}
