"use client";
import { useState } from "react";
import { useApp } from "@/components/app-context";
import { Page, Table, ugx, useLoad, when } from "@/components/ui";
import { api } from "@/lib/api";

type Plan = { id: string; name: string; price_ugx: number | null; monthly_credits: number };
type Payment = { id: string; at: string; plan: string; method: string; amount_ugx: number; status: string; gateway: string };
const RANK = ["free", "student", "plus", "pro", "business"];

export default function Billing() {
  const { me, refresh } = useApp();
  const plans = useLoad<Plan[]>("/plans");
  const billing = useLoad<{ sandbox: boolean; payments: Payment[] }>("/billing");
  const [method, setMethod] = useState("mtn_momo");
  const [note, setNote] = useState("");

  async function run(action: () => Promise<unknown>, message: string) {
    try { await action(); setNote(message); } catch (e) { setNote((e as Error).message); }
    billing.reload(); refresh();
  }

  return (
    <Page title="Billing" error={plans.error || billing.error}>
      <p className="text-muted">You are on <b className="text-ink">{me.plan.name}</b>.
        {me.next_plan_id && ` At the end of this period you move off this plan.`}</p>
      <p className="card text-sm">
        {billing.data?.sandbox
          ? "Test mode: no money moves. A checkout stays PENDING until an administrator records a sandbox result."
          : "Online payments are not open yet. MTN Mobile Money, Airtel Money and cards are being connected."}
      </p>
      <label className="block max-w-xs text-sm font-bold">Payment method
        <select className="input mt-1" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="mtn_momo">MTN Mobile Money</option><option value="airtel_money">Airtel Money</option><option value="card">Visa or Mastercard</option>
        </select>
      </label>
      {note && <p role="status" className="text-accent">{note}</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {plans.data?.filter((p) => p.price_ugx !== null).map((p) => (
          <div key={p.id} className="card">
            <h2 className="font-bold">{p.name}</h2>
            <div className="text-2xl font-bold">{ugx(p.price_ugx)}<span className="text-sm text-muted">/month</span></div>
            <p className="text-sm text-muted">{p.monthly_credits.toLocaleString()} credits a month</p>
            {p.id === me.plan.id ? <p className="mt-3 text-sm font-bold text-accent">Current plan</p>
              : RANK.indexOf(p.id) > RANK.indexOf(me.plan.id)
                ? me.role === "admin" && <button className="btn btn-gold mt-3" disabled={!billing.data?.sandbox}
                    onClick={() => run(() => api("/billing/checkout", "POST", { plan_id: p.id, method }),
                      "Sandbox test created as PENDING. Open Admin → Payments to simulate the result.")}>Test upgrade (admin)</button>
                : <button className="btn btn-line mt-3"
                    onClick={() => run(() => api("/billing/downgrade", "POST", { plan_id: p.id }),
                      "Recorded. Your current plan stays until the period ends.")}>Downgrade at period end</button>}
          </div>
        ))}
      </div>
      <h2 className="pt-2 font-bold">Payment history</h2>
      <Table empty="No payments yet." head={["When", "Plan", "Amount", "Method", "Status"]}
        rows={(billing.data?.payments ?? []).map((p) => [when(p.at), p.plan, ugx(p.amount_ugx),
          `${p.method.replace("_", " ")}${p.gateway === "sandbox" ? " (test)" : ""}`, p.status])} />
    </Page>
  );
}
