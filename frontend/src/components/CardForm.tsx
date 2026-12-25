import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { apiError } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { inputClass, labelClass } from "@/components/common";

/** Adds one flashcard, optionally tied to a lesson. */
export default function CardForm({ lessonId }: { lessonId?: string }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const add = useMutation({
    mutationFn: () => api.post("/flashcards", { front, back, lessonId }),
    onSuccess: () => {
      setFront("");
      setBack("");
      queryClient.invalidateQueries({ queryKey: ["flashcards"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err) => toast.error(apiError(err, t("Chưa thêm được thẻ.", "Could not add the card."))),
  });
  return (
    <form
      className="grid gap-3 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        add.mutate();
      }}
    >
      <div>
        <label htmlFor="card-front" className={labelClass}>{t("Mặt trước (câu hỏi)", "Front (question)")}</label>
        <textarea id="card-front" required rows={2} maxLength={500} value={front} onChange={(e) => setFront(e.target.value)} className={inputClass} />
      </div>
      <div>
        <label htmlFor="card-back" className={labelClass}>{t("Mặt sau (đáp án)", "Back (answer)")}</label>
        <textarea id="card-back" required rows={2} maxLength={1000} value={back} onChange={(e) => setBack(e.target.value)} className={inputClass} />
      </div>
      <button type="submit" className="btn-secondary sm:justify-self-start" disabled={add.isPending || !front.trim() || !back.trim()}>
        {t("Thêm thẻ", "Add card")}
      </button>
    </form>
  );
}
