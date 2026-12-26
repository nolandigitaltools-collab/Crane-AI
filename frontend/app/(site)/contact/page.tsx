import { Doc } from "@/components/doc";
export const metadata = { title: "Contact" };
export default function Page() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  return (
    <>
      <Doc title="Contact" sections={[["Support, business plans and privacy requests", email ? "Email us and tell us how we can help." : "A contact address has not been published yet."]]} />
      {email && <p className="mx-auto -mt-8 max-w-3xl px-4"><a className="btn btn-gold" href={`mailto:${email}`}>{email}</a></p>}
    </>
  );
}
