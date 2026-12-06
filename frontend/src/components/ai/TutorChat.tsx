import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bot, Loader2, Search, Send, Square, User as UserIcon, Wrench } from "lucide-react";
import api from "@/lib/api";
import { streamChat } from "@/lib/stream";
import type { ChatMessage, ChatSource, LearningPath } from "@/lib/types";
import { LevelBadge, inputClass } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

const TOOL_LABELS: Record<string, string> = {
  search_knowledge: "Đã tìm trong tài liệu khóa học",
  get_learning_status: "Đã kiểm tra tiến độ",
  recommend_courses: "Đã xếp hạng khóa học",
  build_learning_path: "Đã tạo lộ trình học",
  get_class_insights: "Đã phân tích dữ liệu lớp học",
};

const TOOL_LABELS_EN: Record<string, string> = {
  search_knowledge: "Searched course materials",
  get_learning_status: "Checked progress",
  recommend_courses: "Ranked courses",
  build_learning_path: "Created a learning path",
  get_class_insights: "Analyzed class data",
};

const TOOL_PROGRESS: Record<string, string> = {
  search_knowledge: "Đang tìm trong tài liệu khóa học...",
  get_learning_status: "Đang kiểm tra tiến độ...",
  recommend_courses: "Đang xếp hạng khóa học...",
  build_learning_path: "Đang tạo lộ trình học...",
  get_class_insights: "Đang phân tích dữ liệu lớp học...",
};

const TOOL_PROGRESS_EN: Record<string, string> = {
  search_knowledge: "Searching course materials...",
  get_learning_status: "Checking progress...",
  recommend_courses: "Ranking courses...",
  build_learning_path: "Building a learning path...",
  get_class_insights: "Analyzing class data...",
};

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
          <Link key={i} to={sourceLink(source)} title={source.title} className="mx-0.5 rounded bg-teal-100 px-1 align-super text-[10px] font-bold text-teal-700 hover:bg-teal-200">
            {source.ref}
          </Link>
        ) : (
          <span key={i}>{part}</span>
        );
      })}
    </p>
  );
}

export function PathView({ path }: { path: LearningPath }) {
  const { t } = useLanguage();
  if (!path.steps.length) return <p className="text-sm text-zinc-500">{t("Chưa có khóa học phù hợp. Hãy thử mục tiêu khác.", "No matching courses. Try a different goal.")}</p>;
  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-600">
        {path.totalWeeks} {t("tuần", "weeks")} · {path.hoursPerWeek} {t("giờ/tuần", "hours/week")}
      </p>
      <ol className="space-y-2">
        {path.steps.map((s) => (
          <li key={s.courseId} className="rounded-xl border border-stone-200 bg-white p-3">
            <div className="flex items-start gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-bold text-white">{s.order}</span>
              <div className="min-w-0 flex-1">
                <Link to={`/courses/${s.courseId}`} className="font-semibold text-zinc-900 hover:text-teal-700">
                  {s.title}
                </Link>
                <p className="mt-0.5 text-xs text-zinc-500">{s.reason}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <LevelBadge level={s.level} />
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${s.status === "in-progress" ? "bg-teal-100 text-teal-700" : "bg-stone-100 text-zinc-600"}`}>{s.status === "in-progress" ? t("Đang học", "In progress") : t("Chưa bắt đầu", "Not started")}</span>
                  <span className="text-zinc-500">~{s.estimatedHours}h</span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-zinc-700">{t("Lịch học theo tuần", "Weekly schedule")}</summary>
        <ul className="mt-2 space-y-1 text-zinc-600">
          {path.weeks.map((w) => (
            <li key={w.week}>
              {t("Tuần", "Week")} {w.week}: {w.courses.join(", ")} ({Math.round(w.minutes / 6) / 10} {t("giờ", "hours")})
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function Avatar({ role }: { role: "user" | "assistant" }) {
  return (
    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${role === "user" ? "bg-zinc-900 text-white" : "bg-teal-100 text-teal-700"}`}>
      {role === "user" ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
    </span>
  );
}

function MessageBubble({ m }: { m: ChatMessage }) {
  const { t } = useLanguage();
  const user = m.role === "user";
  return (
    <div className={`flex gap-3 ${user ? "flex-row-reverse" : ""}`}>
      <Avatar role={m.role} />
      <div className={`max-w-[85%] space-y-2 rounded-xl px-4 py-3 text-sm ${user ? "bg-teal-600 text-white" : "border border-stone-200 bg-white text-zinc-800"}`}>
        {user ? <p className="whitespace-pre-wrap break-words">{m.content}</p> : <ReplyText text={m.content} sources={m.meta?.sources || []} />}
        {m.meta?.truncated && <p className="text-xs italic text-zinc-500">{t("Câu trả lời đã dừng trước khi hoàn tất.", "The answer stopped before it was complete.")}</p>}
        {m.meta?.learningPath && (
          <div className="rounded-xl bg-stone-50 p-3">
            <PathView path={m.meta.learningPath} />
          </div>
        )}
        {!!m.meta?.tools?.length && (
          <div className="flex flex-wrap gap-1.5 border-t border-stone-100 pt-2">
            {m.meta.tools.map((toolKey) => (
              <span key={toolKey} className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                <Wrench className="h-3 w-3" />
                {TOOL_LABELS[toolKey] ? t(TOOL_LABELS[toolKey], TOOL_LABELS_EN[toolKey] || toolKey) : toolKey}
              </span>
            ))}
          </div>
        )}
        {!!m.meta?.sources?.length && (
          <details className="text-xs text-zinc-500">
            <summary className="cursor-pointer font-semibold">{t("Nguồn", "Sources")} ({m.meta.sources.length})</summary>
            <ol className="mt-1 space-y-0.5">
              {m.meta.sources.map((s) => (
                <li key={s.ref}>
                  [{s.ref}]{" "}
                  <Link to={sourceLink(s)} className="text-teal-700 hover:underline">
                    {s.title}
                  </Link>
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </div>
  );
}

type Pending = { question: string; text: string; tool: string | null };

interface TutorChatProps {
  /** Null starts a new conversation on the first message. */
  conversationId: string | null;
  onConversationChange: (id: string) => void;
  courseId?: string;
  lessonId?: string;
  prompts: string[];
  emptyText: string;
  /** Tailwind classes for the scrolling message area. */
  logClassName?: string;
  initialMessage?: string;
}

/** Streaming chat with the AI tutor, shared by the AI assistant page and the lesson widget. */
export default function TutorChat({ conversationId, onConversationChange, courseId, lessonId, prompts, emptyText, logClassName = "h-[55vh] min-h-[320px]", initialMessage = "" }: TutorChatProps) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState(initialMessage);
  const [pending, setPending] = useState<Pending | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const controllerRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const history = useQuery({
    queryKey: ["ai-messages", conversationId],
    queryFn: async () => (await api.get<{ messages: ChatMessage[] }>(`/ai/conversations/${conversationId}/messages`)).data.messages,
    enabled: Boolean(conversationId),
  });
  const messages = conversationId ? history.data || [] : [];

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, pending?.text, pending?.question]);

  // Stop a running answer when the chat unmounts (widget closed, page left).
  useEffect(() => () => controllerRef.current?.abort(), []);

  const refresh = (id: string | null) =>
    Promise.all([queryClient.invalidateQueries({ queryKey: ["ai-messages", id] }), queryClient.invalidateQueries({ queryKey: ["ai-conversations"] })]);

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || pending) return;
    setMessage("");
    setPending({ question, text: "", tool: null });
    const controller = new AbortController();
    controllerRef.current = controller;
    let id = conversationId;

    try {
      await streamChat(
        { message: question, conversationId: conversationId || undefined, courseId, lessonId },
        {
          onConversation: (c) => {
            id = c.id;
            if (c.id !== conversationId) onConversationChange(c.id);
          },
          onTool: (tool) => setPending((p) => p && { ...p, tool }),
          onDelta: (delta) => setPending((p) => p && { ...p, text: p.text + delta, tool: null }),
        },
        controller.signal,
      );
      setAnnouncement(t("Gia sư AI đã trả lời.", "The AI Tutor has replied."));
      await refresh(id);
    } catch (err) {
      if (controller.signal.aborted) {
        // shortcut: the server saves the partial answer after it sees the disconnect; a short wait
        // usually covers that. Replace with an explicit "stop" endpoint if it ever shows up missing.
        await new Promise((r) => setTimeout(r, 400));
        await refresh(id);
      } else {
        toast.error(err instanceof Error ? err.message : t("Gia sư AI chưa thể trả lời. Vui lòng thử lại.", "The AI Tutor could not respond. Please try again."));
        setMessage(question);
      }
    } finally {
      controllerRef.current = null;
      setPending(null);
      inputRef.current?.focus();
    }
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

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div role="log" aria-label={t("Cuộc trò chuyện", "Conversation")} aria-busy={Boolean(pending)} className={`${logClassName} space-y-4 overflow-y-auto rounded-xl border border-stone-200 bg-stone-50 p-4`}>
        {conversationId && history.isLoading ? (
          <div className="flex items-center gap-2 text-sm text-zinc-500">
            <Loader2 className="h-4 w-4 animate-spin" /> {t("Đang tải cuộc trò chuyện...", "Loading conversation...")}
          </div>
        ) : !messages.length && !pending ? (
          <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
            <Bot className="h-10 w-10 text-teal-600" />
            <p className="max-w-sm text-sm text-zinc-600">{emptyText}</p>
            <div className="flex max-w-xl flex-wrap justify-center gap-2">
              {prompts.map((p) => (
                <button key={p} type="button" onClick={() => send(p)} className="rounded-full border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-teal-400 hover:text-teal-700">
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((m) => (
              <MessageBubble key={m.id} m={m} />
            ))}
            {pending && (
              <>
                <div className="flex flex-row-reverse gap-3">
                  <Avatar role="user" />
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-xl bg-teal-600 px-4 py-3 text-sm text-white">{pending.question}</p>
                </div>
                <div className="flex gap-3">
                  <Avatar role="assistant" />
                  <div className="max-w-[85%] rounded-xl border border-stone-200 bg-white px-4 py-3 text-sm text-zinc-800">
                    {pending.text && <p className="whitespace-pre-wrap break-words">{pending.text}</p>}
                    {(pending.tool || !pending.text) && (
                      <p className="flex items-center gap-2 text-zinc-500">
                        {pending.tool ? <Search className="h-4 w-4" /> : <Loader2 className="h-4 w-4 animate-spin" />}
                        {pending.tool ? t(TOOL_PROGRESS[pending.tool] || "Đang xử lý...", TOOL_PROGRESS_EN[pending.tool] || "Processing...") : t("Đang suy nghĩ...", "Thinking...")}
                      </p>
                    )}
                  </div>
                </div>
              </>
            )}
          </>
        )}
        <div ref={endRef} />
      </div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <form onSubmit={onSubmit} className="flex items-end gap-2">
        <label htmlFor={`chat-input-${lessonId || "main"}`} className="sr-only">
          {t("Tin nhắn", "Message")}
        </label>
        <textarea
          ref={inputRef}
          id={`chat-input-${lessonId || "main"}`}
          rows={2}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={onKeyDown}
          maxLength={4000}
          placeholder={t("Nhập câu hỏi... (Enter để gửi, Shift+Enter để xuống dòng)", "Ask a question... (Enter to send, Shift+Enter for a new line)")}
          className={`${inputClass} resize-none`}
        />
        {pending ? (
          <button type="button" aria-label={t("Dừng", "Stop")} className="btn-secondary h-11 shrink-0 gap-2" onClick={() => controllerRef.current?.abort()}>
            <Square className="h-4 w-4" />
            <span className="hidden sm:inline">{t("Dừng", "Stop")}</span>
          </button>
        ) : (
          <button type="submit" aria-label={t("Gửi", "Send")} className="btn-primary h-11 shrink-0 gap-2" disabled={!message.trim()}>
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">{t("Gửi", "Send")}</span>
          </button>
        )}
      </form>
    </div>
  );
}
