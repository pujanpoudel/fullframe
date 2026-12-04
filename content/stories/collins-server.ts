import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import type { CollinsStoriesIndexData, CollinsStoryDetail } from "./collins";

const STORIES_DIR = path.join(process.cwd(), "content", "stories");

export const readCollinsStoriesIndex = cache(async (): Promise<CollinsStoriesIndexData> => {
  const raw = await readFile(path.join(STORIES_DIR, "collins-stories-index.json"), "utf8");
  return JSON.parse(raw) as CollinsStoriesIndexData;
});

export const readCollinsStoriesDetails = cache(async (): Promise<Record<string, CollinsStoryDetail>> => {
  const raw = await readFile(path.join(STORIES_DIR, "collins-stories-details.json"), "utf8");
  return JSON.parse(raw) as Record<string, CollinsStoryDetail>;
});

export async function readCollinsStoryDetail(slug: string): Promise<CollinsStoryDetail | null> {
  const all = await readCollinsStoriesDetails();
  if (all[slug]) return all[slug];
  // Fallback if an index card (like ADC) lacks a local detail payload
  const index = await readCollinsStoriesIndex();
  for (const group of index.tags) {
    const match = group.stories.find((s) => s.slug === slug);
    if (match) {
      return {
        slug: match.slug,
        title: match.title,
        excerpt: match.excerpt,
        tag: group.title,
        coverImage: match.coverImage,
        body: match.excerpt
          ? [
              {
                type: "block",
                style: "normal",
                listItem: null,
                children: [{ text: match.excerpt, marks: [] }],
                markDefs: [],
              },
            ]
          : [],
        galleryMedia: match.coverImage ? [match.coverImage] : [],
      };
    }
  }
  return null;
}
