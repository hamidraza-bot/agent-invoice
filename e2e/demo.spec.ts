import { test, expect } from "@playwright/test";
test("landing loads and demo dashboard reachable", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("body")).toContainText(/AgentInvoice/i);
  await page.goto("/dashboard");
  await expect(page.locator("body")).toContainText(/revenue|outstanding|overdue/i);
});
test("health endpoint ok", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.ok()).toBeTruthy();
  expect((await res.json()).ok).toBe(true);
});
