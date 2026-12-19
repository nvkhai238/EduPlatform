import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Pencil } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Article } from "@/lib/types";
import { ErrorBox, Loading } from "@/components/common";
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
  const paragraphs = data.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const firstParagraph = paragraphs.findIndex((p) => !p.startsWith("> "));

  return (
    <article className="mx-auto max-w-[720px] space-y-7 pb-6">
      <Link to="/articles" className="btn-ghost inline-flex items-center gap-2">
        <ArrowLeft size={15} />
        {t("Tất cả bài viết", "All articles")}
      </Link>
      <header className="border-y-4 border-double border-paper-300 py-6 sm:py-8">
        <div className="flex flex-wrap items-center gap-3">
          <p className="eyebrow">{data.category?.name || t("Góc tri thức", "Insights")}</p>
          {data.status === "DRAFT" && (
            <span className="rounded-full bg-accent-100 px-3 py-1 text-xs font-semibold text-accent-700">{t("Bản nháp", "Draft")}</span>
          )}
        </div>
        <h1 className="mt-3 break-words font-display text-4xl leading-tight sm:text-5xl">{data.title}</h1>
        {data.excerpt && <p className="mt-4 text-xl leading-relaxed text-ink-600">{data.excerpt}</p>}
        <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-500">
          {data.publishedAt && <time dateTime={data.publishedAt}>{formatDate(data.publishedAt)}</time>}
          <span>
            {data.readingMinutes} {t("phút đọc", "min read")}
          </span>
          {data.canManage && (
            <Link to={`/studio/articles/${data.id}`} className="btn-ghost inline-flex items-center gap-1">
              <Pencil size={14} />
              {t("Chỉnh sửa", "Edit")}
            </Link>
          )}
        </div>
      </header>
      {data.coverImage && (
        <img
          src={data.coverImage}
          alt=""
          onError={(e) => {
            e.currentTarget.hidden = true;
          }}
          className="max-h-[25rem] w-full rounded border border-paper-300 object-cover"
        />
      )}
      <div className="prose-vintage mx-auto">
        {paragraphs.map((paragraph, i) =>
          paragraph.startsWith("> ") ? (
            <blockquote key={i} className="my-5 border-l-2 border-accent-500 pl-5 font-display text-2xl italic text-primary-700">
              {paragraph.replace(/^> ?/gm, "")}
            </blockquote>
          ) : (
            <p
              key={i}
              className={`whitespace-pre-line ${i === firstParagraph ? "first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:font-display first-letter:text-[5.1rem] first-letter:font-semibold first-letter:leading-[.86] first-letter:text-primary-700" : ""}`}
            >
              {paragraph}
            </p>
          ),
        )}
      </div>
      <footer className="border-t border-paper-300 py-5">
        <p className="eyebrow">{t("Tác giả", "Author")}</p>
        <p className="mt-1 font-display text-xl">{data.author.name}</p>
        {data.author.bio && <p className="mt-2 text-ink-600">{data.author.bio}</p>}
      </footer>
    </article>
  );
}
