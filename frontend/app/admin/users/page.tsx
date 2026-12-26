"use client";
import { useState } from "react";
import { Page, Table, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { AdminUser } from "@/lib/admin";

export default function Users() {
  const [q, setQ] = useState("");
  const { data, error, reload } = useLoad<AdminUser[]>(`/admin/users?q=${encodeURIComponent(q)}`);
  async function change(id: string, body: object) {
    await api(`/admin/users/${id}`, "PATCH", body).catch((e) => alert(e.message)); reload();
  }
  function adjust(u: AdminUser) {
    const n = Number(prompt(`Add or remove credits for ${u.email} (use a minus sign to remove)`));
    if (Number.isInteger(n) && n !== 0) change(u.id, { credit_adjustment: n, request_id: crypto.randomUUID() });
  }
  return (
    <Page title="Users" error={error}>
      <input className="input" placeholder="Search by name or email" value={q} onChange={(e) => setQ(e.target.value)} />
      <Table empty="No users found." head={["User", "Plan", "Credits", "Actions"]}
        rows={(data ?? []).map((u) => [
          <div key="u"><b>{u.name}</b>{u.role === "admin" && " (admin)"}<div className="text-muted">{u.email}</div></div>,
          u.plan, u.credits,
          <div key="a" className="flex gap-2">
            <button className="btn btn-line" onClick={() => adjust(u)}>Credits</button>
            <button className="btn btn-line" onClick={() => change(u.id, { suspended: !u.suspended })}>{u.suspended ? "Restore" : "Suspend"}</button>
          </div>])} />
    </Page>
  );
}
