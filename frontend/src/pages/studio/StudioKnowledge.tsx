import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { ErrorBox, Loading, PageHeader } from "@/components/common";
import { useLanguage } from "@/lib/i18n";

type Provider = {
  id: string;
  model: string;
  state: "ready" | "temporary" | "exhausted" | "denied";
  retryAt: string | null;
  review: boolean;
};

type Stats = { providers?: Provider[]; total: number; embedded: number; byType: Record<string, number>; llm: boolean; model: string | null };

export default function StudioKnowledge() {
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["knowledge"], refetchInterval: 60000, queryFn: async () => (await api.get<Stats>("/ai/knowledge")).data });
  const reindex = useMutation({
    mutationFn: async () => (await api.post<{ chunks: number }>("/ai/knowledge/reindex")).data,
    onSuccess: (r) => {
      toast.success(t(`Đã lập chỉ mục ${r.chunks} đoạn`, `Re-indexed ${r.chunks} chunks`));
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
    },
    onError: (err) => toast.error(apiError(err, t("Đã xảy ra lỗi. Vui lòng thử lại.", "Something went wrong. Please try again."))),
  });

  const states = {
    ready: t("Có thể gọi", "Available to try"),
    temporary: t("Tạm gián đoạn", "Temporarily unavailable"),
    exhausted: t("Hết hạn mức", "Quota exhausted"),
    denied: t("Kiểm tra key, tên model và quyền truy cập", "Check key, model name and permissions"),
  };

  const sources: Record<string, string> = { COURSE: t("khóa học", "course"), LESSON: t("bài học", "lesson"), ARTICLE: t("bài viết", "article") };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={t("Quản trị", "Administration")}
        title={t("Kho tri thức AI", "AI knowledge base")}
        description={t("Bài học đã xuất bản, đề cương khóa học và bài viết được chia thành các đoạn để Gia sư AI truy xuất (RAG). Hệ thống tự lập chỉ mục lại sau mỗi lần chỉnh sửa.", "Published lessons, course outlines, and articles are split into chunks for AI Tutor retrieval (RAG). The index refreshes automatically after edits.")}
        actions={
          <button type="button" className="btn-primary gap-2" onClick={() => reindex.mutate()} disabled={reindex.isPending}>
            <RefreshCw aria-hidden="true" className="h-4 w-4" />
            {reindex.isPending ? t("Đang lập chỉ mục...", "Indexing...") : t("Lập chỉ mục lại", "Re-index")}
          </button>
        }
      />
      {isLoading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorBox message={apiError(error, t("Không thể tải dữ liệu. Vui lòng thử lại.", "Could not load data. Please try again."))} />
      ) : (
        <div className="grid gap-0 border-l border-t border-paper-300 bg-card sm:grid-cols-2">
          <div className="border-b border-r border-paper-300 p-5">
            <p className="eyebrow !text-ink-600">{t("Đoạn tri thức", "Knowledge chunks")}</p>
            <p className="mt-1 font-display text-3xl tabular-nums text-primary-700">{data.total}</p>
            <p className="mt-1 text-xs text-ink-500">{Object.entries(data.byType).map(([k, v]) => `${v} ${sources[k] || k}`).join(", ")}</p>
          </div>
          <div className="border-b border-r border-paper-300 p-5">
            <p className="eyebrow !text-ink-600">{t("Có vector nhúng", "Vector embeddings")}</p>
            <p className="mt-1 font-display text-3xl tabular-nums text-primary-700">{data.embedded}</p>
            <p className="mt-1 text-xs text-ink-500">{data.embedded ? t("Tìm kiếm kết hợp (vector + BM25)", "Hybrid search (vector + BM25)") : t("Chỉ tìm kiếm từ khóa BM25", "BM25 keyword search only")}</p>
          </div>
          <div className="border-b border-r border-paper-300 bg-paper-100 p-5 sm:col-span-2">
            <p className="eyebrow !text-ink-600">{t("Mô hình ngôn ngữ", "Language model")}</p>
            <p className="mt-2 font-display text-2xl text-ink-900">
              {data.llm ? data.model : t("Chế độ ngoại tuyến", "Offline mode")}
            </p>
            {data.providers?.length ? (
              <>
                <p className="mt-1 text-xs text-ink-500">
                  {t("Thứ tự ưu tiên theo LLM_ORDER. Trạng thái dựa trên các lần gọi từ khi backend khởi động.", "Priority follows LLM_ORDER. Status reflects requests since backend startup.")}
                </p>
                <ol className="mt-3 divide-y divide-paper-300 text-sm" aria-live="polite">
                  {data.providers.map((p, index) => (
                    <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
                      <span>{index + 1}. {p.model} <code className="text-xs text-ink-600">({p.id})</code></span>
                      <span className={p.state === "ready" ? "text-primary-700" : "font-medium text-red-700"}>
                        {states[p.state]}
                        {p.review && t(" · Không tự nạp. Kiểm tra để nạp lại hoặc xóa key.", " · No automatic refill. Review for top-up or removal.")}
                        {p.retryAt && t(" · Thử lại từ ", " · Retry after ") + new Date(p.retryAt).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            ) : <p className="mt-1 text-xs text-ink-500">{t("Đặt LLM_API_KEY trong backend/.env để bật AI.", "Set LLM_API_KEY in backend/.env to enable AI.")}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
