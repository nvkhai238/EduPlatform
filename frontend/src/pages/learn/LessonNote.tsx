import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import api, { apiError } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import type { Note } from "@/lib/types";
import { ErrorBox, Loading, inputClass } from "@/components/common";

type SavedNote = Pick<Note, "content">;

/** Private note that saves itself a second after typing stops, and when the field loses focus. */
export default function LessonNote({ lessonId }: { lessonId: string }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<string | null>(null);
  const note = useQuery({ queryKey: ["note", lessonId], queryFn: async () => (await api.get<SavedNote>(`/lessons/${lessonId}/note`)).data });
  const { mutate, isPending, error } = useMutation({
    mutationFn: async (content: string) => {
      await api.put(`/lessons/${lessonId}/note`, { content });
      return content;
    },
    onSuccess: (content) => {
      queryClient.setQueryData<SavedNote>(["note", lessonId], { content });
      queryClient.invalidateQueries({ queryKey: ["notes"] });
    },
  });
  const unsaved = draft !== null && draft !== note.data?.content;

  useEffect(() => {
    if (!unsaved) return;
    const timer = setTimeout(() => mutate(draft!), 1000);
    return () => clearTimeout(timer);
  }, [draft, unsaved, mutate]);

  if (note.isLoading) return <Loading />;
  if (!note.data) return <ErrorBox message={apiError(note.error, t("Không tải được ghi chú.", "Could not load your note."))} />;

  return (
    <div className="space-y-2">
      <textarea
        aria-label={t("Ghi chú của bạn", "Your note")}
        placeholder={t("Ghi lại ý chính bằng lời của bạn. Chỉ bạn xem được.", "Write the key ideas in your own words. Only you can see this.")}
        rows={7}
        maxLength={20000}
        value={draft ?? note.data.content}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => unsaved && mutate(draft!)}
        className={inputClass}
      />
      <div className="flex flex-wrap justify-between gap-2 text-sm text-ink-500">
        <span role="status">{error ? apiError(error, t("Chưa lưu được ghi chú.", "Could not save your note.")) : isPending || unsaved ? t("Đang lưu...", "Saving...") : draft !== null ? t("Đã lưu", "Saved") : ""}</span>
        <Link to="/notes" className="text-primary-700 hover:underline">{t("Tất cả ghi chú", "All notes")}</Link>
      </div>
    </div>
  );
}
