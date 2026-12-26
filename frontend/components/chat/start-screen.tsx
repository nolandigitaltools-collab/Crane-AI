"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, Conversation } from "@/lib/api";
import { Draft, putDraft, useApp } from "@/components/app-context";
import { Composer } from "./composer";

export function StartScreen({ module, title, intro, suggestions }: {
  module: string; title: string; intro: string; suggestions: string[];
}) {
  const router = useRouter();
  const { refresh } = useApp();
  const [model, setModel] = useState("auto");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start(draft: Draft) {
    setBusy(true);
    try {
      const c = await api<Conversation>("/conversations", "POST", { module });
      putDraft(c.id, draft);
      refresh();
      router.push(`/app/chat/${c.id}`);
      return true;
    } catch (e) { setError((e as Error).message); setBusy(false); return false; }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-4">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center py-8">
          <h1 className="font-display text-3xl sm:text-4xl">{title}</h1>
          <p className="mt-2 text-muted">{intro}</p>
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            {suggestions.map((s) => (
              <button key={s} onClick={() => setText(s)} className="card !p-3 text-left text-sm hover:border-gold">{s}</button>
            ))}
          </div>
          {error && <p role="alert" className="mt-4 text-danger">{error}</p>}
        </div>
      </div>
      <Composer busy={busy} model={model} setModel={setModel} text={text} setText={setText} onSend={start} />
    </div>
  );
}
