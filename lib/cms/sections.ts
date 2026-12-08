import type { StudioContent } from "./model";

const sectionFields = {
  home: ["headline", "introduction", "location", "reel", "reelPoster", "projectsTitle", "programsTitle", "storiesTitle", "contactTitle"],
  projects: ["projects"],
  stories: ["stories"],
  team: ["team"],
  services: ["services"],
  packages: ["packages"],
  contact: ["whatsappNumber", "socialProfiles"],
} as const satisfies Record<string, readonly (keyof StudioContent)[]>;

export const publishOptions = {
  all: "Everything",
  home: "Homepage",
  projects: "Projects",
  stories: "Stories",
  team: "Team",
  services: "Services",
  packages: "Packages",
  contact: "Contact settings",
} as const;
export type PublishScope = keyof typeof publishOptions;

export function isPublishScope(value: unknown): value is PublishScope {
  return typeof value === "string" && Object.hasOwn(publishOptions, value);
}

export function mergePublished(live: StudioContent, draft: StudioContent, scope: PublishScope) {
  if (scope === "all") return draft;
  const patch = Object.fromEntries(sectionFields[scope].map(key => [key, draft[key]]));
  return { ...live, ...patch };
}

export function pendingPublishSections(live: StudioContent, draft: StudioContent) {
  const visibleDraft = { ...draft, projects: draft.projects.filter(project => project.published) };
  return (Object.keys(sectionFields) as (keyof typeof sectionFields)[]).filter(scope =>
    sectionFields[scope].some(key => JSON.stringify(live[key]) !== JSON.stringify(visibleDraft[key])),
  );
}

export const previewPaths = {
  all: "/", home: "/", projects: "/work", stories: "/blog", team: "/team",
  services: "/services", packages: "/packages", contact: "/contact",
} satisfies Record<PublishScope, string>;
