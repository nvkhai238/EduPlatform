import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Article } from "@/lib/types";
import { ErrorBox, Loading, Prose } from "@/components/common";
import { formatDate } from "@/lib/format";

export default function ArticleDetailPage() {
  const { slug } = useParams();
  const user = useAuth();
  const { data, isLoading, error } = useQuery({
    queryKey: ["article", slug, user?.id],
    queryFn: async () => (await api.get<Article>(`/articles/${slug}`)).data,
  });

  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorBox message={apiError(error, "Article not found.")} />;

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      <Link to="/articles" className="inline-flex items-center gap-1 text-sm font-semibold text-blue-700 hover:text-blue-900">
        <ArrowLeft className="h-4 w-4" />
        All articles
      </Link>
      <header className="space-y-3">
        {data.status === "DRAFT" && <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">Draft</span>}
        <h1 className="text-3xl font-extrabold text-slate-900 sm:text-4xl">{data.title}</h1>
        {data.excerpt && <p className="text-lg text-slate-600">{data.excerpt}</p>}
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
          <span>
            {data.author.name}
            {data.publishedAt && ` - ${formatDate(data.publishedAt)}`}
          </span>
          {data.canManage && (
            <Link to={`/studio/articles/${data.id}`} className="inline-flex items-center gap-1 font-semibold text-blue-700">
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Link>
          )}
        </div>
      </header>
      {data.coverImage && <img src={data.coverImage} alt="" className="w-full rounded-2xl object-cover" />}
      <div className="card">
        <Prose text={data.content} />
      </div>
    </article>
  );
}
