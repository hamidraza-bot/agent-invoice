import { log } from "./log";
import { sendEmail } from "./email";
/** Notify the human that an approval is waiting. Env-gated; simulated otherwise. */
export function notifyApprovalRequested(input: { summary: string; requestedBy: string; approvalId: string }): void {
  const base = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  const text = `Approval requested by ${input.requestedBy}: ${input.summary}\nReview: ${base}/approvals (${input.approvalId})`;
  const tgToken = process.env.TELEGRAM_BOT_TOKEN;
  const tgChat = process.env.TELEGRAM_CHAT_ID;
  if (tgToken && tgChat) {
    void fetch(`https://api.telegram.org/bot${tgToken}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: tgChat, text }),
    }).catch((e) => log("warn", "telegram_notify_failed", { message: String(e) }));
  }
  const to = process.env.NOTIFY_EMAIL;
  if (to) sendEmail({ to, subject: "AgentInvoice: approval requested", html: `<p>${text.replace(/\n/g, "<br>")}</p>` });
  if (!tgToken && !to) log("info", "approval_notify_simulated", { approvalId: input.approvalId, summary: input.summary });
}
