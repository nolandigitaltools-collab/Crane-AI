"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";

export function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(() => api<T>(path).then((d) => { setData(d); setError(""); })
    .catch((e) => setError(e.message)), [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, reload };
}

export function Page({ title, error, children }: { title: string; error?: string; children?: React.ReactNode }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
        <h1 className="font-display text-3xl">{title}</h1>
        {error && <p role="alert" className="text-danger">{error}</p>}
        {children}
      </div>
    </div>
  );
}

export function Table({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="card text-muted">{empty}</p>;
  return (
    <div className="card overflow-x-auto !p-0">
      <table className="w-full text-left text-sm">
        <thead><tr>{head.map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-bold text-muted">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className="px-3 py-2">{c}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="card"><div className="text-sm text-muted">{label}</div><div className="mt-1 text-2xl font-bold">{value}</div></div>;
}

export const ugx = (n: number | null) => (n === null ? "Custom" : `UGX ${n.toLocaleString("en-UG")}`);
export const when = (iso: string) => new Date(iso).toLocaleString("en-UG", { dateStyle: "medium", timeStyle: "short" });
