import type { MetadataRoute } from "next";

const PAGES = ["", "/features", "/models", "/pricing", "/about", "/contact", "/download", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: `https://crane-ai-web.onrender.com${path}` }));
}
