import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import api, { apiError } from "@/lib/api";
import { ErrorBox, Loading, PageHeader } from "@/components/common";

type Stats = { total: number; embedded: number; byType: Record<string, number>; llm: boolean; model: string | null };

export default function StudioKnowledge() {
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ["knowledge"], queryFn: async () => (await api.get<Stats>("/ai/knowledge")).data });
  const reindex = useMutation({
    mutationFn: async () => (await api.post<{ chunks: number }>("/ai/knowledge/reindex")).data,
    onSuccess: (r) => {
      toast.success(`Re-indexed ${r.chunks} chunks`);
      queryClient.invalidateQueries({ queryKey: ["knowledge"] });
    },
    onError: (err) => toast.error(apiError(err)),
  });

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Admin"
        title="AI knowledge base"
        description="Published lessons, course outlines and articles are split into chunks the AI tutor retrieves (RAG). Content is re-indexed automatically on every edit."
        actions={
          <button type="button" className="btn-primary gap-2" onClick={() => reindex.mutate()} disabled={reindex.isPending}>
            <RefreshCw className={`h-4 w-4 ${reindex.isPending ? "animate-spin" : ""}`} />
            {reindex.isPending ? "Re-indexing..." : "Rebuild index"}
          </button>
        }
      />
      {isLoading ? (
        <Loading />
      ) : error || !data ? (
        <ErrorBox message={apiError(error)} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="card">
            <p className="text-sm font-semibold text-slate-500">Chunks</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{data.total}</p>
            <p className="mt-1 text-xs text-slate-500">{Object.entries(data.byType).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(", ")}</p>
          </div>
          <div className="card">
            <p className="text-sm font-semibold text-slate-500">With embeddings</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{data.embedded}</p>
            <p className="mt-1 text-xs text-slate-500">{data.embedded ? "Hybrid search (vector + BM25)" : "BM25 keyword search only"}</p>
          </div>
          <div className="card sm:col-span-2">
            <p className="text-sm font-semibold text-slate-500">Language model</p>
            <p className="mt-2 text-xl font-bold text-slate-900">{data.llm ? data.model : "Not configured"}</p>
            <p className="mt-1 text-xs text-slate-500">{data.llm ? "Agent mode: the model plans tool calls and writes grounded answers." : "Set LLM_API_KEY in backend/.env to enable the full agent. Offline mode still answers from retrieved passages."}</p>
          </div>
        </div>
      )}
    </div>
  );
}
