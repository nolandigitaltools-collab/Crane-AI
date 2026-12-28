import { Doc } from "@/components/doc";
export const metadata = { title: "About" };
export default function Page() {
  return <Doc title="About Crested Crane AI" sections={[
    ["A product of TURNELS", "TURNELS is the parent technology brand behind Crested Crane AI. Crested Crane AI is developed in Uganda by a team of young developers: Mr. Nolan, Mr. Frederick, Mr. Simpson and Mr. Samson."],
    ["Our idea", "Good AI tools should feel close to the people using them: priced in shillings, comfortable on a phone and aware of local context."],
    ["What we are", "A Ugandan-built platform that brings models from several AI providers into one workspace. We do not train our own foundation model; the product experience and platform are developed by TURNELS."],
    ["Where we are going", "Uganda first, then East Africa and the wider African market, adding local-language models as reliable ones become available."],
  ]} />;
}
