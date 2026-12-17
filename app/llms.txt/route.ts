import { site } from "@/content/site";
import { studioPackages, studioServices, studioStories } from "@/lib/cms/catalog";
import { readPublishedContent } from "@/lib/cms/published-content";
import { whatsappNumber } from "@/lib/contact-config";
import { footerSocialLinks } from "@/lib/social-links";
import { siteUrl } from "@/lib/seo";

// A plain-text summary of the studio for AI search tools (llmstxt.org format).
export const revalidate = 3600;

const link = (path: string) => new URL(path, siteUrl).href;
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();
const npr = (value: number) => `NPR ${value.toLocaleString("en-US")}`;

export async function GET() {
  const content = await readPublishedContent();
  const phone = whatsappNumber(content.whatsappNumber);
  const work = content.projects.filter(project => project.published).slice(0, 12);
  const stories = [...studioStories(content)].sort((a, b) => b.published.localeCompare(a.published)).slice(0, 12);
  const prices = studioPackages(content).flatMap(tier => [
    tier.monthly.prices && `- ${tier.name} monthly retainer: from ${npr(tier.monthly.prices.NPR)} a month. ${oneLine(tier.monthly.audience)}`,
    tier.project.prices && `- ${tier.name} one-time project: from ${npr(tier.project.prices.NPR)}. ${oneLine(tier.project.audience)}`,
  ]).filter(Boolean);

  const lines = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    "Fullframe Studio (also called Fullframe) is a marketing agency, social media agency and video production studio based in Kathmandu, Nepal. It works with brands across Nepal and abroad, handling strategy, video and photo production, social media management, Meta ads, websites and SEO under one team.",
    "",
    "## Key facts",
    `- Location: ${site.location}`,
    `- Website: ${link("/")}`,
    ...(phone ? [`- Phone and WhatsApp: +${phone}`] : []),
    ...footerSocialLinks(content.socialProfiles).map(({ label, url }) => `- ${label}: ${url}`),
    `- Packages and prices: ${link("/packages")}`,
    ...prices,
    "",
    "## Services",
    ...studioServices(content).map(service => `- [${service.name}](${link(`/services/${service.slug}`)}): ${oneLine(service.outcome)}`),
    "",
    "## Work",
    ...work.map(project => `- [${project.client}](${link(`/work/${project.slug}`)})${project.headline ? `: ${oneLine(project.headline)}` : ""}`),
    "",
    "## Stories",
    ...stories.map(story => `- [${story.title}](${link(`/blog/${story.slug}`)}): ${oneLine(story.description)}`),
    "",
    "## More",
    `- [All services](${link("/services")})`,
    `- [Team](${link("/team")})`,
    `- [Start a project](${link("/packages")})`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=0, must-revalidate" },
  });
}
