import { useQuery } from "@tanstack/react-query";
import { Award, Flame, Mail, UserRound } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Dashboard } from "@/lib/types";
import { ErrorBox, Loading, PageHeader } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

export default function ProfilePage() {
  const { t } = useLanguage();
  const user = useAuth();
  const { data, isLoading, error } = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get<Dashboard>("/dashboard")).data });

  if (isLoading) return <Loading label={t("Đang tải hồ sơ...", "Loading profile...")} />;
  if (!data || error) return <ErrorBox message={apiError(error, t("Không thể tải hồ sơ.", "Could not load profile."))} />;

  const completed = data.learning.courses.filter((course) => course.progress >= 100);

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("Tài khoản", "Account")} title={t("Hồ sơ & chứng nhận", "Profile & certificates")} description={t("Thông tin tài khoản và các khóa học bạn đã hoàn thành.", "Your account details and the courses you have completed.")} />
      <section className="grid gap-4 lg:grid-cols-[1fr_280px]">
        <div className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-4 border-b border-stone-200 pb-5">
            <span className="grid h-14 w-14 place-items-center rounded-full bg-[#E8F3F0] text-teal-800"><UserRound className="h-7 w-7" /></span>
            <div><h2 className="text-lg font-semibold text-zinc-900">{user?.name || t("Người học", "Learner")}</h2><p className="mt-1 flex items-center gap-1.5 text-sm text-zinc-500"><Mail className="h-3.5 w-3.5" />{user?.email}</p></div>
          </div>
          <div className="mt-5 grid gap-4 sm:grid-cols-2"><div><p className="text-xs font-medium text-zinc-500">{t("Vai trò", "Role")}</p><p className="mt-1 text-sm font-medium text-zinc-800">{user?.role === "ADMIN" ? t("Quản trị viên", "Administrator") : user?.role === "TEACHER" ? t("Giảng viên", "Instructor") : t("Học viên", "Student")}</p></div><div><p className="text-xs font-medium text-zinc-500">{t("Khóa học đã đăng ký", "Enrolled courses")}</p><p className="mt-1 text-sm font-medium text-zinc-800">{data.learning.enrolled}</p></div></div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-white p-5"><p className="text-sm font-medium text-zinc-500">{t("Chuỗi học tập", "Learning streak")}</p><p className="mt-3 flex items-center gap-2 text-3xl font-bold tabular-nums text-zinc-900"><Flame className="h-7 w-7 text-amber-600" />{data.learning.streakDays}<span className="text-sm font-medium text-zinc-500">{t("ngày", "days")}</span></p><p className="mt-2 text-xs text-zinc-500">{t("Duy trì nhịp học đều đặn mỗi tuần.", "Keep up a steady learning routine each week.")}</p></div>
      </section>
      <section className="rounded-xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4"><div><h2 className="text-lg font-semibold text-zinc-900">{t("Khóa học đã hoàn thành", "Completed courses")}</h2><p className="mt-1 text-sm text-zinc-500">{t("Thành tích được tổng hợp từ tiến độ học tập của bạn.", "Achievements are based on your learning progress.")}</p></div><span className="rounded-full bg-[#E8F3F0] px-3 py-1 text-xs font-semibold text-teal-900">{completed.length}</span></div>
        {completed.length ? <ul className="mt-5 divide-y divide-stone-100">{completed.map((course) => <li key={course.courseId} className="flex items-center gap-3 py-4"><span className="grid h-9 w-9 place-items-center rounded-lg bg-[#E8F3F0] text-teal-800"><Award className="h-5 w-5" /></span><p className="text-sm font-medium text-zinc-800">{course.title}</p><span className="ml-auto text-xs font-medium text-emerald-700">{t("Đã hoàn thành", "Completed")}</span></li>)}</ul> : <p className="mt-5 rounded-lg bg-stone-50 p-4 text-sm text-zinc-600">{t("Hoàn thành một khóa học để xem thành tích của bạn tại đây.", "Complete a course to see your achievements here.")}</p>}
      </section>
    </div>
  );
}
