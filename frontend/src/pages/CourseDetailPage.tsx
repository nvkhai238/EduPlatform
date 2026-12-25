import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, CheckCircle2, Lock, Pencil, PencilLine, PlayCircle, FileText } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { CourseDetail } from "@/lib/types";
import { EmptyState, ErrorBox, LevelBadge, Loading, ProgressBar } from "@/components/common";
import { formatPrice } from "@/lib/format";
import Announcements from "@/components/course/Announcements";
import Reviews from "@/components/course/Reviews";
import SaveButton from "@/components/course/SaveButton";
import { useLanguage } from "@/lib/i18n";

function roman(number: number) {
  const values: [number, string][] = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let label = "";
  for (const [value, numeral] of values) {
    const count = Math.floor(number / value);
    label += numeral.repeat(count);
    number %= value;
  }
  return label;
}

export default function CourseDetailPage() {
  const { id } = useParams();
  const user = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { t } = useLanguage();

  const {
    data: course,
    isLoading,
    error,
  } = useQuery({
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
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)] lg:gap-x-9">
      <header className="border-y-4 border-double border-paper-300 px-2 py-7 text-center sm:px-6 sm:py-10 lg:col-start-1">
        <p className="eyebrow">{course.category?.name || t("Tổng hợp", "General")}</p>
        <h1 className="mx-auto mt-3 max-w-[24ch] break-words font-display text-4xl leading-tight sm:text-5xl">{course.title}</h1>
        <p className="mt-3 text-lg italic text-ink-700">
          {t("Giảng viên", "By")} {course.teacher.name}
        </p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm tabular-nums text-ink-500">
          <LevelBadge level={course.level} />
          <span>
            {course.sections.length} {t("chương", "sections")} · {lessons.length} {t("bài học", "lessons")} · {Math.round(minutes / 6) / 10} {t("giờ", "hours")}
          </span>
          {!course.isPublished && (
            <span className="rounded-full bg-accent-100 px-3 py-1 text-xs text-accent-700">
              {t("Bản nháp · Chỉ bạn nhìn thấy", "Draft · Only visible to you")}
            </span>
          )}
        </div>
        {course.description && <p className="mx-auto mt-5 max-w-prose text-ink-600">{course.description}</p>}
      </header>
      <section className="order-3 min-w-0 lg:col-start-1 lg:row-start-2">
        {access.enrolled && (
          <div className="mb-10 empty:hidden">
            <Announcements courseId={course.id} />
          </div>
        )}
        <h2 className="font-display text-3xl">{t("Giáo trình khóa học", "Course curriculum")}</h2>
        <div className="mt-5 space-y-4">
          {course.sections.map((section, si) => (
            <div key={section.id} className="border-t border-paper-300">
              <h3 className="flex items-baseline gap-4 bg-paper-100 px-4 py-3 font-display text-xl">
                <span className="text-accent-700">{roman(si + 1)}.</span>
                {section.title}
              </h3>
              <ul className="py-1">
                {section.lessons.map((lesson) => {
                  const Icon = lesson.locked ? Lock : lesson.type === "VIDEO" ? PlayCircle : lesson.type === "ASSIGNMENT" ? PencilLine : FileText;
                  const row = (
                    <>
                      <Icon className={`h-4 w-4 shrink-0 ${lesson.locked ? "text-ink-500" : "text-primary-700"}`} />
                      <span className="min-w-0 break-words">{lesson.title}</span>
                      <span aria-hidden="true" className="min-w-2 flex-1 self-end border-b border-dotted border-ink-400 mb-1" />
                      {lesson.isFree && !access.enrolled && <span className="eyebrow shrink-0">{t("Học thử", "Preview")}</span>}
                      {lesson.duration ? (
                        <span className="shrink-0 text-xs tabular-nums text-ink-500">
                          {lesson.duration} {t("phút", "min")}
                        </span>
                      ) : null}
                    </>
                  );
                  return (
                    <li key={lesson.id}>
                      {lesson.locked ? (
                        <div className="flex items-center gap-3 px-4 py-3 text-sm text-ink-500">{row}</div>
                      ) : (
                        <Link to={`/learn/${course.id}/${lesson.id}`} className="flex items-center gap-3 px-4 py-3 text-sm text-ink-700 hover:bg-paper-100">
                          {row}
                        </Link>
                      )}
                    </li>
                  );
                })}
                {!section.lessons.length && <li className="px-4 py-3 text-sm text-ink-500">{t("Chưa có bài học", "No lessons yet")}</li>}
              </ul>
            </div>
          ))}
          {!course.sections.length && (
            <EmptyState title={t("Giảng viên chưa thêm nội dung.", "The instructor has not added any content yet.")}>
              <Link to={access.canManage ? `/studio/courses/${course.id}` : "/courses"}>{access.canManage ? t("Chỉnh sửa khóa học", "Edit course") : t("Khám phá khóa học", "Explore courses")}</Link>
            </EmptyState>
          )}
        </div>
        <Reviews courseId={course.id} canReview={access.enrolled && user?.id !== course.teacherId} />
      </section>

      <aside className="order-2 space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
        <div className="card space-y-4 !border-t-[3px] !border-t-accent-500">
          <p className="eyebrow">{t("Học phí", "Course fee")}</p>
          <p className="font-display text-4xl tabular-nums text-ink-900">{formatPrice(course.price)}</p>
          <div className="space-y-1 text-sm text-ink-600">
            <p>
              {t("Giảng viên:", "Instructor:")} <span className="font-semibold text-ink-900">{course.teacher.name}</span>
            </p>
            <p>
              {t("Học viên:", "Students:")} <span className="font-semibold text-ink-900">{course._count.enrollments}</span>
            </p>
          </div>

          {access.enrolled ? (
            <>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold text-ink-700">{t("Tiến độ của bạn", "Your progress")}</span>
                  <span className="text-ink-500">{Math.round(access.progress)}%</span>
                </div>
                <ProgressBar value={access.progress} label={t("Tiến độ khóa học", "Course progress")} />
              </div>
              <Link to={`/learn/${course.id}`} className="btn-primary w-full gap-2">
                {access.progress >= 100 ? <CheckCircle2 className="h-4 w-4" /> : <PlayCircle className="h-4 w-4" />}
                {access.progress >= 100
                  ? t("Ôn tập khóa học", "Review course")
                  : access.progress > 0
                    ? t("Học tiếp", "Continue learning")
                    : t("Bắt đầu học", "Start learning")}
              </Link>
            </>
          ) : access.canManage ? null : course.price > 0 && payments.data && !payments.data.enabled && access.status !== "DROPPED" ? (
            <p className="rounded bg-accent-100 p-3 text-sm text-accent-700">
              {t("Thanh toán trực tuyến hiện chưa khả dụng. Vui lòng thử lại sau.", "Online payments are currently unavailable. Please try again later.")}
            </p>
          ) : (
            <button type="button" className="btn-primary w-full" onClick={handleEnroll} disabled={enroll.isPending || !course.isPublished}>
              {enroll.isPending
                ? t("Vui lòng chờ...", "Please wait...")
                : course.price > 0 && access.status !== "DROPPED"
                  ? `${t("Thanh toán qua VNPay", "Pay with VNPay")} · ${formatPrice(course.price)}`
                  : t("Đăng ký khóa học", "Enroll in course")}
            </button>
          )}

          {access.canManage && (
            <Link to={`/studio/courses/${course.id}`} className="btn-secondary w-full gap-2">
              <Pencil className="h-4 w-4" />
              {t("Chỉnh sửa trong Studio", "Edit in Studio")}
            </Link>
          )}
          <SaveButton courseId={course.id} title={course.title} className="btn-secondary w-full" />
          {user && (
            <Link to={`/ai-assistant?courseId=${course.id}`} className="btn-secondary w-full gap-2">
              <Bot className="h-4 w-4" />
              {t("Hỏi Gia sư AI về khóa học", "Ask the AI Tutor about this course")}
            </Link>
          )}
        </div>
        {course.teacher.bio && (
          <div className="card">
            <h3 className="font-bold text-ink-900">{t("Về giảng viên", "About the instructor")}</h3>
            <p className="mt-2 text-sm text-ink-600">{course.teacher.bio}</p>
          </div>
        )}
      </aside>
    </div>
  );
}
