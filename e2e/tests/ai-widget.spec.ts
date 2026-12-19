import { expect, test } from "@playwright/test";
import { courseId, enroll, lessonId, newStudent, signIn } from "./helpers";

test("the lesson widget answers about the open lesson and keeps its conversation", async ({ page, request }) => {
  const id = await courseId(request, "React Fundamentals");
  const student = await newStudent(request);
  await enroll(request, student, id);
  const lesson = await lessonId(request, student, id, "The useState hook");
  await signIn(page, student);
  await page.goto(`/learn/${id}/${lesson}`);

  await page.getByRole("button", { name: "Open AI Tutor" }).click();
  const dialog = page.getByRole("dialog", { name: "AI Tutor · The useState hook" });
  await expect(dialog).toBeVisible();
  // Focus lands in the message box, so the learner can type right away.
  await expect(dialog.getByLabel("Message")).toBeFocused();

  await dialog.getByRole("button", { name: "Summarize this lesson" }).click();
  // The tutor answers from the lesson that is open, even when search finds nothing for "summarize".
  await expect(dialog.getByRole("log")).toContainText('Based on the lesson "The useState hook" you have open');

  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open AI Tutor" })).toBeFocused();

  await page.getByRole("button", { name: "Open AI Tutor" }).click();
  await expect(page.getByRole("dialog").getByRole("log")).toContainText("Summarize this lesson");
});

test("the widget fits a phone screen", async ({ page, request }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  const id = await courseId(request, "React Fundamentals");
  const student = await newStudent(request);
  await enroll(request, student, id);
  await signIn(page, student);
  await page.goto(`/learn/${id}`);
  await page.getByRole("button", { name: "Open AI Tutor" }).click();
  const box = await page.getByRole("dialog").boundingBox();
  expect(box?.width).toBeLessThanOrEqual(375);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
