"use client";
import { Page, Table, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { AdminUser } from "@/lib/admin";

export default function Subscriptions() {
  const { data, error, reload } = useLoad<AdminUser[]>("/admin/users");
  async function setPlan(id: string, plan_id: string) {
    if (!confirm(`Move this user to ${plan_id}? This starts a new 30 day period without changing credits.`)) return;
    await api(`/admin/users/${id}`, "PATCH", { plan_id }).catch((e) => alert(e.message)); reload();
  }
  return (
    <Page title="Subscriptions" error={error}>
      <Table empty="No users." head={["User", "Plan"]} rows={(data ?? []).map((u) => [u.email,
        <select key="s" aria-label={`Plan for ${u.email}`} className="input" value={u.plan} onChange={(e) => setPlan(u.id, e.target.value)}>
          {["free", "student", "plus", "pro", "business"].map((p) => <option key={p}>{p}</option>)}</select>])} />
    </Page>
  );
}
