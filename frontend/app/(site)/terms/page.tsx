import { Doc } from "@/components/doc";
export const metadata = { title: "Terms" };
export default function Page() {
  return <Doc title="Terms of use" sections={[
    ["Status", "Draft for legal review before public launch."],
    ["Using Crane AI", "Keep your password safe. Do not use the service to break the law, harm others, attack systems or misuse another person's data."],
    ["AI output", "Replies can be wrong. Check anything important, and do not rely on them as medical, legal or financial advice."],
    ["Credits and plans", "Credits pay for usage, have no cash value and reset each period. Paid plans do not renew automatically unless you pay again."],
    ["Accounts", "We may suspend accounts that break these terms. You may delete your account at any time."],
  ]} />;
}
