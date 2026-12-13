import { topics, type Post } from "@/content/blog";
import type { Tier } from "@/content/packages";
import type { StudioService } from "@/content/service-pages";
import type { TeamPage } from "@/content/team";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp";
import { socialPlatforms, validSocialProfile, type SocialProfiles } from "@/lib/social-links";

export type Project = {
  slug: string; client: string; headline: string; image: string; alt: string;
  services: string[]; challenge: string; solution: string;
  results: { value: string; label: string }[];
  gallery?: { src: string; alt: string; credit?: {
    title: string; creator: string; source: string; license: string; licenseUrl: string;
  } }[];
  video?: { src: string; captions?: string };
  published: boolean;
};
export type StudioStory = Post & { feature?: { title: string; image: string; alt: string } };

export type StudioContent = {
  headline: string; introduction: string; location: string; reel: string; reelPoster: string;
  projectsTitle: string; programsTitle: string; storiesTitle?: string; contactTitle: string;
  whatsappNumber?: string;
  socialProfiles?: SocialProfiles;
  projects: Project[];
  stories?: StudioStory[];
  team?: TeamPage;
  services?: StudioService[];
  packages?: Tier[];
};
export function validateContent(value: unknown): value is StudioContent {
  if (!value || typeof value !== "object") return false;
  const c = value as StudioContent;
  const text = (v: unknown, max = 2000) => typeof v === "string" && v.length <= max;
  const media = (v: unknown) => typeof v === "string" && (v === "" || /^\/(?:work|media)\/[a-zA-Z0-9._-]+$/.test(v));
  if (![c.headline,c.introduction,c.location,c.projectsTitle,c.programsTitle,c.contactTitle].every(v => text(v)) || !media(c.reel) || !media(c.reelPoster) || !Array.isArray(c.projects) || c.projects.length > 100) return false;
  if (c.storiesTitle !== undefined && !text(c.storiesTitle)) return false;
  if (c.whatsappNumber !== undefined && (typeof c.whatsappNumber !== "string" ||
    (c.whatsappNumber !== "" && c.whatsappNumber !== normalizeWhatsAppNumber(c.whatsappNumber)))) return false;
  if (c.socialProfiles !== undefined) {
    const profiles = c.socialProfiles;
    if (!profiles || typeof profiles !== "object" || Array.isArray(profiles)) return false;
    if (!socialPlatforms.every(({ key, domain }) =>
      profiles[key] === undefined || profiles[key] === "" || validSocialProfile(profiles[key], domain))) return false;
  }
  if (catalogError(c)) return false;
  const slugs = new Set<string>();
  return c.projects.every(p => {
    if (!p || !text(p.slug,100) || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug) || slugs.has(p.slug)) return false;
    slugs.add(p.slug);
    return [p.client,p.headline,p.alt,p.challenge,p.solution].every(v => text(v,10000)) &&
      media(p.image) && typeof p.published === "boolean" &&
      list(p.services, 20, value => text(value, 100)) &&
      list(p.results, 20, result => !!result && text(result.value, 100) && text(result.label, 200)) &&
      (!p.video || (media(p.video.src) && (!p.video.captions || media(p.video.captions)))) &&
      (p.gallery == null || list(p.gallery, 50, item =>
        !!item && media(item.src) && text(item.alt, 500) &&
        (item.credit === undefined || (!!item.credit &&
          required(item.credit.title, 500) && required(item.credit.creator, 500) &&
          required(item.credit.license, 100) &&
          httpsUrl(item.credit.source) && httpsUrl(item.credit.licenseUrl)))));
  });
}

const text = (value: unknown, limit = 10000) => typeof value === "string" && value.length <= limit;
const required = (value: unknown, limit = 200) => typeof value === "string" && value.trim().length > 0 && value.length <= limit;
const httpsUrl = (value: unknown) => typeof value === "string" && value.length <= 2000 && /^https:\/\/[^\s]+$/i.test(value);
const validSlug = (value: unknown) => typeof value === "string" && value.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
const image = (value: unknown) => typeof value === "string" && /^\/(?:work|media|blog)\/[a-zA-Z0-9._-]+\.(?:jpe?g|png|webp|avif|gif)$/i.test(value);
const optionalImage = (value: unknown) => value === "" || image(value);
const list = <T>(value: readonly T[], max: number, valid: (item: T) => boolean) =>
  Array.isArray(value) && value.length <= max && value.every(valid);
const words = (value: readonly string[]) => list(value, 50, word => text(word));
const unique = (values: string[]) => new Set(values).size === values.length;

export function catalogError(content: StudioContent): string | undefined {
  if (content.stories !== undefined && (!list(content.stories, 200, story =>
    !!story && validSlug(story.slug) && typeof story.topic === "string" && Object.hasOwn(topics, story.topic) &&
    required(story.title) && text(story.description, 1000) && required(story.author) &&
    typeof story.published === "string" && /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2}))?$/.test(story.published) &&
    Number.isFinite(Date.parse(story.published)) && new Date(story.published.slice(0, 10)).toISOString().slice(0, 10) === story.published.slice(0, 10) &&
    (story.service === "" || validSlug(story.service)) &&
    (story.cover === undefined || (!!story.cover && image(story.cover.src) && text(story.cover.alt, 500))) &&
    (story.feature === undefined || (!!story.feature && text(story.feature.title, 200) &&
      optionalImage(story.feature.image) && text(story.feature.alt, 500))) &&
    list(story.sections, 50, section => !!section && required(section.title) && words(section.paragraphs) &&
      (section.checklist === undefined || words(section.checklist))) &&
    (story.sources === undefined || list(story.sources, 50, source => !!source && required(source.label) &&
      typeof source.href === "string" && source.href.length <= 2000 && /^https?:\/\/[^\s]+$/i.test(source.href)))
  ) || !unique(content.stories.map(story => story.slug)))) {
    return "Check story titles, author names, dates, unique URL names, section headings, and reference links.";
  }
  const team = content.team;
  if (team !== undefined && (!team || !required(team.title) || !text(team.subtitle) || !text(team.overview) ||
    !optionalImage(team.image) || !text(team.alt, 500) || !list(team.roles, 100, role =>
    !!role && required(role.title) && optionalImage(role.image) && text(role.artwork)))) {
    return "Check the team page title, card names and photo paths.";
  }
  if (content.services !== undefined && (!list(content.services, 100, service =>
    !!service && validSlug(service.slug) && required(service.name, 100) && text(service.outcome) && words(service.details) &&
    words(service.packages) && [service.intro, service.audience, service.measure].every(item => text(item)) &&
    list(service.faq, 2, item => text(item)) && service.faq.length === 2 &&
    [service.homeName, service.homeDescription].every(item => item === undefined || text(item))
  ) || !unique(content.services.map(service => service.slug)))) {
    return "Check service names, unique URL names and details.";
  }
  if (content.packages !== undefined && (!list(content.packages, 30, tier =>
    !!tier && validSlug(tier.id) && required(tier.name) && (tier.featured === undefined || typeof tier.featured === "boolean") &&
    [tier.monthly, tier.project].every(scope => !!scope && text(scope.audience) && words(scope.includes) &&
      (scope.prices === null || (!!scope.prices &&
        [scope.prices.NPR, scope.prices.USD].every(price => Number.isSafeInteger(price) && price >= 0 && price <= 1000000000))))
  ) || !unique(content.packages.map(tier => tier.id)))) {
    return "Check package names, unique URL names and whole-number prices in both currencies.";
  }
}
