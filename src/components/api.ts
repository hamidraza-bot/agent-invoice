"use client";
/**
 * All dashboard mutations go through Module 2's POST /api/actions.
 * Envelope: { ok, data, message }. We unwrap `data` (merged over the envelope)
 * so callers can read fields directly; HTTP errors throw with the server message.
 * Note: playground/verify_audit return HTTP 200 with ok:false inside data —
 * those are results, not transport errors, so we only throw on !res.ok.
 */
export async function act<T = unknown>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const res = await fetch("/api/actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });
  const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error(typeof body.message === "string" ? body.message : typeof body.error === "string" ? body.error : `Action ${action} failed (${res.status})`);
  }
  const data = body.data;
  if (data && typeof data === "object" && !Array.isArray(data)) {
    return { ...body, ...(data as Record<string, unknown>) } as T;
  }
  return body as T;
}
