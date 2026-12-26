"use client";
import { Page, Table, ugx, useLoad, when } from "@/components/ui";
import { api } from "@/lib/api";

type Row = { id: string; at: string; email: string; plan: string; method: string; amount_ugx: number; status: string; gateway: string };

export default function Payments() {
  const { data, error, reload } = useLoad<Row[]>("/admin/payments");
  async function mark(id: string, status: string) {
    await api(`/admin/payments/${id}/sandbox`, "POST", { status }).catch((e) => alert(e.message)); reload();
  }
  return (
    <Page title="Payments" error={error}>
      <Table empty="No payments yet." head={["When", "User", "Plan", "Amount", "Status", "Test actions"]}
        rows={(data ?? []).map((p) => [when(p.at), p.email, p.plan, ugx(p.amount_ugx),
          `${p.status}${p.gateway === "sandbox" ? " (test)" : ""}`,
          p.gateway === "sandbox" && <div key="a" className="flex gap-2">
            {p.status === "PENDING" && ["SUCCESSFUL", "FAILED", "CANCELLED"].map((s) =>
              <button key={s} className="btn btn-line !text-xs" onClick={() => mark(p.id, s)}>{s.toLowerCase()}</button>)}
            {p.status === "SUCCESSFUL" && <button className="btn btn-line !text-xs" onClick={() => mark(p.id, "REFUNDED")}>refund</button>}
          </div>])} />
    </Page>
  );
}
