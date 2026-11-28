import { expect, test } from "@playwright/test";
import { API, bearer, courseId, enroll, lessonId, login, newStudent, SEED } from "./helpers";

const QUESTION = "JWT authentication token expiry signature";

test("the tutor never cites paid lesson text to a student who has not bought the course", async ({ request }) => {
  const id = await courseId(request, "Node.js and Express REST APIs");
  const teacher = await login(request, SEED.teacher.email, SEED.teacher.password);
  const paidLesson = await lessonId(request, teacher, id, "JWT authentication");

  const outsider = await newStudent(request);
  const search = await (await request.post(`${API}/ai/search`, { headers: bearer(outsider), data: { query: QUESTION } })).json();
  expect(search.results.map((r: { sourceId: string }) => r.sourceId)).not.toContain(paidLesson);

  const chat = await (await request.post(`${API}/ai/chat`, { headers: bearer(outsider), data: { message: QUESTION } })).json();
  expect(chat.sources.map((s: { sourceId: string }) => s.sourceId)).not.toContain(paidLesson);

  // The widget route refuses outright for a paid lesson the student cannot open.
  const widget = await request.post(`${API}/ai/chat`, { headers: bearer(outsider), data: { message: "Summarize", lessonId: paidLesson } });
  expect(widget.status()).toBe(403);

  // After buying, the same question is answered from that lesson.
  const buyer = await newStudent(request);
  await enroll(request, buyer, id);
  const bought = await (await request.post(`${API}/ai/search`, { headers: bearer(buyer), data: { query: QUESTION } })).json();
  expect(bought.results.map((r: { sourceId: string }) => r.sourceId)).toContain(paidLesson);
});
