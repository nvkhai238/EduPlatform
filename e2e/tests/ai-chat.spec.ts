import { expect, test } from "@playwright/test";
import { courseId, enroll, newStudent, signIn } from "./helpers";

test("the tutor streams a cited answer, and conversations can be switched, renamed and deleted", async ({ page, request }) => {
  const student = await newStudent(request);
  await enroll(request, student, await courseId(request, "React Fundamentals"));
  await signIn(page, student);
  await page.goto("/ai-assistant");

  const log = page.getByRole("log", { name: "Conversation" });
  const input = page.getByLabel("Message");

  await input.fill("How does the useState hook work?");
  await page.getByRole("button", { name: "Send" }).click();
  // The answer arrives in pieces: the first words show while the rest is still streaming.
  await expect(log).toContainText("According to the course material");
  await expect(log).toContainText("Keep practicing with a small example.");
  await expect(log.getByRole("link", { name: "1", exact: true })).toBeVisible();
  await expect(log.getByText("Searched course materials")).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Conversations" });
  await expect(nav.getByRole("button", { name: "How does the useState hook work?", exact: true })).toBeVisible();

  // Stop a long answer: the partial text is kept and marked.
  await page.getByRole("button", { name: "New conversation" }).click();
  await input.fill("Explain JSX [slow]");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(log).toContainText("This answer keeps going");
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(log.getByText("The answer stopped before it was complete.")).toBeVisible();

  // Two conversations now; switch back to the first one.
  await nav.getByRole("button", { name: "How does the useState hook work?", exact: true }).click();
  await expect(log).toContainText("How does the useState hook work?");
  await expect(log).not.toContainText("Explain JSX");

  await nav.getByRole("button", { name: /^Rename How does/ }).click();
  await nav.getByLabel("Conversation title").fill("useState notes");
  await nav.getByRole("button", { name: "Save title" }).click();
  await expect(nav.getByRole("button", { name: "useState notes", exact: true })).toBeVisible();

  page.once("dialog", (d) => d.accept());
  await nav.getByRole("button", { name: "Delete useState notes" }).click();
  await expect(nav.getByRole("button", { name: "useState notes", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "New conversation" })).toBeVisible();
});
