"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, ApiError, Message, streamReply } from "@/lib/api";
import { Draft, takeDraft, useApp } from "@/components/app-context";

export type SendOptions = Partial<Draft> & { regenerate?: boolean; edit_message_id?: string };

export function useChat(id: string) {
  const { refresh } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [title, setTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const abort = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    const c = await api<{ title: string; messages: Message[] }>(`/conversations/${id}`);
    setTitle(c.title); setMessages(c.messages);
  }, [id]);

  const send = useCallback(async ({ files = [], ...opts }: SendOptions) => {
    setBusy(true); setError("");
    const controller = (abort.current = new AbortController());
    setMessages((list) => {
      let next = [...list];
      if (opts.regenerate) next.pop();
      else {
        if (opts.edit_message_id) next = next.slice(0, next.findIndex((m) => m.id === opts.edit_message_id));
        next.push({ id: "local-user", role: "user", content: opts.content!, status: "complete", model: null, files });
      }
      return [...next, { id: "local-reply", role: "assistant", content: "", status: "streaming", model: null, files: [] }];
    });
    const patch = (change: (m: Message) => Partial<Message>) =>
      setMessages((list) => list.map((m, i) => (i === list.length - 1 ? { ...m, ...change(m) } : m)));
    let ok = true;
    try {
      await streamReply(id, opts, controller.signal, (e) => {
        if (e.type === "start") patch(() => ({ model: e.model }));
        if (e.type === "delta") patch((m) => ({ content: m.content + e.text }));
        if (e.type === "error") setError(e.message);
      });
    } catch (e) {
      if (!controller.signal.aborted) {
        ok = false;
        setError(e instanceof ApiError ? e.message : "Connection lost. Check your network and try again.");
      }
    }
    // Give the server a moment to save a stopped reply, then show what was stored.
    if (controller.signal.aborted) await new Promise((r) => setTimeout(r, 600));
    await load().catch(() => {});
    await refresh();
    setBusy(false);
    return ok;
  }, [id, load, refresh]);

  useEffect(() => {
    const draft = takeDraft(id);
    (async () => {
      try {
        await load();
        setLoading(false);
        if (draft) await send(draft);
      } catch (e) {
        setError((e as Error).message); setLoading(false);
      }
    })();
  }, [id, load, send]);

  return { messages, title, loading, busy, error, send, stop: () => abort.current?.abort() };
}
