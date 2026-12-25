import { Award } from "lucide-react";
import { useLanguage } from "@/lib/i18n";
import type { Badge } from "@/lib/types";

const DAY = 86400000;
const WEEKS = 18;
/** Same Vietnamese calendar day the server records. */
const dayKey = (ms: number) => new Date(ms + 7 * 3600 * 1000).toISOString().slice(0, 10);
const shade = (count: number) => (!count ? "bg-paper-200" : count < 3 ? "bg-primary-200" : count < 6 ? "bg-primary-500" : "bg-primary-700");

function ActivityCalendar({ activity }: { activity: { day: string; count: number }[] }) {
  const { t } = useLanguage();
  const counts = new Map(activity.map((a) => [a.day, a.count]));
  // Columns are weeks starting on Monday; the last one ends today.
  const weekday = (new Date(`${dayKey(Date.now())}T00:00:00Z`).getUTCDay() + 6) % 7;
  const length = (WEEKS - 1) * 7 + weekday + 1;
  const days = Array.from({ length }, (_, i) => dayKey(Date.now() - (length - 1 - i) * DAY));
  const active = days.filter((day) => counts.has(day)).length;
  return (
    <div>
      <p className="text-sm text-ink-600">{t(`Bạn đã học ${active} ngày trong ${WEEKS} tuần gần đây.`, `You studied on ${active} days in the last ${WEEKS} weeks.`)}</p>
      <div aria-hidden="true" className="mt-3 grid grid-flow-col grid-rows-7 justify-start gap-1">
        {days.map((day) => (
          <span key={day} title={`${day}: ${counts.get(day) || 0}`} className={`h-3 w-3 rounded-sm ${shade(counts.get(day) || 0)}`} />
        ))}
      </div>
    </div>
  );
}

export default function Achievements({ activity, badges }: { activity: { day: string; count: number }[]; badges: Badge[] }) {
  const { t } = useLanguage();
  const labels: Record<string, string> = {
    "first-lesson": t("Hoàn thành bài học đầu tiên", "Finish your first lesson"),
    "ten-lessons": t("Hoàn thành 10 bài học", "Finish 10 lessons"),
    "first-course": t("Hoàn thành một khóa học", "Finish a course"),
    "week-streak": t("Học 7 ngày liên tiếp", "Study 7 days in a row"),
    "perfect-quiz": t("Đạt 100% một bài kiểm tra", "Score 100% on a quiz"),
    helper: t("Trả lời 5 câu hỏi của học viên khác", "Answer 5 questions from other learners"),
  };
  return (
    <section className="card grid gap-6 lg:grid-cols-2">
      <div>
        <h2 className="font-display text-2xl">{t("Nhịp học", "Study rhythm")}</h2>
        <ActivityCalendar activity={activity} />
      </div>
      <div>
        <h2 className="font-display text-2xl">{t("Huy hiệu", "Badges")}</h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {badges.map((b) => (
            <li key={b.id} className={`flex items-center gap-2 rounded border px-3 py-2 text-sm ${b.earned ? "border-accent-500 bg-accent-100 text-accent-700" : "border-paper-300 text-ink-500"}`}>
              <Award className="shrink-0" />
              <span className="min-w-0 flex-1">{labels[b.id]}</span>
              <span className="tabular-nums">{b.earned ? t("Đạt", "Earned") : `${b.value}/${b.target}`}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
