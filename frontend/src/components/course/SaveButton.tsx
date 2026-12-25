import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Bookmark } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { CourseCard } from "@/lib/types";
import { useLanguage } from "@/lib/i18n";

/** Saves a course for later. Hidden for visitors, who have nowhere to keep it. */
export default function SaveButton({ courseId, title, className }: { courseId: string; title: string; className: string }) {
  const { t } = useLanguage();
  const user = useAuth();
  const queryClient = useQueryClient();
  const saved = useQuery({
    queryKey: ["saved-courses"],
    queryFn: async () => (await api.get<CourseCard[]>("/saved-courses")).data,
    enabled: Boolean(user),
    staleTime: 60_000,
  });
  const isSaved = Boolean(saved.data?.some((c) => c.id === courseId));
  const toggle = useMutation({
    mutationFn: () => (isSaved ? api.delete(`/saved-courses/${courseId}`) : api.put(`/saved-courses/${courseId}`)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["saved-courses"] }),
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });
  if (!user) return null;

  return (
    <button type="button" className={className} aria-pressed={isSaved} aria-label={`${t("Lưu khóa học", "Save course")}: ${title}`} disabled={!saved.data || toggle.isPending} onClick={() => toggle.mutate()}>
      <Bookmark className={`h-4 w-4 ${isSaved ? "fill-current" : ""}`} />
      {isSaved ? t("Đã lưu", "Saved") : t("Lưu lại", "Save")}
    </button>
  );
}
