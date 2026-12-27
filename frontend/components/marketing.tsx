import Link from "next/link";
import { BookOpen, Briefcase, Code2, FileText, Languages, MessagesSquare } from "lucide-react";

export const CAPABILITIES = [
  [MessagesSquare, "Chat", "Saved conversations, search, editing and regeneration, with replies that appear as they are written."],
  [FileText, "Research", "Attach text files and get summaries and structured reports. Live web sources are planned, not yet available."],
  [BookOpen, "Study", "Patient explanations and practice questions with Ugandan curriculum context."],
  [Briefcase, "Business", "Business plans, promotions, letters and customer replies, with amounts in shillings."],
  [Languages, "Translate", "English and Luganda to begin with. Check important translations with a fluent speaker."],
  [Code2, "Code", "Formatted, highlighted code for developers and learners."],
] as const;

export const MODEL_CATEGORIES = [
  ["Crane Auto", "Picks a suitable available model for each message."],
  ["Reasoning", "Longer analysis and complex problems."],
  ["Fast", "Everyday questions and drafting."],
  ["Coding", "Programming help and debugging."],
  ["Research", "Structured, research-style work."],
  ["African Intelligence", "Reserved for local-language models. No model is connected here yet."],
];

export const FAQ = [
  ["Does Crested Crane AI have its own model?", "No. Crested Crane AI connects you to models from established AI providers through one interface."],
  ["What is a credit?", "Credits measure usage. Longer messages and stronger models use more. Your Usage page shows every request."],
  ["Can I pay with mobile money?", "MTN Mobile Money, Airtel Money and card payments are being prepared and are not open yet."],
  ["Where does my text go?", "Your messages are stored in your account and sent to the AI provider that serves the model you use."],
  ["Which languages work?", "English is strongest. Luganda is supported through the connected models, with varying accuracy."],
  ["Can images be generated?", "Not yet. Crane Create is planned."],
];

export function Heading({ eyebrow, title, text }: { eyebrow?: string; title: string; text?: string }) {
  return (
    <div className="max-w-2xl">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h2 className="mt-1 font-display text-3xl sm:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-muted">{text}</p>}
    </div>
  );
}

export function Capabilities() {
  return (
    <div className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
      {CAPABILITIES.map(([Icon, title, text]) => (
        <div key={title} className="bg-surface p-6"><Icon className="text-accent" size={22} />
          <h3 className="mt-4 font-bold">Crane {title}</h3><p className="mt-1 text-sm text-muted">{text}</p></div>
      ))}
    </div>
  );
}

export function ModelList() {
  return (
    <ul className="mt-8 divide-y divide-line border-y border-line">
      {MODEL_CATEGORIES.map(([n, t]) => (
        <li key={n} className="grid gap-1 py-4 sm:grid-cols-[14rem_1fr]"><b className="font-display text-lg">{n}</b><span className="text-muted">{t}</span></li>
      ))}
    </ul>
  );
}

export function Pricing() {
  // Proposed launch prices. Live values are set in the admin dashboard.
  const plans = [["Free", "0", "100"], ["Student", "5,000", "1,000"], ["Plus", "15,000", "3,500"], ["Pro", "35,000", "9,000"]];
  return (
    <>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map(([name, price, credits]) => (
          <div key={name} className={`card flex flex-col ${name === "Plus" ? "!border-gold" : ""}`}>
            <h3 className="font-bold">{name}</h3>
            <p className="mt-2 font-display text-3xl">UGX {price}</p><p className="text-sm text-muted">per month</p>
            <p className="my-4 text-sm">{credits} credits a month</p>
            <Link href="/signup" className={`btn mt-auto ${name === "Plus" ? "btn-gold" : "btn-line"}`}>
              {name === "Free" ? "Start free" : "Create an account"}</Link>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted">Proposed prices; paid plans are not on sale yet. Businesses: <Link href="/contact" className="text-accent underline">ask about custom pricing</Link>.</p>
    </>
  );
}
