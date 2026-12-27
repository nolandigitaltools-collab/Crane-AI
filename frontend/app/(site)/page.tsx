import Link from "next/link";
import { Demo } from "@/components/demo";
import { CraneLoader } from "@/components/crane-loader";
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
        <div className={`${wrap} relative grid items-center gap-12 py-16 lg:grid-cols-[1.02fr_.98fr] lg:py-24`}>
          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-white">
              <span className="h-2 w-2 rounded-full bg-[#e8bd63]" />
              MADE IN UGANDA · OPEN TO THE WORLD
            </div>
            <p className="mt-7 text-sm font-bold uppercase tracking-[.24em] text-[#edc978]">Tukwanirizza — welcome</p>
            <h1 className="mt-3 max-w-2xl font-display text-5xl leading-[1.02] text-white sm:text-6xl lg:text-7xl">
              Intelligence that speaks <span className="text-[#edc978]">your world.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-white/80">
              From Kampala to the world. Meet one home for powerful AI models, useful tools and ideas that move you forward — with African languages and local context in the conversation.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/signup" className="btn bg-[#edc978] text-[#21170e] hover:bg-[#f5d995]">Start chatting <span aria-hidden="true">↗</span></Link>
              <Link href="/models" className="btn border border-white/30 bg-white/10 text-white hover:bg-white/15">Explore models</Link>
              <Link href="/download" className="btn border border-[#edc978]/60 bg-[#edc978]/15 text-[#edc978] hover:bg-[#edc978]/25">Download the App ↓</Link>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/65">
              <span>Built with African ambition</span><span aria-hidden="true">✳</span><span>Designed for everyday work</span>
            </div>
          </div>
          <div className="relative">
            <div className="culture-orbit absolute -inset-5 rounded-[2rem]" aria-hidden="true" />
            <div className="relative rounded-[1.5rem] border border-white/15 bg-[#fffdf8] p-2 shadow-2xl shadow-black/30">
              <div className="rounded-[1.1rem] bg-[#f5f0e5] p-4 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#84602b]">Crested Crane AI · Live ideas</p><p className="mt-1 font-display text-2xl text-[#211e19]">A world of answers.</p></div>
                  <span className="rounded-full bg-[#e5eadc] px-3 py-1 text-xs font-bold text-[#38553b]">Ready to explore</span>
                </div>
                <div className="mt-5 rounded-xl border border-[#e5dcc9] bg-white p-4 shadow-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8b7656]">You · Luganda</p>
                  <p className="mt-2 text-lg font-semibold text-[#211e19]">Oli otya? Nnyamba ntegeere AI.</p>
                  <p className="mt-1 text-sm text-[#777064]">How are you? Help me understand AI.</p>
                </div>
                <div className="ml-5 mt-3 rounded-xl bg-[#243c31] p-4 text-white shadow-sm sm:ml-10">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#edc978]">Crested Crane AI</p>
                  <p className="mt-2 text-sm leading-6 text-white/90">Bulungi! AI ye tekinologiya eyamba kompyuta okuyiga n'okuddamu ebibuuzo.</p>
                  <p className="mt-2 text-xs text-white/55">Ask in your language. Explore ideas without leaving your context.</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["Luganda", "Kiswahili", "English", "More African languages"].map((language) => <span key={language} className="rounded-full border border-[#ded4c1] bg-[#fffdf8] px-3 py-1.5 text-xs font-semibold text-[#5d574c]">{language}</span>)}
                </div>
              </div>
            </div>
            <p className="mt-4 text-center text-xs tracking-wide text-white/55">Your ideas. Your language. Your next possibility.</p>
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
