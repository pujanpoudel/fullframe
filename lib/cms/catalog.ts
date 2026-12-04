import { posts } from "@/content/blog";
import { packages } from "@/content/packages";
import { servicePages, type StudioService } from "@/content/service-pages";
import { featuredServices, featuredStories } from "@/content/studio-home";
import { teamPage } from "@/content/team";
import type { StudioContent, StudioStory } from "./model";

const defaultStories: StudioStory[] = posts.map(post => {
  const feature = featuredStories.find(item => item.slug === post.slug);
  return feature ? { ...post, feature: { title: feature.title, image: feature.image, alt: feature.alt } } : post;
});

const defaultServices: StudioService[] = servicePages.map(service => {
  const feature = featuredServices.find(item => item.slug === service.slug);
  return feature ? { ...service, homeName: feature.name, homeDescription: feature.description } : service;
});

export const studioStories = (content: StudioContent) => content.stories ?? defaultStories;
export const studioServices = (content: StudioContent) => content.services ?? defaultServices;
export const studioPackages = (content: StudioContent) => content.packages ?? packages;
export const studioTeam = (content: StudioContent) => content.team ?? teamPage;

function highlightOrder(items: { slug: string }[], slug: string) {
  const index = items.findIndex(item => item.slug === slug);
  return index === -1 ? items.length : index;
}

export function storyHighlights(content: StudioContent) {
  if (!content.stories) return featuredStories;
  return content.stories.filter(story => story.feature).sort((a, b) =>
    highlightOrder(featuredStories, a.slug) - highlightOrder(featuredStories, b.slug)
  ).map((story, index) => ({
    slug: story.slug,
    title: story.feature?.title || story.title,
    image: story.feature?.image || story.cover?.src || "/work/studio-concepts-poster.webp",
    alt: story.feature?.image ? story.feature.alt : story.cover?.alt ?? "",
    background: featuredStories[index % featuredStories.length].background,
  }));
}

export function serviceHighlights(content: StudioContent) {
  if (!content.services) return featuredServices;
  return content.services.filter(service => service.homeName !== undefined).sort((a, b) =>
    highlightOrder(featuredServices, a.slug) - highlightOrder(featuredServices, b.slug)
  ).map(service => ({
    slug: service.slug,
    name: service.homeName || service.name,
    description: service.homeDescription || service.outcome,
  }));
}

export function resolveStoryDetail(content: StudioContent, slug: string) {
  const posts = studioStories(content);
  const post = posts.find(item => item.slug === slug);
  if (!post) return null;
  const service = studioServices(content).find(item => item.slug === post.service);
  const others = posts.filter(item => item.slug !== slug);
  const related = [
    ...others.filter(item => item.topic === post.topic),
    ...others.filter(item => item.topic !== post.topic),
  ].slice(0, 3);
  return { post, service, related };
}
