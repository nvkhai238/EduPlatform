import { expect, test } from "@playwright/test";
import { OFFLINE_API } from "./helpers";

test("without an LLM key the tutor still answers, streams and cites in offline mode", async ({ request }) => {
  const email = `e2e-offline-${Date.now()}@test.dev`;
  const auth = await (await request.post(`${OFFLINE_API}/auth/register`, { data: { email, password: "Passw0rd!", name: "Offline" } })).json();
  const headers = { Authorization: `Bearer ${auth.access_token}` };

  const status = await (await request.get(`${OFFLINE_API}/ai/status`, { headers })).json();
  expect(status.llm).toBe(false);

  const chat = await (await request.post(`${OFFLINE_API}/ai/chat`, { headers, data: { message: "What is RAG retrieval-augmented generation?" } })).json();
  expect(chat.provider).toBe("offline");
  expect(chat.message.content.length).toBeGreaterThan(20);
  expect(chat.sources.length).toBeGreaterThan(0);

  const stream = await request.post(`${OFFLINE_API}/ai/chat/stream`, { headers, data: { message: "Lập lộ trình học backend 6 giờ mỗi tuần" } });
  const text = await stream.text();
  expect(text).toContain("event: delta");
  expect(text).toMatch(/event: done\ndata: .*"provider":"offline"/);
});
