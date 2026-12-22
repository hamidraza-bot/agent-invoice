import { Bot, FileText, Sparkles } from "lucide-react";
import { MarketingPage } from "@/components/marketing";
import { Badge, Button, Card, EmptyState, Field, Input, Select, Skeleton, ViaAgent } from "@/components/ui";
import { InvoicePreview } from "@/components/invoice-preview";

export const metadata = { title: "Design system" };
export default function DesignPage() {
  return (
    <MarketingPage title="Design system" sub="Linear/Stripe-grade primitives: indigo→violet gradient, 12–16px radii, soft shadows, tabular numbers, light + dark, EN/اردو RTL. Toggle theme/language in the header to see both.">
      <div className="space-y-6">
        <Card>
          <h2 className="mb-4 font-semibold">Buttons</h2>
          <div className="flex flex-wrap gap-2.5">
            <Button>Primary</Button><Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button><Button variant="danger">Danger</Button>
            <Button size="sm">Small</Button><Button size="lg">Large</Button><Button disabled>Disabled</Button>
          </div>
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Badges &amp; agent identity</h2>
          <div className="flex flex-wrap gap-2">
            {["draft", "sent", "paid", "overdue", "void", "pending", "approved", "rejected", "expired"].map((s) => <Badge key={s} tone={s}>{s}</Badge>)}
            <ViaAgent name="Claude" /><Badge tone="human">Dashboard</Badge>
            <span className="inline-flex items-center gap-1.5 text-[13px] text-muted"><span className="pulse-dot h-2.5 w-2.5 rounded-full bg-[var(--good)]" />Agent activity live</span>
          </div>
        </Card>
        <Card className="grid gap-4 sm:grid-cols-2">
          <h2 className="font-semibold sm:col-span-2">Form controls</h2>
          <Field label="Text input" hint="With hint text"><Input placeholder="Acme Studio" /></Field>
          <Field label="Select"><Select><option>PKR — Pakistani Rupee</option><option>USD</option></Select></Field>
          <Field label="With error" error="Enter a valid email"><Input defaultValue="not-an-email" /></Field>
          <Field label="Amount (tabular)"><Input defaultValue="85,000" className="tnum" /></Field>
        </Card>
        <div className="grid gap-6 md:grid-cols-2">
          <Card><h2 className="mb-4 font-semibold">Skeleton</h2>
            <div className="space-y-3"><Skeleton className="h-6 w-2/3" /><Skeleton /><Skeleton className="w-5/6" /><Skeleton className="h-24 rounded-2xl" /></div></Card>
          <Card className="p-0"><EmptyState icon={<FileText className="h-6 w-6" />} title="Empty state" body="Every list explains what will appear and how to create it." action={<Button size="sm">Create invoice</Button>} /></Card>
        </div>
        <Card>
          <h2 className="mb-1 font-semibold">Invoice templates</h2>
          <p className="mb-5 text-sm text-muted">Minimal · Classic · Bold — same data, your logo/accent/footer.</p>
          <div className="grid gap-5 lg:grid-cols-3">
            {(["minimal", "classic", "bold"] as const).map((template) => (
              <InvoicePreview key={template} d={{
                orgName: "FrontFlow Labs", accent: "#4f46e5", footer: "Thank you for your business.", template,
                number: "INV-2026-0041", status: "sent", currency: "PKR",
                customerName: "Acme Studio", customerEmail: "billing@acme.example",
                issueDate: "2026-12-22", dueDate: "2027-01-05",
                items: [{ description: "Landing page design", quantity: 1, unitPriceMinor: 8500000 }],
                discountMinor: 0, taxRateBps: 0,
              }} />
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Motion &amp; accessibility</h2>
          <ul className="list-disc space-y-1.5 ps-5 text-sm text-muted">
            <li>Animated counters, staggered cards, chart transitions — all disabled under <code>prefers-reduced-motion</code>.</li>
            <li>Focus-visible rings, skip links, aria labels, semantic landmarks, WCAG AA contrast in both themes.</li>
            <li>Confetti fires only on invoice paid. <Sparkles className="inline h-4 w-4 text-accent" /></li>
            <li><Bot className="inline h-4 w-4 text-accent" /> Agent-created records always carry a Via Claude badge.</li>
          </ul>
        </Card>
      </div>
    </MarketingPage>
  );
}
