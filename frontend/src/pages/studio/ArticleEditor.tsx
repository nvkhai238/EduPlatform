import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Article, ArticleStatus, Category } from "@/lib/types";
import { ErrorBox, Loading, PageHeader, Prose, inputClass, labelClass } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

type Form = { title: string; excerpt: string; content: string; coverImage: string; categoryId: string };

function Editor({ article }: { article?: Article }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const categories = useQuery({ queryKey: ["categories"], queryFn: async () => (await api.get<Category[]>("/courses/categories")).data });
  const [preview, setPreview] = useState(false);
  const [form, setForm] = useState<Form>({
    title: article?.title || "",
    excerpt: article?.excerpt || "",
    content: article?.content || "",
    coverImage: article?.coverImage || "",
    categoryId: article?.categoryId || "",
  });
  const set = (key: keyof Form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: async (status: ArticleStatus) => {
      const body = { ...form, status, excerpt: form.excerpt.trim() || null, coverImage: form.coverImage.trim() || null, categoryId: form.categoryId || null };
      return (article ? await api.patch(`/articles/${article.id}`, body) : await api.post("/articles", body)).data as { id: string; slug: string };
    },
    onSuccess: (saved, status) => {
      toast.success(status === "PUBLISHED" ? t("Đã xuất bản bài viết", "Article published") : t("Đã lưu bản nháp", "Draft saved"));
      queryClient.invalidateQueries({ queryKey: ["studio-articles"] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({ queryKey: ["studio-article", saved.id] });
      if (!article) navigate(`/studio/articles/${saved.id}`, { replace: true });
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  const valid = form.title.trim() && form.content.trim();

  return (
    <div className="space-y-6">
      <Link to="/studio/articles" className="inline-flex items-center gap-1 text-sm font-semibold text-primary-700 hover:text-primary-600">
        <ArrowLeft className="h-4 w-4" /> {t("Tất cả bài viết", "All articles")}
      </Link>
      <PageHeader
        eyebrow={article ? `${t("Bài viết", "Article")} - ${article.status === "PUBLISHED" ? t("đã xuất bản", "published") : t("bản nháp", "draft")}` : t("Bài viết", "Article")}
        title={article ? t("Chỉnh sửa bài viết", "Edit article") : t("Bài viết mới", "New article")}
        actions={
          <button type="button" className="btn-secondary" onClick={() => setPreview((p) => !p)}>
            {preview ? t("Quay lại chỉnh sửa", "Back to editing") : t("Xem trước", "Preview")}
          </button>
        }
      />
      {preview ? (
        <article className="card mx-auto max-w-[720px] space-y-4">
          <h2 className="font-display text-3xl font-semibold text-ink-900">{form.title || t("Chưa có tiêu đề", "Untitled")}</h2>
          {form.excerpt && <p className="text-lg text-ink-600">{form.excerpt}</p>}
          <Prose text={form.content} />
        </article>
      ) : (
        <form className="grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]" onSubmit={(e) => e.preventDefault()}>
          <div className="card min-w-0 space-y-4">
            <div>
              <label htmlFor="a-title" className={labelClass}>
                {t("Tiêu đề", "Title")}
              </label>
              <input id="a-title" value={form.title} onChange={(e) => set("title", e.target.value)} className={inputClass} />
            </div>
            <div>
              <label htmlFor="a-excerpt" className={labelClass}>
                {t("Tóm tắt", "Excerpt")}
              </label>
              <input id="a-excerpt" value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} maxLength={500} className={inputClass} />
            </div>
            <div>
              <label htmlFor="a-content" className={labelClass}>
                {t("Nội dung (để trống một dòng giữa các đoạn)", "Content (leave a blank line between paragraphs)")}
              </label>
              <textarea id="a-content" rows={16} value={form.content} onChange={(e) => set("content", e.target.value)} className={inputClass} />
            </div>
          </div>
          <div className="card min-w-0 space-y-4">
            <div>
              <label htmlFor="a-cat" className={labelClass}>
                {t("Danh mục", "Category")}
              </label>
              <select id="a-cat" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={inputClass}>
                <option value="">{t("Không có", "None")}</option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="a-cover" className={labelClass}>
                {t("URL ảnh bìa", "Cover image URL")}
              </label>
              <input id="a-cover" type="url" value={form.coverImage} onChange={(e) => set("coverImage", e.target.value)} className={inputClass} />
            </div>
          </div>
        </form>
      )}
      <div className="flex flex-wrap gap-2 border-t border-paper-300 pt-4">
        <button type="button" className="btn-primary" disabled={!valid || save.isPending} onClick={() => save.mutate("PUBLISHED")}>
          {article?.status === "PUBLISHED" ? t("Cập nhật", "Update") : t("Xuất bản", "Publish")}
        </button>
        <button type="button" className="btn-secondary" disabled={!valid || save.isPending} onClick={() => save.mutate("DRAFT")}>
          {article?.status === "PUBLISHED" ? t("Gỡ xuất bản và lưu bản nháp", "Unpublish and save draft") : t("Lưu bản nháp", "Save draft")}
        </button>
      </div>
    </div>
  );
}

export default function ArticleEditor() {
  const { t } = useLanguage();
  const { id } = useParams();
  const isNew = !id || id === "new";
  const article = useQuery({
    queryKey: ["studio-article", id],
    queryFn: async () => (await api.get<Article>(`/articles/${id}`)).data,
    enabled: !isNew,
  });

  if (isNew) return <Editor />;
  if (article.isLoading) return <Loading />;
  if (article.error || !article.data) return <ErrorBox message={apiError(article.error, t("Không tìm thấy bài viết.", "Article not found."))} />;
  if (!article.data.canManage) return <ErrorBox message={t("Bạn chỉ có thể chỉnh sửa bài viết của mình.", "You can only edit your own articles.")} />;
  return <Editor key={article.data.updatedAt} article={article.data} />;
}
