import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Megaphone } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Announcement } from "@/lib/types";
import { useHashTarget } from "@/lib/useHashTarget";
import { inputClass, labelClass } from "@/components/common";

/** Course announcements; with canManage also the form that posts to every enrolled learner. */
export default function Announcements({ courseId, canManage = false }: { courseId: string; canManage?: boolean }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const target = useHashTarget<HTMLElement>("announcements");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const { data } = useQuery({
    queryKey: ["announcements", courseId],
    queryFn: async () => (await api.get<Announcement[]>(`/courses/${courseId}/announcements`)).data,
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["announcements", courseId] });
  const post = useMutation({
    mutationFn: async () => (await api.post<{ recipients: number }>(`/courses/${courseId}/announcements`, { title, content })).data,
    onSuccess: ({ recipients }) => {
      toast.success(t(`Đã gửi tới ${recipients} học viên`, `Sent to ${recipients} learners`));
      setTitle("");
      setContent("");
      refresh();
    },
    onError: (err) => toast.error(apiError(err, t("Chưa gửi được thông báo.", "Could not send the announcement."))),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/announcements/${id}`),
    onSuccess: refresh,
    onError: (err) => toast.error(apiError(err, t("Chưa xóa được thông báo.", "Could not delete the announcement."))),
  });
  if (!canManage && !data?.length) return null;

  return (
    <section ref={target} id="announcements" className="scroll-mt-24 space-y-4">
      <h2 className="flex items-center gap-2 font-display text-2xl">
        <Megaphone className="text-accent-700" /> {t("Thông báo của khóa học", "Course announcements")}
      </h2>
      {canManage && (
        <form
          className="card space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            post.mutate();
          }}
        >
          <div>
            <label htmlFor="announcement-title" className={labelClass}>
              {t("Tiêu đề thông báo", "Announcement title")}
            </label>
            <input id="announcement-title" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="announcement-content" className={labelClass}>
              {t("Nội dung thông báo", "Announcement text")}
            </label>
            <textarea id="announcement-content" required rows={3} maxLength={4000} value={content} onChange={(e) => setContent(e.target.value)} className={inputClass} />
          </div>
          <button type="submit" className="btn-primary" disabled={post.isPending || !title.trim() || !content.trim()}>
            {t("Gửi cho cả lớp", "Send to all learners")}
          </button>
        </form>
      )}
      <ul className="space-y-3">
        {data?.map((a) => (
          <li key={a.id} className="border-l-2 border-accent-500 bg-paper-100 px-4 py-3">
            <div className="flex flex-wrap items-baseline gap-2">
              <strong className="break-words text-ink-900">{a.title}</strong>
              <span className="text-sm text-ink-500">{formatDate(a.createdAt)}</span>
              {canManage && (
                <button type="button" className="btn-ghost ml-auto !p-1 text-danger-700" disabled={remove.isPending} onClick={() => window.confirm(t("Xóa thông báo này?", "Delete this announcement?")) && remove.mutate(a.id)}>
                  {t("Xóa", "Delete")}
                </button>
              )}
            </div>
            <p className="mt-1 whitespace-pre-line break-words text-ink-700">{a.content}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
