"use client";
import { useState } from "react";
import { useApp } from "@/components/app-context";
import { ThemeToggle } from "@/components/theme-toggle";
import { Page } from "@/components/ui";
import { api } from "@/lib/api";

export default function Settings() {
  const { me } = useApp();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function exportData() {
    try {
      const data = await api<object>("/account/export");
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      Object.assign(document.createElement("a"), { href: url, download: "crane-ai-data.json" }).click();
      URL.revokeObjectURL(url);
    } catch (e) { setError((e as Error).message); }
  }
  async function remove(e: React.FormEvent) {
    e.preventDefault();
    if (!confirm("Permanently delete your account, chats and files?")) return;
    try { await api("/account/delete", "POST", { password }); location.href = "/"; }
    catch (err) { setError((err as Error).message); }
  }
  return (
    <Page title="Settings" error={error}>
      <div className="card"><h2 className="font-bold">Account</h2><p className="text-muted">{me.name} · {me.email}</p></div>
      <div className="card flex items-center justify-between"><h2 className="font-bold">Light or dark theme</h2><ThemeToggle /></div>
      <div className="card"><h2 className="font-bold">Your data</h2>
        <p className="mb-3 text-sm text-muted">Download your conversations, files and credit history.</p>
        <button className="btn btn-line" onClick={exportData}>Export my data</button></div>
      <form className="card" onSubmit={remove}><h2 className="font-bold text-danger">Delete account</h2>
        <p className="mb-3 text-sm text-muted">This cannot be undone. Enter your password to confirm.</p>
        <div className="flex flex-wrap gap-2">
          <input className="input !w-64" type="password" required autoComplete="current-password" aria-label="Password"
            value={password} onChange={(e) => setPassword(e.target.value)} />
          <button className="btn btn-line">Delete my account</button>
        </div></form>
    </Page>
  );
}
