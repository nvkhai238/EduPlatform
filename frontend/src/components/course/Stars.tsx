import { Star } from "lucide-react";
import { useLanguage } from "@/lib/i18n";

export function Stars({ value }: { value: number }) {
  const { t } = useLanguage();
  return (
    <span role="img" aria-label={t(`${value} trên 5 sao`, `${value} out of 5 stars`)} className="inline-flex text-accent-500">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} className={`h-4 w-4 ${n <= Math.round(value) ? "fill-current" : ""}`} />
      ))}
    </span>
  );
}

export function StarInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const { t } = useLanguage();
  return (
    <fieldset className="inline-flex text-accent-500">
      <legend className="mb-1.5 text-sm font-semibold text-ink-700">{t("Số sao", "Rating")}</legend>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className="cursor-pointer rounded p-1 focus-within:outline focus-within:outline-2 focus-within:outline-primary-700">
          <input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
          <span className="sr-only">{t(`${n} sao`, n === 1 ? "1 star" : `${n} stars`)}</span>
          <Star aria-hidden="true" className={`!h-6 !w-6 ${n <= value ? "fill-current" : ""}`} />
        </label>
      ))}
    </fieldset>
  );
}
