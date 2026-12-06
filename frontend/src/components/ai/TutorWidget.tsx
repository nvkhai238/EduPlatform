import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bot, Loader2, X } from "lucide-react";
import api from "@/lib/api";
import type { Conversation } from "@/lib/types";
import TutorChat from "./TutorChat";
import { useLanguage } from "@/lib/i18n";

/** Floating AI tutor inside a lesson; one conversation per learner and lesson. */
export default function TutorWidget({ courseId, lessonId, lessonTitle }: { courseId: string; lessonId: string; lessonTitle: string }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const prompts = [t("Tóm tắt bài này", "Summarize this lesson"), t("Giải thích lại đơn giản hơn", "Explain this more simply"), t("Cho tôi 3 câu hỏi ôn tập", "Give me 3 review questions")];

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
      <button ref={buttonRef} type="button" onClick={() => setOpen(true)} className={`btn-primary fixed bottom-4 right-4 z-40 gap-2 rounded-full shadow-lg ${open ? "hidden" : ""}`} aria-label={t("Mở Gia sư AI", "Open AI Tutor")} aria-haspopup="dialog">
        <Bot className="h-5 w-5" />
        Ask AI
      </button>
      {open && (
        <div ref={panelRef} role="dialog" aria-label={`Gia sư AI · ${lessonTitle}`} className="fixed inset-0 z-50 flex flex-col gap-3 bg-white p-4 shadow-sm sm:inset-auto sm:bottom-4 sm:right-4 sm:h-[600px] sm:max-h-[calc(100vh-2rem)] sm:w-[400px] sm:rounded-xl sm:border sm:border-stone-200">
          <div className="flex items-start gap-2">
            <Bot className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
            <div className="min-w-0 flex-1">
              <p className="font-bold text-zinc-900">{t("Gia sư AI", "AI Tutor")}</p>
              <p className="truncate text-xs text-zinc-500">{lessonTitle}</p>
            </div>
            <button
              type="button"
              className="rounded-lg p-1.5 text-zinc-500 hover:bg-stone-100"
              aria-label={t("Đóng Gia sư AI", "Close AI Tutor")}
              onClick={() => setOpen(false)}
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          {conversation.isLoading ? (
            <div className="flex flex-1 items-center justify-center text-sm text-zinc-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" /> {t("Đang tải...", "Loading...")}
            </div>
          ) : (
            <TutorChat
              conversationId={conversation.data?.id || null}
              onConversationChange={() => queryClient.invalidateQueries({ queryKey: ["ai-conversations", "lesson", lessonId] })}
              courseId={courseId}
              lessonId={lessonId}
              prompts={prompts}
              emptyText={t("Hỏi về bài học này. Gia sư AI sẽ trả lời dựa trên nội dung bạn đang xem.", "Ask about this lesson. The AI Tutor will answer based on the content you are viewing.")}
              logClassName="min-h-0 flex-1"
            />
          )}
        </div>
      )}
    </>
  );
}
