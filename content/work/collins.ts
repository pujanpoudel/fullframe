import type { Project } from "@/lib/cms/model";

export type CollinsImageMedia = {
  id: string;
  type: "image";
  url: string;
  width: number;
  height: number;
  alt?: string;
  lqip?: string;
};

export type CollinsVideoMedia = {
  id: string;
  type: "video";
  playbackId: string;
  aspectRatio: string;
  width: number;
  height: number;
  title?: string;
  controls?: boolean;
  localSrc?: string;
  posterSrc?: string;
};

export type CollinsMedia = CollinsImageMedia | CollinsVideoMedia;

export type CollinsRichSpan = {
  text: string;
  marks: string[];
};

export type CollinsRichBlock = {
  style: string;
  children: CollinsRichSpan[];
  markDefs: { key: string; href: string }[];
};

export type CollinsIndexItem = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  caption: string;
  comingSoon: boolean;
  programs: string[];
  aspectRatio: number;
  spineHeight: "xs" | "sm" | "md" | "lg" | "xl";
  spineWidthSm: number;
  spineWidthLg: number;
  color: string;
  contrastColor: string;
  clientLogo: string;
  coverImage: CollinsImageMedia | null;
  coverVideo: CollinsVideoMedia | null;
};

export type CollinsIndexData = {
  title: string;
  subtitle: string;
  queryPlaceholders: string[];
  cases: CollinsIndexItem[];
};

export type CollinsComplication = {
  title: string;
  description: CollinsRichBlock[];
  media: CollinsMedia[];
};

export type CollinsImpactItem = {
  title: string;
  description: string;
  metric: string;
  metricType: string;
  arrow: string;
};

export type CollinsPressItem = {
  title: string;
  description: string;
  link: string;
  image: CollinsImageMedia | null;
};

export type CollinsCaseDetail = {
  slug: string;
  title: string;
  excerpt: string;
  caption: string;
  coverImage: CollinsImageMedia | null;
  coverVideo: CollinsVideoMedia | null;
  media: CollinsMedia[];
  meta: {
    programs: { title: string; slug: string }[];
    industry: string;
    companySize: string;
  };
  body: CollinsRichBlock[];
  credits: { label: string; names: string[] }[];
  complicationsTitle: string;
  complicationsSubtitle: string;
  complications: CollinsComplication[];
  impactTitle: string;
  impactSubtitle: string;
  impact: CollinsImpactItem[];
  pressTitle: string;
  pressSubtitle: string;
  press: CollinsPressItem[];
  relatedSlugs: string[];
};

export type RelatedCaseSummary = {
  id: string;
  slug: string;
  title: string;
  coverImage: CollinsImageMedia | null;
  coverVideo: CollinsVideoMedia | null;
};

export function sanityImageUrl(url: string, width = 1200, quality = 80): string {
  if (!url.startsWith("https://cdn.sanity.io/")) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}w=${width}&q=${quality}&auto=format`;
}

export function muxPosterUrl(playbackId: string, width = 800): string {
  return `https://image.mux.com/${playbackId}/thumbnail.webp?time=0&width=${width}`;
}

export function muxStreamUrl(playbackId: string): string {
  return `https://stream.mux.com/${playbackId}.m3u8`;
}

export function isPortraitMedia(item: CollinsMedia): boolean {
  return item.height > item.width;
}

const SPINE_COLORS = [
  { bg: "#F0ECE4", fg: "#140700" },
  { bg: "#FF5538", fg: "#140700" },
  { bg: "#2B1B12", fg: "#F7F3EB" },
  { bg: "#C8D0C4", fg: "#140700" },
  { bg: "#FF9D83", fg: "#140700" },
  { bg: "#1E1B18", fg: "#F7F3EB" },
];

export function projectToIndexItem(project: Project, offset: number): CollinsIndexItem {
  const palette = SPINE_COLORS[offset % SPINE_COLORS.length];
  const ratios = [2 / 3, 3 / 4, 4 / 5];
  return {
    id: `cms-${project.slug}`,
    slug: project.slug,
    title: project.client,
    excerpt: project.headline,
    caption: project.headline,
    comingSoon: false,
    programs: project.services,
    aspectRatio: ratios[offset % ratios.length],
    spineHeight: "md",
    spineWidthSm: 86 + (offset % 3) * 4,
    spineWidthLg: 78 + (offset % 4) * 5,
    color: palette.bg,
    contrastColor: palette.fg,
    clientLogo: "",
    coverImage: {
      id: `cms-img-${project.slug}`,
      type: "image",
      url: project.image,
      width: 1200,
      height: 1500,
      alt: project.alt,
    },
    coverVideo: project.video
      ? {
          id: `cms-vid-${project.slug}`,
          type: "video",
          playbackId: "",
          aspectRatio: "4:5",
          width: 4,
          height: 5,
          localSrc: project.video.src,
          posterSrc: project.image,
        }
      : null,
  };
}

export function projectToCollinsDetail(
  project: Project,
  relatedPool: CollinsIndexItem[],
): CollinsCaseDetail {
  const media: CollinsMedia[] = [
    {
      id: `cms-cover-${project.slug}`,
      type: "image",
      url: project.image,
      width: 1600,
      height: 1067,
      alt: project.alt,
    },
    ...(project.video
      ? [
          {
            id: `cms-vid-${project.slug}`,
            type: "video" as const,
            playbackId: "",
            aspectRatio: "16:9",
            width: 16,
            height: 9,
            title: project.client,
            localSrc: project.video.src,
            posterSrc: project.image,
          },
        ]
      : []),
    ...(project.gallery ?? []).map((item, idx) => ({
      id: `cms-gal-${project.slug}-${idx}`,
      type: "image" as const,
      url: item.src,
      width: 1600,
      height: 1067,
      alt: item.alt,
    })),
  ];

  const paragraphs = [project.challenge, project.solution].filter(Boolean);

  return {
    slug: project.slug,
    title: project.client,
    excerpt: project.headline,
    caption: project.headline,
    coverImage: {
      id: `cms-cover-${project.slug}`,
      type: "image",
      url: project.image,
      width: 1600,
      height: 1067,
      alt: project.alt,
    },
    coverVideo: null,
    media,
    meta: {
      programs: project.services.map((title) => ({
        title,
        slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      })),
      industry: "Concept Study",
      companySize: "Fullframe Studio",
    },
    body: paragraphs.map((text) => ({
      style: "normal",
      children: [{ text, marks: [] }],
      markDefs: [],
    })),
    credits: [{ label: "Fullframe Studio", names: ["Creative Direction", "Production", "Design"] }],
    complicationsTitle: "Augments",
    complicationsSubtitle: "",
    complications: [],
    impactTitle: "Impact",
    impactSubtitle: "",
    impact: project.results.map((r) => ({
      title: r.label,
      description: "",
      metric: r.value,
      metricType: "number",
      arrow: "",
    })),
    pressTitle: "Press",
    pressSubtitle: "",
    press: [],
    relatedSlugs: relatedPool
      .filter((item) => !item.comingSoon && item.slug && item.slug !== project.slug)
      .slice(0, 12)
      .map((item) => item.slug),
  };
}
