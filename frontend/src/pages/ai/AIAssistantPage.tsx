import { FormEvent, useEffect, useMemo, useState } from "react";
import { Bot, Compass, Loader2, Search, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import api from "@/lib/api";

type ChatHistoryItem = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

type Recommendation = {
  id: string;
  title: string;
  description: string;
  level: string;
  score: number;
  reason: string;
};

type LearningStep = {
  type: string;
  title: string;
  status: string;
  target: string;
};

export default function AIAssistantPage() {
  const [message, setMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [history, setHistory] = useState<ChatHistoryItem[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [learningPath, setLearningPath] = useState<LearningStep[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Recommendation[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [courseSummary, setCourseSummary] = useState<{ title: string; summary: string; suggestedNotes: string[] } | null>(null);
  const [summaryLoadingId, setSummaryLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const hasHistory = history.length > 0;

  useEffect(() => {
    const bootstrap = async () => {
      setError(null);
      setHistoryLoading(true);

      try {
        const [historyRes, recommendRes, pathRes] = await Promise.all([api.get("/ai/history?limit=20"), api.post("/ai/recommend", { limit: 6 }), api.get("/ai/learning-path")]);

        setHistory(historyRes.data.history || []);
        setRecommendations(recommendRes.data.recommendations || []);
        setLearningPath(pathRes.data.steps || []);
      } catch {
        setError("Khong the tai du lieu AI. Vui long thu lai sau.");
      } finally {
        setHistoryLoading(false);
      }
    };

    bootstrap();
  }, []);

  const sortedHistory = useMemo(() => [...history].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()), [history]);

  const handleChat = async (e: FormEvent) => {
    e.preventDefault();

    const trimmed = message.trim();
    if (!trimmed || chatLoading) {
      return;
    }

    setChatLoading(true);
    setError(null);

    try {
      const response = await api.post("/ai/chat", { message: trimmed });
      setHistory(response.data.history || []);
      setMessage("");
    } catch {
      setError("Gui tin nhan that bai. Vui long thu lai.");
    } finally {
      setChatLoading(false);
    }
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();

    const query = searchQuery.trim();
    if (!query || searchLoading) {
      return;
    }

    setSearchLoading(true);
    setError(null);

    try {
      const response = await api.post("/ai/search", { query, limit: 8 });
      setSearchResults(response.data.results || []);
    } catch {
      setError("Khong tim kiem duoc luc nay. Vui long thu lai.");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSummarize = async (courseId: string) => {
    if (!courseId || summaryLoadingId) {
      return;
    }

    setSummaryLoadingId(courseId);
    setCourseSummary(null);
    setError(null);

    try {
      const response = await api.post("/ai/summarize", { courseId });
      setCourseSummary(response.data);
    } catch {
      setError("Khong tom tat duoc khoa hoc nay.");
    } finally {
      setSummaryLoadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-slate-200 bg-white px-6 py-8 shadow-sm sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">AI Integration - Phase 2</p>
            <h1 className="mt-2 text-3xl font-extrabold text-slate-900 sm:text-4xl">AI Learning Assistant</h1>
            <p className="mt-2 max-w-3xl text-sm text-slate-600">Chat theo context khoa hoc, goi y khoa hoc, semantic search, tom tat bai hoc va lo trinh hoc ca nhan hoa.</p>
          </div>
          <Link to="/courses" className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:border-slate-400 hover:text-slate-900">
            <Compass className="h-4 w-4" />
            Browse Courses
          </Link>
        </div>
      </section>

      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card space-y-4">
          <div className="flex items-center gap-2">
            <Bot className="h-5 w-5 text-blue-700" />
            <h2 className="text-lg font-bold text-slate-900">Context-aware Chatbot</h2>
          </div>

          <div className="max-h-80 space-y-2 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50 p-3">
            {historyLoading ? (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading chat history...
              </div>
            ) : hasHistory ? (
              sortedHistory.map((item) => (
                <div key={item.id} className={`rounded-xl px-3 py-2 text-sm ${item.role === "assistant" ? "bg-white text-slate-700" : "ml-auto max-w-[90%] bg-blue-600 text-white"}`}>
                  {item.content}
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">Hay bat dau bang mot cau hoi ve khoa hoc ban dang hoc.</p>
            )}
          </div>

          <form onSubmit={handleChat} className="flex gap-2">
            <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Vi du: Goi y cach hoc React hieu qua trong 7 ngay" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-400" />
            <button type="submit" className="btn-primary min-w-[110px]" disabled={chatLoading}>
              {chatLoading ? "Sending..." : "Send"}
            </button>
          </form>
        </article>

        <article className="card space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-cyan-700" />
            <h2 className="text-lg font-bold text-slate-900">Smart Recommendations</h2>
          </div>

          <ul className="space-y-2">
            {recommendations.length ? (
              recommendations.map((course) => (
                <li key={course.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{course.title}</p>
                      <p className="mt-1 text-xs text-slate-600">{course.reason}</p>
                    </div>
                    <span className="rounded-full bg-blue-100 px-2 py-1 text-xs font-semibold text-blue-700">{course.score.toFixed(1)}</span>
                  </div>
                  <button type="button" onClick={() => handleSummarize(course.id)} className="mt-2 text-xs font-semibold text-blue-700 hover:text-blue-900">
                    {summaryLoadingId === course.id ? "Summarizing..." : "Summarize this course"}
                  </button>
                </li>
              ))
            ) : (
              <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">Chua co goi y. Hay enroll khoa hoc de ca nhan hoa tot hon.</li>
            )}
          </ul>
        </article>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card space-y-4">
          <div className="flex items-center gap-2">
            <Search className="h-5 w-5 text-indigo-700" />
            <h2 className="text-lg font-bold text-slate-900">Semantic Search</h2>
          </div>

          <form onSubmit={handleSearch} className="flex gap-2">
            <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Vi du: backend api, prisma, react state" className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-400" />
            <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-black" disabled={searchLoading}>
              {searchLoading ? "Searching..." : "Search"}
            </button>
          </form>

          <ul className="space-y-2">
            {searchResults.map((item) => (
              <li key={item.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                <p className="mt-1 text-xs text-slate-600">Score: {item.score}</p>
              </li>
            ))}
            {!searchResults.length && <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">Nhap tu khoa de tim khoa hoc lien quan.</li>}
          </ul>
        </article>

        <article className="card space-y-4">
          <h2 className="text-lg font-bold text-slate-900">Personalized Learning Path</h2>

          <ul className="space-y-2">
            {learningPath.length ? (
              learningPath.map((step, index) => (
                <li key={`${step.title}-${index}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="text-sm font-semibold text-slate-900">{step.title}</p>
                  <p className="mt-1 text-xs text-slate-600">{step.target}</p>
                  <span className="mt-2 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-700">{step.status}</span>
                </li>
              ))
            ) : (
              <li className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-500">Learning path se hien thi sau khi co du lieu hoc tap.</li>
            )}
          </ul>
        </article>
      </section>

      {courseSummary && (
        <section className="card">
          <h2 className="text-lg font-bold text-slate-900">Course Summary: {courseSummary.title}</h2>
          <p className="mt-3 text-sm text-slate-700">{courseSummary.summary}</p>
          {courseSummary.suggestedNotes.length > 0 && (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
              {courseSummary.suggestedNotes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
