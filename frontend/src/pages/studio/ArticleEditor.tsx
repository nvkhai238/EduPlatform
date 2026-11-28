import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { Article, ArticleStatus, Category } from "@/lib/types";
import { ErrorBox, Loading, PageHeader, Prose, inputClass, labelClass } from "@/components/common";

type Form = { title: string; excerpt: string; content: string; coverImage: string; categoryId: string };

function Editor({ article }: { article?: Article }) {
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
      toast.success(status === "PUBLISHED" ? "Article published" : "Draft saved");
      queryClient.invalidateQueries({ queryKey: ["studio-articles"] });
      queryClient.invalidateQueries({ queryKey: ["articles"] });
      queryClient.invalidateQueries({ queryKey: ["studio-article", saved.id] });
      if (!article) navigate(`/studio/articles/${saved.id}`, { replace: true });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  const valid = form.title.trim() && form.content.trim();

  return (
    <div className="space-y-6">
      <Link to="/studio/articles" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-900">
        <ArrowLeft className="h-4 w-4" /> All articles
      </Link>
      <PageHeader
        eyebrow={article ? `Article - ${article.status === "PUBLISHED" ? "published" : "draft"}` : "Article"}
        title={article ? "Edit article" : "New article"}
        actions={
          <button type="button" className="btn-secondary" onClick={() => setPreview((p) => !p)}>
            {preview ? "Back to editor" : "Preview"}
          </button>
        }
      />
      {preview ? (
        <article className="card space-y-4">
          <h1 className="text-3xl font-extrabold text-slate-900">{form.title || "Untitled"}</h1>
          {form.excerpt && <p className="text-lg text-slate-600">{form.excerpt}</p>}
          <Prose text={form.content} />
        </article>
      ) : (
        <form className="card space-y-4" onSubmit={(e) => e.preventDefault()}>
          <div>
            <label htmlFor="a-title" className={labelClass}>
              Title
            </label>
            <input id="a-title" value={form.title} onChange={(e) => set("title", e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="a-excerpt" className={labelClass}>
              Excerpt
            </label>
            <input id="a-excerpt" value={form.excerpt} onChange={(e) => set("excerpt", e.target.value)} maxLength={500} className={inputClass} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="a-cat" className={labelClass}>
                Category
              </label>
              <select id="a-cat" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)} className={inputClass}>
                <option value="">None</option>
                {categories.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="a-cover" className={labelClass}>
                Cover image URL
              </label>
              <input id="a-cover" type="url" value={form.coverImage} onChange={(e) => set("coverImage", e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <label htmlFor="a-content" className={labelClass}>
              Content (blank line between paragraphs)
            </label>
            <textarea id="a-content" rows={16} value={form.content} onChange={(e) => set("content", e.target.value)} className={inputClass} />
          </div>
        </form>
      )}
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={!valid || save.isPending} onClick={() => save.mutate("PUBLISHED")}>
          {article?.status === "PUBLISHED" ? "Update" : "Publish"}
        </button>
        <button type="button" className="btn-secondary" disabled={!valid || save.isPending} onClick={() => save.mutate("DRAFT")}>
          {article?.status === "PUBLISHED" ? "Unpublish and save as draft" : "Save draft"}
        </button>
      </div>
    </div>
  );
}

export default function ArticleEditor() {
  const { id } = useParams();
  const isNew = !id || id === "new";
  const article = useQuery({
    queryKey: ["studio-article", id],
    queryFn: async () => (await api.get<Article>(`/articles/${id}`)).data,
    enabled: !isNew,
  });

  if (isNew) return <Editor />;
  if (article.isLoading) return <Loading />;
  if (article.error || !article.data) return <ErrorBox message={apiError(article.error, "Article not found.")} />;
  if (!article.data.canManage) return <ErrorBox message="You can only edit your own articles." />;
  return <Editor key={article.data.updatedAt} article={article.data} />;
}
