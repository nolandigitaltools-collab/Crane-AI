import { Heading, Pricing } from "@/components/marketing";
export const metadata = { title: "Pricing" };
export default function Page() {
  return <section className="mx-auto max-w-6xl px-4 py-14"><Heading title="Pricing" text="Start free. Upgrade when you need more." /><Pricing /></section>;
}
