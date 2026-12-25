import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Play, XCircle } from "lucide-react";
import api, { aiError, apiError } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { runTests, type TestResult } from "@/lib/run-tests";
import type { Assignment, Submission } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, inputClass, labelClass } from "@/components/common";
import SubmissionResult from "@/components/SubmissionResult";
import { formatDate } from "@/lib/format";

type Data = { assignment: Assignment | null; submissions: Submission[]; passScore: number };

function Work({ data, lessonId, courseId }: { data: Data & { assignment: Assignment }; lessonId: string; courseId: string }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const { assignment, submissions, passScore } = data;
  const code = assignment.kind === "CODE";
  const [content, setContent] = useState(submissions[0]?.content ?? assignment.starterCode ?? "");
  const [results, setResults] = useState<TestResult[] | null>(null);

  const run = useMutation({ mutationFn: () => runTests(content, assignment.tests), onSuccess: setResults });
  const submit = useMutation({
    mutationFn: async () => (await api.post<{ submission: Submission }>(`/lessons/${lessonId}/submissions`, { content })).data.submission,
    onSuccess: (submission) => {
      queryClient.setQueryData<Data>(["assignment", lessonId], (d) => d && { ...d, submissions: [submission, ...d.submissions] });
      queryClient.invalidateQueries({ queryKey: ["progress", courseId] });
      for (const key of ["dashboard", "ai-usage"]) queryClient.invalidateQueries({ queryKey: [key] });
    },
    onError: (err) => toast.error(aiError(err, t)),
  });
  const passedCount = results?.filter((r) => r.passed).length;

  return (
    <section aria-label={t("Bài tập", "Assignment")} className="space-y-6 border-t border-paper-300 pt-5">
      <div>
        <h2 className="text-xl">{t("Tiêu chí chấm", "Grading criteria")}</h2>
        <ul className="mt-2 divide-y divide-paper-300 border-y border-paper-300 text-sm">
          {assignment.rubric.map((r) => <li key={r.name} className="flex justify-between gap-3 py-2"><span className="min-w-0 break-words">{r.name}</span><span className="shrink-0 tabular-nums text-ink-500">{r.points} {t("điểm", "points")}</span></li>)}
        </ul>
      </div>

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          submit.mutate();
        }}
      >
        <label htmlFor="work" className={labelClass}>{code ? t("Mã JavaScript của bạn", "Your JavaScript") : t("Bài làm của bạn", "Your answer")}</label>
        <textarea
          id="work"
          required
          rows={code ? 14 : 10}
          maxLength={12000}
          value={content}
          spellCheck={!code}
          autoCapitalize={code ? "off" : undefined}
          onChange={(e) => {
            setContent(e.target.value);
            setResults(null);
          }}
          className={`${inputClass} ${code ? "overflow-x-auto whitespace-pre font-mono text-sm leading-relaxed" : ""}`}
        />
        <div className="flex flex-wrap gap-2">
          {code && assignment.tests.length > 0 && (
            <button type="button" className="btn-secondary" disabled={run.isPending || !content.trim()} onClick={() => run.mutate()}>
              <Play className="h-4 w-4" />
              {run.isPending ? t("Đang chạy...", "Running...") : t("Chạy thử", "Run tests")}
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={submit.isPending || !content.trim()}>{submit.isPending ? t("AI đang chấm bài...", "AI is grading...") : t("Nộp bài để AI chấm", "Submit for AI grading")}</button>
        </div>
      </form>

      {results && (
        <div role="status" className="space-y-2">
          <p className="font-semibold text-ink-900">{t(`Đúng ${passedCount}/${results.length} ca kiểm thử`, `${passedCount} of ${results.length} tests passed`)}</p>
          <ul className="divide-y divide-paper-300 border-y border-paper-300 font-mono text-sm">
            {assignment.tests.map((test, i) => (
              <li key={i} className="flex items-start gap-2 py-2">
                {results[i].passed ? <CheckCircle2 aria-label={t("Đúng", "Passed")} className="mt-0.5 h-4 w-4 shrink-0 text-olive-700" /> : <XCircle aria-label={t("Sai", "Failed")} className="mt-0.5 h-4 w-4 shrink-0 text-danger-700" />}
                <div className="min-w-0 break-words">
                  <p>{test.call}</p>
                  {!results[i].passed && <p className="text-ink-600">{t("Cần:", "Expected:")} {JSON.stringify(test.expected)} · {t("Nhận:", "Got:")} {results[i].actual}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {submissions.length > 0 && (
        <div role={submit.isSuccess ? "status" : undefined} className="card border-t-2 border-t-accent-500">
          <h2 className="mb-3 text-xl">{t("Kết quả lần nộp gần nhất", "Latest result")}</h2>
          <SubmissionResult submission={submissions[0]} passScore={passScore} />
        </div>
      )}
      {submissions.length > 1 && (
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-primary-700">{t(`Các lần nộp trước (${submissions.length - 1})`, `Earlier submissions (${submissions.length - 1})`)}</summary>
          <ul className="mt-2 divide-y divide-paper-300 border-y border-paper-300">
            {submissions.slice(1).map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2 text-sm tabular-nums">
                <span>{formatDate(s.createdAt)}</span>
                <span>{s.score === null ? t("Chờ chấm", "Waiting") : `${s.score}/100`}</span>
                <button type="button" className="btn-ghost !p-1" onClick={() => setContent(s.content)}>{t("Mở lại bài này", "Load this version")}</button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

/** Essay or JavaScript exercise graded by AI; reaching the pass score completes the lesson. */
export default function AssignmentPlayer({ lessonId, courseId }: { lessonId: string; courseId: string }) {
  const { t } = useLanguage();
  const { data, isLoading, error } = useQuery({ queryKey: ["assignment", lessonId], queryFn: async () => (await api.get<Data>(`/lessons/${lessonId}/assignment`)).data });
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox message={apiError(error, t("Không tải được bài tập.", "Could not load the assignment."))} />;
  if (!data.assignment) return <EmptyState title={t("Giảng viên chưa thiết lập bài tập này.", "The instructor has not set up this assignment yet.")} />;
  return <Work data={{ ...data, assignment: data.assignment }} lessonId={lessonId} courseId={courseId} />;
}
