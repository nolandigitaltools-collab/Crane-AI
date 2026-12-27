import "@fontsource-variable/manrope";
import "@fontsource-variable/fraunces";
import "./globals.css";
import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "next-themes";

const SITE_URL = "https://crane-ai-web.onrender.com";
const DESCRIPTION = "Crested Crane AI is a Ugandan-built AI chatbot bringing multiple models, useful tools and African languages into one workspace.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Crested Crane AI: Intelligence, made closer", template: "%s | Crested Crane AI" },
  description: DESCRIPTION,
  applicationName: "Crested Crane AI",
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Crested Crane AI", url: "./", locale: "en_UG" },
};

// Tells search engines the site's name.
const SITE_DATA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Crested Crane AI",
  alternateName: "Crane AI",
  url: SITE_URL,
  description: DESCRIPTION,
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, interactiveWidget: "resizes-content" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(SITE_DATA) }} />
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>{children}</ThemeProvider>
      </body>
    </html>
  );
}
