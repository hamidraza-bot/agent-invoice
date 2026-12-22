import { log } from "./log";
/** Email via Resend when RESEND_API_KEY is set; otherwise simulated (labelled). */
export function sendEmail(input: { to: string; subject: string; html: string }): "sent" | "simulated" {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    log("info", "email_simulated", { to: input.to, subject: input.subject });
    return "simulated";
  }
  // Fire-and-forget: service layer is synchronous over the demo store.
  void fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM ?? "AgentInvoice <onboarding@resend.dev>", to: [input.to], subject: input.subject, html: input.html }),
  }).then(async (r) => log(r.ok ? "info" : "warn", "email_resend_result", { status: r.status }))
    .catch((e) => log("warn", "email_resend_failed", { message: String(e) }));
  return "sent";
}
