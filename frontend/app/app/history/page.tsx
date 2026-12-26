"use client";
import { Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useApp } from "@/components/app-context";
import { Page, when } from "@/components/ui";
import { api } from "@/lib/api";

export default function History() {
  const { conversations, refresh } = useApp();
  async function rename(id: string, old: string) {
    const title = prompt("Rename conversation", old)?.trim();
    if (title) { await api(`/conversations/${id}`, "PATCH", { title }).catch((e) => alert(e.message)); refresh(); }
  }
  async function remove(id: string, title: string) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    await api(`/conversations/${id}`, "DELETE").catch((e) => alert(e.message)); refresh();
  }
  return (
    <Page title="History">
      <p className="text-muted">The search box in the menu also filters this list by title and message text.</p>
      {!conversations.length && <p className="card text-muted">No conversations yet.</p>}
      {conversations.map((c) => (
        <div key={c.id} className="card flex items-center gap-2 !p-3">
          <Link href={`/app/chat/${c.id}`} className="min-w-0 flex-1">
            <div className="truncate font-bold">{c.title}</div>
            <div className="text-xs capitalize text-muted">{c.module} · {when(c.updated_at)}</div>
          </Link>
          <button className="icon-btn" aria-label={`Rename ${c.title}`} onClick={() => rename(c.id, c.title)}><Pencil size={16} /></button>
          <button className="icon-btn" aria-label={`Delete ${c.title}`} onClick={() => remove(c.id, c.title)}><Trash2 size={16} /></button>
        </div>
      ))}
    </Page>
  );
}
