import { expect, test } from "@playwright/test";
import { courseId, enroll, lessonId, login, newStudent, SEED, signIn } from "./helpers";

const QUIZ = "Quiz: React components and state";

test("a teacher edits the quiz; a student fails, retries and passes, completing the lesson", async ({ browser, request }) => {
  const id = await courseId(request, "React Fundamentals");
  const teacher = await login(request, SEED.teacher.email, SEED.teacher.password);
  const lesson = await lessonId(request, teacher, id, QUIZ);

  // Teacher: edit the first question in the Studio and save.
  const teacherPage = await (await browser.newContext()).newPage();
  await signIn(teacherPage, teacher);
  await teacherPage.goto(`/studio/courses/${id}`);
  await teacherPage.getByRole("listitem").filter({ hasText: QUIZ }).getByRole("button", { name: "Edit questions" }).click();
  await teacherPage.getByLabel("Prompt").first().fill("What does useState return? (edited)");
  await teacherPage.getByRole("button", { name: "Save quiz" }).click();
  await expect(teacherPage.getByText("Quiz saved")).toBeVisible();

  // Student: answers come from the seed (correct options 2, 3, 2, 3 in 1-based order).
  const student = await newStudent(request);
  await enroll(request, student, id);
  const page = await (await browser.newContext()).newPage();
  await signIn(page, student);
  await page.goto(`/learn/${id}/${lesson}`);

  const q1 = page.getByRole("group", { name: /What does useState return\? \(edited\)/ });
  const q2 = page.getByRole("group", { name: /React ask for a key/ });
  const q3 = page.getByRole("group", { name: /empty dependency array/ });

  const q4 = page.getByRole("group", { name: /append an item/ });

  await q1.getByLabel("Only the current value").check();
  await q2.getByLabel("To identify items across renders").check();
  await q3.getByLabel("After every render").check();
  await q4.getByLabel("setItems([...items, item])").check();
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Score:" })).toContainText("You need 70% to pass");

  await page.getByRole("button", { name: "Try again" }).click();
  await q1.getByLabel("The current value and a setter function").check();
  await q2.getByLabel("To identify items across renders").check();
  await q3.getByLabel("After the initial render").check();
  await q4.getByLabel("setItems([...items, item])").check();
  await page.getByRole("button", { name: "Submit" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Score:" })).toContainText("Passed. Lesson completed.");

  // The outline marks the quiz lesson as done.
  await expect(page.getByRole("link", { name: QUIZ }).locator("svg")).toHaveClass(/text-olive-700/);
});

test("the answer key never reaches a learner", async ({ request }) => {
  const id = await courseId(request, "React Fundamentals");
  const student = await newStudent(request);
  await enroll(request, student, id);
  const lesson = await lessonId(request, student, id, QUIZ);
  const res = await request.get(`http://localhost:3100/api/lessons/${lesson}/quiz`, { headers: { Authorization: `Bearer ${student.access_token}` } });
  expect(await res.text()).not.toContain("correctIndex");
});
