import { test, expect } from "@playwright/test";
test("kill switch blocks agent playground, then resumes", async ({ request }) => {
  await request.post("/api/actions", { data: { action: "kill_switch", suspended: true } });
  const blocked = await (await request.post("/api/actions", { data: { action: "playground", tool: "list_customers", args: {} } })).json();
  expect(blocked.ok).toBe(false);
  await request.post("/api/actions", { data: { action: "kill_switch", suspended: false } });
  const ok = await (await request.post("/api/actions", { data: { action: "playground", tool: "list_customers", args: {} } })).json();
  expect(ok.ok).toBe(true);
});
test("policy upsert persists", async ({ request }) => {
  const res = await request.post("/api/actions", { data: {
    action: "upsert_policy", id: "pol_late_fee", name: "Late fee 2%", enabled: true,
    kind: "late_fee_percent", value: 2, currency: null, agentName: null,
  }});
  expect((await res.json()).ok).toBe(true);
});
test("audit chain verifies", async ({ request }) => {
  const body = await (await request.post("/api/actions", { data: { action: "verify_audit" } })).json();
  expect(body.data.ok).toBe(true);
});
