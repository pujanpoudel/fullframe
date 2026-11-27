import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { homepageCopy } from "@/content/studio-home";
import { cases } from "@/content/work";
import { readR2Object, writeR2Object } from "./r2";
import type { StudioContent } from "./model";
export const dataDirectory = path.resolve(process.env.CMS_DATA_DIR || path.join(process.cwd(), ".studio-data"));
export const initialContent: StudioContent = {
  ...homepageCopy,
  location: "Kathmandu · Nepal", reel: "/work/studio-concepts-reel.mp4", reelPoster: "/work/studio-concepts-poster.webp",
  projects: [...cases.map(p => ({ ...p, published: true })), {
    slug: "fullframe-motion-study", client: "Fullframe / In Motion", headline: "Three visual worlds. One moving frame.",
    image: "/work/citrus.webp", alt: "Citrus product artwork from the Fullframe concept reel", services: ["Motion Design", "Creative Direction"],
    challenge: "Explore how still artwork can become a short, cohesive motion study.",
    solution: "A nine-second silent reel connects outdoor, product and architectural concepts through gentle movement and considered pacing. This is animated concept artwork, not commissioned footage.",
    results: [{value:"9 seconds",label:"Silent concept reel"}], video:{src:"/work/concept-reel.mp4"}, published:true,
  }],
};
export async function readContent(kind: "draft" | "published" = "published"): Promise<StudioContent> {
  if (kind === "published") {
    const remote = await readR2Object("content/published.json");
    if (remote?.Body) return JSON.parse(await remote.Body.transformToString());
  }
  try { return JSON.parse(await readFile(path.join(dataDirectory, `${kind}.json`), "utf8")); }
  catch (e) { if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e; return kind === "draft" ? readContent("published") : initialContent; }
}
export async function writeContent(content: StudioContent, kind: "draft" | "published") {
  if (kind === "published") {
    const publicContent = { ...content, projects: content.projects.filter(project => project.published) };
    if (await writeR2Object("content/published.json", JSON.stringify(publicContent), "application/json")) return;
    content = publicContent;
  }

  await mkdir(dataDirectory, { recursive: true });
  const temporary = path.join(dataDirectory, `${kind}-${randomUUID()}.tmp`);
  await writeFile(temporary, JSON.stringify(content, null, 2), { mode: 0o600 });
  await rename(temporary, path.join(dataDirectory, `${kind}.json`));
}
