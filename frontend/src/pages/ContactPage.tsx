import { useState } from "react";
import type { FormEvent } from "react";
import api, { mailError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PageHeader } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

export default function ContactPage() {
  const { t } = useLanguage();
  const user = useAuth();
  const [form, setForm] = useState({ name: user?.name || "", email: user?.email || "", message: "" });
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      await api.post("/contact", form);
      setSent(true);
    } catch (err) {
      setError(mailError(err, t));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader eyebrow={t("Hỗ trợ", "Support")} title={t("Liên hệ hỗ trợ", "Contact support")} description={t("Gửi câu hỏi cho chúng tôi, câu trả lời sẽ được gửi về email của bạn.", "Send us your question and we will reply to your email.")} />
      {error && <p className="rounded border border-danger-700 bg-danger-100 px-4 py-3 text-sm text-danger-700" role="alert">{error}</p>}
      {sent ? (
        <p className="rounded bg-olive-100 px-4 py-3 text-olive-700" role="status">{t("Đã gửi. Cảm ơn bạn đã liên hệ.", "Message sent. Thank you for contacting us.")}</p>
      ) : (
        <form className="card space-y-4" onSubmit={handleSubmit}>
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-semibold text-ink-700">{t("Họ và tên", "Full name")}</label>
            <input id="name" autoComplete="name" maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" required />
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-ink-700">{t("Địa chỉ email", "Email address")}</label>
            <input id="email" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" required />
          </div>
          <div>
            <label htmlFor="message" className="mb-1.5 block text-sm font-semibold text-ink-700">{t("Nội dung", "Message")}</label>
            <textarea id="message" rows={7} maxLength={4000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input" required />
          </div>
          <button type="submit" className="btn-primary px-6 py-3" disabled={loading}>{loading ? t("Đang gửi...", "Sending...") : t("Gửi", "Send")}</button>
        </form>
      )}
    </div>
  );
}
