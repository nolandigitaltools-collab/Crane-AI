import { StartScreen } from "@/components/chat/start-screen";
import { MODULES } from "@/lib/modules";

export default function Page() {
  return <StartScreen module="research" {...MODULES.research} suggestions={[...MODULES.research.suggestions]} />;
}
