import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "ai.crestedcrane.app",
  appName: "Crested Crane AI",
  webDir: "public",
  server: {
    url: "https://crane-ai-web.onrender.com/app",
    cleartext: false,
    allowNavigation: ["crane-ai-web.onrender.com"],
  },
  android: {
    allowMixedContent: false,
  },
};

export default config;
