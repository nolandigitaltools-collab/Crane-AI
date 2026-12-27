"use client";
import { Check, Copy, Pencil, RefreshCw, Share2, ThumbsDown, ThumbsUp } from "lucide-react";
import { Share } from "@capacitor/share";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import remarkGfm from "remark-gfm";
import { api, Message } from "@/lib/api";

export function MessageItem({ m, busy, last, onEdit, onRegenerate }: {
  m: Message; busy: boolean; last: boolean; onEdit: (text: string) => void; onRegenerate: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const [rating, setRating] = useState(0);
  const [draft, setDraft] = useState<string | null>(null);

  async function copy() {
    await navigator.clipboard?.writeText(m.content);
    setCopied(true); setTimeout(() => setCopied(false), 1500);
  }
  async function share() {
    try {
      await Share.share({ title: "Crested Crane AI response", text: m.content, dialogTitle: "Share AI response" });
    } catch {
      try {
        if (navigator.share) await navigator.share({ title: "Crested Crane AI response", text: m.content });
        else { await navigator.clipboard?.writeText(m.content); setCopied(true); setTimeout(() => setCopied(false), 1500); }
      } catch { /* The user may cancel the native share sheet. */ }
    }
  }
  async function rate(value: 1 | -1) {
    await api(`/messages/${m.id}/feedback`, "PUT", { rating: value }).then(() => setRating(value)).catch(() => {});
  }

  if (m.role === "user") {
    if (draft !== null) return (
      <div>
        <textarea className="input" rows={4} value={draft} onChange={(e) => setDraft(e.target.value)} />
        <div className="mt-2 flex justify-end gap-2">
          <button className="btn btn-line" onClick={() => setDraft(null)}>Cancel</button>
          <button className="btn btn-gold" disabled={!draft.trim() || busy}
            onClick={() => { onEdit(draft); setDraft(null); }}>Send again</button>
        </div>
        <p className="mt-1 text-right text-xs text-muted">Replies after this message will be replaced.</p>
      </div>
    );
    return (
      <div className="flex flex-col items-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md border border-line bg-surface px-4 py-2.5 [overflow-wrap:anywhere]">
          {m.content}
          {m.files.map((f) => <div key={f} className="mt-1 text-xs text-muted">Attached: {f}</div>)}
        </div>
        <button className="icon-btn" aria-label="Edit and resend" disabled={busy || m.id === "local-user"}
          onClick={() => setDraft(m.content)}><Pencil size={15} /></button>
      </div>
    );
  }
  const streaming = m.status === "streaming";
  return (
    <div>
      <div className={`prose-chat ${streaming ? "typing" : ""}`} aria-live={last ? "polite" : "off"}>
        <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}
          // Images are dropped: a model-written image URL could leak chat text to another server.
          disallowedElements={["img"]}
          components={{ a: (p) => <a href={p.href} target="_blank" rel="noopener noreferrer">{p.children}</a> }}>
          {m.content}
        </ReactMarkdown>
      </div>
      {!streaming && (
        <div className="mt-1 flex items-center">
          {(m.status === "error" || m.status === "stopped") && (
            <span className="mr-2 text-xs text-muted">{m.status === "error" ? "Reply failed" : "Stopped"}</span>
          )}
          <button className="icon-btn" aria-label="Share response" onClick={share}>
            <Share2 size={15} />
          </button>
          <button className="icon-btn" aria-label="Copy response" onClick={copy}>
            {copied ? <Check size={15} /> : <Copy size={15} />}
          </button>
          {last && <button className="icon-btn" aria-label="Regenerate response" disabled={busy}
            onClick={onRegenerate}><RefreshCw size={15} /></button>}
          <button className="icon-btn" aria-label="Good response" aria-pressed={rating === 1} onClick={() => rate(1)}>
            <ThumbsUp size={15} className={rating === 1 ? "text-accent" : ""} />
          </button>
          <button className="icon-btn" aria-label="Poor response" aria-pressed={rating === -1} onClick={() => rate(-1)}>
            <ThumbsDown size={15} className={rating === -1 ? "text-accent" : ""} />
          </button>
        </div>
      )}
    </div>
  );
}
