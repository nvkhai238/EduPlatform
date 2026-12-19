import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Quiz, QuizQuestion } from "@/lib/types";
import { Loading, inputClass, labelClass } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

type Draft = { prompt: string; options: string[]; correctIndex: number; explanation: string };

const blank = (): Draft => ({ prompt: "", options: ["", ""], correctIndex: 0, explanation: "" });
const toDraft = (q: QuizQuestion): Draft => ({ prompt: q.prompt, options: q.options, correctIndex: q.correctIndex ?? 0, explanation: q.explanation || "" });

/** Edits a lesson's multiple-choice questions; saving replaces the whole list. */
export default function QuizEditor({ lessonId, lessonTitle, onDone }: { lessonId: string; lessonTitle: string; onDone: () => void }) {
  const { t } = useLanguage();
  const [questions, setQuestions] = useState<Draft[]>([]);

  const quiz = useQuery({
    queryKey: ["quiz", lessonId, "edit"],
    queryFn: async () => (await api.get<Quiz>(`/lessons/${lessonId}/quiz`)).data,
  });
  useEffect(() => {
    if (quiz.data) setQuestions(quiz.data.questions.length ? quiz.data.questions.map(toDraft) : [blank()]);
  }, [quiz.data]);

  const save = useMutation({
    mutationFn: () =>
      api.put(`/lessons/${lessonId}/quiz`, {
        questions: questions.map((q) => ({ ...q, prompt: q.prompt.trim(), options: q.options.map((o) => o.trim()), explanation: q.explanation.trim() || null })),
      }),
    onSuccess: () => {
      toast.success(t("Đã lưu bài kiểm tra", "Quiz saved"));
      onDone();
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  const draft = useMutation({
    mutationFn: async () => (await api.post<{ questions: QuizQuestion[] }>(`/lessons/${lessonId}/quiz/draft`)).data.questions,
    onSuccess: (drafted) => {
      // Keep questions the teacher already wrote; drafted ones go after them.
      setQuestions((qs) => [...qs.filter((q) => q.prompt.trim()), ...drafted.map(toDraft)]);
      toast.success(t(`Đã soạn ${drafted.length} câu hỏi. Hãy xem lại trước khi lưu.`, `Drafted ${drafted.length} questions. Review them before saving.`));
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  const update = (i: number, patch: Partial<Draft>) => setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const valid = questions.every((q) => q.prompt.trim() && q.options.length >= 2 && q.options.every((o) => o.trim()) && q.correctIndex < q.options.length);

  if (quiz.isLoading) return <Loading label={t("Đang tải bài kiểm tra...", "Loading quiz...")} />;

  return (
    <div className="min-w-0 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <h4 className="min-w-32 flex-1 font-display text-lg font-semibold text-ink-900">{t("Bài kiểm tra:", "Quiz:")} {lessonTitle}</h4>
        <button type="button" className="btn-secondary gap-2" onClick={() => draft.mutate()} disabled={draft.isPending}>
          <Sparkles className="h-4 w-4" />
          {draft.isPending ? t("Đang soạn...", "Drafting...") : t("Soạn bằng AI", "Draft with AI")}
        </button>
      </div>

      {questions.map((q, i) => (
        <fieldset key={i} className="card min-w-0 space-y-3 !p-4">
          <legend className="eyebrow px-2">{t("Câu hỏi", "Question")} {i + 1}</legend>
          <div>
            <label htmlFor={`qp-${lessonId}-${i}`} className={labelClass}>
              {t("Câu hỏi", "Prompt")}
            </label>
            <input id={`qp-${lessonId}-${i}`} value={q.prompt} onChange={(e) => update(i, { prompt: e.target.value })} className={inputClass} />
          </div>
          <div className="space-y-2 rounded border border-paper-300 bg-paper-100 p-3">
            <p className={labelClass}>{t("Các lựa chọn (chọn đáp án đúng)", "Options (select the correct answer)")}</p>
            {q.options.map((o, oi) => (
              <div key={oi} className="flex items-center gap-2">
                <input type="radio" name={`qc-${lessonId}-${i}`} checked={q.correctIndex === oi} onChange={() => update(i, { correctIndex: oi })} aria-label={t(`Lựa chọn ${oi + 1} là đáp án đúng`, `Option ${oi + 1} is correct`)} className="h-4 w-4 shrink-0 accent-primary-700" />
                <label htmlFor={`qo-${lessonId}-${i}-${oi}`} className="sr-only">
                  {t(`Lựa chọn ${oi + 1}`, `Option ${oi + 1}`)}
                </label>
                <input id={`qo-${lessonId}-${i}-${oi}`} value={o} onChange={(e) => update(i, { options: q.options.map((x, k) => (k === oi ? e.target.value : x)) })} className={inputClass} />
                <button
                  type="button"
                  className="rounded p-1.5 text-ink-500 hover:bg-paper-100 disabled:opacity-30"
                  aria-label={t(`Xóa lựa chọn ${oi + 1}`, `Remove option ${oi + 1}`)}
                  disabled={q.options.length <= 2}
                  onClick={() => update(i, { options: q.options.filter((_, k) => k !== oi), correctIndex: q.correctIndex === oi ? 0 : q.correctIndex > oi ? q.correctIndex - 1 : q.correctIndex })}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {q.options.length < 6 && (
              <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700" onClick={() => update(i, { options: [...q.options, ""] })}>
                <Plus className="h-4 w-4" /> {t("Thêm lựa chọn", "Add option")}
              </button>
            )}
          </div>
          <div>
            <label htmlFor={`qe-${lessonId}-${i}`} className={labelClass}>
              {t("Giải thích (hiển thị sau khi trả lời)", "Explanation (shown after answering)")}
            </label>
            <input id={`qe-${lessonId}-${i}`} value={q.explanation} onChange={(e) => update(i, { explanation: e.target.value })} className={inputClass} />
          </div>
          <button type="button" className="btn-danger gap-1 !px-3 !py-1.5" onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))}>
            <Trash2 className="h-4 w-4" /> {t("Xóa câu hỏi", "Remove question")}
          </button>
        </fieldset>
      ))}

      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-secondary gap-1" onClick={() => setQuestions((qs) => [...qs, blank()])} disabled={questions.length >= 50}>
          <Plus className="h-4 w-4" /> {t("Thêm câu hỏi", "Add question")}
        </button>
        <button type="button" className="btn-primary" onClick={() => save.mutate()} disabled={!valid || save.isPending}>
          {save.isPending ? t("Đang lưu...", "Saving...") : t("Lưu bài kiểm tra", "Save quiz")}
        </button>
        <button type="button" className="btn-secondary" onClick={onDone}>
          {t("Hủy", "Cancel")}
        </button>
      </div>
    </div>
  );
}
