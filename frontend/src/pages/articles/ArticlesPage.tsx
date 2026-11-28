import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { ArticleCard } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader, inputClass } from "@/components/common";
import { formatDate } from "@/lib/format";

export default function ArticlesPage() {
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["articles", search],
    queryFn: async () => (await api.get<ArticleCard[]>("/articles", { params: { q: search || undefined } })).data,
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Knowledge hub" title="Articles" description="Guides and study tips written by our instructors." />
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(q.trim());
        }}
      >
        <label htmlFor="article-search" className="sr-only">
          Search articles
        </label>
        <input id="article-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search articles" className={inputClass} />
        <button type="submit" className="btn-primary gap-2">
          <Search className="h-4 w-4" />
          <span className="hidden sm:inline">Search</span>
        </button>
      </form>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error)} />
      ) : !data?.length ? (
        <EmptyState title="No articles found" />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data.map((a) => (
            <Link key={a.id} to={`/articles/${a.slug}`} className="card group flex flex-col transition hover:-translate-y-0.5">
              {a.coverImage && <img src={a.coverImage} alt="" className="mb-4 h-40 w-full rounded-xl object-cover" />}
              {a.category && <span className="text-xs font-semibold uppercase tracking-wide text-blue-700">{a.category.name}</span>}
              <h2 className="mt-1 text-lg font-bold text-slate-900 group-hover:text-blue-800">{a.title}</h2>
              {a.excerpt && <p className="mt-2 line-clamp-3 text-sm text-slate-600">{a.excerpt}</p>}
              <p className="mt-auto pt-4 text-xs text-slate-500">
                {a.author.name} - {formatDate(a.publishedAt)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
