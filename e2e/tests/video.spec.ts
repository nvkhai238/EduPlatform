import { expect, test } from "@playwright/test";
import { API, bearer, courseId, enroll, lessonId, login, newStudent, SEED, signIn } from "./helpers";

const VIDEO = "Video: the Express request lifecycle";

test("only buyers get a signed video link, and the stream needs it", async ({ page, request }) => {
  const id = await courseId(request, "Node.js and Express REST APIs");
  const teacher = await login(request, SEED.teacher.email, SEED.teacher.password);
  const lesson = await lessonId(request, teacher, id, VIDEO);

  const outsider = await newStudent(request);
  expect((await request.get(`${API}/lessons/${lesson}/video-url`, { headers: bearer(outsider) })).status()).toBe(403);
  expect((await request.get(`${API}/videos/stream/seed-demo.mp4`)).status()).toBe(401);

  const buyer = await newStudent(request);
  await enroll(request, buyer, id);
  await signIn(page, buyer);

  const streamed = page.waitForResponse((r) => r.url().includes("/api/videos/stream/seed-demo.mp4?token=") && [200, 206].includes(r.status()));
  await page.goto(`/learn/${id}/${lesson}`);
  await expect(page.getByLabel(VIDEO)).toBeVisible();
  await streamed;
  // The browser can actually decode it: metadata loaded from the protected stream.
  await expect.poll(() => page.getByLabel(VIDEO).evaluate((v: HTMLVideoElement) => v.readyState)).toBeGreaterThan(0);
});
