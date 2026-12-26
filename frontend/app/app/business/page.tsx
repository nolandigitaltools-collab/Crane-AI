import { StartScreen } from "@/components/chat/start-screen";
import { MODULES } from "@/lib/modules";

export default function Page() {
  return <StartScreen module="business" {...MODULES.business} suggestions={[...MODULES.business.suggestions]} />;
}
