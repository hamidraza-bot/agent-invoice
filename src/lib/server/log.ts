/** Structured JSON logging + request IDs. Never log secrets. */
export function requestId(): string {
  return `req_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}
export function log(level: "info" | "warn" | "error", event: string, fields: Record<string, unknown> = {}): void {
  const safe: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (/key|secret|token|password|authorization/i.test(k)) safe[k] = "[redacted]";
    else safe[k] = v;
  }
  const line = JSON.stringify({ ts: new Date().toISOString(), level, event, ...safe });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
/** Sentry env-gated no-op wrapper (no SDK dependency; see docs/security.md). */
export function captureError(err: unknown, context: Record<string, unknown> = {}): void {
  log("error", "capture_error", { message: err instanceof Error ? err.message : String(err), sentry: process.env.SENTRY_DSN ? "configured-no-sdk" : "disabled", ...context });
}
