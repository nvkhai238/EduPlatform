import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { apiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Flashcard } from "@/lib/types";
import CardForm from "@/components/CardForm";
import { EmptyState, ErrorBox, Loading, PageHeader } from "@/components/common";

type Grade = "again" | "good" | "easy";

/** One card at a time; mount with key={card.id} so each card starts face down. */
function ReviewCard({ card, focus, onGraded }: { card: Flashcard; focus: boolean; onGraded: (card: Flashcard) => void }) {
  const { t } = useLanguage();
  const [revealed, setRevealed] = useState(false);
  const grade = useMutation({
    mutationFn: async (value: Grade) => (await api.post<Flashcard>(`/flashcards/${card.id}/review`, { grade: value })).data,
    onSuccess: onGraded,
    onError: (err) => toast.error(apiError(err, t("Chưa lưu được kết quả ôn.", "Could not save the review."))),
  });
  return (
    <div className="space-y-5 text-center">
      {card.lesson && <p className="eyebrow">{card.lesson.title}</p>}
      <p className="whitespace-pre-line break-words font-display text-2xl text-ink-900">{card.front}</p>
      {revealed ? (
        <>
          <p role="status" className="whitespace-pre-line break-words border-t border-paper-300 pt-5 text-lg text-ink-700">{card.back}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className="btn-secondary" disabled={grade.isPending} onClick={() => grade.mutate("again")}>{t("Chưa nhớ", "Forgot")}</button>
            <button type="button" className="btn-primary" autoFocus disabled={grade.isPending} onClick={() => grade.mutate("good")}>{t("Nhớ", "Remembered")}</button>
            <button type="button" className="btn-secondary" disabled={grade.isPending} onClick={() => grade.mutate("easy")}>{t("Quá dễ", "Too easy")}</button>
          </div>
        </>
      ) : (
        <button type="button" className="btn-primary" autoFocus={focus} onClick={() => setRevealed(true)}>{t("Xem đáp án", "Show answer")}</button>
      )}
    </div>
  );
}

export default function FlashcardsPage() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [reviewed, setReviewed] = useState(0);
  const { data, isLoading, error } = useQuery({ queryKey: ["flashcards"], queryFn: async () => (await api.get<Flashcard[]>("/flashcards")).data });
  const update = (change: (cards: Flashcard[]) => Flashcard[]) => {
    queryClient.setQueryData<Flashcard[]>(["flashcards"], (cards) => cards && change(cards));
    queryClient.invalidateQueries({ queryKey: ["dashboard"] });
  };
  const remove = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/flashcards/${id}`);
      return id;
    },
    onSuccess: (id) => update((cards) => cards.filter((c) => c.id !== id)),
    onError: (err) => toast.error(apiError(err, t("Chưa xóa được thẻ.", "Could not delete the card."))),
  });

  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox message={apiError(error, t("Không tải được thẻ ghi nhớ.", "Could not load your flashcards."))} />;
  const due = data.filter((c) => new Date(c.dueAt) <= new Date());

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("Ôn tập giãn cách", "Spaced repetition")} title={t("Thẻ ghi nhớ", "Flashcards")} description={t("Tự trả lời trước khi xem đáp án, rồi chấm xem bạn nhớ đến đâu. Thẻ nhớ tốt sẽ quay lại thưa dần.", "Answer from memory before revealing, then grade yourself. Cards you know well come back less often.")} />
      {data.length > 0 && (
        <section className="mx-auto max-w-2xl border-4 border-double border-accent-600 bg-card px-5 py-8" aria-label={t("Ôn tập", "Review")}>
          <p className="mb-5 text-center text-sm tabular-nums text-ink-500">
            {t("Còn", "Due:")} {due.length} {t("thẻ cần ôn", "")} · {t("Đã ôn", "Reviewed:")} {reviewed}
          </p>
          {due.length ? (
            <ReviewCard
              key={due[0].id}
              card={due[0]}
              focus={reviewed > 0}
              onGraded={(card) => {
                setReviewed((n) => n + 1);
                update((cards) => cards.map((c) => (c.id === card.id ? card : c)));
              }}
            />
          ) : (
            <p role="status" className="text-center font-display text-2xl text-olive-700">{t("Bạn đã ôn xong các thẻ đến hạn.", "You are done with today's cards.")}</p>
          )}
        </section>
      )}
      <section className="card space-y-4">
        <h2>{t("Thêm thẻ mới", "Add a card")}</h2>
        <CardForm />
      </section>
      {data.length ? (
        <section>
          <h2>{t("Tất cả thẻ", "All cards")} <span className="tabular-nums text-accent-700">({data.length})</span></h2>
          <ul className="mt-3 divide-y divide-paper-300 border-y border-paper-300">
            {data.map((c) => (
              <li key={c.id} className="flex items-start gap-3 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <p className="break-words font-semibold text-ink-900">{c.front}</p>
                  <p className="break-words text-ink-600">{c.back}</p>
                  <p className="mt-1 text-xs text-ink-500">
                    {new Date(c.dueAt) <= new Date() ? t("Cần ôn", "Due now") : `${t("Ôn lại:", "Next review:")} ${formatDate(c.dueAt)}`}
                    {c.lesson && <> · <Link to={`/learn/${c.lesson.courseId}/${c.lesson.id}`} className="text-primary-700 hover:underline">{c.lesson.title}</Link></>}
                  </p>
                </div>
                <button type="button" className="btn-ghost !p-1 text-danger-700" aria-label={`${t("Xóa thẻ", "Delete card")}: ${c.front}`} disabled={remove.isPending} onClick={() => window.confirm(t("Xóa thẻ này?", "Delete this card?")) && remove.mutate(c.id)}>
                  {t("Xóa", "Delete")}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <EmptyState title={t("Bạn chưa có thẻ nào.", "You have no cards yet.")}>
          <p className="mb-3">{t("Mở một bài học rồi để AI tạo thẻ, hoặc tự thêm ở trên.", "Open a lesson and let AI make cards, or add your own above.")}</p>
          <Link to="/dashboard">{t("Tiếp tục học", "Continue learning")}</Link>
        </EmptyState>
      )}
    </div>
  );
}
