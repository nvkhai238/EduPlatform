import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { Assignment } from "@/lib/types";
import { ErrorBox, Loading, inputClass, labelClass } from "@/components/common";

const parses = (text: string) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

function EditorForm({ lessonId, lessonTitle, initial, onDone }: { lessonId: string; lessonTitle: string; initial: Assignment | null; onDone: () => void }) {
  const { t } = useLanguage();
  const [kind, setKind] = useState<Assignment["kind"]>(initial?.kind || "ESSAY");
  const [starterCode, setStarterCode] = useState(initial?.starterCode || "");
  const [rubric, setRubric] = useState(initial?.rubric || [{ name: t("Đúng yêu cầu", "Meets the requirements"), points: 60 }, { name: t("Trình bày rõ ràng", "Clear presentation"), points: 40 }]);
  const [tests, setTests] = useState((initial?.tests || []).map((x) => ({ call: x.call, expected: JSON.stringify(x.expected) })));

  const save = useMutation({
    mutationFn: () => api.put(`/lessons/${lessonId}/assignment`, { kind, starterCode: starterCode || null, rubric, tests: tests.map((x) => ({ call: x.call, expected: JSON.parse(x.expected) })) }),
    onSuccess: () => {
      toast.success(t("Đã lưu bài tập", "Assignment saved"));
      onDone();
    },
    onError: (err) => toast.error(apiError(err)),
  });
  const patch = <T,>(list: T[], i: number, change: Partial<T>) => list.map((x, j) => (j === i ? { ...x, ...change } : x));
  const valid = rubric.length > 0 && rubric.every((r) => r.name.trim() && r.points >= 1) && (kind === "ESSAY" || tests.every((x) => x.call.trim() && parses(x.expected)));

  return (
    <form
      className="min-w-0 space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <h4>{t("Cách chấm:", "Grading:")} {lessonTitle}</h4>
      <p className="text-sm text-ink-600">{t("Đề bài là phần nội dung của bài học. AI chấm theo đúng các tiêu chí dưới đây; bạn có thể sửa điểm trong mục Bài nộp.", "The task itself is the lesson content. The AI grades by the criteria below; you can change any score under Submissions.")}</p>
      <div className="max-w-xs">
        <label htmlFor={`${lessonId}-kind`} className={labelClass}>{t("Loại bài tập", "Assignment type")}</label>
        <select id={`${lessonId}-kind`} value={kind} onChange={(e) => setKind(e.target.value as Assignment["kind"])} className={inputClass}>
          <option value="ESSAY">{t("Bài viết", "Written answer")}</option>
          <option value="CODE">JavaScript</option>
        </select>
      </div>

      <fieldset className="space-y-2">
        <legend className={labelClass}>{t("Tiêu chí và điểm", "Criteria and points")}</legend>
        {rubric.map((r, i) => (
          <div key={i} className="flex items-center gap-2">
            <input aria-label={t(`Tiêu chí ${i + 1}`, `Criterion ${i + 1}`)} required maxLength={200} value={r.name} onChange={(e) => setRubric(patch(rubric, i, { name: e.target.value }))} className={inputClass} />
            <input aria-label={t(`Điểm tiêu chí ${i + 1}`, `Points for criterion ${i + 1}`)} type="number" min={1} max={100} required value={r.points} onChange={(e) => setRubric(patch(rubric, i, { points: Number(e.target.value) }))} className={`${inputClass} !w-24 shrink-0`} />
            <button type="button" className="rounded p-1.5 text-ink-500 hover:bg-paper-100 disabled:opacity-30" aria-label={t(`Xóa tiêu chí ${i + 1}`, `Remove criterion ${i + 1}`)} disabled={rubric.length === 1} onClick={() => setRubric(rubric.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
        {rubric.length < 8 && <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700" onClick={() => setRubric([...rubric, { name: "", points: 10 }])}><Plus className="h-4 w-4" /> {t("Thêm tiêu chí", "Add criterion")}</button>}
      </fieldset>

      {kind === "CODE" && (
        <>
          <div>
            <label htmlFor={`${lessonId}-starter`} className={labelClass}>{t("Mã khởi đầu cho học viên", "Starter code")}</label>
            <textarea id={`${lessonId}-starter`} rows={6} maxLength={10000} spellCheck={false} value={starterCode} onChange={(e) => setStarterCode(e.target.value)} className={`${inputClass} font-mono text-sm`} />
          </div>
          <fieldset className="space-y-2">
            <legend className={labelClass}>{t("Ca kiểm thử (học viên tự chạy trong trình duyệt)", "Tests (learners run them in their browser)")}</legend>
            {tests.map((x, i) => (
              <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[2fr_1fr_auto]">
                <input aria-label={t(`Lời gọi ${i + 1}`, `Call ${i + 1}`)} required maxLength={500} placeholder="sum([1, 2])" value={x.call} onChange={(e) => setTests(patch(tests, i, { call: e.target.value }))} className={`${inputClass} col-span-2 font-mono text-sm sm:col-span-1`} />
                <input aria-label={t(`Kết quả cần có ${i + 1}, dạng JSON`, `Expected result ${i + 1}, as JSON`)} aria-invalid={x.expected !== "" && !parses(x.expected)} required placeholder={'3, "text", [1, 2]'} value={x.expected} onChange={(e) => setTests(patch(tests, i, { expected: e.target.value }))} className={`${inputClass} font-mono text-sm`} />
                <button type="button" className="rounded p-1.5 text-ink-500 hover:bg-paper-100" aria-label={t(`Xóa ca kiểm thử ${i + 1}`, `Remove test ${i + 1}`)} onClick={() => setTests(tests.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
              </div>
            ))}
            {tests.length < 20 && <button type="button" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700" onClick={() => setTests([...tests, { call: "", expected: "" }])}><Plus className="h-4 w-4" /> {t("Thêm ca kiểm thử", "Add test")}</button>}
          </fieldset>
        </>
      )}
      <div className="flex gap-2">
        <button type="submit" className="btn-primary" disabled={!valid || save.isPending}>{save.isPending ? t("Đang lưu...", "Saving...") : t("Lưu bài tập", "Save assignment")}</button>
        <button type="button" className="btn-secondary" onClick={onDone}>{t("Hủy", "Cancel")}</button>
      </div>
    </form>
  );
}

export default function AssignmentEditor(props: { lessonId: string; lessonTitle: string; onDone: () => void }) {
  // gcTime 0: always edit what is saved now.
  const { data, isLoading, error } = useQuery({ queryKey: ["assignment", props.lessonId, "edit"], gcTime: 0, queryFn: async () => (await api.get<{ assignment: Assignment | null }>(`/lessons/${props.lessonId}/assignment`)).data });
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox message={apiError(error)} />;
  return <EditorForm {...props} initial={data.assignment} />;
}
