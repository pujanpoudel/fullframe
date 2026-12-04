import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import type { CollinsCaseDetail, CollinsIndexData } from "./collins";

const WORK_DIR = path.join(process.cwd(), "content", "work");

export const readCollinsIndex = cache(async (): Promise<CollinsIndexData> => {
  const raw = await readFile(path.join(WORK_DIR, "collins-index.json"), "utf8");
  return JSON.parse(raw) as CollinsIndexData;
});

export const readCollinsDetails = cache(async (): Promise<Record<string, CollinsCaseDetail>> => {
  const raw = await readFile(path.join(WORK_DIR, "collins-details.json"), "utf8");
  return JSON.parse(raw) as Record<string, CollinsCaseDetail>;
});

export async function readCollinsDetail(slug: string): Promise<CollinsCaseDetail | null> {
  const all = await readCollinsDetails();
  return all[slug] ?? null;
}
