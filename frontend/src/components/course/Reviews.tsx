import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Rating, Review } from "@/lib/types";
import { useHashTarget } from "@/lib/useHashTarget";
import { inputClass, labelClass } from "@/components/common";
import { StarInput, Stars } from "./Stars";

export type ReviewList = Rating & { items: Review[] };

function ReviewForm({ courseId, mine, onSaved }: { courseId: string; mine?: Review; onSaved: () => void }) {
  const { t } = useLanguage();
  const [rating, setRating] = useState(mine?.rating || 0);
  const [comment, setComment] = useState(mine?.comment || "");
  const save = useMutation({
    mutationFn: () => api.put(`/courses/${courseId}/reviews/mine`, { rating, comment }),
    onSuccess: () => {
      toast.success(t("Cảm ơn bạn đã đánh giá", "Thank you for your review"));
      onSaved();
    },
    onError: (err) => toast.error(apiError(err, t("Chưa lưu được đánh giá.", "Could not save your review."))),
  });
  return (
    <form
      className="card space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <h3>{mine ? t("Đánh giá của bạn", "Your review") : t("Viết đánh giá", "Write a review")}</h3>
      <StarInput value={rating} onChange={setRating} />
      <div>
        <label htmlFor="review-comment" className={labelClass}>
          {t("Nhận xét (không bắt buộc)", "Comment (optional)")}
        </label>
        <textarea id="review-comment" rows={3} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} className={inputClass} />
      </div>
      <button type="submit" className="btn-primary" disabled={!rating || save.isPending}>
        {mine ? t("Cập nhật đánh giá", "Update review") : t("Gửi đánh giá", "Post review")}
      </button>
    </form>
  );
}

export default function Reviews({ courseId, canReview }: { courseId: string; canReview: boolean }) {
  const { t } = useLanguage();
  const user = useAuth();
  const queryClient = useQueryClient();
  const target = useHashTarget<HTMLElement>("reviews");
  const { data } = useQuery({ queryKey: ["reviews", courseId], queryFn: async () => (await api.get<ReviewList>(`/courses/${courseId}/reviews`)).data });
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["reviews", courseId] });
    queryClient.invalidateQueries({ queryKey: ["courses"] });
  };
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/reviews/${id}`),
    onSuccess: refresh,
    onError: (err) => toast.error(apiError(err, t("Chưa xóa được đánh giá.", "Could not delete the review."))),
  });
  const mine = data?.items.find((r) => r.student.id === user?.id);

  return (
    <section ref={target} id="reviews" className="mt-10 scroll-mt-24 space-y-4">
      <h2 className="font-display text-3xl">{t("Đánh giá của học viên", "Learner reviews")}</h2>
      {data?.average ? (
        <p className="flex flex-wrap items-center gap-2 text-ink-600">
          <strong className="font-display text-3xl tabular-nums text-ink-900">{data.average}</strong>
          <Stars value={data.average} />
          {data.count} {t("đánh giá", data.count === 1 ? "review" : "reviews")}
        </p>
      ) : (
        data && <p className="text-ink-600">{canReview ? t("Chưa có đánh giá. Hãy là người đầu tiên.", "No reviews yet. Be the first.") : t("Chưa có đánh giá.", "No reviews yet.")}</p>
      )}
      {canReview && data && <ReviewForm key={mine?.id || "new"} courseId={courseId} mine={mine} onSaved={refresh} />}
      <ul className="divide-y divide-paper-300">
        {data?.items.map((r) => (
          <li key={r.id} className="space-y-1 py-4">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <strong className="text-ink-900">{r.student.name}</strong>
              <Stars value={r.rating} />
              <span className="text-ink-500">{formatDate(r.updatedAt)}</span>
              {(r.id === mine?.id || user?.role === "ADMIN") && (
                <button type="button" className="btn-ghost ml-auto !p-1 text-danger-700" disabled={remove.isPending} onClick={() => window.confirm(t("Xóa đánh giá này?", "Delete this review?")) && remove.mutate(r.id)}>
                  {t("Xóa", "Delete")}
                </button>
              )}
            </div>
            {r.comment && <p className="whitespace-pre-line break-words text-ink-700">{r.comment}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
