import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import api, { apiError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { LessonComment, LessonQuestion } from "@/lib/types";
import { ErrorBox, Loading, inputClass } from "@/components/common";

function CommentForm({ lessonId, parentId, label, onPosted }: { lessonId: string; parentId?: string; label: string; onPosted: () => void }) {
  const { t } = useLanguage();
  const [content, setContent] = useState("");
  const post = useMutation({
    mutationFn: () => api.post(`/lessons/${lessonId}/comments`, { content, parentId }),
    onSuccess: () => {
      setContent("");
      onPosted();
    },
    onError: (err) => toast.error(apiError(err, t("Chưa gửi được. Vui lòng thử lại.", "Could not post. Please try again."))),
  });
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        post.mutate();
      }}
    >
      <textarea aria-label={label} placeholder={label} rows={parentId ? 2 : 3} maxLength={4000} value={content} onChange={(e) => setContent(e.target.value)} className={inputClass} />
      <button type="submit" className="btn-primary" disabled={!content.trim() || post.isPending}>
        {parentId ? t("Gửi trả lời", "Post reply") : t("Gửi câu hỏi", "Post question")}
      </button>
    </form>
  );
}

export default function LessonDiscussion({ lessonId }: { lessonId: string }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const { data, isLoading, error } = useQuery({
    queryKey: ["comments", lessonId],
    queryFn: async () => (await api.get<LessonQuestion[]>(`/lessons/${lessonId}/comments`)).data,
  });
  const refresh = () => {
    setReplyTo(null);
    queryClient.invalidateQueries({ queryKey: ["comments", lessonId] });
  };
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/comments/${id}`),
    onSuccess: refresh,
    onError: (err) => toast.error(apiError(err, t("Chưa xóa được.", "Could not delete."))),
  });

  const comment = (c: LessonComment, warning: string) => (
    <>
      <p className="flex flex-wrap items-center gap-2 text-sm">
        <strong className="text-ink-900">{c.author.name}</strong>
        {c.author.isTeacher && <span className="small-caps rounded-full bg-primary-100 px-2 text-primary-700">{t("Giảng viên", "Instructor")}</span>}
        <span className="text-ink-500">{formatDate(c.createdAt)}</span>
        {c.canDelete && (
          <button type="button" className="btn-ghost ml-auto !p-1 text-danger-700" disabled={remove.isPending} onClick={() => window.confirm(warning) && remove.mutate(c.id)}>
            {t("Xóa", "Delete")}
          </button>
        )}
      </p>
      <p className="whitespace-pre-line break-words text-ink-700">{c.content}</p>
    </>
  );

  return (
    <div className="space-y-5">
      <CommentForm lessonId={lessonId} label={t("Bạn chưa hiểu chỗ nào trong bài này?", "What is unclear in this lesson?")} onPosted={refresh} />
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error, t("Không tải được phần hỏi đáp.", "Could not load the discussion."))} />
      ) : data?.length ? (
        <ul className="divide-y divide-paper-300 border-t border-paper-300">
          {data.map((q) => (
            <li key={q.id} className="space-y-3 py-4">
              {comment(q, t("Xóa câu hỏi này cùng các câu trả lời?", "Delete this question and its replies?"))}
              {q.replies.length > 0 && (
                <ul className="ml-3 space-y-3 border-l-2 border-paper-300 pl-4">
                  {q.replies.map((r) => (
                    <li key={r.id}>{comment(r, t("Xóa câu trả lời này?", "Delete this reply?"))}</li>
                  ))}
                </ul>
              )}
              {replyTo === q.id ? (
                <CommentForm lessonId={lessonId} parentId={q.id} label={t("Viết câu trả lời", "Write a reply")} onPosted={refresh} />
              ) : (
                <button type="button" className="btn-ghost !p-0" onClick={() => setReplyTo(q.id)}>
                  {t("Trả lời", "Reply")}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-600">{t("Chưa có câu hỏi nào cho bài học này.", "No questions about this lesson yet.")}</p>
      )}
    </div>
  );
}
