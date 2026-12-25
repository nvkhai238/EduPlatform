import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { apiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { TeacherSubmission } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader, inputClass, labelClass } from "@/components/common";
import SubmissionResult from "@/components/SubmissionResult";

function GradeForm({ submission: s }: { submission: TeacherSubmission }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [score, setScore] = useState(s.score === null ? "" : String(s.score));
  const [note, setNote] = useState(s.teacherNote || "");
  const save = useMutation({
    mutationFn: () => api.patch(`/submissions/${s.id}`, { score: Number(score), note }),
    onSuccess: () => {
      toast.success(t("Đã lưu điểm và báo cho học viên", "Score saved and the learner was notified"));
      queryClient.invalidateQueries({ queryKey: ["submissions"] });
    },
    onError: (err) => toast.error(apiError(err)),
  });
  return (
    <form
      className="grid gap-3 border-t border-paper-300 pt-4 sm:grid-cols-[7rem_1fr]"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <div>
        <label htmlFor={`score-${s.id}`} className={labelClass}>{t("Điểm (0-100)", "Score (0-100)")}</label>
        <input id={`score-${s.id}`} type="number" min={0} max={100} required value={score} onChange={(e) => setScore(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor={`note-${s.id}`} className={labelClass}>{t("Nhận xét cho học viên", "Note to the learner")}</label>
        <textarea id={`note-${s.id}`} rows={2} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} />
      </div>
      <button type="submit" className="btn-primary justify-self-start sm:col-span-2" disabled={save.isPending || score === ""}>{save.isPending ? t("Đang lưu...", "Saving...") : t("Lưu điểm", "Save score")}</button>
    </form>
  );
}

export default function StudioSubmissions() {
  const { t } = useLanguage();
  const { data, isLoading, error } = useQuery({ queryKey: ["submissions"], queryFn: async () => (await api.get<TeacherSubmission[]>("/submissions")).data });
  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Studio" title={t("Bài nộp", "Submissions")} description={t("AI chấm trước theo tiêu chí của bạn. Mở từng bài để xem lý do và sửa điểm nếu cần.", "The AI grades first, by your criteria. Open a submission to see why and change the score if needed.")} />
      {isLoading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorBox message={apiError(error)} />
      ) : !data.length ? (
        <EmptyState title={t("Chưa có bài nộp nào", "No submissions yet")}><p>{t("Thêm bài học loại Bài tập trong một khóa học để bắt đầu.", "Add a lesson of type Assignment to a course to begin.")}</p></EmptyState>
      ) : (
        <ul className="space-y-3">
          {data.map((s) => (
            <li key={s.id}>
              <details className="card">
                <summary className="flex cursor-pointer flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="min-w-0 flex-1 break-words"><strong className="text-ink-900">{s.student.name}</strong> · {s.lesson.title}<span className="block text-xs text-ink-500">{s.lesson.courseTitle} · {formatDate(s.createdAt)}</span></span>
                  {s.score === null ? <span className="small-caps rounded-full bg-accent-100 px-3 text-sm text-accent-700">{t("Chờ chấm", "Waiting")}</span> : <span className="tabular-nums"><strong>{s.score}/100</strong> <span className="text-xs text-ink-500">{s.gradedBy === "TEACHER" ? t("bạn chấm", "by you") : "AI"}</span></span>}
                </summary>
                <div className="mt-4 space-y-5">
                  <pre tabIndex={0} className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded border border-paper-300 bg-paper-100 p-4 font-mono text-sm">{s.content}</pre>
                  <SubmissionResult submission={s} />
                  <GradeForm key={`${s.score}-${s.teacherNote}`} submission={s} />
                </div>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
