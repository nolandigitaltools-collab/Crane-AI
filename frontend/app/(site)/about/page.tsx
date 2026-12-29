import { Doc } from "@/components/doc";

export const metadata = {
  title: "About Crested Crane AI",
  description: "Discover the story, mission and founding team behind Crested Crane AI, a product of TURNELS.",
};

export default function Page() {
  return (
    <Doc
      title="About Crested Crane AI"
      sections={[
        [
          "A product of TURNELS",
          "Crested Crane AI is an artificial intelligence platform created by TURNELS, a team of students, technology enthusiasts and technology professionals. TURNELS is the parent technology brand behind the platform.",
        ],
        [
          "Why we started",
          "The team shared an interest in artificial intelligence and a belief that Africa should not only consume AI developed elsewhere, but also participate in researching, building and shaping the future of AI. They wanted African innovation to be easier to discover and more accessible to people across the continent.",
        ],
        [
          "Our vision for Crested Crane AI",
          "Crested Crane AI is being built as an African-focused gateway where users can discover and use AI models and tools from Africa alongside other useful AI systems. The ambition is to bring African AI achievements into one accessible experience and help more people explore what the continent is creating. The platform's integrations continue to evolve; it does not claim that every African AI model is already connected.",
        ],
        [
          "The founding team",
          "Turyatemba Nolan — IT Specialist, Cybersecurity Analyst and AI Researcher. Nizeyimana Fredrick — Political Enthusiast, AI Researcher, Programmer and Cybersecurity Specialist. Lemlem Samson — Marketing Team Manager with skills in graphic design and creative work. Mukiza Simpson — Backend Strategist, IT Developer and Web Designer. Atuhairwe Jonathan — Aviation Enthusiast, Cybersecurity Specialist and Software Developer.",
        ],
        [
          "How it is built",
          "TURNELS develops the Crested Crane AI platform and product experience, connecting available AI services and models through a unified application. The platform may use models and infrastructure provided by third parties; TURNELS does not claim to have trained or created those third-party foundation models.",
        ],
        [
          "Our direction",
          "Starting from Uganda, Crested Crane AI aims to serve users across East Africa and the wider African continent, while supporting greater visibility, access and participation in African AI innovation.",
        ],
      ]}
    />
  );
}
