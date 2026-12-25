import { BookOpen, Star, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { LevelBadge } from "@/components/common";
import SaveButton from "@/components/course/SaveButton";
import { useLanguage } from "@/lib/i18n";
import { formatPrice } from "@/lib/format";
import type { CourseCard } from "@/lib/types";
import { useState } from "react";
import study from "@/assets/jerome-study.webp";

export function CourseEntry({ course, heading: Heading = "h2" }: { course: CourseCard; heading?: "h2" | "h3" }) {
  const { t } = useLanguage();
  const [failedThumbnail, setFailedThumbnail] = useState<string | null>(null);
  const useStudy = !course.thumbnail || course.thumbnail === failedThumbnail;
  const category = course.category?.name || t("Tổng hợp", "General");
  return (
    <article className="card group relative flex min-w-0 flex-col overflow-hidden !p-0 hover:border-primary-500">
      <div className="relative aspect-[2/1] overflow-hidden border-b border-paper-300 bg-paper-100">
        <img
          src={useStudy ? study : course.thumbnail!}
          alt={useStudy ? t("Tranh khắc Thánh Giêrônimô ngồi viết bên bàn.", "Engraving of Saint Jerome writing at his desk.") : ""}
          loading="lazy"
          onError={() => setFailedThumbnail(course.thumbnail)}
          className="h-full w-full object-cover"
        />
        <SaveButton courseId={course.id} title={course.title} className="absolute right-2 top-2 inline-flex items-center gap-1 rounded border border-paper-300 bg-card px-2 py-1 text-xs text-primary-700 hover:bg-paper-100" />
        <div className="absolute inset-x-0 top-0 h-0.5 bg-accent-500 opacity-0 group-hover:opacity-100" />
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="eyebrow truncate" title={category}>{category}</p>
          <LevelBadge level={course.level} />
        </div>
        <Heading className="break-words font-display text-[1.35rem] leading-tight text-ink-900">{course.title}</Heading>
        <p className="mt-2 text-sm text-ink-500">
          {t("Giảng viên", "Instructor")} {course.teacher.name}
        </p>
        <p className="mb-4 mt-2 line-clamp-2 text-sm text-ink-600">{course.description}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-paper-300 pt-3 text-xs tabular-nums text-ink-500">
          <span className="inline-flex items-center gap-1">
            <BookOpen size={14} />
            {course._count.sections} {t("chương", "sections")}
          </span>
          <span className="inline-flex items-center gap-1">
            <Users size={14} />
            {course._count.enrollments}
            <span className="sr-only"> {t("học viên", "students")}</span>
          </span>
          {course.rating.average && (
            <span className="inline-flex items-center gap-1">
              <Star size={14} className="fill-current text-accent-500" />
              {course.rating.average}
              <span className="sr-only"> {t("trên 5 sao", "out of 5 stars")}</span>
            </span>
          )}
          <strong className="ml-auto text-base text-ink-900">{formatPrice(course.price)}</strong>
        </div>
        <Link to={`/courses/${course.id}`} className="btn-secondary mt-4 w-full">
          {t("Xem khóa học", "View course")}
        </Link>
      </div>
    </article>
  );
}
