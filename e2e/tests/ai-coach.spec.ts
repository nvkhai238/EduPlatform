import { expect, test } from "@playwright/test";
import { API, bearer, courseId, enroll, login, newStudent, SEED, signIn } from "./helpers";

const COURSE = "SQL and Database Design";

test("a wrong quiz answer turns into a practice set that is graded", async ({ page, request }) => {
  const student = await newStudent(request);
  const id = await courseId(request, "React Fundamentals");
  await enroll(request, student, id);
  const course = await (await request.get(`${API}/courses/${id}`, { headers: bearer(student) })).json();
  const quizLesson = course.sections.flatMap((s: { lessons: { id: string; type: string }[] }) => s.lessons).find((l: { type: string }) => l.type === "QUIZ");
  const quiz = await (await request.get(`${API}/lessons/${quizLesson.id}/quiz`, { headers: bearer(student) })).json();
  // Same option everywhere: some answers are wrong whatever the key is.
  await request.post(`${API}/lessons/${quizLesson.id}/quiz/attempts`, { headers: bearer(student), data: { answers: quiz.questions.map(() => 3) } });

  await signIn(page, student);
  await page.goto("/dashboard");
  await page.getByRole("link", { name: /Practice your weak spots/ }).click();
  await expect(page.getByText(/of \d+ wrong/).first()).toBeVisible();
  await page.getByRole("button", { name: "Write 5 questions from my mistakes" }).click();
  await expect(page.getByText("Fake LLM practice 1: pick the right one")).toBeVisible();

  // Left half-way, the same set can be resumed.
  await page.reload();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: "right", exact: true }).first().check();
  await page.getByRole("radio", { name: "wrong a" }).last().check();
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Practice score" })).toContainText("50%");
  await expect(page.getByText("Correct answer: right")).toBeVisible();
  await expect(page.getByRole("link", { name: /Review lesson:/ }).first()).toBeVisible();
});

test("mock interview: five questions, then a report", async ({ page, request }) => {
  await signIn(page, await newStudent(request));
  await page.goto("/interview");
  await page.getByLabel("Topic").selectOption("database");
  await page.getByRole("button", { name: "Start interview" }).click();
  for (let n = 1; n <= 5; n += 1) {
    await expect(page.getByRole("heading", { name: `Fake LLM interview question ${n}?`, exact: true })).toBeVisible();
    await page.getByRole("textbox").fill(`Answer ${n}`);
    await page.getByRole("button", { name: "Send answer" }).click();
  }
  const report = page.getByRole("status").filter({ hasText: "Interview result" });
  await expect(report).toContainText("80/100");
  await expect(report).toContainText("Give an example");
  await page.getByRole("link", { name: "All interviews" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "SQL and database design" })).toContainText("80/100");
});

test("code assignment: instructor sets it up, learner tests and submits, instructor overrides", async ({ browser, page, request }) => {
  const id = await courseId(request, COURSE);
  const course = await (await request.get(`${API}/courses/${id}`)).json();
  const seeded = await Promise.all([SEED.teacher.email, "teacher2@edu.dev"].map((email) => login(request, email, SEED.teacher.password)));
  const teacher = seeded.find((a) => a.user.id === course.teacher.id)!;
  const title = `Sum exercise ${Date.now()}`;

  const studio = await (await browser.newContext()).newPage();
  await signIn(studio, teacher);
  await studio.goto(`/studio/courses/${id}`);
  await studio.getByRole("button", { name: "Add lesson" }).last().click();
  await studio.getByLabel("Lesson title").fill(title);
  await studio.getByLabel("Content type").selectOption("ASSIGNMENT");
  await studio.getByLabel(/Lesson content/).fill("Write sum(list).");
  await studio.getByRole("button", { name: "Save lesson" }).click();
  await studio.getByRole("listitem").filter({ hasText: title }).getByRole("button", { name: "Edit grading" }).click();
  await studio.getByLabel("Assignment type").selectOption("CODE");
  await studio.getByLabel("Starter code").fill("function sum(list) {\n}");
  for (const [n, call, expected] of [[1, "sum([1, 2])", "3"], [2, "sum([])", "0"]] as const) {
    await studio.getByRole("button", { name: "Add test" }).click();
    await studio.getByLabel(`Call ${n}`).fill(call);
    await studio.getByLabel(`Expected result ${n}, as JSON`).fill(expected);
  }
  await studio.getByRole("button", { name: "Save assignment" }).click();
  await expect(studio.getByText("Assignment saved")).toBeVisible();

  const student = await newStudent(request, "Coding Student");
  await enroll(request, student, id);
  const detail = await (await request.get(`${API}/courses/${id}`, { headers: bearer(student) })).json();
  const lesson = detail.sections.flatMap((s: { lessons: { id: string; title: string }[] }) => s.lessons).find((l: { title: string }) => l.title === title);
  await signIn(page, student);
  await page.goto(`/learn/${id}/${lesson.id}`);
  const editor = page.getByLabel("Your JavaScript");
  await expect(editor).toContainText("function sum");
  await expect(page.getByRole("button", { name: "Mark as complete" })).toHaveCount(0);

  // Tab indents instead of leaving the editor, Enter keeps the indent, and broken code is reported, not changed.
  await editor.fill("");
  await editor.press("Tab");
  await editor.pressSequentially("let a=1");
  await editor.press("Enter");
  await editor.pressSequentially("let b=2");
  await expect(editor.locator(".cm-line")).toHaveText(["  let a=1", "  let b=2"], { useInnerText: true });
  await page.getByRole("button", { name: "Format code" }).click();
  await expect(editor.locator(".cm-line")).toHaveText(["let a = 1;", "let b = 2;", ""]);
  await editor.fill("let = = 1");
  await editor.press("Shift+Alt+F");
  await expect(page.getByText("Could not format. Check for syntax errors.")).toBeVisible();
  await expect(editor).toContainText("let = = 1");
  // Esc then Tab leaves the editor, so keyboard users are not trapped. The first Esc closes code suggestions.
  await editor.press("Escape");
  await editor.press("Escape");
  await editor.press("Tab");
  await expect(editor).not.toBeFocused();

  // Unsent code survives opening another lesson and reloading the page.
  await editor.fill("const draft = 1;");
  await page.getByRole("link", { name: /^Previous lesson/ }).click();
  await expect(page.getByRole("heading", { name: title })).toHaveCount(0);
  await page.goBack();
  await expect(editor).toContainText("const draft = 1;");
  await page.reload();
  await expect(editor).toContainText("const draft = 1;");

  // An endless loop is stopped instead of freezing the page.
  await editor.fill("function sum(list) { while (true) {} }");
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(page.getByText("0 of 2 tests passed")).toBeVisible();
  await expect(page.getByText(/Timeout/).first()).toBeVisible();
  await page.getByRole("button", { name: "Submit for AI grading" }).click();
  await expect(page.getByText("Fake LLM: not there yet.")).toBeVisible();
  await expect(page.getByText("70 needed to pass")).toBeVisible();

  await editor.fill("function sum(list) { return list.reduce((a, b) => a + b, 0); }");
  await page.getByRole("button", { name: "Run tests" }).click();
  await expect(page.getByText("2 of 2 tests passed")).toBeVisible();
  await page.getByRole("button", { name: "Submit for AI grading" }).click();
  await expect(page.getByText("Fake LLM: well done.")).toBeVisible();
  await page.getByText("Earlier submissions (1)").click();
  await page.getByRole("button", { name: "Load this version" }).click();
  await expect(editor).toContainText("while (true)");
  const progress = await (await request.get(`${API}/courses/${id}/progress`, { headers: bearer(student) })).json();
  expect(progress.completedLessonIds).toContain(lesson.id);

  await studio.goto("/studio/submissions");
  const submission = studio.getByRole("listitem").filter({ hasText: title }).first();
  await submission.getByText("Coding Student").click();
  await submission.getByLabel("Score (0-100)").fill("90");
  await submission.getByLabel("Note to the learner").fill("Nice use of reduce.");
  await submission.getByRole("button", { name: "Save score" }).click();
  await expect(studio.getByText("Score saved and the learner was notified")).toBeVisible();

  await page.reload();
  await expect(page.getByText("Nice use of reduce.")).toBeVisible();
  await expect(editor).toContainText("while (true)");
  await page.getByRole("button", { name: "Notifications, 1 unread" }).click();
  await expect(page.getByRole("link", { name: new RegExp(`Your instructor graded ${title}: 90/100`) })).toBeVisible();

  // Leave the shared course as it was for the other tests.
  await request.delete(`${API}/lessons/${lesson.id}`, { headers: bearer(teacher) });
});

test("a document becomes a draft course", async ({ page, request }) => {
  const teacher = await login(request, SEED.teacher.email, SEED.teacher.password);
  await signIn(page, teacher);
  await page.goto("/studio/courses");
  await page.getByRole("link", { name: "From a document", exact: true }).click();
  const create = page.getByRole("button", { name: "Create a draft course" });
  await page.getByLabel("Or paste the text").fill("Too short.");
  await expect(create).toBeDisabled();
  await page.getByLabel("Or paste the text").fill([1, 2, 3].map((n) => `Paragraph ${n}. ${"Some teaching text. ".repeat(20)}`).join("\n\n"));
  await create.click();
  await expect(page.getByText("3 of 3 parts written")).toBeVisible();
  await expect(page.getByText(/The AI left out 1 of 3 parts/)).toBeVisible();
  await page.getByRole("link", { name: "Open the draft" }).click();
  await expect(page.getByText("First steps")).toBeVisible();
  await expect(page.getByText("Quiz: Basics")).toBeVisible();
  await expect(page.getByLabel(/^Published/)).not.toBeChecked();
  const id = page.url().split("/").at(-1);
  expect((await request.get(`${API}/courses/${id}`)).status()).toBe(404);
  await request.delete(`${API}/courses/${id}`, { headers: bearer(teacher) });
});
