"use client";
import { useState } from "react";
import { Page, Table, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { Provider } from "@/lib/admin";

type Form = Pick<Provider, "id" | "name" | "kind" | "base_url" | "api_key_env" | "enabled">;

export default function Providers() {
  const { data, error, reload } = useLoad<Provider[]>("/admin/providers");
  const [form, setForm] = useState<Form | null>(null);
  const [problem, setProblem] = useState("");
  async function save(p: Form) {
    const { id, name, kind, base_url, api_key_env, enabled } = p;
    try {
      await api(`/admin/providers/${id}`, "PUT", { id, name, kind, base_url, api_key_env, enabled });
      setForm(null); setProblem(""); reload();
    } catch (e) { setProblem((e as Error).message); }
  }
  const field = (key: "id" | "name" | "base_url" | "api_key_env", label: string) => (
    <label className="text-sm">{label}<input required className="input" value={form![key]}
      onChange={(e) => setForm({ ...form!, [key]: e.target.value })} /></label>
  );
  return (
    <Page title="Providers" error={problem || error}>
      <p className="text-sm text-muted">API keys stay in the server environment. Here you name the variable that holds each key.</p>
      <button className="btn btn-gold" onClick={() => setForm({ id: "", name: "", kind: "openai", base_url: "https://", api_key_env: "MY_API_KEY", enabled: true })}>Add provider</button>
      {form && (
        <form className="card grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save(form); }}>
          {field("id", "Short id (lowercase)")}{field("name", "Name")}{field("base_url", "Base URL")}{field("api_key_env", "Key variable name")}
          <label className="text-sm">API style<select className="input" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as Form["kind"] })}>
            <option value="openai">OpenAI compatible</option><option value="gemini">Google Gemini</option></select></label>
          <div className="flex items-end gap-2"><button className="btn btn-gold">Save</button>
            <button type="button" className="btn btn-line" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}
      <Table empty="No providers." head={["Provider", "Key", "Last 24 hours", ""]}
        rows={(data ?? []).map((p) => [
          <div key="p"><b>{p.name}</b><div className="text-muted">{p.api_key_env}</div></div>,
          p.key_configured ? "Configured" : "Missing",
          `${p.requests_24h} requests, ${p.errors_24h} errors`,
          <div key="a" className="flex gap-2"><button className="btn btn-line" onClick={() => setForm(p)}>Edit</button>
            <button className="btn btn-line" onClick={() => save({ ...p, enabled: !p.enabled })}>{p.enabled ? "Disable" : "Enable"}</button></div>])} />
    </Page>
  );
}
