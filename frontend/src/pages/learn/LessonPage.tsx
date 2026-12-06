import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Lock } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { CourseDetail, Lesson } from "@/lib/types";
import { ErrorBox, Loading, ProgressBar, Prose } from "@/components/common";
import TutorWidget from "@/components/ai/TutorWidget";
import QuizPlayer from "./QuizPlayer";
import { useLanguage } from "@/lib/i18n";

const API_URL = import.meta.env.VITE_API_URL || "";

/**
 * YouTube links become embeds; uploaded files play from a signed, expiring link the API issues
 * only to viewers who may watch the lesson.
 */
function VideoPlayer({ lessonId, title }: { lessonId: string; title: string }) {
  const { t } = useLanguage();
  const link = useQuery({
    queryKey: ["video-url", lessonId],
    queryFn: async () => (await api.get<{ url: string }>(`/lessons/${lessonId}/video-url`)).data.url,
    // The signed link lives 4 hours; refetching would restart playback.
    staleTime: Infinity,
  });
  if (link.isLoading) return <div className="aspect-video w-full animate-pulse rounded-xl bg-stone-200" />;
  if (!link.data) return <ErrorBox message={apiError(link.error, t("Video hiện chưa khả dụng.", "Video is currently unavailable."))} />;

  const url = link.data;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (yt) {
    return <iframe className="aspect-video w-full rounded-xl" src={`https://www.youtube.com/embed/${yt[1]}`} title={title} allowFullScreen />;
  }
  return <video className="aspect-video w-full rounded-xl bg-black" src={url.startsWith("/api") ? `${API_URL}${url}` : url} controls preload="metadata" aria-label={title} />;
}

export default function LessonPage() {
  const { t } = useLanguage();
  const { courseId, lessonId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const course = useQuery({
    queryKey: ["course", courseId, "learn"],
    queryFn: async () => (await api.get<CourseDetail>(`/courses/${courseId}`)).data,
  });
  const enrolled = Boolean(course.data?.access.enrolled);
  const progress = useQuery({
    queryKey: ["progress", courseId],
    queryFn: async () => (await api.get<{ completedLessonIds: string[]; progress: number }>(`/courses/${courseId}/progress`)).data,
    enabled: enrolled,
  });

  const lessons: Lesson[] = course.data?.sections.flatMap((s) => s.lessons) || [];
  const done = new Set(progress.data?.completedLessonIds || []);
  const index = lessons.findIndex((l) => l.id === lessonId);
  const lesson = index >= 0 ? lessons[index] : undefined;
  const next = lessons.slice(index + 1).find((l) => !l.locked);
  const prev = [...lessons.slice(0, Math.max(index, 0))].reverse().find((l) => !l.locked);

  // Without a lesson in the URL, resume at the first unfinished lesson.
  useEffect(() => {
    if (lessonId || !lessons.length || (enrolled && !progress.data)) return;
    const target = lessons.find((l) => !l.locked && !done.has(l.id)) || lessons.find((l) => !l.locked);
    if (target) navigate(`/learn/${courseId}/${target.id}`, { replace: true });
  });

  const toggle = useMutation({
    mutationFn: (completed: boolean) => api.post(`/progress/lessons/${lessonId}`, { completed }),
    onSuccess: (res, completed) => {
      queryClient.invalidateQueries({ queryKey: ["progress", courseId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      if (completed && res.data.progress >= 100) toast.success(t("Bạn đã hoàn thành khóa học. Tuyệt vời!", "You completed the course. Great work!"));
      else if (completed && next) navigate(`/learn/${courseId}/${next.id}`);
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  if (course.isLoading) return <Loading label={t("Đang tải bài học...", "Loading lesson...")} />;
  if (course.error || !course.data) return <ErrorBox message={apiError(course.error, t("Không tìm thấy khóa học.", "Course not found."))} />;
  if (!lessons.length) return <ErrorBox message={t("Khóa học chưa có bài học.", "This course has no lessons yet.")} />;
  if (!lessonId) return <Loading />;
  if (!lesson) return <ErrorBox message={t("Không tìm thấy bài học trong khóa học này.", "Lesson not found in this course.")} />;

  const isDone = done.has(lesson.id);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
      <article className="min-w-0 space-y-5">
        <Link to={`/courses/${courseId}`} className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900">
          <ArrowLeft className="h-4 w-4" />
          {course.data.title}
        </Link>

        <div className="card space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
              {t("Bài", "Lesson")} {index + 1} / {lessons.length}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-zinc-900 sm:text-3xl">{lesson.title}</h1>
          </div>

          {lesson.locked ? (
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-8 text-center">
              <Lock className="mx-auto h-8 w-8 text-zinc-400" />
              <p className="mt-3 font-semibold text-zinc-800">{t("Đăng ký khóa học để mở bài học này", "Enroll in the course to unlock this lesson")}</p>
              <Link to={`/courses/${courseId}`} className="btn-primary mt-4">
                {t("Đến trang khóa học", "Go to course")}
              </Link>
            </div>
          ) : (
            <>
              {lesson.videoUrl && <VideoPlayer key={lesson.id} lessonId={lesson.id} title={lesson.title} />}
              {lesson.content ? <Prose text={lesson.content} /> : lesson.description && <p className="text-zinc-600">{lesson.description}</p>}
              {lesson.type === "QUIZ" && <QuizPlayer key={lesson.id} lessonId={lesson.id} courseId={courseId!} onPassed={() => queryClient.invalidateQueries({ queryKey: ["progress", courseId] })} />}
            </>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-stone-100 pt-5">
            {/* Quiz lessons are completed by passing the quiz. */}
            {enrolled && !lesson.locked && lesson.type !== "QUIZ" && (
              <button type="button" className={isDone ? "btn-secondary gap-2" : "btn-primary gap-2"} onClick={() => toggle.mutate(!isDone)} disabled={toggle.isPending}>
                {isDone ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Circle className="h-4 w-4" />}
                {isDone ? t("Đã hoàn thành · Bỏ đánh dấu", "Completed · Mark incomplete") : t("Đánh dấu hoàn thành", "Mark as complete")}
              </button>
            )}
            <div className="ml-auto flex gap-2">
              {prev && (
                <Link to={`/learn/${courseId}/${prev.id}`} className="btn-secondary gap-1" aria-label={t("Bài học trước", "Previous lesson")}>
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">{t("Trước", "Previous")}</span>
                </Link>
              )}
              {next && (
                <Link to={`/learn/${courseId}/${next.id}`} className="btn-secondary gap-1" aria-label={t("Bài học tiếp theo", "Next lesson")}>
                  <span className="hidden sm:inline">{t("Tiếp theo", "Next")}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </article>

      <aside className="card space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        {enrolled && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="font-semibold text-zinc-700">{t("Tiến độ", "Progress")}</span>
              <span className="text-zinc-500">{Math.round(progress.data?.progress || 0)}%</span>
            </div>
            <ProgressBar value={progress.data?.progress || 0} label={t("Tiến độ khóa học", "Course progress")} />
          </div>
        )}
        {course.data.sections.map((section) => (
          <div key={section.id}>
            <h2 className="mb-1 text-xs font-bold uppercase tracking-wide text-zinc-400">{section.title}</h2>
            <ul className="space-y-1">
              {section.lessons.map((l) => {
                const active = l.id === lessonId;
                const Icon = l.locked ? Lock : done.has(l.id) ? CheckCircle2 : Circle;
                return (
                  <li key={l.id}>
                    <Link
                      to={`/learn/${courseId}/${l.id}`}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-2 rounded-lg px-2 py-2 text-sm ${active ? "bg-teal-50 font-semibold text-teal-800" : "text-zinc-600 hover:bg-stone-50"}`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${done.has(l.id) ? "text-emerald-600" : "text-zinc-400"}`} />
                      <span className="truncate">{l.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </aside>

      {!lesson.locked && <TutorWidget courseId={courseId!} lessonId={lesson.id} lessonTitle={lesson.title} />}
    </div>
  );
}
