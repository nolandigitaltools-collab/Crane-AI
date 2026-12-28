import { Doc } from "@/components/doc";
export const metadata = { title: "Terms of use" };
export default function Page() {
  return <Doc title="Terms of use" sections={[
    ["Last updated", "28 December 2026. Draft — not yet reviewed by a qualified Ugandan lawyer. These terms should be legally reviewed before public launch."],
    ["Eligibility and age", "You may use Crested Crane AI if you are 18 or older, or if your parent or legal guardian agrees to your use. If you are under 18, you must have that agreement and should use the service with appropriate adult guidance. The signup checkbox records a declaration; it does not independently verify a parent's identity or prove parental consent."],
    ["Your account", "Provide accurate account information and keep your sign-in details secure. You are responsible for activity under your account, except where applicable law says otherwise. Do not share access in a way that compromises your account or another person's data."],
    ["Acceptable use", "Do not use the service to break the law, harm or harass others, attack systems, bypass security, infringe rights, or misuse another person's personal data. We may restrict or suspend access where reasonably necessary to protect users, the service or others, subject to applicable law."],
    ["Your content and AI output", "You retain the rights you already have in the prompts, files and other content you submit. You are responsible for ensuring you have the rights and permissions needed to submit that content. You grant Crested Crane AI permission to process it only as reasonably necessary to operate, secure and provide the service, including sending relevant content to the AI provider you select. AI output may be inaccurate, incomplete or unsuitable; review it before relying on it. It is not a substitute for professional medical, legal or financial advice."],
    ["Service availability", "The service may change, be interrupted or become unavailable for maintenance, supplier outages, security reasons or other causes. We do not promise uninterrupted availability or that every model will always be available."],
    ["Credits and plans", "Any free credits or usage limits are described in the app and may be changed with notice where reasonably practicable. Credits have no cash value and cannot be transferred unless we expressly state otherwise."],
    ["Payments and refunds", "Paid plans are not currently on sale and no money is being taken for paid subscriptions. Refund terms will be published clearly before any payment is accepted. Do not send money to anyone claiming to sell a Crane AI plan outside the official app."],
    ["Privacy", "Our Privacy and cookie notice explains how personal data is handled. By using the service, you acknowledge that notice; where consent is required by law, we will seek it separately."],
    ["Governing law", "These terms are governed by the laws of Uganda. Any dispute will be handled by the competent courts or authorities in Uganda, subject to any mandatory rights or procedures under applicable law."],
    ["Changes and contact", "We may update these terms as the service develops. We will update the date above and provide notice of material changes where reasonably practicable. For questions, use the Contact page."],
  ]} />;
}
