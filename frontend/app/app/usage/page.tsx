"use client";
import { useApp } from "@/components/app-context";
import { Page, Stat, Table, useLoad, when } from "@/components/ui";

type Row = { at: string; model: string; input_tokens: number; output_tokens: number; credits: number; status: string; estimated: boolean };

export default function Usage() {
  const { me } = useApp();
  const { data, error } = useLoad<Row[]>("/usage");
  const allowance = me.plan.monthly_credits;
  const remaining = Math.max(0, me.credits);
  const used = Math.max(0, allowance - remaining);
  const percent = allowance > 0 ? Math.min(100, Math.round((used / allowance) * 100)) : 0;

  return (
    <Page title="Usage" error={error}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Credits left" value={remaining.toLocaleString()} />
        <Stat label="Monthly allowance" value={allowance.toLocaleString()} />
        <Stat label="Renews" value={new Date(me.renews_at).toLocaleDateString("en-UG", { dateStyle: "medium" })} />
      </div>
      <section className="card mt-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Monthly credit balance</h2>
            <p className="mt-1 text-sm text-muted">{used.toLocaleString()} used · {remaining.toLocaleString()} remaining</p>
          </div>
          <strong className="text-sm">{percent}% used</strong>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-ink/10" role="progressbar"
          aria-label="Monthly credits used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
          <div className="h-full rounded-full bg-accent transition-all" style={{ width: percent + "%" }} />
        </div>
        <p className="mt-3 text-xs text-muted">
          Credits are shared across chat, research, study, business and translation. The amount used depends on the selected AI model and token usage.
        </p>
      </section>
      <Table empty="Nothing used yet." head={["When", "Model", "Tokens in / out", "Credits", "Status"]}
        rows={(data ?? []).map((r) => [when(r.at), r.model,
          `${r.input_tokens} / ${r.output_tokens}${r.estimated ? " (estimated)" : ""}`, r.credits, r.status])} />
    </Page>
  );
}
