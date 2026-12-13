import type { MetadataRoute } from "next";
import { topics } from "@/content/blog";
import { studioStories, studioServices } from "@/lib/cms/catalog";
import { readPublishedContent } from "@/lib/cms/published-content";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await readPublishedContent();
  const cases = content.projects.filter(p => p.published);
  const paths = [
    "/", "/services", "/work", "/packages", "/team", "/contact", "/privacy", "/blog",
    ...studioServices(content).map(({ slug }) => `/services/${slug}`),
    ...cases.map(({ slug }) => `/work/${slug}`),
    ...Object.keys(topics).map((topic) => `/blog/topic/${topic}`),
  ];
  return [...paths.map((path) => ({ url: new URL(path, siteUrl).href })),
    ...studioStories(content).map(({ slug, published }) => ({ url: new URL(`/blog/${slug}`, siteUrl).href, lastModified: new Date(published) }))];
}
