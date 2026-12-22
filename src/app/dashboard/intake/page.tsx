import { services } from "@/lib/services";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { safe } from "@/lib/utils";
import { PageHead } from "@/components/ui";
import { IntakeClient } from "@/components/intake-client";
export const metadata = { title: "Paste intake" };
export default function IntakePage() {
  const customers = safe(() => services.listCustomers(HUMAN_CTX), []);
  return (<><PageHead title="Paste-anything intake" sub="WhatsApp thread in, reviewed draft out — with confidence on every field." />
    <IntakeClient customers={customers.map((c) => ({ id: c.id, name: c.name }))} /></>);
}
