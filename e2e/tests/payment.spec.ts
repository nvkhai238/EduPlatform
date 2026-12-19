import { expect, test } from "@playwright/test";
import { API, bearer, courseId, newStudent, signIn } from "./helpers";

test("a student buys a paid course with VNPay and gets access", async ({ page, request }) => {
  const student = await newStudent(request);
  const id = await courseId(request, "Node.js and Express REST APIs");
  await signIn(page, student);

  await page.goto(`/courses/${id}`);
  // Paid lessons are locked before buying (they render without a link).
  await expect(page.getByRole("link", { name: /JWT authentication/ })).toHaveCount(0);

  // Without paying, the plain enroll endpoint refuses.
  const direct = await request.post(`${API}/enrollments`, { headers: bearer(student), data: { courseId: id } });
  expect(direct.status()).toBe(402);

  await page.getByRole("button", { name: /Pay with VNPay/ }).click();
  // The fake gateway confirms by IPN, then redirects back like the VNPay sandbox.
  await expect(page).toHaveURL(/\/payment\/result\?/);
  await expect(page.getByRole("heading", { name: "Payment successful" })).toBeVisible();

  await page.getByRole("link", { name: "Start learning" }).click();
  await expect(page).toHaveURL(new RegExp(`/learn/${id}/`));
  await expect(page.getByText("Enroll in the course to unlock this lesson")).toHaveCount(0);

  // Paying twice is not possible once enrolled.
  const again = await request.post(`${API}/payments/checkout`, { headers: bearer(student), data: { courseId: id } });
  expect(again.status()).toBe(409);
});
