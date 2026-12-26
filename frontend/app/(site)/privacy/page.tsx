import { Doc } from "@/components/doc";
export const metadata = { title: "Privacy" };
export default function Page() {
  return <Doc title="Privacy notice" sections={[
    ["Status", "Draft for legal review before public launch. It is written with Uganda's Data Protection and Privacy Act, 2019 in mind."],
    ["What we collect", "Your name, email, a protected (hashed) password, your conversations, attached file text, feedback, usage and payment records."],
    ["Third-party AI providers", "To answer you, your message, relevant earlier messages and attachments are sent to the provider serving the chosen model, such as Google, Groq or OpenAI. These providers may process data outside Uganda under their own terms. Do not submit information you are not allowed to share."],
    ["Why we use it", "To run your account, produce replies, measure usage, take payment and keep the service secure."],
    ["Your choices", "You can export your data or delete your account in Settings. You may also ask us to correct your data, and you may complain to the Personal Data Protection Office."],
    ["Cookies and retention", "We use one essential sign-in cookie. Content is kept until you delete it or your account; backups expire on their own schedule."],
  ]} />;
}
