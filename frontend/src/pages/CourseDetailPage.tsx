import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, CheckCircle2, Lock, Pencil, PlayCircle, FileText } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { CourseDetail } from "@/lib/types";
import { ErrorBox, LevelBadge, Loading, ProgressBar } from "@/components/common";
import { formatPrice } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

export default function CourseDetailPage() {
  const { id } = useParams();
  const user = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguage();

  const { data: course, isLoading, error } = useQuery({
    queryKey: ["course", id, user?.id],
    queryFn: async () => (await api.get<CourseDetail>(`/courses/${id}`)).data,
  });

  const payments = useQuery({
    queryKey: ["payments-config"],
    queryFn: async () => (await api.get<{ enabled: boolean }>("/payments/config")).data,
    staleTime: Infinity,
  });

  // Free courses enroll at once; paid ones redirect to VNPay and come back to /payment/result.
  const enroll = useMutation({
    mutationFn: async () => (await api.post<{ enrolled: boolean; paymentUrl?: string }>("/payments/checkout", { courseId: id })).data,
    onSuccess: (data) => {
      if (data.paymentUrl) {
        window.location.assign(data.paymentUrl);
        return;
      }
      toast.success(t("Đăng ký thành công. Chúc bạn học tốt!", "Enrollment successful. Enjoy learning!"));
      queryClient.invalidateQueries({ queryKey: ["course", id] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      navigate(`/learn/${id}`);
    },
    onError: (err) => toast.error(apiError(err, t("Không thể đăng ký khóa học.", "Could not enroll in this course."))),
  });

  if (isLoading) return <Loading label={t("Đang tải khóa học...", "Loading course...")} />;
  if (error || !course) return <ErrorBox message={apiError(error, t("Không tìm thấy khóa học.", "Course not found."))} />;

  const lessons = course.sections.flatMap((s) => s.lessons);
  const minutes = lessons.reduce((sum, l) => sum + (l.duration || 0), 0);
  const { access } = course;

  const handleEnroll = () => {
    if (!user) {
      navigate("/login", { state: { from: { pathname: `/courses/${id}` } } });
      return;
    }
    enroll.mutate();
  };

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-stone-200 bg-white px-6 py-8 sm:px-8">
        <div className="flex flex-wrap items-center gap-2">
          <LevelBadge level={course.level} />
          {course.category && <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-zinc-600">{course.category.name}</span>}
          {!course.isPublished && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">{t("Bản nháp · Chỉ bạn nhìn thấy", "Draft · Only visible to you")}</span>}
        </div>
        <h1 className="mt-3 text-3xl font-extrabold text-zinc-900 sm:text-4xl">{course.title}</h1>
        <p className="mt-3 max-w-3xl text-sm text-zinc-600 sm:text-base">{course.description}</p>
      </section>

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <section className="card lg:col-span-2">
          <h2 className="text-2xl font-bold text-zinc-900">{t("Giáo trình khóa học", "Course curriculum")}</h2>
          <p className="mt-1 text-sm text-zinc-500">
            {course.sections.length} {t("chương", "sections")} · {lessons.length} {t("bài học", "lessons")} · {Math.round((minutes / 60) * 10) / 10} {t("giờ", "hours")}
          </p>
          <div className="mt-5 space-y-4">
            {course.sections.map((section, si) => (
              <div key={section.id} className="overflow-hidden rounded-xl border border-stone-200">
                <h3 className="bg-stone-50 px-4 py-3 text-sm font-bold text-zinc-800">
                  {si + 1}. {section.title}
                </h3>
                <ul className="divide-y divide-stone-100">
                  {section.lessons.map((lesson) => {
                    const Icon = lesson.locked ? Lock : lesson.type === "VIDEO" ? PlayCircle : FileText;
                    const row = (
                      <>
                        <Icon className={`h-4 w-4 shrink-0 ${lesson.locked ? "text-zinc-400" : "text-teal-600"}`} />
                        <span className="min-w-0 flex-1 truncate">{lesson.title}</span>
                        {lesson.isFree && !access.enrolled && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{t("Học thử", "Preview")}</span>}
                        {lesson.duration ? <span className="text-xs text-zinc-400">{lesson.duration} {t("phút", "min")}</span> : null}
                      </>
                    );
                    return (
                      <li key={lesson.id}>
                        {lesson.locked ? (
                          <div className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-500">{row}</div>
                        ) : (
                          <Link to={`/learn/${course.id}/${lesson.id}`} className="flex items-center gap-3 px-4 py-3 text-sm text-zinc-700 hover:bg-teal-50">
                            {row}
                          </Link>
                        )}
                      </li>
                    );
                  })}
                  {!section.lessons.length && <li className="px-4 py-3 text-sm text-zinc-400">{t("Chưa có bài học", "No lessons yet")}</li>}
                </ul>
              </div>
            ))}
            {!course.sections.length && <p className="text-sm text-zinc-500">{t("Giảng viên chưa thêm nội dung.", "The instructor has not added any content yet.")}</p>}
          </div>
        </section>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="card space-y-4">
            <p className="text-3xl font-extrabold text-zinc-900">{formatPrice(course.price)}</p>
            <div className="space-y-1 text-sm text-zinc-600">
              <p>
                {t("Giảng viên:", "Instructor:")} <span className="font-semibold text-zinc-800">{course.teacher.name}</span>
              </p>
              <p>
                {t("Học viên:", "Students:")} <span className="font-semibold text-zinc-800">{course._count.enrollments}</span>
              </p>
            </div>

            {access.enrolled ? (
              <>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold text-zinc-700">{t("Tiến độ của bạn", "Your progress")}</span>
                    <span className="text-zinc-500">{Math.round(access.progress)}%</span>
                  </div>
                  <ProgressBar value={access.progress} label={t("Tiến độ khóa học", "Course progress")} />
                </div>
                <Link to={`/learn/${course.id}`} className="btn-primary w-full gap-2">
                  {access.progress >= 100 ? <CheckCircle2 className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}
                  {access.progress >= 100 ? t("Ôn tập khóa học", "Review course") : access.progress > 0 ? t("Học tiếp", "Continue learning") : t("Bắt đầu học", "Start learning")}
                </Link>
              </>
            ) : access.canManage ? null : course.price > 0 && payments.data && !payments.data.enabled && access.status !== "DROPPED" ? (
              <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{t("Thanh toán trực tuyến hiện chưa khả dụng. Vui lòng thử lại sau.", "Online payments are currently unavailable. Please try again later.")}</p>
            ) : (
              <button type="button" className="btn-primary w-full" onClick={handleEnroll} disabled={enroll.isPending || !course.isPublished}>
                {enroll.isPending ? t("Vui lòng chờ...", "Please wait...") : course.price > 0 && access.status !== "DROPPED" ? `${t("Thanh toán qua VNPay", "Pay with VNPay")} · ${formatPrice(course.price)}` : t("Đăng ký khóa học", "Enroll in course")}
              </button>
            )}

            {access.canManage && (
              <Link to={`/studio/courses/${course.id}`} className="btn-secondary w-full gap-2">
                <Pencil className="h-4 w-4" />
                {t("Chỉnh sửa trong Studio", "Edit in Studio")}
              </Link>
            )}
            {user && (
              <Link to={`/ai-assistant?courseId=${course.id}`} className="btn-secondary w-full gap-2">
                <Bot className="h-4 w-4" />
                {t("Hỏi Gia sư AI về khóa học", "Ask the AI Tutor about this course")}
              </Link>
            )}
          </div>
          {course.teacher.bio && (
            <div className="card">
              <h3 className="font-bold text-zinc-900">{t("Về giảng viên", "About the instructor")}</h3>
              <p className="mt-2 text-sm text-zinc-600">{course.teacher.bio}</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
