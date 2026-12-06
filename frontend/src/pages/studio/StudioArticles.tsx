import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { ArticleCard } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader } from "@/components/common";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

export default function StudioArticles() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["studio-articles"], queryFn: async () => (await api.get<ArticleCard[]>("/articles/mine")).data });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["studio-articles"] });
    queryClient.invalidateQueries({ queryKey: ["articles"] });
  };
  const toggle = useMutation({
    mutationFn: (a: ArticleCard) => api.patch(`/articles/${a.id}`, { status: a.status === "PUBLISHED" ? "DRAFT" : "PUBLISHED" }),
    onSuccess: (_r, a) => {
      toast.success(a.status === "PUBLISHED" ? t("Đã chuyển sang bản nháp", "Moved to draft") : t("Đã xuất bản", "Published"));
      refresh();
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/articles/${id}`),
    onSuccess: () => {
      toast.success(t("Đã xóa bài viết", "Article deleted"));
      refresh();
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Studio"
        title={t("Bài viết", "Articles")}
        actions={
          <Link to="/studio/articles/new" className="btn-primary gap-2">
            <Plus className="h-4 w-4" /> {t("Bài viết mới", "New article")}
          </Link>
        }
      />
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error, t("Không thể tải dữ liệu. Vui lòng thử lại.", "Could not load data. Please try again."))} />
      ) : !data?.length ? (
        <EmptyState title={t("Chưa có bài viết", "No articles yet")} />
      ) : (
        <ul className="space-y-3">
          {data.map((a) => (
            <li key={a.id} className="card flex flex-col gap-4 !p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-bold text-zinc-900">{a.title}</h2>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${a.status === "PUBLISHED" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>{a.status === "PUBLISHED" ? t("Đã xuất bản", "Published") : t("Bản nháp", "Draft")}</span>
                </div>
                <p className="mt-1 text-xs text-zinc-500">
                  {a.author.name} - {t("cập nhật", "updated")} {formatDate(a.updatedAt)}
                  {a.category && ` - ${a.category.name}`}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-secondary !px-3" onClick={() => toggle.mutate(a)} disabled={toggle.isPending}>
                  {a.status === "PUBLISHED" ? t("Gỡ xuất bản", "Unpublish") : t("Xuất bản", "Publish")}
                </button>
                <Link to={`/articles/${a.slug}`} className="btn-secondary !px-3" aria-label={`${t("Xem trước", "Preview")} ${a.title}`}>
                  <Eye className="h-4 w-4" />
                </Link>
                <Link to={`/studio/articles/${a.id}`} className="btn-secondary !px-3" aria-label={`${t("Chỉnh sửa", "Edit")} ${a.title}`}>
                  <Pencil className="h-4 w-4" />
                </Link>
                <button type="button" className="btn-secondary !px-3 text-red-600" aria-label={`${t("Xóa", "Delete")} ${a.title}`} onClick={() => window.confirm(`${t("Xóa", "Delete")} "${a.title}"?`) && remove.mutate(a.id)}>
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
