"use client";
import { useApp } from "@/components/app-context";
import { Page, Stat, Table, useLoad, when } from "@/components/ui";

type Row = { at: string; model: string; input_tokens: number; output_tokens: number; credits: number; status: string; estimated: boolean };

export default function Usage() {
  const { me } = useApp();
  const { data, error } = useLoad<Row[]>("/usage");
  return (
    <Page title="Usage" error={error}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Credits left" value={me.credits.toLocaleString()} />
        <Stat label="Monthly allowance" value={me.plan.monthly_credits.toLocaleString()} />
        <Stat label="Renews" value={new Date(me.renews_at).toLocaleDateString("en-UG", { dateStyle: "medium" })} />
      </div>
      <Table empty="Nothing used yet." head={["When", "Model", "Tokens in / out", "Credits", "Status"]}
        rows={(data ?? []).map((r) => [when(r.at), r.model,
          `${r.input_tokens} / ${r.output_tokens}${r.estimated ? " (estimated)" : ""}`, r.credits, r.status])} />
    </Page>
  );
}
