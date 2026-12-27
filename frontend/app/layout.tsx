import "@fontsource-variable/manrope";
import "@fontsource-variable/fraunces";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "next-themes";

export const metadata: Metadata = {
  title: { default: "Crested Crane AI: Intelligence, made closer", template: "%s | Crested Crane AI" },
  description: "A Ugandan-built AI platform bringing multiple models, useful tools and African languages into one workspace.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
