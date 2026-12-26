"use client";
import { createContext, useContext } from "react";
import type { Conversation, Me } from "@/lib/api";

export const AppContext = createContext<{
  me: Me; conversations: Conversation[]; refresh: () => Promise<void>;
} | null>(null);

export const useApp = () => useContext(AppContext)!;

/** Carries a first message from a start screen to the new chat page. */
export type Draft = { content: string; model: string; file_ids: string[]; files: string[] };
const drafts = new Map<string, Draft>();
export const putDraft = (id: string, d: Draft) => drafts.set(id, d);
export const takeDraft = (id: string) => { const d = drafts.get(id); drafts.delete(id); return d; };
