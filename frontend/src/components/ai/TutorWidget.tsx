import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Loader2, X } from "lucide-react";
import api from "@/lib/api";
import type { Conversation } from "@/lib/types";
import TutorChat from "./TutorChat";

const PROMPTS = ["Tóm tắt bài này", "Giải thích lại đơn giản hơn", "Cho tôi 3 câu hỏi ôn tập"];

/** Floating AI tutor inside a lesson; one conversation per learner and lesson. */
export default function TutorWidget({ courseId, lessonId, lessonTitle }: { courseId: string; lessonId: string; lessonTitle: string }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const conversation = useQuery({
    queryKey: ["ai-conversations", "lesson", lessonId],
    queryFn: async () => (await api.get<Conversation[]>("/ai/conversations", { params: { lessonId } })).data[0] || null,
    enabled: open,
  });

  // Close on lesson change so the panel never shows another lesson's conversation.
  useEffect(() => setOpen(false), [lessonId]);

  // Return focus to the launcher after the panel closes (Esc or the close button).
  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !open) buttonRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.querySelector("textarea")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, conversation.isSuccess]);

  return (
    <>
      {/* Stays mounted (only hidden) so focus can return to it. */}
      <button ref={buttonRef} type="button" onClick={() => setOpen(true)} className={`btn-primary fixed bottom-4 right-4 z-40 gap-2 rounded-full shadow-lg ${open ? "hidden" : ""}`} aria-haspopup="dialog">
        <Bot className="h-5 w-5" />
        Ask AI
      </button>
      {open && (
        <div ref={panelRef} role="dialog" aria-label={`AI tutor for ${lessonTitle}`} className="fixed inset-0 z-50 flex flex-col gap-3 bg-white p-4 shadow-2xl sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[600px] sm:max-h-[calc(100vh-2rem)] sm:w-[400px] sm:rounded-2xl sm:border sm:border-slate-200">
          <div className="flex items-start gap-2">
            <Bot className="mt-0.5 h-5 w-5 shrink-0 text-blue-700" />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-slate-900">AI tutor</p>
              <p className="truncate text-xs text-slate-500">{lessonTitle}</p>
            </div>
            <button
              type="button"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              aria-label="Close AI tutor"
              onClick={() => setOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {conversation.isLoading ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading...
            </div>
          ) : (
            <TutorChat
              conversationId={conversation.data?.id || null}
              onConversationChange={() => queryClient.invalidateQueries({ queryKey: ["ai-conversations", "lesson", lessonId] })}
              courseId={courseId}
              lessonId={lessonId}
              prompts={PROMPTS}
              emptyText="Ask about this lesson. The tutor knows what you are reading."
              logClassName="min-h-0 flex-1"
            />
          )}
        </div>
      )}
    </>
  );
}
