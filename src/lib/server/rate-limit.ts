import { log } from "./log";
/**
 * Per-key rate limiting. Uses Upstash Redis REST when UPSTASH_REDIS_REST_URL +
 * UPSTASH_REDIS_REST_TOKEN are set; otherwise an in-memory sliding window
 * (labelled fallback — per-instance only on serverless).
 */
const buckets = new Map<string, number[]>();
export const rateLimitMode = (): "upstash" | "in-memory-fallback" =>
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN ? "upstash" : "in-memory-fallback";

export async function checkRateLimit(key: string, limit: number, windowMs = 60_000): Promise<{ ok: boolean; remaining: number; mode: string }> {
  if (rateLimitMode() === "upstash") {
    try {
      const url = process.env.UPSTASH_REDIS_REST_URL!;
      const token = process.env.UPSTASH_REDIS_REST_TOKEN!;
      const bucket = `rl:${key}:${Math.floor(Date.now() / windowMs)}`;
      const res = await fetch(`${url}/pipeline`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify([["INCR", bucket], ["PEXPIRE", bucket, String(windowMs)]]),
      });
      const data = (await res.json()) as { result: number }[];
      const count = data[0]?.result ?? 0;
      return { ok: count <= limit, remaining: Math.max(0, limit - count), mode: "upstash" };
    } catch (e) {
      log("warn", "ratelimit_upstash_failed_fallback", { message: String(e) });
    }
  }
  const now = Date.now();
  const arr = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  buckets.set(key, arr);
  return { ok: arr.length <= limit, remaining: Math.max(0, limit - arr.length), mode: "in-memory-fallback" };
}
export function __resetRateLimits(): void { buckets.clear(); }
