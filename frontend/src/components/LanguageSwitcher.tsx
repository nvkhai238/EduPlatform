import { useLanguage } from "@/lib/i18n";

export default function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage();

  return (
    <fieldset aria-label={t("Ngôn ngữ", "Language")} className="inline-flex h-9 w-[76px] shrink-0 items-center rounded border border-paper-200 bg-card p-0.5 text-sm font-semibold">
      {(["vi", "en"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={lang === option}
          onClick={() => setLang(option)}
          className={`flex-1 rounded py-1.5 uppercase leading-none transition-colors ${lang === option ? "bg-primary-700 text-card" : "text-ink-500 hover:text-ink-900"}`}
        >
          {option}
        </button>
      ))}
    </fieldset>
  );
}
