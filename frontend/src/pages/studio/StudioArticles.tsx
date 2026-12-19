import StudioTable from "./StudioTable";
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
        <EmptyState title={t("Chưa có bài viết", "No articles yet")}>
          <Link to="/studio/articles/new" className="btn-secondary">{t("Bài viết mới", "New article")}</Link>
        </EmptyState>
      ) : (
        <StudioTable
          title={t("Bài viết", "Articles")}
          columns={[t("Bài viết", "Article"), t("Trạng thái", "Status"), t("Thao tác", "Actions")]}
        >
          {data.map((a) => (
            <tr key={a.id}>
              <td className="px-4 py-3">
                <h2 className="font-display text-lg font-semibold text-ink-900">{a.title}</h2>
                <p className="mt-1 text-xs text-ink-500">
                  {a.author.name} - {t("cập nhật", "updated")} {formatDate(a.updatedAt)}
                  {a.category && ` - ${a.category.name}`}
                </p>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <span className={`rounded-full tracking-wide [font-variant-caps:all-small-caps] px-2.5 py-0.5 text-xs font-semibold ${a.status === "PUBLISHED" ? "bg-olive-100 text-olive-700" : "bg-accent-100 text-accent-700"}`}>{a.status === "PUBLISHED" ? t("Đã xuất bản", "Published") : t("Bản nháp", "Draft")}</span>
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-start gap-1">
                  <button type="button" className="btn-secondary !px-2.5 !py-1.5" onClick={() => toggle.mutate(a)} disabled={toggle.isPending}>
                    {a.status === "PUBLISHED" ? t("Gỡ xuất bản", "Unpublish") : t("Xuất bản", "Publish")}
                  </button>
                  <Link to={`/articles/${a.slug}`} className="btn-secondary !px-2.5 !py-1.5" aria-label={`${t("Xem trước", "Preview")} ${a.title}`}>
                    <Eye className="h-4 w-4" />
                  </Link>
                  <Link to={`/studio/articles/${a.id}`} className="btn-secondary !px-2.5 !py-1.5" aria-label={`${t("Chỉnh sửa", "Edit")} ${a.title}`}>
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button type="button" className="btn-danger !px-2.5 !py-1.5" aria-label={`${t("Xóa", "Delete")} ${a.title}`} onClick={() => window.confirm(`${t("Xóa", "Delete")} "${a.title}"?`) && remove.mutate(a.id)}>
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </StudioTable>
      )}
    </div>
  );
}
