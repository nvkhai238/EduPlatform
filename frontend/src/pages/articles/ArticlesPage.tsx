import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import api, { apiError } from "@/lib/api";
import type { PublishedArticleCard } from "@/lib/types";
import { EmptyState, ErrorBox, Loading, PageHeader, inputClass } from "@/components/common";
import { JournalEntry } from "@/components/catalogue/JournalEntry";
import { useLanguage } from "@/lib/i18n";

export default function ArticlesPage() {
  const { t } = useLanguage();
  const [q, setQ] = useState("");
  const [search, setSearch] = useState("");
  const { data, isLoading, error } = useQuery({
    queryKey: ["articles", search],
    queryFn: async () => (await api.get<PublishedArticleCard[]>("/articles", { params: { q: search || undefined } })).data,
  });
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Góc tri thức", "Insights")}
        title={t("Bài viết chuyên sâu", "In-depth articles")}
        description={t(
          "Kiến thức thực tiễn và phương pháp học từ giảng viên của EduPlatform.",
          "Practical knowledge and learning methods from EduPlatform instructors.",
        )}
      />
      <form
        className="flex max-w-lg gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          setSearch(q.trim());
        }}
      >
        <label htmlFor="article-search" className="sr-only">
          {t("Tìm kiếm bài viết", "Search articles")}
        </label>
        <input
          id="article-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Tìm bài viết...", "Search articles...")}
          className={`${inputClass} min-w-0`}
        />
        <button className="btn-primary gap-2">
          <Search size={16} />
          {t("Tìm kiếm", "Search")}
        </button>
      </form>
      {isLoading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={apiError(error, t("Không thể tải dữ liệu. Vui lòng thử lại.", "Could not load data. Please try again."))} />
      ) : !data?.length ? (
        <EmptyState title={t("Chưa tìm thấy bài viết", "No articles found")}>
          <button
            className="btn-secondary mt-2"
            type="button"
            onClick={() => {
              setQ("");
              setSearch("");
            }}
          >
            {t("Tất cả bài viết", "All articles")}
          </button>
        </EmptyState>
      ) : (
        <div className="grid gap-x-8 md:grid-cols-2">
          {data.map((article) => (
            <JournalEntry key={article.id} article={article} />
          ))}
        </div>
      )}
    </div>
  );
}
