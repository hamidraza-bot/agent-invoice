"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { Button, Field, Input, Modal, useToast } from "./ui";
import { act } from "./api";

export function CustomerCreate() {
  const router = useRouter();
  const sp = useSearchParams();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", email: "", company: "", country: "Pakistan", notes: "" });
  const [err, setErr] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- open modal from ?new=1 deep link
  useEffect(() => { if (sp.get("new") === "1") setOpen(true); }, [sp]);
  async function submit() {
    if (!f.name.trim()) return setErr("Name is required");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email)) return setErr("Enter a valid email");
    setErr(""); setBusy(true);
    try {
      await act("create_customer", f);
      toast("success", `Customer ${f.name} added`);
      setOpen(false); setF({ name: "", email: "", company: "", country: "Pakistan", notes: "" });
      router.refresh();
    } catch (e) { toast("error", e instanceof Error ? e.message : "Could not create customer"); }
    finally { setBusy(false); }
  }
  return (
    <>
      <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />New customer</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="New customer">
        <div className="space-y-4">
          <Field label="Name" error={err && !f.name ? err : undefined}><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Acme Studio" /></Field>
          <Field label="Email"><Input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="billing@acme.example" /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Company"><Input value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></Field>
            <Field label="Country"><Input value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} /></Field>
          </div>
          <Field label="Notes"><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Net 14, prefers Urdu reminders…" /></Field>
          {err && f.name && <p role="alert" className="text-sm text-[var(--bad)]">{err}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={busy}>{busy ? "Adding…" : "Add customer"}</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
