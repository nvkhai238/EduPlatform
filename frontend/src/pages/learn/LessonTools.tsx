import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Layers, MessageSquare, StickyNote } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import { useHashTarget } from "@/lib/useHashTarget";
import LessonCards from "./LessonCards";
import LessonDiscussion from "./LessonDiscussion";
import LessonNote from "./LessonNote";

/** Note, discussion and flashcards under a lesson. Notifications link here with #discussion. */
export default function LessonTools({ lessonId, canDraft }: { lessonId: string; canDraft: boolean }) {
  const { t } = useLanguage();
  const { hash, key } = useLocation();
  const target = useHashTarget<HTMLElement>("discussion");
  const [tab, setTab] = useState<"note" | "discussion" | "cards">("note");
  useEffect(() => {
    if (hash === "#discussion") setTab("discussion");
  }, [hash, key]);
  const tabs = [
    { id: "note", label: t("Ghi chú", "Note"), Icon: StickyNote },
    { id: "discussion", label: t("Hỏi đáp", "Discussion"), Icon: MessageSquare },
    { id: "cards", label: t("Thẻ ghi nhớ", "Flashcards"), Icon: Layers },
  ] as const;

  return (
    <section ref={target} aria-label={t("Công cụ học tập", "Study tools")} className="card scroll-mt-24 space-y-4">
      <div className="flex flex-wrap gap-x-2 border-b border-paper-300">
        {tabs.map(({ id, label, Icon }) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`small-caps -mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 ${tab === id ? "border-accent-500 text-primary-700" : "border-transparent text-ink-600 hover:text-primary-600"}`}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      {tab === "note" && <LessonNote lessonId={lessonId} />}
      {tab === "discussion" && <LessonDiscussion lessonId={lessonId} />}
      {tab === "cards" && <LessonCards lessonId={lessonId} canDraft={canDraft} />}
    </section>
  );
}
