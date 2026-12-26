"use client";
import { Page, Table, useLoad } from "@/components/ui";

type Row = { name: string; requests: number; credits: number; cost_usd: number };
const HEAD = ["Requests", "Credits", "AI cost (USD)"];

export default function Analytics() {
  const { data, error } = useLoad<{ daily: Row[]; models: Row[] }>("/admin/analytics");
  const rows = (list: Row[] = []) => list.map((r) => [r.name, r.requests, r.credits, r.cost_usd]);
  return (
    <Page title="Analytics" error={error}>
      <h2 className="font-bold">By model, last 30 days</h2>
      <Table empty="No requests yet." head={["Model", ...HEAD]} rows={rows(data?.models)} />
      <h2 className="font-bold">By day</h2>
      <Table empty="No requests yet." head={["Day", ...HEAD]} rows={rows(data?.daily)} />
      <p className="text-sm text-muted">To estimate margin, compare live revenue in UGX with AI cost converted at the day&apos;s exchange rate.</p>
    </Page>
  );
}
