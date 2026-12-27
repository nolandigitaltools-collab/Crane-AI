import { Doc } from "@/components/doc";
export const metadata = { title: "About" };
export default function Page() {
  return <Doc title="About Crested Crane AI" sections={[
    ["Our idea", "Good AI tools should feel close to the people using them: priced in shillings, comfortable on a phone and aware of local context."],
    ["What we are", "A Ugandan-built platform that brings models from several AI providers into one workspace. We do not train our own foundation model."],
    ["Where we are going", "Uganda first, then East Africa and the wider African market, adding local-language models as reliable ones become available."],
  ]} />;
}
