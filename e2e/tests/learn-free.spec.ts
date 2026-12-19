import { expect, test } from "@playwright/test";
import { courseId, newStudent, signIn } from "./helpers";

test("a student enrolls in a free course, completes a lesson, and sees it on the dashboard", async ({ page, request }) => {
  const student = await newStudent(request);
  const id = await courseId(request, "SQL and Database Design");
  await signIn(page, student);

  await page.goto(`/courses/${id}`);
  await page.getByRole("button", { name: "Enroll in course" }).click();
  await expect(page).toHaveURL(new RegExp(`/learn/${id}/`));

  await page.getByRole("button", { name: "Mark as complete" }).click();
  // Completing moves on to the next lesson; the previous one shows as done in the outline.
  await expect(page.getByRole("button", { name: "Mark as complete" })).toBeVisible();

  await page.goto("/dashboard");
  const finished = page.locator(".card", { has: page.getByRole("heading", { name: "Lessons completed" }) });
  await expect(finished).toContainText("1");
});
