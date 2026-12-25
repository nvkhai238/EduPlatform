import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api, { apiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Note } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader } from "@/components/common";

export default function NotesPage() {
  const { t } = useLanguage();
  const { data, isLoading, error } = useQuery({ queryKey: ["notes"], queryFn: async () => (await api.get<Note[]>("/notes")).data });
  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("Không gian học tập", "Learning space")} title={t("Ghi chú của tôi", "My notes")} description={t("Ghi chú bạn viết trong các bài học. Chỉ bạn xem được.", "Notes you wrote in lessons. Only you can see them.")} />
      {isLoading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorBox message={apiError(error, t("Không tải được ghi chú.", "Could not load your notes."))} />
      ) : data.length ? (
        <ul className="grid gap-4 lg:grid-cols-2">
          {data.map((note) => (
            <li key={note.lesson.id} className="card">
              <p className="eyebrow">{note.lesson.courseTitle}</p>
              <Link to={`/learn/${note.lesson.courseId}/${note.lesson.id}`} className="font-display text-xl font-semibold text-primary-700 hover:underline">{note.lesson.title}</Link>
              <p className="mt-2 whitespace-pre-line break-words text-ink-700">{note.content}</p>
              <p className="mt-3 text-xs text-ink-500">{formatDate(note.updatedAt)}</p>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title={t("Bạn chưa có ghi chú nào.", "You have no notes yet.")}>
          <Link to="/dashboard">{t("Tiếp tục học", "Continue learning")}</Link>
        </EmptyState>
      )}
    </div>
  );
}
