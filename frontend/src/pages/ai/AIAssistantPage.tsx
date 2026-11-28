import { FormEvent, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Map as MapIcon, MessageSquare, Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { isStaff, useAuth } from "@/lib/auth";
import type { Conversation, Dashboard, LearningPath } from "@/lib/types";
import { PageHeader, inputClass, labelClass } from "@/components/common";
import TutorChat, { PathView } from "@/components/ai/TutorChat";

const STUDENT_PROMPTS = ["Lập lộ trình học backend với 6 giờ mỗi tuần", "Explain the difference between INNER JOIN and LEFT JOIN", "Tìm kiếm nhị phân hoạt động như thế nào?", "What should I study next?"];
const STAFF_PROMPTS = ["Create a 5-question quiz about useEffect", "Which lessons are my students struggling with?", "Draft a lesson outline on JWT authentication", "Suggest a rubric for a REST API mini project"];

function ConversationItem({ c, active, onSelect, onDeleted }: { c: Conversation; active: boolean; onSelect: () => void; onDeleted: () => void }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(c.title);

  const rename = useMutation({
    mutationFn: () => api.patch(`/ai/conversations/${c.id}`, { title: title.trim() }),
    onSuccess: () => {
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`/ai/conversations/${c.id}`),
    onSuccess: () => {
      onDeleted();
      queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  if (editing) {
    const submit = (e: FormEvent) => {
      e.preventDefault();
      if (title.trim()) rename.mutate();
    };
    return (
      <li>
        <form onSubmit={submit} className="flex items-center gap-1 rounded-xl bg-white p-1">
          <label htmlFor={`rename-${c.id}`} className="sr-only">
            Conversation title
          </label>
          <input id={`rename-${c.id}`} autoFocus value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setEditing(false)} className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-1 text-sm" />
          <button type="submit" className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-50" aria-label="Save title" disabled={rename.isPending}>
            <Check className="h-4 w-4" />
          </button>
          <button type="button" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100" aria-label="Cancel rename" onClick={() => setEditing(false)}>
            <X className="h-4 w-4" />
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className={`group flex items-center gap-1 rounded-xl ${active ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"}`}>
      <button type="button" onClick={onSelect} aria-current={active ? "true" : undefined} className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-sm">
        <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
        <span className="truncate">{c.title}</span>
      </button>
      <button type="button" className={`rounded-lg p-1.5 ${active ? "hover:bg-slate-700" : "hover:bg-white"}`} aria-label={`Rename ${c.title}`} onClick={() => setEditing(true)}>
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={`mr-1 rounded-lg p-1.5 ${active ? "hover:bg-slate-700" : "text-red-600 hover:bg-white"}`} aria-label={`Delete ${c.title}`} onClick={() => window.confirm(`Delete "${c.title}"?`) && remove.mutate()} disabled={remove.isPending}>
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </li>
  );
}

export default function AIAssistantPage() {
  const user = useAuth();
  const staff = isStaff(user?.role);
  const [params] = useSearchParams();
  const [courseId, setCourseId] = useState(params.get("courseId") || "");
  // undefined until the list loads, then the latest conversation; null is a new, unsaved chat.
  const [activeId, setActiveId] = useState<string | null | undefined>(params.get("q") ? null : undefined);
  const [showList, setShowList] = useState(false);
  const [goal, setGoal] = useState("");
  const [hours, setHours] = useState(5);

  const status = useQuery({ queryKey: ["ai-status"], queryFn: async () => (await api.get<{ llm: boolean; model: string | null }>("/ai/status")).data });
  const conversations = useQuery({ queryKey: ["ai-conversations", "all"], queryFn: async () => (await api.get<Conversation[]>("/ai/conversations")).data });
  const dashboard = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get<Dashboard>("/dashboard")).data });

  useEffect(() => {
    if (activeId === undefined && conversations.data) setActiveId(conversations.data[0]?.id ?? null);
  }, [activeId, conversations.data]);

  const scopeOptions = [...(dashboard.data?.learning.courses.map((c) => ({ id: c.courseId, title: c.title })) || []), ...(dashboard.data?.teaching?.courses.map((c) => ({ id: c.courseId, title: c.title })) || [])].filter((c, i, all) => all.findIndex((x) => x.id === c.id) === i);

  const plan = useMutation({
    mutationFn: async () => (await api.post<LearningPath>("/ai/learning-path", { goal: goal.trim() || undefined, hoursPerWeek: hours })).data,
    onError: (err) => toast.error(apiError(err)),
  });

  const recommendations = useQuery({
    queryKey: ["ai-recommend"],
    queryFn: async () => (await api.post<{ recommendations: { id: string; title: string; level: "BEGINNER"; reason: string }[] }>("/ai/recommend", { limit: 4 })).data.recommendations,
    enabled: !staff,
  });

  const list = conversations.data || [];
  const active = list.find((c) => c.id === activeId);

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

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start xl:grid-cols-[240px_minmax(0,1fr)_300px]">
        <nav aria-label="Conversations" className="space-y-2 lg:sticky lg:top-24">
          <div className="flex gap-2">
            <button type="button" className="btn-primary flex-1 gap-2" onClick={() => setActiveId(null)}>
              <Plus className="h-4 w-4" />
              New chat
            </button>
            <button type="button" className="btn-secondary lg:hidden" aria-expanded={showList} aria-controls="conversation-list" onClick={() => setShowList((s) => !s)}>
              History ({list.length})
            </button>
          </div>
          <ul id="conversation-list" className={`${showList ? "block" : "hidden"} max-h-[60vh] space-y-1 overflow-y-auto lg:block`}>
            {list.map((c) => (
              <ConversationItem
                key={c.id}
                c={c}
                active={c.id === activeId}
                onSelect={() => {
                  setActiveId(c.id);
                  setShowList(false);
                }}
                onDeleted={() => c.id === activeId && setActiveId(null)}
              />
            ))}
            {!list.length && !conversations.isLoading && <li className="px-3 py-2 text-sm text-slate-500">No conversations yet.</li>}
          </ul>
        </nav>

        <section className="card flex flex-col gap-4" aria-label="Chat with the AI tutor">
          <div className="flex flex-wrap items-end gap-3">
            <h2 className="min-w-0 flex-1 truncate text-lg font-bold text-slate-900">{active?.title || "New conversation"}</h2>
            <div className="min-w-[200px]">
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
          </div>

          {activeId !== undefined && (
            <TutorChat
              conversationId={activeId}
              onConversationChange={setActiveId}
              courseId={courseId || undefined}
              prompts={staff ? STAFF_PROMPTS : STUDENT_PROMPTS}
              emptyText="Ask anything about your courses. Answers cite the lessons they come from."
              initialMessage={params.get("q") || ""}
            />
          )}
        </section>

        <aside className="space-y-6 lg:col-span-2 xl:col-span-1">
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
