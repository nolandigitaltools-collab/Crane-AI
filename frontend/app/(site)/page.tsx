import Link from "next/link";
import { HeroChat } from "@/components/hero-chat";
import { Capabilities, FAQ, Heading, ModelList, Pricing } from "@/components/marketing";

const wrap = "mx-auto max-w-6xl px-4";
const USES = [
  ["Students", "Learn concepts, revise for exams and practise at your own pace.", "“Nnyamba okutegeera algebra.”"],
  ["Professionals", "Prepare reports, organise ideas and communicate with clarity.", "“Help me turn these notes into a clear report.”"],
  ["Businesses", "Create content, serve customers and plan your next move.", "“Write a friendly customer message in Luganda.”"],
];

const LANGUAGES = [
  ["Luganda", "Tukwanirizza"],
  ["Kiswahili", "Karibu"],
  ["Runyankole", "Oraire ota?"],
  ["Acholi", "Itye nining?"],
  ["English", "Welcome"],
];

export default function Home() {
  return (
    <>
      <section className="culture-hero relative overflow-hidden">
        <div className={`${wrap} relative grid items-center gap-8 py-8 lg:grid-cols-[1.02fr_.98fr] lg:gap-12 lg:py-20`}>
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-white">
              <span className="h-2 w-2 rounded-full bg-[#e8bd63]" />
              MADE IN UGANDA · OPEN TO THE WORLD
            </div>
            <h1 className="mt-4 max-w-2xl font-display text-4xl leading-[1.05] text-white sm:text-6xl lg:text-7xl">
              Intelligence that speaks <span className="text-[#edc978]">your world.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-white/80 sm:text-lg">
              Meet your Crested Crane: one place to study, write, translate and plan. Free to start.
            </p>
          </div>
          <div className="relative z-10"><HeroChat /></div>
          <div className="relative z-10 flex flex-wrap gap-3 lg:col-span-2">
            <Link href="/models" className="btn border border-white/30 bg-white/10 text-white hover:bg-white/15">Explore models</Link>
            <Link href="/download" className="btn border border-[#edc978]/60 bg-[#edc978]/15 text-[#edc978] hover:bg-[#edc978]/25">Download the App ↓</Link>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-[#eee5d3] text-[#29251f]">
        <div className={`${wrap} grid gap-4 py-7 sm:grid-cols-[1fr_2fr] sm:items-center`}>
          <p className="font-display text-2xl">One continent. Many voices.</p>
          <div className="flex flex-wrap gap-2">{LANGUAGES.map(([language, greeting]) => <span key={language} className="rounded-full border border-[#d7c8ad] bg-[#f8f3e9] px-3 py-2 text-sm"><strong>{language}</strong><span className="ml-2 text-[#76684f]">{greeting}</span></span>)}</div>
        </div>
      </section>

      <section className={`${wrap} grid items-center gap-10 py-16 lg:grid-cols-2 lg:py-20`}>
        <div><p className="eyebrow tracking-[.2em]">OUR INTRODUCTION</p><h2 className="mt-3 max-w-xl font-display text-4xl leading-tight sm:text-5xl">Technology should feel closer to home.</h2></div>
        <div><p className="text-lg leading-8 text-muted">Crested Crane AI is an AI workspace being built in Uganda for people with big questions and practical goals. We bring multiple AI models into one place, while making room for the languages, knowledge and everyday realities that shape life across Africa.</p><p className="mt-4 font-semibold text-accent">Tuli wamu — together, we move forward.</p></div>
      </section>

      <section className={`${wrap} py-12`}><Heading title="One workspace for real work" text="Learn, create, research and get things moving from one place." /><Capabilities /></section>
      <section className={`${wrap} py-12`}><Heading eyebrow="Multi-model" title="The right model for the job" text="Choose a category or let Crane Auto decide. When you choose one, Crested Crane AI never silently swaps it." /><ModelList /></section>
      <section className={`${wrap} py-12`}><Heading title="Made for how you work" text="Useful AI should fit into real life — school, work, business and everything in between." />
        <div className="mt-8 grid gap-3 md:grid-cols-3">{USES.map(([n, t, q]) => (
          <div key={n} className="card culture-card"><h3 className="font-display text-xl">{n}</h3><p className="mt-2 text-sm text-muted">{t}</p><p className="mt-4 border-l-2 border-gold pl-3 text-sm">{q}</p></div>))}</div>
      </section>
      <section className="culture-band my-12">
        <div className={`${wrap} grid gap-8 py-14 md:grid-cols-[1fr_auto] md:items-center`}>
          <div><p className="text-sm font-bold uppercase tracking-[.2em] text-[#edc978]">Rooted here. Reaching everywhere.</p><h2 className="mt-3 max-w-2xl font-display text-4xl leading-tight text-white sm:text-5xl">Africa is not an afterthought in the future of AI.</h2><p className="mt-4 max-w-2xl leading-7 text-white/75">We are building toward AI experiences that understand local context, welcome African languages and help more people take part in what comes next.</p></div>
          <Link href="/models" className="btn w-fit border border-white/30 bg-white/10 text-white hover:bg-white/15">Discover the models ↗</Link>
        </div>
      </section>
      <section className={`${wrap} py-12`}><Heading title="Simple pricing" /><Pricing /></section>
      <section className={`${wrap} py-12`}><Heading title="Questions" />
        <div className="mt-6 max-w-3xl divide-y divide-line border-y border-line">{FAQ.map(([q, a]) => (
          <details key={q} className="py-4"><summary className="font-bold">{q}</summary><p className="mt-2 text-muted">{a}</p></details>))}</div>
      </section>
    </>
  );
}
