import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell } from "lucide-react";
import api from "@/lib/api";
import { formatDate } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { AppNotification } from "@/lib/types";

type Inbox = { unread: number; items: AppNotification[] };

function describe({ type, data }: AppNotification, t: (vi: string, en: string) => string): [string, string?] {
  switch (type) {
    case "REVIEW":
      return [t(`${data.name} đánh giá ${data.rating} sao cho ${data.course}`, `${data.name} rated ${data.course} ${data.rating}/5`)];
    case "QUESTION":
      return [t(`${data.name} hỏi trong bài ${data.lesson}`, `${data.name} asked a question in ${data.lesson}`), data.excerpt];
    case "REPLY":
      return [t(`${data.name} trả lời câu hỏi của bạn trong bài ${data.lesson}`, `${data.name} answered your question in ${data.lesson}`), data.excerpt];
    case "ANNOUNCEMENT":
      return [t(`Thông báo mới từ ${data.course}`, `New announcement from ${data.course}`), data.title];
    case "CERTIFICATE":
      return [t(`Bạn đã nhận chứng chỉ ${data.course}`, `You earned the ${data.course} certificate`)];
    case "SUBMISSION":
      return [t(`${data.name} nộp bài ${data.lesson}, đang chờ bạn chấm`, `${data.name} submitted ${data.lesson} and is waiting for your grade`)];
    case "GRADED":
      return [t(`Giảng viên đã chấm bài ${data.lesson}: ${data.score}/100`, `Your instructor graded ${data.lesson}: ${data.score}/100`)];
  }
}

export default function NotificationBell() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { data } = useQuery({
    queryKey: ["notifications"],
    queryFn: async () => (await api.get<Inbox>("/notifications")).data,
    refetchInterval: 60_000,
  });
  const unread = data?.unread || 0;

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("click", onClick);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("click", onClick);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggle = async () => {
    setOpen(!open);
    if (open || !unread) return;
    // Items keep their unread mark until the next refresh, so the reader sees what is new.
    await api.post("/notifications/read").catch(() => {});
    queryClient.setQueryData<Inbox>(["notifications"], (inbox) => inbox && { ...inbox, unread: 0 });
  };

  return (
    <div ref={ref} className="relative">
      <button type="button" className="relative grid h-10 w-10 place-items-center rounded border border-paper-300 bg-card text-ink-700 hover:bg-paper-50" aria-expanded={open} aria-label={unread ? t(`Thông báo, ${unread} chưa đọc`, `Notifications, ${unread} unread`) : t("Thông báo", "Notifications")} onClick={toggle}>
        <Bell className="h-4 w-4" />
        {unread > 0 && <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 min-w-5 rounded-full bg-primary-700 px-1 text-center text-xs leading-5 text-card">{unread > 99 ? "99+" : unread}</span>}
      </button>
      {open && (
        <div className="fixed inset-x-4 top-20 z-50 max-h-[70vh] overflow-y-auto rounded border border-paper-300 bg-card shadow-float sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <h2 className="border-b border-paper-300 px-4 py-3 text-xl">{t("Thông báo", "Notifications")}</h2>
          {data?.items.length ? (
            <ul className="divide-y divide-paper-300">
              {data.items.map((n) => {
                const [text, detail] = describe(n, t);
                return (
                  <li key={n.id}>
                    <Link to={n.link} onClick={() => setOpen(false)} className={`block px-4 py-3 text-sm hover:bg-paper-100 ${n.readAt ? "text-ink-600" : "border-l-2 border-accent-500 bg-paper-50 text-ink-900"}`}>
                      <span className="block break-words font-semibold">{text}</span>
                      {detail && <span className="mt-0.5 line-clamp-2 block break-words">{detail}</span>}
                      <span className="mt-0.5 block text-xs text-ink-500">{formatDate(n.createdAt)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-4 py-6 text-center text-sm text-ink-600">{t("Chưa có thông báo nào.", "No notifications yet.")}</p>
          )}
        </div>
      )}
    </div>
  );
}
