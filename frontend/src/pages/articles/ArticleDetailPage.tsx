import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Article } from "@/lib/types";
import { ErrorBox, Loading, Prose } from "@/components/common";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

export default function ArticleDetailPage() {
  const { t } = useLanguage();
  const { slug } = useParams();
  const user = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["article", slug, user?.id],
    queryFn: async () => (await api.get<Article>(`/articles/${slug}`)).data,
  });

  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox message={apiError(error, t("Không tìm thấy bài viết.", "Article not found."))} />;

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link to="/articles" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:text-teal-900">
        <ArrowLeft className="h-4 w-4" />
        {t("Tất cả bài viết", "All articles")}
      </Link>
      <section className="space-y-3">
        {data.status === "DRAFT" && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">{t("Bản nháp", "Draft")}</span>}
        <h1 className="text-3xl font-extrabold text-zinc-900 sm:text-4xl">{data.title}</h1>
        {data.excerpt && <p className="text-lg text-zinc-600">{data.excerpt}</p>}
        <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-500">
          <span>
            {data.author.name}
            {data.publishedAt && ` · ${formatDate(data.publishedAt)}`}
          </span>
          {data.canManage && (
            <Link to={`/studio/articles/${data.id}`} className="inline-flex items-center gap-1 font-semibold text-teal-700">
              <Pencil className="h-3.5 w-3.5" />
              {t("Chỉnh sửa", "Edit")}
            </Link>
          )}
        </div>
      </section>
      {data.coverImage && <img src={data.coverImage} alt="" className="w-full rounded-xl object-cover" />}
      <div className="card">
        <Prose text={data.content} />
      </div>
    </article>
  );
}
