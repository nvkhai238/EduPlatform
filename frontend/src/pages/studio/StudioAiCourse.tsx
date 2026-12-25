import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CheckCircle2, Circle, Loader2, Sparkles, XCircle } from "lucide-react";
import api, { aiError } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { PageHeader, ProgressBar, inputClass, labelClass } from "@/components/common";

const MIN = 300;
const MAX = 40000;
// Lessons written at the same time.
const PARALLEL = 3;

type Outline = { id: string; title: string; parts: number; unusedParts: number; sections: { id: string; title: string; lessons: { id: string; title: string }[] }[] };
type Step = { key: string; label: string; path: string; quiz: boolean; state: "waiting" | "working" | "done" | "failed" };

export default function StudioAiCourse() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [text, setText] = useState("");
  const [course, setCourse] = useState<Outline | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [busy, setBusy] = useState(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  /** Works through the steps; lessons first, because quizzes are written from the finished lessons. */
  const write = async (todo: Step[]) => {
    let stopped = false;
    const mark = (step: Step, state: Step["state"]) => setSteps((all) => all.map((s) => (s.key === step.key ? { ...s, state } : s)));
    const worker = async (queue: Step[]) => {
      for (let step = queue.shift(); step && !stopped && alive.current; step = queue.shift()) {
        mark(step, "working");
        try {
          await api.post(step.path);
          mark(step, "done");
        } catch (err) {
          mark(step, "failed");
          // Out of quota: the remaining steps would fail the same way.
          if ((err as { response?: { status?: number } }).response?.status === 429) stopped = true;
          toast.error(aiError(err, t));
        }
      }
    };
    const lessons = todo.filter((s) => !s.quiz);
    await Promise.all(Array.from({ length: PARALLEL }, () => worker(lessons)));
    await worker(todo.filter((s) => s.quiz));
    for (const key of ["studio-courses", "ai-usage"]) queryClient.invalidateQueries({ queryKey: [key] });
  };

  const start = async () => {
    setBusy(true);
    try {
      const { data } = await api.post<Outline>("/ai/courses", { text });
      const plan = data.sections.flatMap((s): Step[] => [
        ...s.lessons.map((l) => ({ key: l.id, label: l.title, path: `/lessons/${l.id}/rewrite`, quiz: false, state: "waiting" as const })),
        { key: s.id, label: `${t("Bài kiểm tra:", "Quiz:")} ${s.title}`, path: `/sections/${s.id}/quiz`, quiz: true, state: "waiting" as const },
      ]);
      setCourse(data);
      setSteps(plan);
      await write(plan);
    } catch (err) {
      toast.error(aiError(err, t));
    } finally {
      setBusy(false);
    }
  };
  const retry = async () => {
    setBusy(true);
    await write(steps.filter((s) => s.state !== "done"));
    setBusy(false);
  };

  const length = text.trim().length;
  const doneCount = steps.filter((s) => s.state === "done").length;
  const icons = { waiting: Circle, working: Loader2, done: CheckCircle2, failed: XCircle };
  const labels = { waiting: t("Đang chờ", "Waiting"), working: t("Đang viết", "Writing"), done: t("Xong", "Done"), failed: t("Lỗi", "Failed") };

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Studio" title={t("Biến tài liệu thành khóa học", "Turn a document into a course")} description={t("Dán tài liệu của bạn, AI chia thành chương và bài học, viết lại từng bài rồi soạn bài kiểm tra. Kết quả là bản nháp; chỉ bạn thấy cho đến khi xuất bản.", "Paste your document. The AI splits it into sections and lessons, rewrites each one and adds quizzes. The result is a draft only you can see until you publish it.")} />
      {!course ? (
        <form
          className="card space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            start();
          }}
        >
          <div>
            <label htmlFor="doc-file" className={labelClass}>{t("Tệp văn bản (.txt, .md)", "Text file (.txt, .md)")}</label>
            <input id="doc-file" type="file" accept=".txt,.md,text/plain,text/markdown" disabled={busy} onChange={async (e) => { const file = e.target.files?.[0]; if (file) setText(await file.text()); }} className="block w-full text-sm text-ink-600 file:mr-3 file:rounded file:border-0 file:bg-primary-700 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-card" />
          </div>
          <div>
            <label htmlFor="doc-text" className={labelClass}>{t("Hoặc dán nội dung", "Or paste the text")}</label>
            <textarea id="doc-text" rows={14} value={text} disabled={busy} onChange={(e) => setText(e.target.value)} aria-describedby="doc-count" className={inputClass} />
            <p id="doc-count" className={`mt-1 text-sm tabular-nums ${length > MAX ? "text-danger-700" : "text-ink-500"}`}>{length.toLocaleString("vi-VN")} / {MAX.toLocaleString("vi-VN")} {t("ký tự, tối thiểu", "characters, at least")} {MIN}</p>
          </div>
          <p className="text-sm text-ink-600">{t("Chỉ dùng tài liệu bạn có quyền sử dụng. AI không thêm kiến thức ngoài tài liệu, nhưng bạn vẫn nên đọc lại trước khi xuất bản.", "Only use material you have the right to use. The AI is told not to add outside facts, but read the result before publishing.")}</p>
          <button type="submit" className="btn-primary" disabled={busy || length < MIN || length > MAX}>
            <Sparkles className="h-4 w-4" />
            {busy ? t("Đang lập dàn ý...", "Planning the course...") : t("Tạo khóa học nháp", "Create a draft course")}
          </button>
          {busy && <p role="status" className="text-sm text-ink-600">{t("AI đang đọc tài liệu. Tài liệu dài có thể mất một đến hai phút, hãy giữ trang này mở.", "The AI is reading the document. A long one can take a minute or two; keep this page open.")}</p>}
        </form>
      ) : (
        <section className="card space-y-5">
          <div>
            <h2>{course.title}</h2>
            {course.unusedParts > 0 && <p className="mt-2 text-sm text-accent-700">{t(`AI bỏ qua ${course.unusedParts}/${course.parts} đoạn của tài liệu. Hãy kiểm tra xem có thiếu ý nào không.`, `The AI left out ${course.unusedParts} of ${course.parts} parts of the document. Check that nothing important is missing.`)}</p>}
          </div>
          <ProgressBar value={(doneCount / steps.length) * 100} label={t("Tiến độ viết khóa học", "Course writing progress")} />
          <p role="status" className="text-sm tabular-nums text-ink-600">{t(`Đã viết ${doneCount}/${steps.length} phần`, `${doneCount} of ${steps.length} parts written`)}</p>
          <ul className="divide-y divide-paper-300 border-y border-paper-300">
            {steps.map((s) => {
              const Icon = icons[s.state];
              return <li key={s.key} className="flex items-center gap-3 py-2 text-sm"><Icon aria-label={labels[s.state]} className={`h-4 w-4 shrink-0 ${s.state === "done" ? "text-olive-700" : s.state === "failed" ? "text-danger-700" : "text-ink-500"} ${s.state === "working" ? "motion-safe:animate-spin" : ""}`} /><span className="min-w-0 break-words">{s.label}</span></li>;
            })}
          </ul>
          <div className="flex flex-wrap gap-2">
            {busy ? <p className="text-sm text-ink-600">{t("Giữ trang này mở đến khi xong.", "Keep this page open until it is done.")}</p> : (
              <>
                <Link to={`/studio/courses/${course.id}`} className="btn-primary">{t("Mở bản nháp", "Open the draft")}</Link>
                {doneCount < steps.length && <button type="button" className="btn-secondary" onClick={retry}>{t("Viết tiếp phần còn thiếu", "Write the missing parts")}</button>}
              </>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
