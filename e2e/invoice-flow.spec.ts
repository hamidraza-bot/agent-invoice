import { test, expect } from "@playwright/test";
const DEMO_KEY = "ai_demo_claude_7f3k9x2m8q4w6e1r5t0y";
test("create invoice via dashboard action API", async ({ request }) => {
  const res = await request.post("/api/actions", { data: {
    action: "create_invoice", customerId: "cus_01",
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    items: [{ description: "E2E service", quantity: 1, unitPriceMinor: 5000000 }],
  }});
  expect(res.ok()).toBeTruthy();
  const body = await res.json();
  expect(body.ok).toBe(true);
  expect(body.data.status).toBe("draft");
});
test("agent request -> approval -> sent", async ({ request }) => {
  const created = await (await request.post("/api/actions", { data: {
    action: "create_invoice", customerId: "cus_01",
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    items: [{ description: "E2E approval flow", quantity: 1, unitPriceMinor: 5000000 }],
  }})).json();
  const invoiceId = created.data.id;
  // Agent requests send over REST-authenticated playground action
  const req = await (await request.post("/api/actions", { data: {
    action: "playground", tool: "request_send_invoice", args: { invoice_id: invoiceId },
  }})).json();
  expect(req.data.approvalId).toBeTruthy();
  const decided = await (await request.post("/api/actions", { data: {
    action: "decide_approval", id: req.data.approvalId, decision: "approved",
  }})).json();
  expect(decided.ok).toBe(true);
  const list = await (await request.get("/api/v1/invoices?search=" + created.data.number, {
    headers: { Authorization: `Bearer ${DEMO_KEY}` },
  })).json();
  expect(["sent", "overdue"]).toContain(list.data[0].status);
});
test("MCP endpoint rejects unauthenticated", async ({ request }) => {
  const res = await request.post("/api/mcp", { data: { jsonrpc: "2.0", id: 1, method: "tools/list" } });
  expect(res.status()).toBe(401);
  expect(res.headers()["www-authenticate"]).toContain("oauth-protected-resource");
});
