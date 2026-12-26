import { StartScreen } from "@/components/chat/start-screen";
import { MODULES } from "@/lib/modules";

export default function Page() {
  return <StartScreen module="study" {...MODULES.study} suggestions={[...MODULES.study.suggestions]} />;
}
