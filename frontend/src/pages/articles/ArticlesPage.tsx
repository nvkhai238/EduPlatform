import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { ArticleCard } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader, inputClass } from "@/components/common";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";

export default function ArticlesPage() {
  const { t } = useLanguage();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["articles", search],
    queryFn: async () => (await api.get<ArticleCard[]>("/articles", { params: { q: search || undefined } })).data,
  });

  return (
    <div className="space-y-6">
      <PageHeader eyebrow={t("Góc tri thức", "Insights")} title={t("Bài viết chuyên sâu", "In-depth articles")} description={t("Kiến thức thực tiễn và phương pháp học từ giảng viên của EduPlatform.", "Practical knowledge and learning methods from EduPlatform instructors.")} />
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(q.trim());
        }}
      >
        <label htmlFor="article-search" className="sr-only">
          {t("Tìm kiếm bài viết", "Search articles")}
        </label>
        <input id="article-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Tìm bài viết...", "Search articles...")} className={inputClass} />
        <button type="submit" className="btn-primary gap-2">
          <Search className="h-4 w-4" />
          <span className="hidden sm:inline">{t("Tìm kiếm", "Search")}</span>
        </button>
      </form>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error, t("Không thể tải dữ liệu. Vui lòng thử lại.", "Could not load data. Please try again."))} />
      ) : !data?.length ? (
        <EmptyState title={t("Chưa tìm thấy bài viết", "No articles found")} />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {data.map((a) => (
            <Link key={a.id} to={`/articles/${a.slug}`} className="card group flex flex-col transition hover:-translate-y-0.5">
              {a.coverImage && <img src={a.coverImage} alt="" className="mb-4 h-40 w-full rounded-xl object-cover" />}
              {a.category && <span className="text-xs font-semibold uppercase tracking-wide text-teal-700">{a.category.name}</span>}
              <h2 className="mt-1 text-lg font-bold text-zinc-900 group-hover:text-teal-800">{a.title}</h2>
              {a.excerpt && <p className="mt-2 line-clamp-3 text-sm text-zinc-600">{a.excerpt}</p>}
              <p className="mt-auto pt-4 text-xs text-zinc-500">
                {a.author.name} · {formatDate(a.publishedAt)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
