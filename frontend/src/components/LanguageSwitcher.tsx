import { useLanguage } from "@/lib/i18n";

export default function LanguageSwitcher() {
  const { lang, setLang, t } = useLanguage();

  return (
    <div role="group" aria-label={t("Ngôn ngữ", "Language")} className="inline-flex h-9 w-[76px] shrink-0 items-center rounded-lg border border-stone-200 bg-white p-0.5 text-xs font-medium">
      {(["vi", "en"] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={lang === option}
          onClick={() => setLang(option)}
          className={`flex-1 rounded-md py-1.5 uppercase leading-none transition-colors ${lang === option ? "bg-[#E8F3F0] text-teal-800" : "text-zinc-500 hover:text-zinc-800"}`}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
