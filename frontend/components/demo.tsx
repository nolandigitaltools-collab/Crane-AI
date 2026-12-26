"use client";
import { useState } from "react";

const SAMPLES = {
  Student: ["Explain osmosis simply.", "Picture a raisin left in water. Water moves through its skin towards the sweeter inside, so it swells. That movement of water across a thin barrier is osmosis."],
  Business: ["Write a short promo for my bakery.", "Fresh from our oven this morning: soft bread and warm mandazi. Visit us before 9 a.m. and start your day well."],
  Translate: ["Say “Thank you very much” in Luganda.", "“Weebale nnyo.” To more than one person, say “Mwebale nnyo.”"],
};

/** A scripted illustration, labelled as such. It never calls a model. */
export function Demo() {
  const [tab, setTab] = useState<keyof typeof SAMPLES>("Student");
  const [question, answer] = SAMPLES[tab];
  return (
    <div className="rounded-3xl border border-line bg-surface p-4 shadow-2xl shadow-black/20">
      <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Choose an example">
        {Object.keys(SAMPLES).map((k) => (
          <button key={k} aria-pressed={k === tab} onClick={() => setTab(k as keyof typeof SAMPLES)}
            className={`min-h-9 rounded-full px-3 text-sm font-semibold ${k === tab ? "bg-gold text-[#111318]" : "text-muted"}`}>{k}</button>
        ))}
        <span className="ml-auto text-xs text-muted">Scripted example</span>
      </div>
      <div className="mt-5 min-h-56 space-y-4" key={tab}>
        <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md border border-line bg-bg px-4 py-2.5">{question}</p>
        <div><div className="mb-1 text-xs font-bold text-accent">Crane AI</div><p className="leading-relaxed">{answer}</p></div>
      </div>
    </div>
  );
}
