"use client";
import { ArrowUp, Paperclip, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Draft } from "@/components/app-context";

type Category = { id: string; label: string; available: boolean };
type Attachment = { id: string; name: string };

export function Composer({ onSend, onStop, busy, model, setModel, text, setText }: {
  onSend: (d: Draft) => Promise<boolean>; onStop?: () => void; busy: boolean;
  model: string; setModel: (m: string) => void; text: string; setText: (t: string) => void;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [files, setFiles] = useState<Attachment[]>([]);
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    api<{ categories: Category[] }>("/models").then((r) => setCategories(r.categories))
      .catch((e) => setProblem(e.message));
  }, []);
  useEffect(() => {
    const el = box.current!;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [text]);

  const configured = categories.some((c) => c.available);

  async function attach(file?: File) {
    if (!file) return;
    setProblem("");
    if (file.size > 40_000) return setProblem("Attachments are limited to 40 KB of text for now.");
    if (files.length >= 3) return setProblem("You can attach up to 3 files.");
    try {
      const saved = await api<Attachment>("/files", "POST", { name: file.name, text: await file.text() });
      setFiles((f) => [...f, saved]);
    } catch (e) { setProblem((e as Error).message); }
  }

  async function submit() {
    if (!text.trim() || busy || sending) return;
    const draft = { content: text, model, file_ids: files.map((f) => f.id), files: files.map((f) => f.name) };
    setSending(true); setText(""); setFiles([]); setProblem("");
    const ok = await onSend(draft);
    if (!ok) { setText(draft.content); setFiles(files); }
    setSending(false);
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-3 pb-[max(.75rem,env(safe-area-inset-bottom))]">
      {categories.length > 0 && !configured && (
        <p role="status" className="mb-2 rounded-xl border border-line bg-surface p-3 text-sm text-muted">
          No AI provider is connected yet, so messages cannot be answered. An administrator needs to add an API key
          to the server (see the README).
        </p>
      )}
      {problem && <p role="alert" className="mb-2 text-sm text-danger">{problem}</p>}
      <div className="rounded-2xl border border-cyan-400/30 bg-surface p-2 shadow-[0_0_18px_rgba(34,211,238,0.10),0_8px_30px_rgba(0,0,0,0.08)] transition-all duration-300 focus-within:border-cyan-300/80 focus-within:shadow-[0_0_0_1px_rgba(34,211,238,0.22),0_0_24px_rgba(34,211,238,0.24),0_0_48px_rgba(34,211,238,0.12)]">
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1 pb-2">
            {files.map((f) => (
              <span key={f.id} className="flex items-center gap-1 rounded-lg border border-line py-1 pl-2 text-xs">
                <span className="max-w-40 truncate">{f.name}</span>
                <button className="px-2" aria-label={`Remove ${f.name}`}
                  onClick={() => setFiles((list) => list.filter((x) => x.id !== f.id))}><X size={14} /></button>
              </span>
            ))}
          </div>
        )}
        <textarea ref={box} rows={1} value={text} maxLength={20000} aria-label="Message"
          placeholder="Ask Crane AI anything" onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            const touch = matchMedia("(pointer: coarse)").matches; // on phones Enter adds a line
            if (e.key === "Enter" && !e.shiftKey && !touch && !e.nativeEvent.isComposing) { e.preventDefault(); submit(); }
            if (e.key === "Escape") onStop?.();
          }}
          className="w-full resize-none bg-transparent px-2 py-2 text-base outline-none focus-visible:outline-none" />
        <div className="flex items-center gap-1">
          <input ref={picker} type="file" hidden accept=".txt,.md,.csv,.json,.py,.js,.ts,.html,.css,.sql"
            onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }} />
          <button className="icon-btn" aria-label="Attach a text file" onClick={() => picker.current?.click()}>
            <Paperclip size={18} />
          </button>
          <select aria-label="Model" value={model} onChange={(e) => setModel(e.target.value)}
            className="min-h-10 min-w-0 rounded-lg bg-surface px-2 text-sm font-semibold text-muted">
            {(categories.length ? categories : [{ id: "auto", label: "Crane Auto", available: true }]).map((c) => (
              <option key={c.id} value={c.id} disabled={!c.available && c.id !== "auto"}>
                {c.label}{!c.available && c.id !== "auto" ? " (not available yet)" : ""}
              </option>
            ))}
          </select>
          <span className="ml-auto hidden text-xs text-muted sm:block">Enter to send, Shift+Enter for a new line</span>
          {busy && onStop ? (
            <button className="btn btn-gold ml-auto !px-3 sm:ml-2" onClick={onStop} aria-label="Stop generating">
              <Square size={16} fill="currentColor" />
            </button>
          ) : (
            <button className="btn btn-gold ml-auto !px-3 sm:ml-2" onClick={submit} aria-label="Send"
              disabled={!text.trim() || busy || sending}><ArrowUp size={18} /></button>
          )}
        </div>
      </div>
      <p className="mt-1.5 text-center text-[11px] text-muted">
        Messages are processed by third-party AI providers. Check important answers.
      </p>
    </div>
  );
}
