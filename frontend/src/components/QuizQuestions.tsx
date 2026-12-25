import type { ReactNode } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { InlineCode } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

type Result = { correct: boolean; explanation: string | null; note?: ReactNode };

/** Multiple-choice questions; locked and marked once `results` is given. */
export default function QuizQuestions({ questions, answers, results, onAnswer }: { questions: { prompt: string; options: string[] }[]; answers: Record<number, number>; results?: Result[]; onAnswer: (question: number, option: number) => void }) {
  const { t } = useLanguage();
  return (
    <>
      {questions.map((q, qi) => {
        const r = results?.[qi];
        return (
          <fieldset key={qi} className="min-w-0 border-t border-paper-300">
            <legend className="pr-3 font-display text-xl font-semibold text-ink-900">
              {qi + 1}. <InlineCode text={q.prompt} />
            </legend>
            <div className="mt-2 space-y-2">
              {q.options.map((option, oi) => (
                <label key={oi} className={`flex items-center gap-3 rounded border px-4 py-2.5 ${answers[qi] !== oi ? "border-paper-300 bg-card text-ink-700" : !r ? "border-primary-700 bg-primary-100 text-primary-700" : r.correct ? "border-olive-700 bg-olive-100 text-olive-700" : "border-danger-700 bg-danger-100 text-danger-700"} ${results ? "" : "cursor-pointer"}`}>
                  <input type="radio" name={`q-${qi}`} checked={answers[qi] === oi} disabled={Boolean(results)} onChange={() => onAnswer(qi, oi)} className="h-4 w-4 shrink-0 accent-primary-700" />
                  <span className="min-w-0 break-words"><InlineCode text={option} /></span>
                </label>
              ))}
            </div>
            {r && (
              <div className={`mt-2 flex items-start gap-2 text-sm ${r.correct ? "text-olive-700" : "text-danger-700"}`}>
                {r.correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                <div className="min-w-0">
                  {r.correct ? t("Chính xác.", "Correct.") : t("Chưa chính xác.", "Not quite.")} <InlineCode text={r.explanation || ""} />
                  {r.note}
                </div>
              </div>
            )}
          </fieldset>
        );
      })}
    </>
  );
}
