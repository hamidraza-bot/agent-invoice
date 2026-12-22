import { createHmac, timingSafeEqual } from "node:crypto";
import { log } from "./log";
/** Stripe Checkout (test mode) when STRIPE_SECRET_KEY is set; simulated otherwise. */
export async function createCheckoutUrl(input: { invoiceId: string; number: string; amountMinor: number; currency: string; origin: string }): Promise<{ url: string; simulated: boolean }> {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { url: `${input.origin}/i/simulated-pay?invoice=${input.invoiceId}`, simulated: true };
  try {
    const body = new URLSearchParams({
      mode: "payment",
      success_url: `${input.origin}/i/paid?invoice=${input.invoiceId}`,
      cancel_url: `${input.origin}/`,
      "line_items[0][price_data][currency]": input.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(input.amountMinor),
      "line_items[0][price_data][product_data][name]": `Invoice ${input.number}`,
      "line_items[0][quantity]": "1",
      "metadata[invoiceId]": input.invoiceId,
    });
    const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const data = (await res.json()) as { url?: string };
    if (res.ok && data.url) return { url: data.url, simulated: false };
    log("warn", "stripe_checkout_failed", { status: res.status });
  } catch (e) { log("warn", "stripe_checkout_error", { message: String(e) }); }
  return { url: `${input.origin}/i/simulated-pay?invoice=${input.invoiceId}`, simulated: true };
}
/** Verify Stripe webhook signature (HMAC-SHA256, t=...,v1=...). */
export function verifyStripeSignature(rawBody: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  if (!parts.t || !parts.v1) return false;
  if (Math.abs(Date.now() / 1000 - Number(parts.t)) > 300) return false;
  const expected = createHmac("sha256", secret).update(`${parts.t}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected); const b = Buffer.from(parts.v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
