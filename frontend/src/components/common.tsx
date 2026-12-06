import type { ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type { Level } from "@/lib/types";
import { useLanguage } from "@/lib/i18n";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <section className="border-b border-stone-200 pb-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">{eyebrow}</p>}
          <h1 className="mt-1 break-words text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">{title}</h1>
          {description && <div className="mt-2 max-w-3xl text-sm text-zinc-600 sm:text-base">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </section>
  );
}

const LEVEL_STYLE: Record<Level, string> = {
  BEGINNER: "bg-emerald-100 text-emerald-700",
  INTERMEDIATE: "bg-amber-100 text-amber-700",
  ADVANCED: "bg-rose-100 text-rose-700",
};
export function LevelBadge({ level }: { level: Level }) {
  const { t } = useLanguage();
  const label = { BEGINNER: t("Cơ bản", "Beginner"), INTERMEDIATE: t("Trung cấp", "Intermediate"), ADVANCED: t("Nâng cao", "Advanced") }[level];
  return <span className={`rounded-full px-3 py-1 text-xs font-medium ${LEVEL_STYLE[level]}`}>{label}</span>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const { t } = useLanguage();
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div>
      <div className="h-1.5 overflow-hidden rounded-full bg-stone-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label || t("Tiến độ", "Progress")}>
        <div className="h-full rounded-full bg-teal-600 transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Loading({ label = "Đang tải..." }: { label?: string }) {
  const { t } = useLanguage();
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-zinc-500" role="status">
      <Loader2 className="h-4 w-4 animate-spin" />
      {label === "Đang tải..." ? t("Đang tải...", "Loading...") : label}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-stone-300 bg-white/70 px-6 py-12 text-center">
      <p className="font-semibold text-zinc-800">{title}</p>
      {children && <div className="mt-2 text-sm text-zinc-500">{children}</div>}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
      {message}
    </p>
  );
}

/** Renders plain text with blank-line separated paragraphs (lesson and article bodies). */
export function Prose({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-[15px] leading-7 text-zinc-700">
      {text
        .split(/\n{2,}/)
        .filter((p) => p.trim())
        .map((paragraph, i) => (
          <p key={i} className="whitespace-pre-line">
            {paragraph}
          </p>
        ))}
    </div>
  );
}

export const inputClass = "w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-zinc-800 outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-100";
export const labelClass = "mb-1.5 block text-sm font-medium text-zinc-700";
