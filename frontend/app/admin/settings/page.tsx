"use client";
import { Page, Table, useLoad, when } from "@/components/ui";
import { api } from "@/lib/api";

type Plan = { id: string; name: string; price_ugx: number | null; monthly_credits: number };
type Log = { at: string; action: string; detail: object };

export default function AdminSettings() {
  const plans = useLoad<Plan[]>("/plans");
  const logs = useLoad<Log[]>("/admin/audit");
  async function save(e: React.FormEvent<HTMLFormElement>, p: Plan) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await api(`/admin/plans/${p.id}`, "PUT", {
      price_ugx: f.get("price") === "" ? null : Number(f.get("price")), monthly_credits: Number(f.get("credits")),
    }).then(() => alert("Saved")).catch((err) => alert(err.message));
    plans.reload(); logs.reload();
  }
  return (
    <Page title="Settings" error={plans.error || logs.error}>
      <h2 className="font-bold">Plan prices and credits</h2>
      {plans.data?.map((p) => (
        <form key={p.id} className="card flex flex-wrap items-end gap-3" onSubmit={(e) => save(e, p)}>
          <b className="w-24">{p.name}</b>
          <label className="text-sm">UGX a month<input name="price" type="number" min={0} className="input !w-36" defaultValue={p.price_ugx ?? ""} /></label>
          <label className="text-sm">Credits<input name="credits" type="number" min={0} required className="input !w-32" defaultValue={p.monthly_credits} /></label>
          <button className="btn btn-line">Save</button>
        </form>
      ))}
      <h2 className="font-bold">Audit log</h2>
      <Table empty="No admin actions yet." head={["When", "Action", "Detail"]}
        rows={(logs.data ?? []).map((l) => [when(l.at), l.action, <code key="d" className="break-all text-xs">{JSON.stringify(l.detail)}</code>])} />
    </Page>
  );
}
