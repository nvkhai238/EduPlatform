import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckCircle2, Circle, Lock } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { CourseDetail, Lesson } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, ProgressBar, Prose } from "@/components/common";
import TutorWidget from "@/components/ai/TutorWidget";
import AssignmentPlayer from "./AssignmentPlayer";
import LessonTools from "./LessonTools";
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
  if (link.isLoading) return <div className="aspect-video w-full rounded bg-paper-200" />;
  if (!link.data) return <ErrorBox message={apiError(link.error, t("Video hiện chưa khả dụng.", "Video is currently unavailable."))} />;

  const url = link.data;
  const yt = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([\w-]{11})/);
  if (yt) {
    return <iframe className="aspect-video w-full rounded" src={`https://www.youtube.com/embed/${yt[1]}`} title={title} allowFullScreen />;
  }
  const positionKey = `video-position-${lessonId}`;
  return (
    <video
      className="aspect-video w-full rounded bg-ink-950"
      src={url.startsWith("/api") ? `${API_URL}${url}` : url}
      controls
      preload="metadata"
      aria-label={title}
      // Resumes where this browser stopped.
      onLoadedMetadata={(e) => {
        e.currentTarget.currentTime = Number(localStorage.getItem(positionKey)) || 0;
      }}
      onTimeUpdate={(e) => e.currentTarget.currentTime > 5 && localStorage.setItem(positionKey, String(Math.floor(e.currentTarget.currentTime)))}
      onEnded={() => localStorage.removeItem(positionKey)}
    />
  );
}

export default function LessonPage() {
  const { t } = useLanguage();
  const { courseId, lessonId } = useParams();
  const [contentsOpen, setContentsOpen] = useState(false);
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
      if (completed && res.data.progress >= 100) toast.success(t("Bạn đã hoàn thành khóa học. Chứng chỉ đã có trong trang Hồ sơ.", "You completed the course. Your certificate is on your profile page."));
      else if (completed && next) navigate(`/learn/${courseId}/${next.id}`);
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  if (course.isLoading) return <Loading label={t("Đang tải bài học...", "Loading lesson...")} />;
  if (course.error || !course.data) return <ErrorBox message={apiError(course.error, t("Không tìm thấy khóa học.", "Course not found."))} />;
  if (!lessons.length) return <EmptyState title={t("Khóa học chưa có bài học.", "This course has no lessons yet.")}><Link to={`/courses/${courseId}`}>{t("Đến trang khóa học", "Go to course")}</Link></EmptyState>;
  if (!lessonId) return <Loading />;
  if (!lesson) return <ErrorBox message={t("Không tìm thấy bài học trong khóa học này.", "Lesson not found in this course.")} />;

  const isDone = done.has(lesson.id);

  return (
    <div className="grid gap-4 pb-16 lg:grid-cols-12 lg:items-start lg:gap-6">
      <aside className="card bg-paper-100 lg:sticky lg:top-24 lg:col-span-3 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
        <button type="button" aria-controls="lesson-contents" aria-expanded={contentsOpen} onClick={() => setContentsOpen(!contentsOpen)} className="flex w-full items-center justify-between text-left font-display text-xl lg:hidden">
          {t("Mục lục", "Contents")} <span aria-hidden="true">{contentsOpen ? "−" : "+"}</span>
        </button>
        <h2 className="hidden border-b border-paper-300 pb-3 font-display text-xl lg:block">{t("Mục lục", "Contents")}</h2>
        <div id="lesson-contents" className={`${contentsOpen ? "block" : "hidden"} mt-4 space-y-5 lg:block`}>
          {enrolled && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm tabular-nums">
                <span className="font-semibold text-ink-700">{t("Tiến độ", "Progress")}</span>
                <span className="text-ink-500">{Math.round(progress.data?.progress || 0)}%</span>
              </div>
              <ProgressBar value={progress.data?.progress || 0} label={t("Tiến độ khóa học", "Course progress")} />
            </div>
          )}
          {course.data.sections.map((section) => (
            <div key={section.id}>
              <h2 className="eyebrow mb-2">{section.title}</h2>
              <ul className="space-y-1">
                {section.lessons.map((l) => {
                  const active = l.id === lessonId;
                  const Icon = l.locked ? Lock : done.has(l.id) ? CheckCircle2 : Circle;
                  return (
                    <li key={l.id}>
                      <Link
                        to={`/learn/${courseId}/${l.id}`}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-2 rounded px-2 py-2 text-sm ${active ? "border-l-2 border-accent-500 bg-primary-100 font-semibold text-primary-700" : "text-ink-600 hover:bg-paper-50"}`}
                      >
                        <Icon className={`h-4 w-4 shrink-0 ${done.has(l.id) ? "text-olive-700" : "text-ink-500"}`} />
                        <span className="break-words">{l.title}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </aside>
      <article className="mx-auto w-full min-w-0 max-w-[68ch] space-y-5 lg:col-span-9">
        <Link to={`/courses/${courseId}`} className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:text-primary-800">
          <ArrowLeft className="h-4 w-4" />
          {course.data.title}
        </Link>

        <div className="space-y-6">
          <header className="border-b-4 border-double border-paper-300 pb-5">
            <p className="eyebrow tabular-nums">
              {t("Bài", "Lesson")} {index + 1} / {lessons.length}
            </p>
            <h1 className="mt-2 break-words font-display text-3xl text-ink-900 sm:text-4xl">{lesson.title}</h1>
          </header>

          {lesson.locked ? (
            <div className="rounded border border-paper-300 bg-paper-50 p-8 text-center">
              <Lock className="mx-auto h-8 w-8 text-ink-500" />
              <p className="mt-3 font-semibold text-ink-900">{t("Đăng ký khóa học để mở bài học này", "Enroll in the course to unlock this lesson")}</p>
              <Link to={`/courses/${courseId}`} className="btn-primary mt-4">
                {t("Đến trang khóa học", "Go to course")}
              </Link>
            </div>
          ) : (
            <>
              {lesson.videoUrl && <div className="border border-paper-300 bg-card p-1"><VideoPlayer key={lesson.id} lessonId={lesson.id} title={lesson.title} /></div>}
              {lesson.content ? <Prose text={lesson.content} /> : lesson.description && <p className="text-ink-600">{lesson.description}</p>}
              {lesson.type === "QUIZ" && <QuizPlayer key={lesson.id} lessonId={lesson.id} courseId={courseId!} onPassed={() => queryClient.invalidateQueries({ queryKey: ["progress", courseId] })} />}
              {lesson.type === "ASSIGNMENT" && <AssignmentPlayer key={lesson.id} lessonId={lesson.id} courseId={courseId!} />}
            </>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-paper-300 pt-5">
            {/* Quizzes and assignments are completed by passing them. */}
            {enrolled && !lesson.locked && lesson.type !== "QUIZ" && lesson.type !== "ASSIGNMENT" && (
              <button type="button" className={isDone ? "btn-secondary gap-2" : "btn-primary gap-2"} onClick={() => toggle.mutate(!isDone)} disabled={toggle.isPending}>
                {isDone ? <CheckCircle2 className="h-4 w-4 text-olive-700" /> : <Circle className="h-4 w-4" />}
                {isDone ? t("Đã hoàn thành · Bỏ đánh dấu", "Completed · Mark incomplete") : t("Đánh dấu hoàn thành", "Mark as complete")}
              </button>
            )}
            {!lesson.locked && <TutorWidget courseId={courseId!} lessonId={lesson.id} lessonTitle={lesson.title} />}
            <div className="ml-auto flex gap-2">
              {prev && (
                <Link to={`/learn/${courseId}/${prev.id}`} className="btn-secondary gap-1" aria-label={`${t("Bài học trước", "Previous lesson")}: ${prev.title}`}>
                  <ArrowLeft className="h-4 w-4" />
                  <span className="hidden sm:inline">{t("Trước", "Previous")}</span>
                </Link>
              )}
              {next && (
                <Link to={`/learn/${courseId}/${next.id}`} className="btn-secondary gap-1" aria-label={`${t("Bài học tiếp theo", "Next lesson")}: ${next.title}`}>
                  <span className="hidden sm:inline">{t("Tiếp theo", "Next")}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
          {!lesson.locked && <LessonTools key={lesson.id} lessonId={lesson.id} canDraft={Boolean(lesson.content)} />}
        </div>
      </article>
    </div>
  );
}
