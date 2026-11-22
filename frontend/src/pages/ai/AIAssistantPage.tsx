import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, Loader2, Map as MapIcon, Send, Sparkles, Trash2, User as UserIcon, Wrench } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { isStaff, useAuth } from "@/lib/auth";
import type { ChatMessage, ChatSource, Dashboard, LearningPath } from "@/lib/types";
import { LevelBadge, PageHeader, inputClass, labelClass } from "@/components/common";

const TOOL_LABELS: Record<string, string> = {
  search_knowledge: "Searched course materials",
  get_learning_status: "Checked your progress",
  recommend_courses: "Ranked courses",
  build_learning_path: "Built a learning path",
  get_class_insights: "Analyzed class data",
};

const STUDENT_PROMPTS = ["Lập lộ trình học backend với 6 giờ mỗi tuần", "Explain the difference between INNER JOIN and LEFT JOIN", "Tìm kiếm nhị phân hoạt động như thế nào?", "What should I study next?"];
const STAFF_PROMPTS = ["Create a 5-question quiz about useEffect", "Which lessons are my students struggling with?", "Draft a lesson outline on JWT authentication", "Suggest a rubric for a REST API mini project"];

function sourceLink(s: ChatSource) {
  if (s.sourceType === "LESSON") return `/learn/${s.courseId}/${s.sourceId}`;
  if (s.sourceType === "ARTICLE") return `/articles/${s.sourceId}`;
  return `/courses/${s.sourceId}`;
}

/** Plain-text reply with [n] citations turned into links to the cited source. */
function ReplyText({ text, sources }: { text: string; sources: ChatSource[] }) {
  return (
    <p className="whitespace-pre-wrap break-words">
      {text.split(/(\[\d+\])/g).map((part, i) => {
        const ref = part.match(/^\[(\d+)\]$/);
        const source = ref && sources.find((s) => s.ref === Number(ref[1]));
        return source ? (
          <Link key={i} to={sourceLink(source)} title={source.title} className="mx-0.5 rounded bg-blue-100 px-1 align-super text-[10px] font-bold text-blue-700 hover:bg-blue-200">
            {source.ref}
          </Link>
        ) : (
          <span key={i}>{part}</span>
        );
      })}
    </p>
  );
}

function PathView({ path }: { path: LearningPath }) {
  if (!path.steps.length) return <p className="text-sm text-slate-500">No suitable courses yet. Try a different goal.</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        {path.totalWeeks} {path.totalWeeks === 1 ? "week" : "weeks"} at {path.hoursPerWeek} h/week
      </p>
      <ol className="space-y-2">
        {path.steps.map((s) => (
          <li key={s.courseId} className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">{s.order}</span>
              <div className="min-w-0 flex-1">
                <Link to={`/courses/${s.courseId}`} className="font-semibold text-slate-900 hover:text-blue-700">
                  {s.title}
                </Link>
                <p className="mt-0.5 text-xs text-slate-500">{s.reason}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <LevelBadge level={s.level} />
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${s.status === "in-progress" ? "bg-blue-100 text-blue-700" : "bg-slate-100 text-slate-600"}`}>{s.status}</span>
                  <span className="text-slate-500">~{s.estimatedHours}h</span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-slate-700">Weekly schedule</summary>
        <ul className="mt-2 space-y-1 text-slate-600">
          {path.weeks.map((w) => (
            <li key={w.week}>
              Week {w.week}: {w.courses.join(", ")} ({Math.round(w.minutes / 6) / 10}h)
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

export default function AIAssistantPage() {
  const user = useAuth();
  const staff = isStaff(user?.role);
  const queryClient = useQueryClient();
  const [params] = useSearchParams();
  const [message, setMessage] = useState(params.get("q") || "");
  const [courseId, setCourseId] = useState(params.get("courseId") || "");
  const [pending, setPending] = useState<string | null>(null);
  const [goal, setGoal] = useState("");
  const [hours, setHours] = useState(5);
  const endRef = useRef<HTMLDivElement>(null);

  const status = useQuery({ queryKey: ["ai-status"], queryFn: async () => (await api.get<{ llm: boolean; model: string | null }>("/ai/status")).data });
  const history = useQuery({ queryKey: ["ai-history"], queryFn: async () => (await api.get<{ history: ChatMessage[] }>("/ai/history?limit=60")).data.history });
  const dashboard = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get<Dashboard>("/dashboard")).data });

  const scopeOptions = [...(dashboard.data?.learning.courses.map((c) => ({ id: c.courseId, title: c.title })) || []), ...(dashboard.data?.teaching?.courses.map((c) => ({ id: c.courseId, title: c.title })) || [])].filter((c, i, all) => all.findIndex((x) => x.id === c.id) === i);

  const chat = useMutation({
    mutationFn: async (text: string) => (await api.post("/ai/chat", { message: text, courseId: courseId || undefined })).data,
    onMutate: (text) => setPending(text),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["ai-history"] }),
    onError: (err) => toast.error(apiError(err, "The tutor could not answer. Please try again.")),
    onSettled: () => setPending(null),
  });

  const clear = useMutation({
    mutationFn: () => api.delete("/ai/history"),
    onSuccess: () => queryClient.setQueryData(["ai-history"], []),
  });

  const plan = useMutation({
    mutationFn: async () => (await api.post<LearningPath>("/ai/learning-path", { goal: goal.trim() || undefined, hoursPerWeek: hours })).data,
    onError: (err) => toast.error(apiError(err)),
  });

  const recommendations = useQuery({
    queryKey: ["ai-recommend"],
    queryFn: async () => (await api.post<{ recommendations: { id: string; title: string; level: "BEGINNER"; reason: string }[] }>("/ai/recommend", { limit: 4 })).data.recommendations,
    enabled: !staff,
  });

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [history.data?.length, pending]);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || chat.isPending) return;
    setMessage("");
    chat.mutate(trimmed);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(message);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(message);
    }
  };

  const messages = history.data || [];
  const prompts = staff ? STAFF_PROMPTS : STUDENT_PROMPTS;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="AI agent - LLM + RAG"
        title="AI Learning Tutor"
        description={staff ? "Teaching support: quizzes and lesson outlines grounded in your course content, plus class insights." : "Ask academic questions answered from your course materials, get a personalized learning path, and track your next steps."}
        actions={
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${status.data?.llm ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
            <span className={`h-2 w-2 rounded-full ${status.data?.llm ? "bg-emerald-500" : "bg-amber-500"}`} />
            {status.data?.llm ? `LLM: ${status.data.model}` : "Offline mode (retrieval only)"}
          </span>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <section className="card flex flex-col gap-4 lg:col-span-2" aria-label="Chat with the AI tutor">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1">
              <label htmlFor="scope" className={labelClass}>
                Focus course
              </label>
              <select id="scope" value={courseId} onChange={(e) => setCourseId(e.target.value)} className={inputClass}>
                <option value="">All platform content</option>
                {courseId && !scopeOptions.some((o) => o.id === courseId) && <option value={courseId}>Current course</option>}
                {scopeOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>
            <button type="button" className="btn-secondary gap-2" onClick={() => clear.mutate()} disabled={!messages.length || clear.isPending}>
              <Trash2 className="h-4 w-4" />
              Clear chat
            </button>
          </div>

          <div className="h-[55vh] min-h-[320px] space-y-4 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-4" aria-live="polite">
            {history.isLoading ? (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading conversation...
              </div>
            ) : !messages.length && !pending ? (
              <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
                <Bot className="h-10 w-10 text-blue-600" />
                <p className="max-w-sm text-sm text-slate-600">Ask anything about your courses. Answers cite the lessons they come from.</p>
                <div className="flex max-w-xl flex-wrap justify-center gap-2">
                  {prompts.map((p) => (
                    <button key={p} type="button" onClick={() => send(p)} className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-400 hover:text-blue-700">
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {messages.map((m) => (
                  <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${m.role === "user" ? "bg-slate-900 text-white" : "bg-blue-100 text-blue-700"}`}>{m.role === "user" ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</span>
                    <div className={`max-w-[85%] space-y-2 rounded-2xl px-4 py-3 text-sm ${m.role === "user" ? "bg-blue-600 text-white" : "border border-slate-200 bg-white text-slate-800"}`}>
                      {m.role === "user" ? <p className="whitespace-pre-wrap break-words">{m.content}</p> : <ReplyText text={m.content} sources={m.meta?.sources || []} />}
                      {m.meta?.learningPath && (
                        <div className="rounded-xl bg-slate-50 p-3">
                          <PathView path={m.meta.learningPath} />
                        </div>
                      )}
                      {!!m.meta?.tools?.length && (
                        <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
                          {m.meta.tools.map((t) => (
                            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              <Wrench className="h-3 w-3" />
                              {TOOL_LABELS[t] || t}
                            </span>
                          ))}
                        </div>
                      )}
                      {!!m.meta?.sources?.length && (
                        <details className="text-xs text-slate-500">
                          <summary className="cursor-pointer font-semibold">Sources ({m.meta.sources.length})</summary>
                          <ol className="mt-1 space-y-0.5">
                            {m.meta.sources.map((s) => (
                              <li key={s.ref}>
                                [{s.ref}]{" "}
                                <Link to={sourceLink(s)} className="text-blue-700 hover:underline">
                                  {s.title}
                                </Link>
                              </li>
                            ))}
                          </ol>
                        </details>
                      )}
                    </div>
                  </div>
                ))}
                {pending && (
                  <>
                    <div className="flex flex-row-reverse gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white">
                        <UserIcon className="h-4 w-4" />
                      </span>
                      <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl bg-blue-600 px-4 py-3 text-sm text-white">{pending}</p>
                    </div>
                    <div className="flex items-center gap-2 pl-11 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin" /> Thinking and searching course materials...
                    </div>
                  </>
                )}
              </>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={onSubmit} className="flex items-end gap-2">
            <label htmlFor="chat-input" className="sr-only">
              Message
            </label>
            <textarea id="chat-input" rows={2} value={message} onChange={(e) => setMessage(e.target.value)} onKeyDown={onKeyDown} maxLength={4000} placeholder="Ask a question... (Enter to send, Shift+Enter for a new line)" className={`${inputClass} resize-none`} />
            <button type="submit" className="btn-primary h-11 shrink-0 gap-2" disabled={chat.isPending || !message.trim()}>
              {chat.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              <span className="hidden sm:inline">Send</span>
            </button>
          </form>
        </section>

        <aside className="space-y-6">
          <section className="card space-y-4">
            <div className="flex items-center gap-2">
              <MapIcon className="h-5 w-5 text-blue-700" />
              <h2 className="text-lg font-bold text-slate-900">Learning path planner</h2>
            </div>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                plan.mutate();
              }}
            >
              <div>
                <label htmlFor="goal" className={labelClass}>
                  Your goal
                </label>
                <input id="goal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="e.g. become a backend developer" className={inputClass} />
              </div>
              <div>
                <label htmlFor="hours" className={labelClass}>
                  Hours per week: {hours}
                </label>
                <input id="hours" type="range" min={1} max={30} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full accent-blue-600" />
              </div>
              <button type="submit" className="btn-primary w-full" disabled={plan.isPending}>
                {plan.isPending ? "Planning..." : "Generate my path"}
              </button>
            </form>
            {plan.data && <PathView path={plan.data} />}
          </section>

          {!staff && (
            <section className="card space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-cyan-700" />
                <h2 className="text-lg font-bold text-slate-900">Recommended for you</h2>
              </div>
              {recommendations.data?.length ? (
                <ul className="space-y-2">
                  {recommendations.data.map((c) => (
                    <li key={c.id}>
                      <Link to={`/courses/${c.id}`} className="block rounded-xl border border-slate-200 p-3 hover:border-blue-300">
                        <p className="text-sm font-semibold text-slate-900">{c.title}</p>
                        <p className="mt-1 text-xs text-slate-500">{c.reason}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">{recommendations.isLoading ? "Loading..." : "You are enrolled in every course."}</p>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
