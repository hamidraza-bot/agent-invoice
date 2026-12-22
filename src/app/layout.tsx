import type { Metadata, Viewport } from "next";
import { Inter, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { ToastProvider } from "@/components/ui";
import { ThemeLangProvider } from "@/components/shell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const urdu = Noto_Nastaliq_Urdu({ subsets: ["arabic"], variable: "--font-urdu", display: "swap", weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "AgentInvoice — invoicing your AI agent can run, you approve", template: "%s · AgentInvoice" },
  description: "Headless invoicing SaaS: Claude, ChatGPT and other AI agents create invoices over MCP; risky actions wait for your one-tap approval. Full audit trail, kill switch, EN/Urdu.",
  keywords: ["AI invoicing", "MCP server", "Claude invoicing", "ChatGPT invoicing", "headless invoicing", "human approval", "AI automation", "invoicing", "MCP", "AI agents", "Claude", "ChatGPT", "approvals", "Pakistan", "freelancer invoicing"],
  alternates: { canonical: "/" },
  openGraph: { title: "AgentInvoice — ask Claude, approve, get paid", description: "AI agents draft invoices over MCP. You approve what matters. Everything is audited.", type: "website", siteName: "AgentInvoice", url: "/" },
  twitter: { card: "summary_large_image", title: "AgentInvoice", description: "Headless invoicing for the agent era — with human approvals." },
  robots: { index: true, follow: true },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: "#4f46e5" }, { media: "(prefers-color-scheme: dark)", color: "#0a0a14" }] };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning className={`${inter.variable} ${urdu.variable}`}>
      <body>
        <ThemeLangProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeLangProvider>
      </body>
    </html>
  );
}
