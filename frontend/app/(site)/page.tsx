import Link from "next/link";
import { Demo } from "@/components/demo";
import { Capabilities, FAQ, Heading, ModelList, Pricing } from "@/components/marketing";

const wrap = "mx-auto max-w-6xl px-4";
const USES = [
  ["Students", "Understand a topic, revise for exams and test yourself.", "“Give me five practice questions on supply and demand.”"],
  ["Professionals", "Draft letters, summarise documents and prepare reports.", "“Summarise this meeting file into actions and owners.”"],
  ["Businesses", "Plan, promote and reply to customers quickly.", "“Write a polite reminder for an unpaid invoice.”"],
];

export default function Home() {
  return (
    <>
      <section className={`${wrap} grid items-center gap-12 py-14 lg:grid-cols-2 lg:py-24`}>
        <div>
          <p className="eyebrow tracking-widest">CRANE AI</p>
          <h1 className="mt-3 font-display text-5xl leading-[1.05] sm:text-6xl">Meet your new intelligence.</h1>
          <p className="mt-5 text-xl">One platform. Multiple AI models. Endless possibilities.</p>
          <p className="mt-2 text-muted">Write, research, learn, create and solve problems with AI built closer to your world.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="btn btn-gold">Start chatting</Link>
            <Link href="/models" className="btn btn-line">Explore models</Link>
          </div>
        </div>
        <Demo />
      </section>
      <section className={`${wrap} py-12`}><Heading title="One workspace for real work" text="Six ways in, one conversation history." /><Capabilities /></section>
      <section className={`${wrap} py-12`}><Heading eyebrow="Multi-model" title="The right model for the job" text="Choose a category or let Crane Auto decide. When you choose one, Crane AI never silently swaps it." /><ModelList /></section>
      <section className={`${wrap} py-12`}><Heading title="Made for how you work" />
        <div className="mt-8 grid gap-3 md:grid-cols-3">{USES.map(([n, t, q]) => (
          <div key={n} className="card"><h3 className="font-display text-xl">{n}</h3><p className="mt-2 text-sm text-muted">{t}</p><p className="mt-4 border-l-2 border-gold pl-3 text-sm">{q}</p></div>))}</div>
      </section>
      <section className="my-12 border-y border-line bg-surface"><div className={`${wrap} py-14`}>
        <div className="mb-4 h-1 w-16 bg-crane" />
        <Heading eyebrow="Uganda first" title="Built from here, for here" text="Prices in shillings, mobile money on the roadmap, Luganda from the start and screens designed for Android phones. Then East Africa and the wider continent." />
      </div></section>
      <section className={`${wrap} py-12`}><Heading title="Simple pricing" /><Pricing /></section>
      <section className={`${wrap} py-12`}><Heading title="Questions" />
        <div className="mt-6 max-w-3xl divide-y divide-line border-y border-line">{FAQ.map(([q, a]) => (
          <details key={q} className="py-4"><summary className="font-bold">{q}</summary><p className="mt-2 text-muted">{a}</p></details>))}</div>
      </section>
    </>
  );
}
