import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const protectedPaths = ["/app", "/admin", "/api"];

  return {
    rules: [
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: protectedPaths,
      },
      {
        userAgent: "Googlebot-Smartphone",
        allow: "/",
        disallow: protectedPaths,
      },
      {
        userAgent: "*",
        allow: "/",
        disallow: protectedPaths,
      },
    ],
    sitemap: "https://crane-ai-web.onrender.com/sitemap.xml",
  };
}
