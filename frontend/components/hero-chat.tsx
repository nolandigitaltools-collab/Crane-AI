"use client";
/* eslint-disable @next/next/no-img-element */
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

const GREETINGS = [
  ["Luganda", "Oli otya! Nze Crane."],
  ["English", "Hello! What shall we work on?"],
  ["Kiswahili", "Karibu! Niulize chochote."],
  ["Luganda", "Tukwanirizza. Mbuuza ekintu kyonna."],
];
const IDEAS = [
  ["📚 Help me revise", "Quiz me on photosynthesis for Senior Two"],
  ["💼 Grow my business", "Write three WhatsApp promotions for my shop in Kampala"],
  ["✉️ Write a message", "Help me write a polite email asking for a deadline extension"],
  ["🗣️ Translate", "Translate into Luganda: Our shop opens at 8 in the morning."],
];

/** Animated crane introduction with a first question that carries into the chat. */
export function HeroChat() {
  const [n, setN] = useState(0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const t = window.setInterval(() => setN((v) => (v + 1) % GREETINGS.length), 3500);
    return () => window.clearInterval(t);
  }, []);

  async function start(question: string) {
    setBusy(true);
    try { if (question.trim()) sessionStorage.setItem("crane_prompt", question.trim()); } catch { /* storage blocked */ }
    // Signed-in visitors go straight to the chat; new ones create an account first.
    const signedIn = await api("/me").then(() => true, () => false);
    location.href = signedIn ? "/app" : "/signup";
  }

  const [language, greeting] = GREETINGS[n];
  return (
    <div className="w-full">
      <style>{`
        @keyframes crane-arrive { from { transform: translateX(-60vw); } to { transform: translateX(0); } }
        @keyframes crane-pop { from { opacity: 0; transform: translateY(8px) scale(.96); } to { opacity: 1; transform: none; } }
        .crane-arrive { animation: crane-arrive 2.4s cubic-bezier(.25,.6,.35,1) both; }
        .crane-pop { animation: crane-pop .45s ease both; }
      `}</style>
      <div className="flex items-end gap-2 border-b border-[#edc978]/40">
        <img src="/crane-loading.gif" alt="Crested Crane walking in to greet you" width={144} height={128}
          className="crane-arrive h-32 w-36 shrink-0 object-contain object-bottom" />
        <div key={n} className="crane-pop mb-14 min-w-0 rounded-2xl rounded-bl-sm bg-[#fffdf8] px-3 py-2 text-[#211e19] shadow-lg">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-[#84602b]">{language}</span>
          <span className="block text-sm font-bold leading-snug">{greeting}</span>
        </div>
      </div>
      <form onSubmit={(e) => { e.preventDefault(); start(text); }}
        className="mt-4 flex items-center gap-2 rounded-full bg-[#fffdf8] p-1.5 pl-5 shadow-2xl shadow-black/30">
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} aria-label="Ask Crane AI your first question"
          placeholder="Ask me anything…" className="min-h-11 min-w-0 flex-1 bg-transparent text-base text-[#211e19] placeholder:text-[#777064]" />
        <button disabled={busy} aria-label="Start chatting" className="btn btn-gold !size-12 shrink-0 !rounded-full !px-0"><ArrowRight size={22} /></button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {IDEAS.map(([label, question]) => (
          <button key={label} type="button" disabled={busy} onClick={() => start(question)}
            className="min-h-11 rounded-full border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20 active:scale-95">{label}</button>
        ))}
      </div>
    </div>
  );
}
