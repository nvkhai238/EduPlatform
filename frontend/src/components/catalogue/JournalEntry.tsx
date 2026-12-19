import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { PublishedArticleCard } from "@/lib/types";

export function JournalEntry({ article, heading: Heading = "h2" }: { article: PublishedArticleCard; heading?: "h2" | "h3" }) {
  const { t } = useLanguage();
  return (
    <article className="group border-t border-paper-300 py-5 sm:py-7">
      <div className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="eyebrow flex flex-wrap items-center gap-x-2">
            {article.publishedAt && <time dateTime={article.publishedAt}>{formatDate(article.publishedAt)}</time>}
            {article.category && <span className="text-ink-500">{article.category.name}</span>}
          </p>
          <Heading className="mt-2 break-words font-display text-2xl leading-tight">
            <Link className="text-ink-900 hover:text-primary-700" to={`/articles/${article.slug}`}>
              {article.title}
            </Link>
          </Heading>
          {article.excerpt && <p className="mt-3 line-clamp-3 text-ink-600">{article.excerpt}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <Link to={`/articles/${article.slug}`} className="btn-ghost inline-flex items-center gap-2">
              {t("Đọc bài viết", "Read article")} <ArrowRight size={14} />
            </Link>
            <span className="text-ink-500">{article.author.name} · {article.readingMinutes} {t("phút đọc", "min read")}</span>
          </div>
        </div>
        {article.coverImage && (
          <img
            src={article.coverImage}
            alt=""
            loading="lazy"
            onError={(e) => {
              e.currentTarget.hidden = true;
            }}
            className="mt-1 aspect-[4/5] w-16 shrink-0 rounded-sm object-cover sm:w-24"
          />
        )}
      </div>
    </article>
  );
}
