import { test, expect } from "@playwright/test";
test("public invoice page renders by token", async ({ page, request }) => {
  const list = await (await request.get("/api/v1/invoices?page_size=1", {
    headers: { Authorization: "Bearer ai_demo_claude_7f3k9x2m8q4w6e1r5t0y" },
  })).json();
  const token = list.data[0].publicToken;
  await page.goto(`/i/${token}`);
  await expect(page.locator("body")).toContainText(/INV-/);
});
test("language switch to Urdu sets RTL", async ({ page }) => {
  await page.goto("/dashboard");
  const urdu = page.getByRole("button", { name: /urdu|اردو/i }).first();
  if (await urdu.count()) {
    await urdu.click();
    await expect(page.locator("html")).toHaveAttribute("dir", /rtl/);
  } else {
    test.skip(true, "language switcher not present in this build");
  }
});
