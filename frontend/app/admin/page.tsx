"use client";
import { Page, Stat, ugx, useLoad } from "@/components/ui";

export default function Overview() {
  const { data: d, error } = useLoad<Record<string, number>>("/admin/overview");
  return (
    <Page title="Overview" error={error}>
      {d && <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Registered users" value={d.users} />
        <Stat label="Active users (30 days)" value={d.active_users_30d} />
        <Stat label="Live revenue (30 days)" value={ugx(d.revenue_ugx_30d_live)} />
        <Stat label="AI spend (30 days)" value={`$${d.ai_cost_usd_30d}`} />
        <Stat label="Requests (30 days)" value={d.requests_30d} />
        <Stat label="Provider errors (30 days)" value={d.provider_errors_30d} />
        <Stat label="Credits used (30 days)" value={d.credits_used_30d} />
        <Stat label="Tokens (30 days)" value={d.tokens_30d} />
      </div>}
      <p className="text-sm text-muted">AI spend uses the provider prices entered under Models. It reads $0 until you enter them. Sandbox payments are not counted as revenue.</p>
    </Page>
  );
}
