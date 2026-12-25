import { clearAuth, getToken } from "./auth";
import type { ChatSource, LearningPath } from "./types";

const API_URL = import.meta.env.VITE_API_URL || "";

export interface StreamDone {
  messageId: string;
  provider: string;
  sources: ChatSource[];
  tools: string[];
  learningPath: LearningPath | null;
}

export interface StreamHandlers {
  onConversation?: (c: { id: string; title: string }) => void;
  onTool?: (name: string) => void;
  onDelta: (text: string) => void;
  onDone?: (done: StreamDone) => void;
}

export interface ChatRequest {
  message: string;
  conversationId?: string;
  courseId?: string;
  lessonId?: string;
}

/**
 * POSTs to the SSE chat endpoint and dispatches its events. Uses fetch because EventSource cannot
 * send a POST body or an Authorization header. Rejects on HTTP errors and on an "error" event.
 */
export async function streamChat(body: ChatRequest, handlers: StreamHandlers, signal?: AbortSignal) {
  const res = await fetch(`${API_URL}/api/ai/chat/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken() || ""}` },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok || !res.body) {
    if (res.status === 401) clearAuth();
    const data = await res.json().catch(() => ({}));
    throw Object.assign(new Error(data.message || `Request failed (${res.status})`), { status: res.status, code: data.code });
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return;
    buffer += value;
    let end: number;
    while ((end = buffer.indexOf("\n\n")) >= 0) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      const event = block.match(/^event: (.+)$/m)?.[1];
      const raw = block.match(/^data: (.+)$/m)?.[1];
      if (!event || !raw) continue; // ": ping" keep-alive comments
      const data = JSON.parse(raw);
      if (event === "conversation") handlers.onConversation?.(data);
      else if (event === "tool") handlers.onTool?.(data.name);
      else if (event === "delta") handlers.onDelta(data.text);
      else if (event === "done") handlers.onDone?.(data);
      else if (event === "error") throw new Error(data.message);
    }
  }
}
