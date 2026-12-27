"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, Conversation } from "@/lib/api";
import { Draft, putDraft, useApp } from "@/components/app-context";
import { Composer } from "./composer";
import icon from "@/app/icon.svg";

export function StartScreen({ module, title, intro, suggestions }: {
  module: string; title: string; intro: string; suggestions: string[];
}) {
  const router = useRouter();
  const { refresh } = useApp();
  const [model, setModel] = useState("auto");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // A question typed on the landing page waits here until the visitor reaches the chat.
  useEffect(() => {
    if (module !== "chat") return;
    try {
      const saved = sessionStorage.getItem("crane_prompt");
      if (saved) { setText(saved); sessionStorage.removeItem("crane_prompt"); }
    } catch { /* storage blocked */ }
  }, [module]);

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
      <div className="min-h-0 flex-1 overflow-y-auto px-3 md:px-4">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col md:justify-center md:py-8">
          <div className="my-auto py-6 text-center md:my-0 md:py-0 md:text-left">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={icon.src} alt="" width={56} height={56} className="mx-auto mb-4 rounded-2xl md:hidden" />
            <h1 className="font-display text-2xl md:text-4xl">{title}</h1>
            <p className="mt-2 text-sm text-muted md:text-base">{intro}</p>
          </div>
          {!text && (
            <div className="flex shrink-0 snap-x gap-2 overflow-x-auto pb-2 md:mt-6 md:grid md:grid-cols-2 md:overflow-visible md:pb-0">
              {suggestions.map((s) => (
                <button key={s} onClick={() => setText(s)} className="card w-56 shrink-0 snap-start !p-3 text-left text-sm hover:border-gold md:w-auto">{s}</button>
              ))}
            </div>
          )}
          {error && <p role="alert" className="mt-4 text-danger">{error}</p>}
        </div>
      </div>
      <Composer busy={busy} model={model} setModel={setModel} text={text} setText={setText} onSend={start} />
    </div>
  );
}
