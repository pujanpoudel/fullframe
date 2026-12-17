import type { MetadataRoute } from "next";
import { indexable, siteUrl } from "@/lib/seo";

// AI search and answer crawlers, allowed by name so the intent is clear.
const aiCrawlers = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "Claude-User",
  "PerplexityBot", "Perplexity-User", "Google-Extended", "Applebot-Extended", "Bingbot"];

export default function robots(): MetadataRoute.Robots {
  const rules = { allow: "/", disallow: ["/api/", "/admin"] };
  return {
    rules: indexable
      ? [{ userAgent: "*", ...rules }, { userAgent: aiCrawlers, ...rules }]
      : { userAgent: "*", disallow: "/" },
    sitemap: new URL("/sitemap.xml", siteUrl).toString(),
  };
}
