import type {
  CollinsImageMedia,
  CollinsMedia,
  CollinsRichSpan,
  CollinsVideoMedia,
} from "@/content/work/collins";

export type CollinsStoryCard = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  contentType: string;
  cardLayout: "portrait" | "landscape";
  coverImage: CollinsImageMedia | null;
};

export type CollinsStoryTagGroup = {
  id: string;
  title: string;
  description: string;
  layout: "grid" | "carousel";
  stories: CollinsStoryCard[];
};

export type CollinsStoriesIndexData = {
  title: string;
  subtitle: string;
  introLabel: string;
  introText: string;
  latestStories: CollinsStoryCard[];
  tags: CollinsStoryTagGroup[];
};

export type CollinsStoryBodyNode =
  | {
      type: "block";
      style: string;
      listItem: string | null;
      children: CollinsRichSpan[];
      markDefs: { key: string; href: string }[];
    }
  | {
      type: "image";
      asset: CollinsImageMedia;
      caption: string;
    }
  | {
      type: "video";
      asset: CollinsVideoMedia;
    }
  | {
      type: "carousel";
      media: CollinsMedia[];
    }
  | {
      type: "hr";
      style: string;
    }
  | {
      type: "button";
      label: string;
      url: string;
    }
  | {
      type: "emailButton";
      label: string;
      email: string;
      success: string;
    };

export type CollinsStoryDetail = {
  slug: string;
  title: string;
  excerpt: string;
  tag: string;
  coverImage: CollinsImageMedia | null;
  body: CollinsStoryBodyNode[];
  galleryMedia: CollinsMedia[];
};
