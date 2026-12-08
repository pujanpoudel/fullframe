import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { createHash, randomUUID } from "node:crypto";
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
export async function readContent(kind: "draft" | "published" = "published", includeRemote = true): Promise<StudioContent> {
  if (includeRemote) {
    const remote = await readR2Object(`content/${kind}.json`);
    if (remote?.Body) return JSON.parse(await remote.Body.transformToString());
  }
  try { return JSON.parse(await readFile(path.join(dataDirectory, `${kind}.json`), "utf8")); }
  catch (e) { if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e; return kind === "draft" ? readContent("published") : initialContent; }
}
export async function writeContent(content: StudioContent, kind: "draft" | "published") {
  if (kind === "published") content = { ...content, projects: content.projects.filter(project => project.published) };
  if (await writeR2Object(`content/${kind}.json`, JSON.stringify(content), "application/json")) return;
  await writeLocalContent(content, kind);
}

async function writeLocalContent(content: StudioContent, kind: "draft" | "published") {
  await mkdir(dataDirectory, { recursive: true });
  const temporary = path.join(dataDirectory, `${kind}-${randomUUID()}.tmp`);
  await writeFile(temporary, JSON.stringify(content, null, 2), { mode: 0o600 });
  await rename(temporary, path.join(dataDirectory, `${kind}.json`));
}

function revisionOf(content: StudioContent) {
  return createHash("sha256").update(JSON.stringify(content)).digest("hex");
}

export async function readWorkspace() {
  const [draft, published] = await Promise.all([readContent("draft"), readContent("published")]);
  return { draft, published, revision: revisionOf(draft) };
}

export class DraftConflict extends Error {}

let pendingDraftWrite: Promise<unknown> = Promise.resolve();

export function saveDraft(content: StudioContent, revision?: string) {
  const result = pendingDraftWrite.then(async () => {
    const remote = await readR2Object("content/draft.json");
    const current = remote?.Body
      ? JSON.parse(await remote.Body.transformToString()) as StudioContent
      : await readContent("draft", false);
    if (revision && revision !== revisionOf(current)) throw new DraftConflict();
    const saved = await writeR2Object("content/draft.json", JSON.stringify(content), "application/json", remote?.ETag ?? null);
    if (!saved) await writeLocalContent(content, "draft");
    return revisionOf(content);
  });
  pendingDraftWrite = result.catch(() => {});
  return result;
}
