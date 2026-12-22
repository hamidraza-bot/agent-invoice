"use client";
import { useState } from "react";
import { Play } from "lucide-react";
import { Badge, Button, Card, useToast } from "./ui";

const ENDPOINTS: { method: string; path: string; desc: string; tryIt?: boolean }[] = [
  { method: "GET", path: "/api/health", desc: "Health + status for /status page and uptime checks.", tryIt: true },
  { method: "GET", path: "/api/openapi.json", desc: "OpenAPI 3 description of the REST surface.", tryIt: true },
  { method: "POST", path: "/api/mcp", desc: "MCP Streamable HTTP endpoint (Bearer API key or OAuth). 13 tools, resources, prompts." },
  { method: "POST", path: "/api/actions", desc: "Dashboard mutations: { action, ...payload } — create_invoice, decide_approval, kill_switch, playground, intake, export…" },
  { method: "GET", path: "/api/oauth/authorize", desc: "OAuth 2.1 authorization endpoint (PKCE) for connector sign-in." },
  { method: "POST", path: "/api/oauth/token", desc: "OAuth token endpoint." },
  { method: "POST", path: "/api/oauth/consent", desc: "Consent decision from /oauth/consent." },
  { method: "GET", path: "/.well-known/oauth-protected-resource", desc: "RFC 9728 protected-resource metadata." },
  { method: "GET", path: "/llms.txt", desc: "Machine-readable product summary for LLMs." },
];
export function ApiDocsClient({ tools }: { tools: { name: string; title: string; description: string; readOnly: boolean; destructive: boolean }[] }) {
  const toast = useToast();
  const [out, setOut] = useState<{ path: string; body: string } | null>(null);
  const [busy, setBusy] = useState("");
  async function tryPath(path: string) {
    setBusy(path);
    try {
      const res = await fetch(path, { cache: "no-store" });
      const text = await res.text();
      let body = text;
      try { body = JSON.stringify(JSON.parse(text), null, 2); } catch { /* keep text */ }
      setOut({ path, body: `HTTP ${res.status}\n${body.slice(0, 4000)}` });
    } catch (e) {
      setOut({ path, body: e instanceof Error ? e.message : "Request failed" });
      toast("error", "Request failed");
    } finally { setBusy(""); }
  }
  return (
    <div className="space-y-6">
      <Card className="p-0">
        <ul className="divide-y divide-line">
          {ENDPOINTS.map((e) => (
            <li key={e.method + e.path} className="flex flex-wrap items-center gap-3 px-5 py-4">
              <Badge tone={e.method === "GET" ? "sent" : "agent"}>{e.method}</Badge>
              <code className="font-semibold">{e.path}</code>
              <span className="min-w-0 flex-1 text-sm text-muted">{e.desc}</span>
              {e.tryIt && <Button size="sm" variant="secondary" disabled={busy === e.path} onClick={() => tryPath(e.path)}>
                <Play className="h-3.5 w-3.5" />Try it</Button>}
              {e.tryIt && <a className="text-sm font-medium text-accent" href={e.path} target="_blank" rel="noreferrer">Open</a>}
            </li>
          ))}
        </ul>
      </Card>
      {out && (
        <Card>
          <h2 className="mb-3 font-semibold">Response · <code>{out.path}</code></h2>
          <pre className="max-h-96 overflow-auto rounded-2xl bg-[#12121f] p-4 text-[13px] leading-relaxed text-[#e8e8f5]">{out.body}</pre>
        </Card>
      )}
      <Card>
        <h2 className="mb-1 font-semibold">MCP tools ({tools.length})</h2>
        <p className="mb-4 text-sm text-muted">Live from the service layer — the same definitions your agent sees in tools/list.</p>
        <ul className="space-y-2.5">
          {tools.map((t) => (
            <li key={t.name} className="rounded-xl border border-line px-4 py-3">
              <p className="flex flex-wrap items-center gap-2 text-sm"><code className="font-semibold">{t.name}</code>
                {t.readOnly && <Badge tone="sent">read-only</Badge>}
                {t.destructive && <Badge tone="overdue">destructive · approval</Badge>}</p>
              <p className="mt-0.5 text-[13px] text-muted">{t.title} — {t.description}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
