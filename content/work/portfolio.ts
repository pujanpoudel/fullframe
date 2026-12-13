import type { Project } from "@/lib/cms/model";

// Keep alternate takes available at their project URLs while showing a representative
// selection of the eyewear work in the portfolio.
const alternateEyewearCuts = new Set([
  "1", "2", "4", "5", "6", "7", "8", "9",
  "a", "b", "b-new", "c", "glasses-1", "glasses-2", "glasses-3",
  "blue-ray", "local-vs-branded", "krista-copy",
]);

const brandGroups = new Map([
  ["Gravita", "eyewear"],
  ["Nepal Eyewear Hub", "eyewear"],
  ["Wellness Gym Nepal", "fitness"],
  ["FitNation", "fitness"],
  ["Bar-e-Gabru", "hospitality"],
  ["Chhingu", "hospitality"],
  ["Seoul House", "hospitality"],
  ["Ekadesh", "fashion"],
  ["The Himalayan Shades", "fashion"],
  ["Outlook", "fashion"],
  ["Kala Patthar", "product"],
  ["Arzoo", "product"],
]);

export function portfolioProjects(projects: readonly Project[]): Project[] {
  const groups = new Map<string, Project[]>();
  for (const project of projects) {
    if (!project.published || alternateEyewearCuts.has(project.slug)) continue;

    const [brand] = project.client.split(" — ", 1);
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
