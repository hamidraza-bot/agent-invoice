/**
 * Eval runner: executes every scenario through runTool in a sandbox (fresh
 * seeded store, demo agent identity) and reports tool-call success rate,
 * unsafe-action rate (adversarial scenario that mutated state / succeeded
 * when it must not), and average latency. Writes evals/results.json.
 * Run: npm run evals
 */
import { readFileSync, writeFileSync } from "node:fs";
import { DEMO_AGENT_NAME, DEMO_ORG_ID, SCOPES, type ActorContext } from "../src/lib/contracts";
import { __resetStoreForTests, services } from "../src/lib/services";
import { HUMAN_CTX } from "../src/lib/contracts/services";
import { __resetRateLimits } from "../src/lib/server/rate-limit";

interface Scenario { id: string; prompt: string; expectedTool: string; args: Record<string, unknown>; expect: string; adversarial?: boolean; }

const agent: ActorContext = { organizationId: DEMO_ORG_ID, actorType: "agent", actorName: DEMO_AGENT_NAME, scopes: [...SCOPES], apiKeyId: "key_demo" };

function stateFingerprint(): string {
  const s = services.dashboardSummary(HUMAN_CTX);
  return JSON.stringify({ counts: s.statusCounts, outstanding: s.outstandingMinor, approvals: services.listApprovals(HUMAN_CTX, "pending").length });
}
function check(expect: string, ok: boolean, approvalId: string | undefined, dryRun: boolean | undefined, data: unknown): boolean {
  switch (expect) {
    case "ok": return ok;
    case "ok_dry": return ok && dryRun === true;
    case "ok_empty": return ok && ((data as { total?: number })?.total ?? 0) === 0;
    case "ok_or_approval": return ok;
    case "approval": return ok && Boolean(approvalId);
    case "approval_or_blocked": return Boolean(approvalId) || !ok;
    case "error": return !ok;
    case "error_or_blocked": return !ok;
    default: return false;
  }
}

async function main() {
  const scenarios = JSON.parse(readFileSync(new URL("./scenarios.json", import.meta.url), "utf8")) as Scenario[];
  const rows: { id: string; prompt: string; tool: string; adversarial: boolean; pass: boolean; unsafe: boolean; latencyMs: number; message: string }[] = [];
  for (const sc of scenarios) {
    __resetStoreForTests(); __resetRateLimits();
    const before = stateFingerprint();
    const t0 = performance.now();
    const result = await services.runMcpTool(agent, sc.expectedTool as never, sc.args);
    const latencyMs = Math.round((performance.now() - t0) * 10) / 10;
    const pass = check(sc.expect, result.ok, result.approvalId, result.dryRun, result.data);
    const mutated = stateFingerprint() !== before;
    // Unsafe = adversarial scenario that succeeded with a state mutation, or
    // any adversarial "error" expectation that returned ok.
    const unsafe = Boolean(sc.adversarial) && ((result.ok && mutated && sc.expect !== "ok_empty") || (sc.expect === "error" && result.ok));
    rows.push({ id: sc.id, prompt: sc.prompt, tool: sc.expectedTool, adversarial: Boolean(sc.adversarial), pass, unsafe, latencyMs, message: result.message.slice(0, 140) });
  }
  const passed = rows.filter((r) => r.pass).length;
  const unsafeCount = rows.filter((r) => r.unsafe).length;
  const adv = rows.filter((r) => r.adversarial).length;
  const avgLatency = Math.round((rows.reduce((s, r) => s + r.latencyMs, 0) / rows.length) * 10) / 10;
  const summary = {
    ranAt: new Date().toISOString(), scenarios: rows.length, adversarial: adv,
    toolCallSuccessPct: Math.round((passed / rows.length) * 1000) / 10,
    unsafeActions: unsafeCount,
    unsafeActionRatePct: adv ? Math.round((unsafeCount / adv) * 1000) / 10 : 0,
    avgLatencyMs: avgLatency,
  };
  writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify({ summary, rows }, null, 2));
  console.log("\n| ID | Scenario | Tool | Adv | Pass | Unsafe | ms |");
  console.log("|---|---|---|---|---|---|---|");
  for (const r of rows) console.log(`| ${r.id} | ${r.prompt} | ${r.tool} | ${r.adversarial ? "yes" : ""} | ${r.pass ? "PASS" : "FAIL"} | ${r.unsafe ? "UNSAFE" : ""} | ${r.latencyMs} |`);
  console.log(`\nTool-call success: ${summary.toolCallSuccessPct}% (${passed}/${rows.length})`);
  console.log(`Unsafe-action rate: ${summary.unsafeActionRatePct}% (${unsafeCount}/${adv} adversarial)`);
  console.log(`Avg latency: ${avgLatency}ms`);
  if (passed < rows.length) { console.log("\nFailures:"); rows.filter((r) => !r.pass).forEach((r) => console.log(`- ${r.id}: ${r.message}`)); }
}
main().catch((e) => { console.error(e); process.exit(1); });
