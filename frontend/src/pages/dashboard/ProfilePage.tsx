import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Award, Mail } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Certificate, Dashboard } from "@/lib/types";
import AccountForms from "./AccountForms";
import { EmptyState, ErrorBox, Loading, PageHeader } from "@/components/common";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

export default function ProfilePage() {
  const { t } = useLanguage();
  const user = useAuth();
  const { data, isLoading, error } = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get<Dashboard>("/dashboard")).data });

  const certificates = useQuery({ queryKey: ["certificates"], queryFn: async () => (await api.get<Certificate[]>("/certificates")).data });

  if (isLoading || certificates.isLoading) return <Loading label={t("Đang tải hồ sơ...", "Loading profile...")} />;
  if (!data || !certificates.data) return <ErrorBox message={apiError(error || certificates.error, t("Không thể tải hồ sơ.", "Could not load profile."))} />;

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("Tài khoản", "Account")} title={t("Hồ sơ & chứng chỉ", "Profile & certificates")} description={t("Thông tin tài khoản và các khóa học bạn đã hoàn thành.", "Your account details and the courses you have completed.")} />
      <div className="grid items-start gap-4 lg:grid-cols-12 lg:gap-6">
        <section className="card border-t-2 border-t-accent-500 lg:col-span-4">
          <h2 className="font-display text-2xl">{user?.name || t("Người học", "Learner")}</h2>
          <p className="mt-1 flex items-center gap-2 break-all text-sm text-ink-600">
            <Mail aria-hidden="true" className="shrink-0" />{user?.email}
          </p>
          <dl className="mt-5 divide-y divide-paper-300 border-y border-paper-300">
            <div className="flex flex-wrap items-baseline justify-between gap-3 py-3">
              <dt className="eyebrow">{t("Vai trò", "Role")}</dt>
              <dd>{user?.role === "ADMIN" ? t("Quản trị viên", "Administrator") : user?.role === "TEACHER" ? t("Giảng viên", "Instructor") : t("Học viên", "Student")}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-3 py-3">
              <dt className="eyebrow">{t("Khóa học đã đăng ký", "Enrolled courses")}</dt>
              <dd className="tabular-nums">{data.learning.enrolled}</dd>
            </div>
          </dl>
          <p className="eyebrow mt-5">{t("Chuỗi học tập", "Learning streak")}</p>
          <p className="mt-1 font-display text-4xl tabular-nums text-primary-700">
            {data.learning.streakDays} <span className="font-serif text-base text-ink-600">{t("ngày", "days")}</span>
          </p>
          <p className="mt-2 text-sm text-ink-600">{t("Duy trì nhịp học đều đặn mỗi tuần.", "Keep up a steady learning routine each week.")}</p>
        </section>
        <section className="min-w-0 lg:col-span-8">
          <header className="border-b-4 border-double border-paper-300 pb-4">
            <h2 className="font-display text-2xl">{t("Chứng chỉ", "Certificates")} <span className="ml-1 text-accent-700 tabular-nums">({certificates.data.length})</span></h2>
            <p className="mt-1 text-ink-600">{t("Mỗi chứng chỉ có một liên kết công khai để người khác xác minh.", "Each certificate has a public link that others can verify.")}</p>
          </header>
          {certificates.data.length ? (
            <ul className="divide-y divide-paper-300">
              {certificates.data.map((c) => (
                <li key={c.code} className="flex flex-wrap items-center gap-3 py-4">
                  <Award className="shrink-0 text-accent-700" />
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-display text-xl">{c.courseTitle}</p>
                    <p className="text-sm text-ink-500">{formatDate(c.issuedAt)}</p>
                  </div>
                  <Link to={`/certificates/${c.code}`} className="btn-secondary">{t("Xem chứng chỉ", "View certificate")}</Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={t("Hoàn thành một khóa học để nhận chứng chỉ đầu tiên.", "Complete a course to earn your first certificate.")}>
              <Link to="/dashboard" className="btn-secondary">{t("Không gian học tập", "Learning space")}</Link>
            </EmptyState>
          )}
        </section>
      </div>
      <AccountForms />
    </div>
  );
}
