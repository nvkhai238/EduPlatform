import { FormEvent, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Map as MapIcon, MessageSquare, Pencil, Plus, Sparkles, Trash2, X } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { isStaff, useAuth } from "@/lib/auth";
import type { Conversation, Dashboard, LearningPath } from "@/lib/types";
import { PageHeader, inputClass, labelClass } from "@/components/common";
import TutorChat, { PathView } from "@/components/ai/TutorChat";
import { useLanguage } from "@/lib/i18n";

function ConversationItem({ c, active, onSelect, onDeleted }: { c: Conversation; active: boolean; onSelect: () => void; onDeleted: () => void }) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(c.title);

  const rename = useMutation({
    mutationFn: () => api.patch(`/ai/conversations/${c.id}`, { title: title.trim() }),
    onSuccess: () => {
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  const remove = useMutation({
    mutationFn: () => api.delete(`/ai/conversations/${c.id}`),
    onSuccess: () => {
      onDeleted();
      queryClient.invalidateQueries({ queryKey: ["ai-conversations"] });
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  if (editing) {
    const submit = (e: FormEvent) => {
      e.preventDefault();
      if (title.trim()) rename.mutate();
    };
    return (
      <li>
        <form onSubmit={submit} className="flex items-center gap-1 rounded bg-card p-1">
          <label htmlFor={`rename-${c.id}`} className="sr-only">
            {t("Tiêu đề cuộc trò chuyện", "Conversation title")}
          </label>
          <input id={`rename-${c.id}`} autoFocus value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === "Escape" && setEditing(false)} className="input min-w-0 flex-1 px-2 py-1 text-sm" />
          <button type="submit" className="rounded p-1.5 text-olive-700 hover:bg-olive-100" aria-label={t("Lưu tiêu đề", "Save title")} disabled={rename.isPending}>
            <Check className="h-4 w-4" />
          </button>
          <button type="button" className="rounded p-1.5 text-ink-500 hover:bg-paper-100" aria-label={t("Hủy đổi tên", "Cancel rename")} onClick={() => setEditing(false)}>
            <X className="h-4 w-4" />
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className={`group flex items-center gap-1 rounded ${active ? "border-l-2 border-accent-500 bg-primary-100 text-primary-800" : "text-ink-700 hover:bg-paper-100"}`}>
      <button type="button" onClick={onSelect} aria-current={active ? "true" : undefined} className="flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-sm">
        <MessageSquare className="h-4 w-4 shrink-0 opacity-70" />
        <span className="truncate">{c.title}</span>
      </button>
      <button type="button" className={`rounded p-1.5 ${active ? "hover:bg-primary-100" : "hover:bg-card"}`} aria-label={`${t("Đổi tên", "Rename")} ${c.title}`} onClick={() => setEditing(true)}>
        <Pencil className="h-3.5 w-3.5" />
      </button>
      <button type="button" className={`mr-1 rounded p-1.5 ${active ? "hover:bg-primary-100" : "text-danger-700 hover:bg-card"}`} aria-label={`${t("Xóa", "Delete")} ${c.title}`} onClick={() => window.confirm(`${t("Xóa", "Delete")} "${c.title}"?`) && remove.mutate()} disabled={remove.isPending}>
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </li>
  );
}

export default function AIAssistantPage() {
  const { t } = useLanguage();
  const user = useAuth();
  const staff = isStaff(user?.role);
  const [params] = useSearchParams();
  const [courseId, setCourseId] = useState(params.get("courseId") || "");
  // undefined until the list loads, then the latest conversation; null is a new, unsaved chat.
  const [activeId, setActiveId] = useState<string | null | undefined>(params.get("q") ? null : undefined);
  const [showList, setShowList] = useState(false);
  const [goal, setGoal] = useState("");
  const [hours, setHours] = useState(5);
  const studentPrompts = [t("Lập lộ trình học backend với 6 giờ mỗi tuần", "Build a backend learning path for 6 hours a week"), t("Giải thích sự khác nhau giữa INNER JOIN và LEFT JOIN", "Explain the difference between INNER JOIN and LEFT JOIN"), t("Tìm kiếm nhị phân hoạt động như thế nào?", "How does binary search work?"), t("Tôi nên học gì tiếp theo?", "What should I learn next?")];
  const staffPrompts = [t("Tạo bài kiểm tra 5 câu về useEffect", "Create a 5-question quiz about useEffect"), t("Học viên đang gặp khó ở bài nào?", "Which lessons are learners struggling with?"), t("Soạn đề cương bài học về xác thực JWT", "Draft a lesson outline on JWT authentication"), t("Gợi ý tiêu chí chấm cho dự án REST API nhỏ", "Suggest grading criteria for a small REST API project")];

  const status = useQuery({ queryKey: ["ai-status"], queryFn: async () => (await api.get<{ llm: boolean; model: string | null }>("/ai/status")).data });
  const usage = useQuery({ queryKey: ["ai-usage"], queryFn: async () => (await api.get<{ used: number; limit: number }>("/ai/usage")).data });
  const quotaLeft = usage.data && Math.max(0, Math.round(100 * (1 - usage.data.used / usage.data.limit)));
  const conversations = useQuery({ queryKey: ["ai-conversations", "all"], queryFn: async () => (await api.get<Conversation[]>("/ai/conversations")).data });
  const dashboard = useQuery({ queryKey: ["dashboard"], queryFn: async () => (await api.get<Dashboard>("/dashboard")).data });

  useEffect(() => {
    if (activeId === undefined && conversations.data) setActiveId(conversations.data[0]?.id ?? null);
  }, [activeId, conversations.data]);

  const scopeOptions = [...(dashboard.data?.learning.courses.map((c) => ({ id: c.courseId, title: c.title })) || []), ...(dashboard.data?.teaching?.courses.map((c) => ({ id: c.courseId, title: c.title })) || [])].filter((c, i, all) => all.findIndex((x) => x.id === c.id) === i);

  const plan = useMutation({
    mutationFn: async () => (await api.post<LearningPath>("/ai/learning-path", { goal: goal.trim() || undefined, hoursPerWeek: hours })).data,
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  const recommendations = useQuery({
    queryKey: ["ai-recommend"],
    queryFn: async () => (await api.post<{ recommendations: { id: string; title: string; level: "BEGINNER"; reason: string }[] }>("/ai/recommend", { limit: 4 })).data.recommendations,
    enabled: !staff,
  });

  const list = conversations.data || [];
  const active = list.find((c) => c.id === activeId);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Gia sư AI · LLM + RAG", "AI Tutor · LLM + RAG")}
        title={t("Gia sư AI & Lộ trình học", "AI Tutor & Learning Paths")}
        description={staff ? t("Hỗ trợ giảng dạy với bài kiểm tra, đề cương bài học dựa trên giáo trình và phân tích lớp học.", "Support teaching with quizzes, course-grounded lesson outlines, and class insights.") : t("Hỏi đáp dựa trên nội dung khóa học, tạo lộ trình học phù hợp và theo dõi các bước tiếp theo.", "Ask questions grounded in course content, build a learning path, and track your next steps.")}
        actions={
          <>
          {status.data?.llm && quotaLeft !== undefined && (
            <span className={`rounded-full px-3 py-1.5 text-xs font-semibold tabular-nums ${quotaLeft > 15 ? "bg-paper-200 text-ink-700" : "bg-danger-100 text-danger-700"}`}>
              {t(`Hạn mức hôm nay còn ${quotaLeft}%`, `${quotaLeft}% of today's quota left`)}
            </span>
          )}
          <span className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold ${status.data?.llm ? "bg-olive-100 text-olive-700" : "bg-accent-100 text-accent-700"}`}>
            <span className={`h-2 w-2 rounded-full ${status.data?.llm ? "bg-olive-700" : "bg-accent-500"}`} />
            {status.data?.llm ? `${t("Mô hình:", "Model:")} ${status.data.model}` : t("Chế độ ngoại tuyến · Chỉ truy xuất", "Offline mode · Retrieval only")}
          </span>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
        <nav aria-label={t("Cuộc trò chuyện", "Conversations")} className="min-w-0 space-y-3 rounded border border-paper-300 bg-paper-100 p-3 lg:col-span-4 xl:col-span-3">
          <div className="flex gap-2">
            <button type="button" className="btn-primary flex-1 gap-2" onClick={() => setActiveId(null)}>
              <Plus className="h-4 w-4" />
              {t("Cuộc trò chuyện mới", "New conversation")}
            </button>
            <button type="button" className="btn-secondary lg:hidden" aria-expanded={showList} aria-controls="conversation-list" onClick={() => setShowList((s) => !s)}>
              {t("Lịch sử", "History")} ({list.length})
            </button>
          </div>
          <ul id="conversation-list" className={`${showList ? "block" : "hidden"} max-h-[60vh] space-y-1 overflow-y-auto lg:block`}>
            {list.map((c) => (
              <ConversationItem
                key={c.id}
                c={c}
                active={c.id === activeId}
                onSelect={() => {
                  setActiveId(c.id);
                  setShowList(false);
                }}
                onDeleted={() => c.id === activeId && setActiveId(null)}
              />
            ))}
            {!list.length && !conversations.isLoading && <li className="px-3 py-2 text-sm text-ink-500">{t("Chưa có cuộc trò chuyện.", "No conversations yet.")}</li>}
          </ul>
        </nav>

        <section className="card flex min-w-0 flex-col gap-4 lg:col-span-8 xl:col-span-9" aria-label={t("Trò chuyện với Gia sư AI", "Chat with the AI Tutor")}>
          <div className="flex flex-wrap items-end justify-between gap-3 border-b-4 border-double border-paper-300 pb-3">
            <div className="min-w-0">
              <p className="eyebrow">{t("Gia sư AI", "AI Tutor")}</p>
              <h2 className="mt-1 break-words font-display text-2xl text-ink-900">{active?.title || t("Cuộc trò chuyện mới", "New conversation")}</h2>
            </div>
            <div className="w-full sm:w-56">
              <label htmlFor="scope" className={labelClass}>
                {t("Khóa học tham chiếu", "Reference course")}
              </label>
              <select id="scope" value={courseId} onChange={(e) => setCourseId(e.target.value)} className={inputClass}>
                <option value="">{t("Toàn bộ nội dung", "All content")}</option>
                {courseId && !scopeOptions.some((o) => o.id === courseId) && <option value={courseId}>{t("Khóa học hiện tại", "Current course")}</option>}
                {scopeOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeId !== undefined && (
            <TutorChat
              conversationId={activeId}
              onConversationChange={setActiveId}
              courseId={courseId || undefined}
              prompts={staff ? staffPrompts : studentPrompts}
              emptyText={t("Hỏi bất cứ điều gì về khóa học. Câu trả lời sẽ dẫn nguồn từ bài học liên quan.", "Ask anything about a course. Answers will cite relevant lessons.")}
              initialMessage={params.get("q") || ""}
            />
          )}
        </section>

        <aside className="grid min-w-0 items-start gap-4 sm:grid-cols-2 lg:col-span-12 lg:gap-6">
          <section className="card space-y-4">
            <div className="flex items-center gap-2">
              <MapIcon className="h-5 w-5 text-primary-700" />
              <h2 className="font-display text-xl font-semibold text-ink-900">{t("Lập lộ trình học", "Build a learning path")}</h2>
            </div>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                plan.mutate();
              }}
            >
              <div>
                <label htmlFor="goal" className={labelClass}>
                  {t("Mục tiêu của bạn", "Your goal")}
                </label>
                <input id="goal" value={goal} onChange={(e) => setGoal(e.target.value)} placeholder={t("Ví dụ: trở thành lập trình viên backend", "For example: become a backend developer")} className={inputClass} />
              </div>
              <div>
                <label htmlFor="hours" className={labelClass}>
                  {t("Số giờ mỗi tuần:", "Hours per week:")} {hours}
                </label>
                <input id="hours" type="range" min={1} max={30} value={hours} onChange={(e) => setHours(Number(e.target.value))} className="w-full accent-primary-700" />
              </div>
              <button type="submit" className="btn-primary w-full" disabled={plan.isPending}>
                {plan.isPending ? t("Đang lập kế hoạch...", "Building your path...") : t("Tạo lộ trình học", "Create learning path")}
              </button>
            </form>
            {plan.data && <PathView path={plan.data} />}
          </section>

          {!staff && (
            <section className="card space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-accent-700" />
                <h2 className="font-display text-xl font-semibold text-ink-900">{t("Gợi ý dành cho bạn", "Recommended for you")}</h2>
              </div>
              {recommendations.data?.length ? (
                <ul className="space-y-2">
                  {recommendations.data.map((c) => (
                    <li key={c.id}>
                      <Link to={`/courses/${c.id}`} className="card block p-3 text-primary-700">
                        <p className="text-sm font-semibold text-ink-900">{c.title}</p>
                        <p className="mt-1 text-xs text-ink-500">{c.reason}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-500">{recommendations.isLoading ? t("Đang tải...", "Loading...") : t("Bạn đã đăng ký tất cả khóa học.", "You are enrolled in all available courses.")}</p>
              )}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
