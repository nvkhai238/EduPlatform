import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Printer } from "lucide-react";
import api from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Certificate } from "@/lib/types";
import BrandLogo from "@/components/BrandLogo";
import { EmptyState, Loading } from "@/components/common";

/** Public: anyone with the link or code can check that a certificate is real. */
export default function CertificatePage() {
  const { t } = useLanguage();
  const { code } = useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["certificate", code],
    queryFn: async () => (await api.get<Certificate & { studentName: string; teacherName: string | null }>(`/certificates/${encodeURIComponent(code!)}`)).data,
  });
  if (isLoading) return <Loading />;
  if (!data) return <EmptyState title={t("Không tìm thấy chứng chỉ với mã này.", "No certificate was found for this code.")} />;

  const copy = () =>
    navigator.clipboard.writeText(window.location.href).then(
      () => toast.success(t("Đã sao chép liên kết", "Link copied")),
      () => toast.error(t("Trình duyệt không cho sao chép. Hãy chép từ thanh địa chỉ.", "Copying was blocked. Please copy it from the address bar.")),
    );

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <article className="border-8 border-double border-accent-600 bg-card px-6 py-12 text-center sm:px-14">
        <div className="flex justify-center"><BrandLogo size="md" /></div>
        <p className="eyebrow mt-5">EduPlatform</p>
        <h1 className="mt-2">{t("Chứng chỉ hoàn thành", "Certificate of completion")}</h1>
        <div aria-hidden="true" className="ornament my-7" />
        <p className="text-ink-600">{t("Trao cho", "Awarded to")}</p>
        <p className="mt-2 break-words font-display text-4xl text-primary-700">{data.studentName}</p>
        <p className="mt-5 text-ink-600">{t("đã hoàn thành khóa học", "for completing the course")}</p>
        <p className="mt-2 break-words font-display text-2xl text-ink-900">{data.courseTitle}</p>
        <dl className="mt-9 grid gap-4 border-t border-paper-300 pt-5 text-sm sm:grid-cols-3">
          <div><dt className="eyebrow">{t("Ngày cấp", "Issued on")}</dt><dd>{formatDate(data.issuedAt)}</dd></div>
          <div><dt className="eyebrow">{t("Giảng viên", "Instructor")}</dt><dd>{data.teacherName || "EduPlatform"}</dd></div>
          <div><dt className="eyebrow">{t("Mã xác minh", "Verification code")}</dt><dd className="font-mono">{data.code}</dd></div>
        </dl>
        <p className="mt-6 hidden break-all text-xs text-ink-500 print:block">{window.location.href}</p>
      </article>
      <div className="flex flex-wrap justify-center gap-2 print:hidden">
        <button type="button" className="btn-primary" onClick={() => window.print()}><Printer className="h-4 w-4" /> {t("In hoặc lưu PDF", "Print or save as PDF")}</button>
        <button type="button" className="btn-secondary" onClick={copy}><Copy className="h-4 w-4" /> {t("Sao chép liên kết", "Copy link")}</button>
      </div>
    </div>
  );
}
