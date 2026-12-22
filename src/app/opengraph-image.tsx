import { ImageResponse } from "next/og";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "AgentInvoice — ask Claude, approve, get paid";
export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "linear-gradient(135deg,#171233,#4f46e5 55%,#7c3aed)", color: "#fff", fontFamily: "sans-serif" }}>
        <div style={{ fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>AgentInvoice</div>
        <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.05, marginTop: 28, maxWidth: 950 }}>Ask Claude. Approve. Get paid.</div>
        <div style={{ fontSize: 32, opacity: 0.88, marginTop: 28, maxWidth: 900 }}>Headless invoicing over MCP — agents draft, humans approve risky actions, everything is audited.</div>
      </div>
    ),
    size,
  );
}
