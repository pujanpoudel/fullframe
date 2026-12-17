import type { Project } from "@/lib/cms/model";

// Keep alternate takes available at their project URLs while showing a representative
// selection of the eyewear work in the portfolio.
const alternateEyewearCuts = new Set([
  "1", "2", "4", "5", "6", "7", "8", "9",
  "a", "b", "b-new", "c", "glasses-1", "glasses-2", "glasses-3",
  "blue-ray", "local-vs-branded", "krista-copy",
]);

const lenyesSkateparkCuts = new Set(["skatepark", "lenyes-final-product", "lenyes-skatepark", "skate-1"]);

const brandGroups = new Map([
  ["Gravita", "eyewear"],
  ["Nepal Eyewear Hub", "eyewear"],
  ["Wellness Gym Nepal", "fitness"],
  ["FitNation", "fitness"],
  ["Bar-e-Gabru", "hospitality"],
  ["Chhingu", "hospitality"],
  ["Seoul House", "hospitality"],
  ["Fika Takeaway", "hospitality"],
  ["Ekadesh", "fashion"],
  ["The Himalayan Shades", "fashion"],
  ["Outlook", "fashion"],
  ["Kala Patthar", "product"],
  ["Arzoo", "product"],
]);

export function projectNameParts(client: string) {
  const separator = client.indexOf(" — ");
  return separator < 0
    ? { brand: "", title: client }
    : { brand: client.slice(0, separator), title: client.slice(separator + 3) };
}

export function relatedPortfolioProjects(project: Project, projects: readonly Project[]) {
  const examples = new Set<string>();
  const candidates = portfolioProjects(projects).filter(item => item.slug !== project.slug && item.image);
  const { brand } = projectNameParts(project.client);
  const sameBrand = brand ? candidates.filter(item => projectNameParts(item.client).brand === brand) : [];
  const group = brandGroups.get(brand);
  const similar = group ? candidates.filter(item => brandGroups.get(projectNameParts(item.client).brand) === group) : [];
  const related = (sameBrand.length ? sameBrand : similar).filter(item => {
    const key = lenyesSkateparkCuts.has(item.slug) ? "lenyes-skatepark" : item.image;
    if (examples.has(key)) return false;
    examples.add(key);
    return true;
  });
  // Show every film for the brand; fall back to a short list of similar work.
  return {
    heading: sameBrand.length ? `More from ${brand}` : "Similar projects",
    sameBrand: sameBrand.length > 0,
    projects: sameBrand.length ? related : related.slice(0, 8),
  };
}

export function portfolioProjects(projects: readonly Project[]): Project[] {
  const groups = new Map<string, Project[]>();
  for (const project of projects) {
    if (!project.published || alternateEyewearCuts.has(project.slug)) continue;

    const brand = projectNameParts(project.client).brand || project.client;
    const group = brandGroups.get(brand) ?? brand;
    const entries = groups.get(group) ?? [];
    entries.push(project);
    groups.set(group, entries);
  }

  const ordered: Project[] = [];
  const total = [...groups.values()].reduce((count, group) => count + group.length, 0);
  let previous: string | undefined;

  while (groups.size) {
    const available = [...groups.entries()].filter(([group]) => group !== previous);
    // Give a large group its turn before there are too few other projects to separate it.
    const next = available.find(([, entries]) => entries.length > (total - ordered.length) / 2)
      ?? available[0]
      ?? [...groups.entries()][0];
    const [group, [first, ...remaining]] = next;
    ordered.push(first);
    groups.delete(group);
    if (remaining.length) groups.set(group, remaining);
    previous = group;
  }

  return ordered;
}
