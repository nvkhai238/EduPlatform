import { expect, test } from "@playwright/test";
import { API, bearer, courseId, enroll, lessonId, login, newStudent, SEED, signIn } from "./helpers";

const COURSE = "SQL and Database Design";

test("note, question with a teacher's answer, and AI flashcards on a lesson", async ({ browser, page, request }) => {
  const student = await newStudent(request, "Curious Student");
  const id = await courseId(request, COURSE);
  await enroll(request, student, id);
  await signIn(page, student);
  await page.goto(`/learn/${id}`);
  const tools = page.getByRole("region", { name: "Study tools" });

  // The note saves itself and survives a reload.
  await tools.getByLabel("Your note").fill("Normalize first, denormalize later.");
  await expect(tools.getByRole("status")).toHaveText("Saved");
  await page.reload();
  await expect(tools.getByLabel("Your note")).toHaveValue("Normalize first, denormalize later.");

  await tools.getByRole("button", { name: "Discussion" }).click();
  await tools.getByLabel("What is unclear in this lesson?").fill("When is a duplicate column acceptable?");
  await tools.getByRole("button", { name: "Post question" }).click();
  await expect(tools.getByText("When is a duplicate column acceptable?")).toBeVisible();

  // The instructor gets a notification that opens the discussion, and answers there.
  const course = await (await request.get(`${API}/courses/${id}`)).json();
  const seeded = await Promise.all([SEED.teacher.email, "teacher2@edu.dev"].map((email) => login(request, email, SEED.teacher.password)));
  const teacher = seeded.find((a) => a.user.id === course.teacher.id)!;
  const teacherPage = await (await browser.newContext()).newPage();
  await signIn(teacherPage, teacher);
  await teacherPage.goto("/studio");
  await teacherPage.getByRole("button", { name: /Notifications, \d+ unread/ }).click();
  await teacherPage.getByRole("link", { name: /Curious Student asked a question/ }).click();
  await teacherPage.getByRole("button", { name: "Reply" }).first().click();
  await teacherPage.getByLabel("Write a reply").fill("When reads matter more than writes.");
  await teacherPage.getByRole("button", { name: "Post reply" }).click();
  await expect(teacherPage.getByText("When reads matter more than writes.")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Notifications, 1 unread" }).click();
  await page.getByRole("link", { name: /answered your question/ }).click();
  await expect(tools.getByText("When reads matter more than writes.")).toBeVisible();

  // AI writes two cards; reviewing both empties today's queue.
  await tools.getByRole("button", { name: "Flashcards" }).click();
  await tools.getByRole("button", { name: "Make cards with AI" }).click();
  await expect(tools.getByText("Fake LLM card: what does JOIN do?")).toBeVisible();
  await tools.getByRole("link", { name: "Review now" }).click();
  const review = page.getByRole("region", { name: "Review" });
  for (const grade of ["Remembered", "Too easy"]) {
    await review.getByRole("button", { name: "Show answer" }).click();
    await review.getByRole("button", { name: grade }).click();
  }
  await expect(review.getByText("You are done with today's cards.")).toBeVisible();
});

test("finishing a course gives a public certificate; review, save, profile and password work", async ({ browser, page, request }) => {
  const student = await newStudent(request, "Old Name");
  const id = await courseId(request, COURSE);
  await enroll(request, student, id);
  await signIn(page, student);

  await page.goto(`/courses/${id}`);
  await page.getByRole("button", { name: `Save course: ${COURSE}` }).click();
  await expect(page.getByRole("button", { name: `Save course: ${COURSE}` })).toHaveAttribute("aria-pressed", "true");
  await page.getByText("4 stars", { exact: true }).locator("..").click();
  await page.getByLabel("Comment (optional)").fill("Clear examples.");
  await page.getByRole("button", { name: "Post review" }).click();
  await expect(page.getByRole("button", { name: "Update review" })).toBeVisible();
  await expect(page.locator("#reviews").getByRole("listitem").filter({ hasText: "Old Name" })).toContainText("Clear examples.");

  const detail = await (await request.get(`${API}/courses/${id}`, { headers: bearer(student) })).json();
  for (const lesson of detail.sections.flatMap((s: { lessons: { id: string }[] }) => s.lessons)) {
    await request.post(`${API}/progress/lessons/${lesson.id}`, { headers: bearer(student), data: { completed: true } });
  }

  await page.goto("/profile");
  await page.getByLabel(/Display name/).fill("New Name");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("navigation", { name: "Main navigation" }).getByText("New Name")).toBeVisible();
  await page.getByLabel("Current password").fill(student.password);
  await page.getByLabel(/New password/).fill("An0ther-pass");
  await page.getByRole("button", { name: "Change password" }).click();
  await expect(page.getByText("Password changed")).toBeVisible();
  await login(request, student.user.email, "An0ther-pass");

  await page.getByRole("link", { name: "View certificate" }).click();
  await expect(page).toHaveURL(/\/certificates\/[0-9A-F]{12}$/);

  // A visitor without an account can check it.
  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(page.url());
  await expect(visitor.getByText("New Name")).toBeVisible();
  await expect(visitor.getByText(COURSE)).toBeVisible();

  await page.goto("/dashboard");
  await expect(page.getByRole("listitem").filter({ hasText: "Finish a course" })).toContainText("Earned");
  await expect(page.getByRole("heading", { name: "Saved courses" })).toBeVisible();
});

test("signing out leaves nothing private behind for the next account", async ({ page, request }) => {
  const id = await courseId(request, COURSE);
  const first = await newStudent(request);
  await enroll(request, first, id);
  const lesson = await lessonId(request, first, id, (await (await request.get(`${API}/courses/${id}`)).json()).sections[0].lessons[0].title);
  await request.put(`${API}/lessons/${lesson}/note`, { headers: bearer(first), data: { content: "my secret note" } });
  await signIn(page, first);
  await page.goto("/notes");
  await expect(page.getByText("my secret note")).toBeVisible();

  const second = await newStudent(request);
  await page.getByRole("button", { name: "E2E Student" }).click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await page.getByLabel("Email").fill(second.user.email);
  await page.getByLabel("Password", { exact: true }).fill(second.password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page).toHaveURL(/dashboard/);
  // Delay the API so anything left in the cache would show.
  await page.route("**/api/notes", async (route) => {
    await new Promise((r) => setTimeout(r, 500));
    await route.continue();
  });
  await page.getByRole("button", { name: "E2E Student" }).click();
  await page.getByRole("menuitem", { name: "My notes" }).click();
  await expect(page.getByRole("status")).toBeVisible();
  await expect(page.getByText("my secret note")).toHaveCount(0);
  await expect(page.getByText("You have no notes yet.")).toBeVisible();
});
