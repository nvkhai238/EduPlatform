import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import api, { aiError, apiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Dashboard, PracticeOverview, PracticeResult, PracticeSet } from "@/lib/types";
import { ErrorBox, Loading, PageHeader, ProgressBar, inputClass, labelClass } from "@/components/common";
import QuizQuestions from "@/components/QuizQuestions";

/** One set of questions; mount with key={set.id} so answers never carry over. */
function PracticeRun({ set, onNew, onClose, creating }: { set: PracticeSet; onNew: () => void; onClose: () => void; creating: boolean }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const submit = useMutation({
    mutationFn: async () => (await api.post<PracticeResult>(`/practice/${set.id}/submit`, { answers: set.questions.map((_, i) => answers[i]) })).data,
    onSuccess: () => {
      for (const key of ["practice", "dashboard"]) queryClient.invalidateQueries({ queryKey: [key] });
    },
    onError: (err) => toast.error(apiError(err, t("Chưa nộp được bài. Vui lòng thử lại.", "Could not submit. Please try again."))),
  });
  const result = submit.data;
  return (
    <form
      className="mx-auto max-w-[68ch] space-y-7"
      onSubmit={(e) => {
        e.preventDefault();
        submit.mutate();
      }}
    >
      {result && (
        <div role="status" className="border-4 border-double border-accent-600 bg-card px-4 py-6 text-center">
          <p className="eyebrow">{t("Kết quả luyện tập", "Practice score")}</p>
          <p className="mt-1 font-display text-5xl tabular-nums text-primary-700">{result.score}%</p>
          <p className="mt-2 text-ink-600">{result.score === 100 ? t("Bạn đã nắm chắc phần này.", "You have this one down.") : t("Câu sai sẽ được đưa vào bộ luyện tập sau.", "Questions you missed will come back in the next set.")}</p>
        </div>
      )}
      <QuizQuestions
        questions={set.questions}
        answers={answers}
        onAnswer={(question, option) => setAnswers((a) => ({ ...a, [question]: option }))}
        results={result?.results.map((r, i) => ({
          ...r,
          note: (
            <>
              {!r.correct && <p>{t("Đáp án đúng:", "Correct answer:")} <strong>{set.questions[i].options[r.correctIndex]}</strong></p>}
              {r.lesson && <p><Link to={`/learn/${r.lesson.courseId}/${r.lesson.id}`} className="font-semibold text-primary-700 hover:underline">{t("Xem lại bài:", "Review lesson:")} {r.lesson.title}</Link></p>}
            </>
          ),
        }))}
      />
      <div className="flex flex-wrap gap-2">
        {result ? (
          <>
            <button type="button" className="btn-primary" disabled={creating} onClick={onNew}>{creating ? t("AI đang soạn câu hỏi...", "Writing questions...") : t("Luyện bộ mới", "New set")}</button>
            <button type="button" className="btn-secondary" onClick={onClose}>{t("Xem điểm yếu", "See weak spots")}</button>
          </>
        ) : (
          <button type="submit" className="btn-primary" disabled={submit.isPending || Object.keys(answers).length < set.questions.length}>{submit.isPending ? t("Đang chấm...", "Grading...") : t("Nộp bài", "Submit")}</button>
        )}
      </div>
    </form>
  );
}

export default function PracticePage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [set, setSet] = useState<PracticeSet | null>(null);
  const [courseId, setCourseId] = useState("");
  const overview = useQuery({ queryKey: ["practice"], queryFn: async () => (await api.get<PracticeOverview>("/practice")).data });
  const dashboard = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get<Dashboard>("/dashboard")).data });
  const create = useMutation({
    mutationFn: async (course?: string) => (await api.post<PracticeSet>("/practice", { courseId: course || undefined })).data,
    onSuccess: (data) => {
      setSet(data);
      window.scrollTo({ top: 0 });
      for (const key of ["practice", "ai-usage"]) queryClient.invalidateQueries({ queryKey: [key] });
    },
    onError: (err) => {
      const status = (err as { response?: { status?: number } }).response?.status;
      toast.error(status === 422 ? t("Chưa đủ nội dung để soạn câu hỏi. Hãy làm một bài kiểm tra hoặc chọn khóa học khác.", "There is not enough content for questions yet. Take a quiz or pick another course.") : aiError(err, t));
    },
  });

  if (overview.isLoading) return <Loading />;
  if (overview.error || !overview.data) return <ErrorBox message={apiError(overview.error, t("Không tải được phần luyện tập.", "Could not load practice."))} />;
  const { topics, sets, open } = overview.data;
  const courses = dashboard.data?.learning.courses || [];

  return (
    <div className="space-y-8">
      <PageHeader eyebrow={t("Luyện tập cùng AI", "Practice with AI")} title={t("Luyện chỗ hay sai", "Practice your weak spots")} description={t("AI đọc lại những câu bạn từng trả lời sai rồi soạn câu hỏi mới về đúng ý đó, bám sát nội dung bài học.", "AI looks at the questions you got wrong and writes new ones on the same ideas, grounded in your lessons.")} />
      {set ? (
        <PracticeRun key={set.id} set={set} creating={create.isPending} onNew={() => create.mutate(undefined)} onClose={() => setSet(null)} />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <section className="card space-y-4 lg:col-span-7">
            <h2>{t("Điểm yếu của bạn", "Your weak spots")}</h2>
            {topics.length ? (
              <>
                <ul className="divide-y divide-paper-300 border-y border-paper-300">
                  {topics.map(({ lesson, answered, wrong }) => (
                    <li key={lesson.id} className="space-y-2 py-3">
                      <div className="flex items-baseline justify-between gap-3">
                        <Link to={`/learn/${lesson.courseId}/${lesson.id}`} className="min-w-0 break-words font-semibold text-primary-700 hover:underline">{lesson.title}</Link>
                        <span className="shrink-0 text-sm tabular-nums text-ink-600">{t(`Sai ${wrong}/${answered} câu`, `${wrong} of ${answered} wrong`)}</span>
                      </div>
                      <ProgressBar value={(wrong / answered) * 100} label={t(`Tỉ lệ sai: ${lesson.title}`, `Share of wrong answers: ${lesson.title}`)} />
                      <p className="text-xs text-ink-500">{lesson.courseTitle}</p>
                    </li>
                  ))}
                </ul>
                <button type="button" className="btn-primary" disabled={create.isPending} onClick={() => create.mutate(undefined)}>
                  <Sparkles className="h-4 w-4" />
                  {create.isPending ? t("AI đang soạn câu hỏi...", "Writing questions...") : t("Soạn 5 câu từ lỗi sai", "Write 5 questions from my mistakes")}
                </button>
              </>
            ) : (
              <p className="text-ink-600">{t("Chưa có câu sai nào. Làm bài kiểm tra trong khóa học để AI biết bạn cần luyện phần nào, hoặc chọn một khóa học để luyện ngay.", "No mistakes yet. Take a quiz so the AI knows what to work on, or pick a course to practice now.")}</p>
            )}
          </section>
          <div className="space-y-6 lg:col-span-5">
            {open && (
              <section className="card space-y-3 border-l-[3px] border-l-accent-500">
                <h2>{t("Bộ câu hỏi đang dở", "Unfinished set")}</h2>
                <button type="button" className="btn-secondary" onClick={() => setSet(open)}>{t("Làm tiếp", "Continue")}</button>
              </section>
            )}
            <section className="card space-y-3">
              <h2>{t("Luyện theo khóa học", "Practice a course")}</h2>
              {courses.length ? (
                <form
                  className="space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    create.mutate(courseId);
                  }}
                >
                  <div>
                    <label htmlFor="practice-course" className={labelClass}>{t("Khóa học", "Course")}</label>
                    <select id="practice-course" required value={courseId} onChange={(e) => setCourseId(e.target.value)} className={inputClass}>
                      <option value="">{t("Chọn khóa học", "Choose a course")}</option>
                      {courses.map((c) => <option key={c.courseId} value={c.courseId}>{c.title}</option>)}
                    </select>
                  </div>
                  <button type="submit" className="btn-secondary" disabled={create.isPending || !courseId}>{t("Soạn 5 câu", "Write 5 questions")}</button>
                </form>
              ) : (
                <p className="text-ink-600">{t("Bạn chưa đăng ký khóa học nào.", "You are not enrolled in any courses yet.")} <Link to="/courses" className="font-semibold text-primary-700 hover:underline">{t("Chọn khóa học", "Browse courses")}</Link></p>
              )}
            </section>
            {sets.length > 0 && (
              <section className="card">
                <h2>{t("Các lần luyện gần đây", "Recent practice")}</h2>
                <ul className="mt-3 divide-y divide-paper-300 border-t border-paper-300">
                  {sets.map((s) => <li key={s.id} className="flex justify-between py-2 text-sm tabular-nums"><span>{formatDate(s.createdAt)}</span><strong className={s.score >= 70 ? "text-olive-700" : "text-danger-700"}>{s.score}%</strong></li>)}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
