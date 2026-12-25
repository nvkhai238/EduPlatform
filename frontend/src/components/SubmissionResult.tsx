import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Submission } from "@/lib/types";
import { InlineCode, ProgressBar } from "@/components/common";

/** Score, marks per criterion and comments of one submission. */
export default function SubmissionResult({ submission: s, passScore = 70 }: { submission: Submission; passScore?: number }) {
  const { t } = useLanguage();
  const graded = s.score !== null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        {graded ? (
          <>
            <p className={`font-display text-4xl tabular-nums ${s.score! >= passScore ? "text-olive-700" : "text-danger-700"}`}>{s.score}<span className="text-xl text-ink-500">/100</span></p>
            <p className="text-sm text-ink-600">{s.score! >= passScore ? t("Đạt", "Passed") : t(`Cần ${passScore} điểm để đạt`, `${passScore} needed to pass`)} · {s.gradedBy === "TEACHER" ? t("Giảng viên chấm", "Graded by the instructor") : t("AI chấm", "Graded by AI")}</p>
          </>
        ) : (
          <p className="font-semibold text-accent-700">{t("AI chưa chấm được. Bài đang chờ giảng viên.", "The AI could not grade this. It is waiting for the instructor.")}</p>
        )}
        <span className="text-xs text-ink-500">{formatDate(s.createdAt)}</span>
      </div>
      {s.teacherNote && (
        <p className="whitespace-pre-line break-words border-l-[3px] border-accent-500 bg-paper-100 px-4 py-3">
          <strong>{t("Nhận xét của giảng viên:", "Instructor's note:")}</strong> {s.teacherNote}
        </p>
      )}
      {s.feedback && (
        <>
          <p><InlineCode text={s.feedback.summary} /></p>
          <ul className="space-y-3">
            {s.feedback.criteria.map((c) => (
              <li key={c.name} className="space-y-1">
                <div className="flex justify-between gap-3 text-sm font-semibold text-ink-900"><span className="min-w-0 break-words">{c.name}</span><span className="shrink-0 tabular-nums">{c.points}/{c.max}</span></div>
                <ProgressBar value={(c.points / c.max) * 100} label={c.name} />
                <p className="break-words text-sm text-ink-600"><InlineCode text={c.comment} /></p>
              </li>
            ))}
          </ul>
          {s.feedback.suggestions.length > 0 && (
            <div>
              <h4>{t("Gợi ý cải thiện", "How to improve")}</h4>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{s.feedback.suggestions.map((x) => <li key={x} className="break-words"><InlineCode text={x} /></li>)}</ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
