"use client";
import { ArrowUp, Check, ChevronDown, Paperclip, Plus, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Draft } from "@/components/app-context";

type Category = { id: string; label: string; available: boolean };
type Attachment = { id: string; name: string };

const ABOUT: Record<string, string> = {
  auto: "Picks a suitable model for each message",
  reasoning: "Longer thinking for harder problems",
  fast: "Quick answers and drafting",
  coding: "Programming help and debugging",
  research: "Structured, research-style work",
  african: "Ugandan and African languages",
  african_14b: "Larger Ugandan-language model",
};

/** Model menu: a sheet from the bottom on phones, a small panel on wider screens. */
function ModelPicker({ categories, model, setModel }: {
  categories: Category[]; model: string; setModel: (m: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const list = categories.length ? categories : [{ id: "auto", label: "Crane Auto", available: true }];
  const usable = (c: Category) => c.available || c.id === "auto";
  const current = list.find((c) => c.id === model) ?? list[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  const row = (c: Category) => (
    <button key={c.id} type="button" role="menuitemradio" aria-checked={c.id === model} disabled={!usable(c)}
      onClick={() => { setModel(c.id); setOpen(false); }}
      className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-ink/5 disabled:opacity-45 ${c.id === model ? "bg-ink/10" : ""}`}>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-ink">{c.label}</span>
        <span className="block text-xs text-muted">{ABOUT[c.id]}</span>
      </span>
      {c.id === model && <Check size={18} className="shrink-0 text-accent" />}
    </button>
  );
  const later = list.filter((c) => !usable(c));

  return (
    <div className="order-0 mr-auto basis-full md:relative md:order-3 md:mr-0 md:basis-auto">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Model: ${current.label}`}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-9 items-center gap-1 rounded-full px-3 text-xs font-bold text-muted hover:bg-ink/5 md:min-h-10 md:text-sm">
        {current.label}<ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <>
          <button type="button" aria-label="Close model menu" tabIndex={-1} onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/50 md:bg-transparent" />
          <div role="menu" aria-label="Choose a model"
            className="fixed inset-x-0 bottom-0 z-50 max-h-[75dvh] overflow-y-auto rounded-t-3xl border border-line bg-surface p-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-2xl md:absolute md:inset-x-auto md:bottom-full md:left-0 md:mb-2 md:max-h-96 md:w-80 md:rounded-2xl md:pb-3">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-line md:hidden" />
            <p className="px-3 pb-1 text-xs font-bold text-muted">Choose a model</p>
            {list.filter(usable).map(row)}
            {later.length > 0 && <p className="mt-2 border-t border-line px-3 pb-1 pt-3 text-xs font-bold text-muted">Not available yet</p>}
            {later.map(row)}
          </div>
        </>
      )}
    </div>
  );
}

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
      <div className="flex flex-wrap items-end gap-1 rounded-[1.75rem] md:rounded-2xl border border-cyan-400/30 bg-surface p-2 shadow-[0_0_18px_rgba(34,211,238,0.10),0_8px_30px_rgba(0,0,0,0.08)] transition-all duration-300 focus-within:border-cyan-300/80 focus-within:shadow-[0_0_0_1px_rgba(34,211,238,0.22),0_0_24px_rgba(34,211,238,0.24),0_0_48px_rgba(34,211,238,0.12)]">
        {files.length > 0 && (
          <div className="flex basis-full flex-wrap gap-2 px-1 pb-2">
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
          className="order-2 min-w-0 flex-1 resize-none bg-transparent px-1 py-2 text-base outline-none focus-visible:outline-none md:order-1 md:w-full md:flex-none md:basis-full md:px-2" />
          <input ref={picker} type="file" hidden accept=".txt,.md,.csv,.json,.py,.js,.ts,.html,.css,.sql"
            onChange={(e) => { attach(e.target.files?.[0]); e.target.value = ""; }} />
          <button className="icon-btn order-1 md:order-2" aria-label="Attach a text file" onClick={() => picker.current?.click()}>
            <Plus size={22} className="md:hidden" />
            <Paperclip size={18} className="hidden md:block" />
          </button>
          <ModelPicker categories={categories} model={model} setModel={setModel} />
          <span className="order-4 ml-auto hidden text-xs text-muted md:block">Enter to send, Shift+Enter for a new line</span>
          {busy && onStop ? (
            <button className="btn btn-gold order-5 !size-11 shrink-0 !rounded-full !px-0 md:ml-2" onClick={onStop} aria-label="Stop generating">
              <Square size={16} fill="currentColor" />
            </button>
          ) : (
            <button className="btn btn-gold order-5 !size-11 shrink-0 !rounded-full !px-0 md:ml-2" onClick={submit} aria-label="Send"
              disabled={!text.trim() || busy || sending}><ArrowUp size={18} /></button>
          )}
        </div>
      <p className="mt-1.5 text-center text-[11px] text-muted">
        Messages are processed by third-party AI providers. Check important answers.
      </p>
    </div>
  );
}
