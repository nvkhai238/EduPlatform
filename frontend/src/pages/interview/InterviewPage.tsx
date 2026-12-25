import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft, Trash2 } from "lucide-react";
import api, { aiError, apiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Interview, InterviewLevel, InterviewSummary, InterviewTopic } from "@/lib/types";
import { ErrorBox, InlineCode, Loading, PageHeader, ProgressBar, inputClass, labelClass } from "@/components/common";

function useLabels() {
  const { t } = useLanguage();
  const topics: Record<InterviewTopic, string> = {
    frontend: t("Frontend: JavaScript và React", "Front end: JavaScript and React"),
    backend: t("Backend: Node.js và REST API", "Back end: Node.js and REST APIs"),
    database: t("SQL và thiết kế cơ sở dữ liệu", "SQL and database design"),
    git: t("Git và làm việc nhóm", "Git and teamwork"),
    algorithms: t("Cấu trúc dữ liệu và giải thuật", "Data structures and algorithms"),
    behavioral: t("Câu hỏi hành vi, kỹ năng mềm", "Behavioral questions"),
  };
  const levels: Record<InterviewLevel, string> = { intern: t("Thực tập", "Intern"), junior: "Junior", middle: "Middle" };
  return { topics, levels };
}

const scoreTone = (score: number) => (score >= 70 ? "text-olive-700" : score >= 50 ? "text-accent-700" : "text-danger-700");

function Setup() {
  const { t, lang } = useLanguage();
  const { topics, levels } = useLabels();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [topic, setTopic] = useState<InterviewTopic>("frontend");
  const [level, setLevel] = useState<InterviewLevel>("junior");
  const [jobDescription, setJobDescription] = useState("");
  const list = useQuery({ queryKey: ["interviews"], queryFn: async () => (await api.get<InterviewSummary[]>("/interviews")).data });
  const start = useMutation({
    mutationFn: async () => (await api.post<Interview>("/interviews", { topic, level, language: lang, jobDescription })).data,
    onSuccess: (interview) => {
      queryClient.setQueryData(["interview", interview.id], interview);
      queryClient.invalidateQueries({ queryKey: ["interviews"] });
      navigate(`/interview/${interview.id}`);
    },
    onError: (err) => toast.error(aiError(err, t)),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/interviews/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["interviews"] }),
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div className="space-y-8">
      <PageHeader eyebrow={t("Luyện tập cùng AI", "Practice with AI")} title={t("Phỏng vấn thử", "Mock interview")} description={t("AI đóng vai người phỏng vấn: hỏi từng câu, chấm từng câu trả lời, hỏi sâu vào chỗ bạn còn yếu rồi viết nhận xét cuối buổi. Một buổi có 5 câu, khoảng 15 phút.", "The AI plays the interviewer: it asks one question at a time, scores each answer, follows up on weak points and writes a report at the end. Five questions, about 15 minutes.")} />
      <div className="grid items-start gap-6 lg:grid-cols-12">
        <form
          className="card space-y-4 lg:col-span-7"
          onSubmit={(e) => {
            e.preventDefault();
            start.mutate();
          }}
        >
          <h2>{t("Buổi phỏng vấn mới", "New interview")}</h2>
          <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
            <div>
              <label htmlFor="iv-topic" className={labelClass}>{t("Chủ đề", "Topic")}</label>
              <select id="iv-topic" value={topic} onChange={(e) => setTopic(e.target.value as InterviewTopic)} className={inputClass}>
                {Object.entries(topics).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="iv-level" className={labelClass}>{t("Vị trí", "Level")}</label>
              <select id="iv-level" value={level} onChange={(e) => setLevel(e.target.value as InterviewLevel)} className={inputClass}>
                {Object.entries(levels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="iv-job" className={labelClass}>{t("Tin tuyển dụng (không bắt buộc)", "Job description (optional)")}</label>
            <textarea id="iv-job" rows={5} maxLength={4000} value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} placeholder={t("Dán mô tả công việc bạn muốn ứng tuyển để câu hỏi sát thực tế hơn.", "Paste the job you want to apply for, so the questions fit it.")} className={inputClass} />
          </div>
          <button type="submit" className="btn-primary" disabled={start.isPending}>{start.isPending ? t("Đang chuẩn bị câu hỏi...", "Preparing the first question...") : t("Bắt đầu phỏng vấn", "Start interview")}</button>
        </form>
        <section className="card lg:col-span-5">
          <h2>{t("Các buổi trước", "Past interviews")}</h2>
          {list.data?.length ? (
            <ul className="mt-3 divide-y divide-paper-300 border-t border-paper-300">
              {list.data.map((i) => (
                <li key={i.id} className="flex items-center gap-3 py-3">
                  <Link to={`/interview/${i.id}`} className="min-w-0 flex-1 text-primary-700 hover:underline">
                    <span className="block break-words font-semibold">{topics[i.topic]}</span>
                    <span className="block text-xs text-ink-500">{levels[i.level]} · {formatDate(i.createdAt)}</span>
                  </Link>
                  {i.score === null ? <span className="small-caps shrink-0 text-sm text-accent-700">{t("Đang dở", "Unfinished")}</span> : <strong className={`shrink-0 tabular-nums ${scoreTone(i.score)}`}>{i.score}/100</strong>}
                  <button type="button" className="shrink-0 rounded p-1.5 text-danger-700 hover:bg-danger-100" aria-label={`${t("Xóa buổi phỏng vấn", "Delete interview")}: ${topics[i.topic]}`} disabled={remove.isPending} onClick={() => window.confirm(t("Xóa buổi phỏng vấn này?", "Delete this interview?")) && remove.mutate(i.id)}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-ink-600">{list.error ? apiError(list.error) : t("Bạn chưa phỏng vấn thử lần nào.", "No interviews yet.")}</p>
          )}
        </section>
      </div>
    </div>
  );
}

function Report({ interview }: { interview: Interview }) {
  const { t } = useLanguage();
  const report = interview.report!;
  return (
    <section role="status" className="space-y-5 border-4 border-double border-accent-600 bg-card px-5 py-6 sm:px-8">
      <div className="text-center">
        <h2 className="eyebrow">{t("Kết quả phỏng vấn", "Interview result")}</h2>
        <p className={`mt-1 font-display text-5xl tabular-nums ${scoreTone(interview.score!)}`}>{interview.score}<span className="text-2xl text-ink-500">/100</span></p>
      </div>
      <p><InlineCode text={report.summary} /></p>
      <div className="grid gap-5 sm:grid-cols-2">
        {([[t("Điểm mạnh", "Strengths"), report.strengths], [t("Cần cải thiện", "To improve"), report.improvements]] as const).map(([title, items]) => (
          <div key={title}>
            <h3>{title}</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">{items.map((item) => <li key={item}><InlineCode text={item} /></li>)}</ul>
          </div>
        ))}
      </div>
      {report.lessons.length > 0 && (
        <div>
          <h3>{t("Bài học nên xem lại", "Lessons to review")}</h3>
          <ul className="mt-2 space-y-1">{report.lessons.map((l) => <li key={l.id}><Link to={`/learn/${l.courseId}/${l.id}`} className="font-semibold text-primary-700 hover:underline">{l.title}</Link></li>)}</ul>
        </div>
      )}
    </section>
  );
}

function Session({ id }: { id: string }) {
  const { t } = useLanguage();
  const { topics, levels } = useLabels();
  const queryClient = useQueryClient();
  const [answer, setAnswer] = useState("");
  const current = useRef<HTMLHeadingElement>(null);
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["interview", id], queryFn: async () => (await api.get<Interview>(`/interviews/${id}`)).data });
  const turns = data?.turns || [];
  const answered = turns.filter((turn) => turn.score !== undefined).length;

  // Bring the next question into view and to screen readers; not on first load.
  const seen = useRef<number | null>(null);
  useEffect(() => {
    if (!data) return;
    if (seen.current !== null && seen.current !== answered) current.current?.focus();
    seen.current = answered;
  }, [data, answered]);

  const save = (interview: Interview) => {
    queryClient.setQueryData(["interview", id], interview);
    for (const key of ["interviews", "ai-usage", "dashboard"]) queryClient.invalidateQueries({ queryKey: [key] });
  };
  const send = useMutation({
    mutationFn: async () => (await api.post<Interview>(`/interviews/${id}/answers`, { turn: turns.length - 1, answer })).data,
    onSuccess: (interview) => {
      setAnswer("");
      save(interview);
    },
    onError: (err) => {
      toast.error(aiError(err, t));
      // The answer may have been saved even though the next step failed.
      refetch();
    },
  });
  const finish = useMutation({
    mutationFn: async () => (await api.post<Interview>(`/interviews/${id}/finish`)).data,
    onSuccess: save,
    onError: (err) => toast.error(aiError(err, t)),
  });

  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox message={apiError(error, t("Không tìm thấy buổi phỏng vấn.", "Interview not found."))} />;
  const open = turns.at(-1)?.score === undefined ? turns.at(-1) : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/interview" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700"><ArrowLeft className="h-4 w-4" />{t("Tất cả buổi phỏng vấn", "All interviews")}</Link>
      <header className="space-y-3 border-b-4 border-double border-paper-300 pb-5">
        <p className="eyebrow">{t("Phỏng vấn thử", "Mock interview")} · {levels[data.level]}</p>
        <h1>{topics[data.topic]}</h1>
        {!data.report && <ProgressBar value={(answered / data.total) * 100} label={t("Tiến độ phỏng vấn", "Interview progress")} />}
      </header>

      {data.report && <Report interview={data} />}

      <ol className="space-y-5">
        {turns.map((turn, i) =>
          turn.score === undefined ? null : (
            <li key={i} className="card space-y-3">
              <div className="flex items-start justify-between gap-4">
                <h2 className="text-xl">{i + 1}. <InlineCode text={turn.question} /></h2>
                <strong className={`shrink-0 tabular-nums ${scoreTone(turn.score * 10)}`}>{turn.score}/10</strong>
              </div>
              <p className="whitespace-pre-line break-words border-l-2 border-paper-300 pl-4 text-ink-600">{turn.answer}</p>
              <p><InlineCode text={turn.feedback!} /></p>
              <details>
                <summary className="cursor-pointer text-sm font-semibold text-primary-700">{t("Câu trả lời mẫu", "Sample answer")}</summary>
                <p className="mt-2 text-sm"><InlineCode text={turn.better!} /></p>
              </details>
            </li>
          ),
        )}
      </ol>

      {open && (
        <form
          className="card space-y-4 border-t-2 border-t-accent-500"
          onSubmit={(e) => {
            e.preventDefault();
            send.mutate();
          }}
        >
          <p className="eyebrow tabular-nums">{t("Câu", "Question")} {turns.length} / {data.total}</p>
          <h2 ref={current} tabIndex={-1} id="iv-question" className="scroll-mt-28 outline-none"><InlineCode text={open.question} /></h2>
          <textarea aria-labelledby="iv-question" required rows={7} maxLength={4000} value={answer} disabled={send.isPending} onChange={(e) => setAnswer(e.target.value)} placeholder={t("Trả lời như đang nói với người phỏng vấn. Chưa biết thì cứ nói cách bạn sẽ tìm hiểu.", "Answer as if you were talking to the interviewer. If you do not know, say how you would find out.")} className={inputClass} />
          <button type="submit" className="btn-primary" disabled={send.isPending || !answer.trim()}>{send.isPending ? t("Đang chấm câu trả lời...", "Scoring your answer...") : t("Gửi câu trả lời", "Send answer")}</button>
        </form>
      )}
      {!open && !data.report && (
        <div className="card space-y-3 text-center">
          <p>{t("Bạn đã trả lời xong. Còn thiếu bản nhận xét cuối buổi.", "All questions are answered. Only the final report is missing.")}</p>
          <button type="button" className="btn-primary" disabled={finish.isPending} onClick={() => finish.mutate()}>{finish.isPending ? t("Đang viết nhận xét...", "Writing the report...") : t("Xem nhận xét", "Get the report")}</button>
        </div>
      )}
      {data.report && <Link to="/interview" className="btn-primary">{t("Phỏng vấn buổi khác", "Start another interview")}</Link>}
    </div>
  );
}

export default function InterviewPage() {
  const { id } = useParams();
  return id ? <Session key={id} id={id} /> : <Setup />;
}
