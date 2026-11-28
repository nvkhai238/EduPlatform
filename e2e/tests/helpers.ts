import { randomBytes } from "node:crypto";
import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const API = "http://localhost:3100/api";
export const OFFLINE_API = "http://localhost:3101/api";

export type Auth = { access_token: string; user: { id: string; email: string; name: string; role: string } };

export const SEED = {
  student: { email: "student@edu.dev", password: "Student@123" },
  teacher: { email: "teacher@edu.dev", password: "Teacher@123" },
};

export const bearer = (auth: Auth) => ({ Authorization: `Bearer ${auth.access_token}` });

/** A fresh student per test keeps tests independent of each other and of run order. */
export async function newStudent(request: APIRequestContext, name = "E2E Student"): Promise<Auth & { password: string }> {
  const password = "Passw0rd!";
  const email = `e2e-${Date.now()}-${randomBytes(3).toString("hex")}@test.dev`;
  const res = await request.post(`${API}/auth/register`, { data: { email, password, name } });
  expect(res.status()).toBe(201);
  return { ...(await res.json()), password };
}

export async function login(request: APIRequestContext, email: string, password: string): Promise<Auth> {
  const res = await request.post(`${API}/auth/login`, { data: { email, password } });
  expect(res.ok()).toBeTruthy();
  return res.json();
}

/** Puts the session in localStorage before the app boots, like a signed-in returning user. */
export async function signIn(page: Page, auth: Auth) {
  await page.addInitScript(([token, user]) => {
    if (!localStorage.getItem("access_token")) {
      localStorage.setItem("access_token", token);
      localStorage.setItem("user", user);
    }
  }, [auth.access_token, JSON.stringify(auth.user)] as const);
}

export async function courseId(request: APIRequestContext, title: string): Promise<string> {
  const res = await request.get(`${API}/courses`, { params: { q: title } });
  const course = (await res.json()).find((c: { title: string }) => c.title === title);
  expect(course, `seeded course "${title}"`).toBeTruthy();
  return course.id;
}

export async function lessonId(request: APIRequestContext, auth: Auth, course: string, title: string): Promise<string> {
  const res = await request.get(`${API}/courses/${course}`, { headers: bearer(auth) });
  const lesson = (await res.json()).sections.flatMap((s: { lessons: { id: string; title: string }[] }) => s.lessons).find((l: { title: string }) => l.title === title);
  expect(lesson, `lesson "${title}"`).toBeTruthy();
  return lesson.id;
}

/** Free courses enroll at once; paid ones go through the fake VNPay gateway, which sends the IPN. */
export async function enroll(request: APIRequestContext, auth: Auth, course: string) {
  const res = await request.post(`${API}/payments/checkout`, { headers: bearer(auth), data: { courseId: course } });
  expect(res.status()).toBe(201);
  const body = await res.json();
  if (body.paymentUrl) {
    const pay = await request.get(body.paymentUrl, { maxRedirects: 0 });
    expect(pay.status()).toBe(302);
  }
  return body;
}
