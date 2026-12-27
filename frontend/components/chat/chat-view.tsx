"use client";
import { useEffect, useRef, useState } from "react";
import { Composer } from "./composer";
import { MessageItem } from "./message-item";
import { useChat } from "./use-chat";
import { CraneLoader } from "@/components/crane-loader";

export function ChatView({ id }: { id: string }) {
  const { messages, loading, busy, error, send, stop } = useChat(id);
  const [model, setModel] = useState("auto");
  const [text, setText] = useState("");
  const [showCrane, setShowCrane] = useState(false);
  const [craneFlying, setCraneFlying] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const follow = useRef(true);

  useEffect(() => {
    if (busy) { setShowCrane(true); setCraneFlying(false); return; }
    if (showCrane) {
      setCraneFlying(true);
      const timer = window.setTimeout(() => { setShowCrane(false); setCraneFlying(false); }, 750);
      return () => window.clearTimeout(timer);
    }
  }, [busy, showCrane]);

  useEffect(() => {
    const el = scroller.current!
    if (follow.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
        onScroll={(e) => {
          const el = e.currentTarget;
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
        }}>
        <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
          {loading && <CraneLoader label="Loading conversation…" />}
          {messages.map((m, i) => (
            <MessageItem key={m.id} m={m} busy={busy} last={i === messages.length - 1}
              onEdit={(content) => send({ content, model, edit_message_id: m.id, files: m.files })}
              onRegenerate={() => send({ regenerate: true, model })} />
          ))}
          {showCrane && (
            <div className="flex items-center gap-3 py-2" role="status" aria-live="polite">
              <img src="/crane-loading.gif" alt="Crested Crane mascot walking and taking flight" className={`h-[76px] w-[86px] object-contain transition-all duration-700 ease-in ${craneFlying ? "-translate-y-16 translate-x-12 scale-50 opacity-0" : "translate-x-0 translate-y-0 opacity-100"}`} />
              <span className="text-sm text-muted">Crested Crane is thinking…</span>
            </div>
          )}
          {error && <p role="alert" className="rounded-xl border border-crane p-3 text-sm text-danger">{error}</p>}
        </div>
      </div>
      <Composer busy={busy} model={model} setModel={setModel} text={text} setText={setText} onStop={stop}
        onSend={(d) => { follow.current = true; return send(d); }} />
    </div>
  );
}
