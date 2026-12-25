import { FormEvent, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RotateCcw } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Quiz, QuizResult } from "@/lib/types";
import { Link } from "react-router-dom";
import { EmptyState, ErrorBox, Loading } from "@/components/common";
import QuizQuestions from "@/components/QuizQuestions";
import { useLanguage } from "@/lib/i18n";

/** Multiple-choice quiz graded on the server; passing (70%) completes the lesson. */
export default function QuizPlayer({ lessonId, courseId, onPassed }: { lessonId: string; courseId: string; onPassed: () => void }) {
  const queryClient = useQueryClient();
  const { t } = useLanguage();
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<QuizResult | null>(null);

  const quiz = useQuery({
    queryKey: ["quiz", lessonId],
    queryFn: async () => (await api.get<Quiz>(`/lessons/${lessonId}/quiz`)).data,
  });

  const submit = useMutation({
    mutationFn: async (list: number[]) => (await api.post<QuizResult>(`/lessons/${lessonId}/quiz/attempts`, { answers: list })).data,
    onSuccess: (data) => {
      setResult(data);
      if (data.passed) {
        queryClient.invalidateQueries({ queryKey: ["progress", courseId] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
        onPassed();
      }
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  if (quiz.isLoading) return <Loading label={t("Đang tải bài kiểm tra...", "Loading quiz...")} />;
  if (quiz.error || !quiz.data) return <ErrorBox message={apiError(quiz.error, t("Bài kiểm tra hiện chưa khả dụng.", "This quiz is currently unavailable."))} />;
  const { questions, lastAttempt } = quiz.data;
  if (!questions.length) return <EmptyState title={t("Giảng viên chưa thêm câu hỏi.", "The instructor has not added any questions yet.")}><Link to={`/courses/${courseId}`}>{t("Đến trang khóa học", "Go to course")}</Link></EmptyState>;

  const complete = questions.every((_, i) => answers[i] !== undefined);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (complete) submit.mutate(questions.map((_, i) => answers[i]));
  };
  const retry = () => {
    setAnswers({});
    setResult(null);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-7">
      {lastAttempt && !result && (
        <p className="text-sm text-ink-500">
          {t("Lần làm gần nhất:", "Last attempt:")} {lastAttempt.score}% {lastAttempt.passed ? `(${t("đạt", "passed")})` : `(${t("chưa đạt", "not passed")})`}
        </p>
      )}
      <QuizQuestions questions={questions} answers={answers} results={result?.results} onAnswer={(question, option) => setAnswers((a) => ({ ...a, [question]: option }))} />

      {result ? (
        <div role="status" className="border-4 border-double border-accent-600 bg-card px-4 py-7 text-center">
          <p className="eyebrow">{t("Điểm:", "Score:")}</p>
          <p className="mt-1 font-display text-5xl tabular-nums text-primary-700">{result.score}%</p>
          <p className={`mt-2 ${result.passed ? "text-olive-700" : "text-danger-700"}`}>
            ({result.correct}/{result.total}) · {result.passed ? t("Đạt. Bài học đã hoàn thành.", "Passed. Lesson completed.") : t("Bạn cần đạt 70% để qua bài.", "You need 70% to pass this quiz.")}
          </p>
          {!result.passed && (
            <button type="button" className="btn-secondary mt-4 gap-2" onClick={retry}>
              <RotateCcw className="h-4 w-4" />
              {t("Thử lại", "Try again")}
            </button>
          )}
        </div>
      ) : (
        <button type="submit" className="btn-primary" disabled={!complete || submit.isPending}>
          {submit.isPending ? t("Đang chấm bài...", "Grading...") : t("Nộp bài", "Submit")}
        </button>
      )}
    </form>
  );
}
