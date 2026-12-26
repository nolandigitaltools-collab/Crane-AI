import { Heading, ModelList } from "@/components/marketing";
export const metadata = { title: "Models" };
export default function Page() {
  return <section className="mx-auto max-w-6xl px-4 py-14"><Heading title="Models" text="These are interface categories. Which are available depends on the providers connected at any time; the chat model menu shows the current state." /><ModelList /></section>;
}
