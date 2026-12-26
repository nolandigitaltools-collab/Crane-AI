"use client";
import { useState } from "react";
import { Page, Table, useLoad } from "@/components/ui";
import { api } from "@/lib/api";
import { Model, Provider } from "@/lib/admin";

const BLANK: Model = { provider_id: "groq", model_id: "", label: "", category: "fast", input_rate: 1, output_rate: 2,
  input_cost_usd: 0, output_cost_usd: 0, max_output_tokens: 2048, enabled: true, priority: 100 };
const NUMBERS = [["input_rate", "Credits per 1k input"], ["output_rate", "Credits per 1k output"],
  ["input_cost_usd", "Your cost, USD per 1M input"], ["output_cost_usd", "Your cost, USD per 1M output"],
  ["max_output_tokens", "Max reply tokens"], ["priority", "Priority (lower first)"]] as const;

export default function Models() {
  const models = useLoad<Model[]>("/admin/models");
  const providers = useLoad<Provider[]>("/admin/providers");
  const [form, setForm] = useState<Model | null>(null);
  const [error, setError] = useState("");

  async function save(model: Model) {
    const { id, ...body } = model;
    try {
      await api(id ? `/admin/models/${id}` : "/admin/models", id ? "PUT" : "POST", body);
      setForm(null); setError(""); models.reload();
    } catch (e) { setError((e as Error).message); }
  }
  const set = (patch: Partial<Model>) => setForm((f) => ({ ...f!, ...patch }));

  return (
    <Page title="Models" error={error || models.error}>
      <button className="btn btn-gold" onClick={() => setForm(BLANK)}>Add model</button>
      {form && (
        <form className="card grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save(form); }}>
          <label className="text-sm">Display name<input required className="input" value={form.label} onChange={(e) => set({ label: e.target.value })} /></label>
          <label className="text-sm">Provider model ID<input required className="input" value={form.model_id} onChange={(e) => set({ model_id: e.target.value })} /></label>
          <label className="text-sm">Provider<select className="input" value={form.provider_id} onChange={(e) => set({ provider_id: e.target.value })}>
            {providers.data?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="text-sm">Category<select className="input" value={form.category} onChange={(e) => set({ category: e.target.value })}>
            {["fast", "reasoning", "coding", "research", "african"].map((c) => <option key={c}>{c}</option>)}</select></label>
          {NUMBERS.map(([key, label]) => (
            <label key={key} className="text-sm">{label}<input required type="number" min={0} step="any" className="input"
              value={form[key]} onChange={(e) => set({ [key]: Number(e.target.value) })} /></label>
          ))}
          <div className="flex gap-2"><button className="btn btn-gold">Save</button>
            <button type="button" className="btn btn-line" onClick={() => setForm(null)}>Cancel</button></div>
        </form>
      )}
      <Table empty="No models." head={["Model", "Category", "Credits in/out", "State", ""]}
        rows={(models.data ?? []).map((m) => [
          <div key="m"><b>{m.label}</b><div className="text-muted">{m.model_id}</div></div>, m.category,
          `${m.input_rate} / ${m.output_rate}`, m.enabled ? "Enabled" : "Disabled",
          <div key="a" className="flex gap-2">
            <button className="btn btn-line" onClick={() => setForm(m)}>Edit</button>
            <button className="btn btn-line" onClick={() => save({ ...m, enabled: !m.enabled })}>{m.enabled ? "Disable" : "Enable"}</button>
          </div>])} />
    </Page>
  );
}
