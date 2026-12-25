import type { ReactNode } from "react";
import type { Level } from "@/lib/types";
import { useLanguage } from "@/lib/i18n";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="border-b-[5px] border-double border-paper-300 pb-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="mt-2 break-words">{title}</h1>
          {description && <div className="mt-3 max-w-[68ch] text-ink-600">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  );
}

const LEVEL_STYLE: Record<Level, string> = {
  BEGINNER: "bg-olive-100 text-olive-700",
  INTERMEDIATE: "bg-accent-100 text-accent-700",
  ADVANCED: "bg-primary-100 text-primary-700",
};
export function LevelBadge({ level }: { level: Level }) {
  const { t } = useLanguage();
  const label = { BEGINNER: t("Cơ bản", "Beginner"), INTERMEDIATE: t("Trung cấp", "Intermediate"), ADVANCED: t("Nâng cao", "Advanced") }[level];
  return <span className={`small-caps inline-block shrink-0 whitespace-nowrap rounded-full px-3 py-0.5 text-sm ${LEVEL_STYLE[level]}`}>{label}</span>;
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const { t } = useLanguage();
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="h-1.5 overflow-hidden bg-paper-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label || t("Tiến độ", "Progress")}>
        <div className="h-full bg-primary-700" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Loading({ label }: { label?: string }) {
  const { t } = useLanguage();
  return (
    <div className="mx-auto my-8 w-full max-w-md space-y-3 p-5 text-center text-sm text-ink-600" role="status">
      <div aria-hidden="true" className="mx-auto h-2 w-2/3 bg-paper-200" />
      {label ?? t("Đang tải...", "Loading...")}
    </div>
  );
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="border-y border-paper-300 bg-paper-50 px-6 py-10 text-center">
      <div className="ornament mb-5" aria-hidden="true" /><p className="font-display text-xl italic text-ink-900">{title}</p>
      {children && <div className="mt-4 text-sm text-ink-600 [&_a]:btn-secondary">{children}</div>}
    </div>
  );
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <p className="rounded border-l-[3px] border-danger-700 bg-danger-100 px-4 py-3 text-sm text-danger-700" role="alert">
      {message}
    </p>
  );
}

/** Renders plain text with blank-line separated paragraphs (lesson and article bodies). */
export function CodeBlock({ code }: { code: string }) {
  return (
    <pre tabIndex={0} className="overflow-x-auto rounded border border-paper-300 bg-paper-100 p-4 font-mono text-sm leading-relaxed text-ink-900">
      <code>{code}</code>
    </pre>
  );
}

/** Plain text with `code` in backticks, which AI comments and lessons often use. */
export function InlineCode({ text }: { text: string }) {
  return <>{text.split(/`([^`\n]+)`/).map((part, i) => (i % 2 ? <code key={i} className="rounded bg-paper-200 px-1 text-[0.9em]">{part}</code> : part))}</>;
}

/** Plain paragraphs plus ``` fenced code blocks. */
export function Prose({ text }: { text: string }) {
  // With one capture group, split() puts code at the odd indexes.
  const parts = text.split(/^```\w*\n([\s\S]*?)\n```$/m);
  return (
    <div className="prose-vintage">
      {parts.map((part, i) =>
        i % 2 ? (
          <CodeBlock key={i} code={part} />
        ) : (
          part
            .split(/\n{2,}/)
            .filter((p) => p.trim())
            .map((paragraph, j) => (
              <p key={`${i}-${j}`} className="whitespace-pre-line">
                <InlineCode text={paragraph.trim()} />
              </p>
            ))
        ),
      )}
    </div>
  );
}

export const inputClass = "input";
export const labelClass = "mb-1.5 block text-sm font-semibold text-ink-700";
