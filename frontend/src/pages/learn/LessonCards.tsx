import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Sparkles } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { Flashcard } from "@/lib/types";
import CardForm from "@/components/CardForm";

export default function LessonCards({ lessonId, canDraft }: { lessonId: string; canDraft: boolean }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const cards = useQuery({ queryKey: ["flashcards"], queryFn: async () => (await api.get<Flashcard[]>("/flashcards")).data });
  const mine = cards.data?.filter((c) => c.lesson?.id === lessonId) || [];
  const draft = useMutation({
    mutationFn: async () => (await api.post<{ created: number }>(`/lessons/${lessonId}/flashcards/draft`)).data,
    onSuccess: ({ created }) => {
      toast.success(t(`Đã thêm ${created} thẻ`, `Added ${created} cards`));
      for (const key of ["flashcards", "dashboard", "ai-usage"]) queryClient.invalidateQueries({ queryKey: [key] });
    },
    onError: (err) => {
      const status = (err as { response?: { status?: number } }).response?.status;
      toast.error(
        status === 429
          ? t("Bạn đã dùng hết lượt AI. Vui lòng thử lại sau hoặc tự thêm thẻ.", "You have reached the AI limit. Try again later or add cards yourself.")
          : status === 422
            ? t("Không tạo thêm được thẻ mới từ bài này.", "No new cards could be made from this lesson.")
            : apiError(err),
      );
    },
  });
  return (
    <div className="space-y-4">
      <p className="text-ink-600">{t("Thẻ sẽ xuất hiện lại theo lịch giãn cách, ngay trước khi bạn kịp quên.", "Cards come back on a spaced schedule, just before you would forget them.")}</p>
      <div className="flex flex-wrap gap-2">
        {canDraft && (
          <button type="button" className="btn-primary" disabled={draft.isPending} onClick={() => draft.mutate()}>
            <Sparkles className="h-4 w-4" />
            {draft.isPending ? t("AI đang soạn thẻ...", "Writing cards...") : t("AI tạo thẻ từ bài học", "Make cards with AI")}
          </button>
        )}
        <Link to="/flashcards" className="btn-secondary">{t("Ôn tập ngay", "Review now")}</Link>
      </div>
      {mine.length > 0 && (
        <ul className="divide-y divide-paper-300 border-y border-paper-300">
          {mine.map((c) => (
            <li key={c.id} className="py-3 text-sm">
              <p className="break-words font-semibold text-ink-900">{c.front}</p>
              <p className="break-words text-ink-600">{c.back}</p>
            </li>
          ))}
        </ul>
      )}
      <CardForm lessonId={lessonId} />
    </div>
  );
}
