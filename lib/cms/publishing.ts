import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { dataDirectory, readContent, writeContent } from "./store";
import { listR2Keys, readR2Object, writeR2Object } from "./r2";
import { isPublishScope, mergePublished, type PublishScope } from "./sections";
import type { StudioContent } from "./model";

const directory = "content/versions/";
const publishedKey = "content/published.json";
const localHistory = path.join(dataDirectory, "versions");
export type StudioVersion = { id: string; savedAt: string; action: PublishScope | "restore" };

// Serialize local publish and restore operations. R2 also checks the published
// object's ETag so separate server instances cannot overwrite a newer publish.
let pending: Promise<unknown> = Promise.resolve();
function serialize<T>(operation: () => Promise<T>) {
  const result = pending.then(operation);
  pending = result.catch(() => {});
  return result;
}

function parseVersion(id: string): StudioVersion | undefined {
  const match = /^(\d{13})-([0-9a-f-]{36})-([a-z]+)$/.exec(id);
  if (!match) return undefined;
  const [, time, , action] = match;
  if (action !== "restore" && !isPublishScope(action)) return undefined;
  return { id, savedAt: new Date(Number(time)).toISOString(), action };
}

export async function listVersions(): Promise<StudioVersion[]> {
  const [remote, local] = await Promise.all([
    listR2Keys(directory),
    readdir(localHistory).catch(error => {
      if (error.code === "ENOENT") return [];
      throw error;
    }),
  ]);
  return [...new Set([...remote, ...local])].sort().reverse()
    .flatMap(key => {
      const version = key.endsWith(".json") ? parseVersion(key.slice(0, -5)) : undefined;
      return version ? [version] : [];
    });
}

async function commit(change: (current: StudioContent) => StudioContent, action: StudioVersion["action"]) {
  const remote = await readR2Object(publishedKey);
  const current: StudioContent = remote?.Body
    ? JSON.parse(await remote.Body.transformToString())
    : await readContent("published", false);
  const next = change(current);
  const snapshot = JSON.stringify(current);
  const key = `${Date.now()}-${randomUUID()}-${action}.json`;
  if (snapshot === JSON.stringify(next)) return current;
  if (!await writeR2Object(directory + key, snapshot, "application/json")) {
    await mkdir(localHistory, { recursive: true });
    const temporary = path.join(localHistory, `${key}.tmp`);
    await writeFile(temporary, snapshot, { mode: 0o600 });
    await rename(temporary, path.join(localHistory, key));
  }
  if (!await writeR2Object(publishedKey, JSON.stringify(next), "application/json", remote?.ETag ?? null)) {
    await writeContent(next, "published");
  }
  return next;
}

export function publishDraft(draft: StudioContent, scope: PublishScope) {
  return serialize(() => commit(current => {
    const next = mergePublished(current, draft, scope);
    return { ...next, projects: next.projects.filter(project => project.published) };
  }, scope));
}

export async function restoreVersion(id: string) {
  if (!parseVersion(id)) return false;
  const key = id + ".json";
  const remote = await readR2Object(directory + key);
  const snapshot = remote?.Body ? await remote.Body.transformToString()
    : await readFile(path.join(localHistory, key), "utf8").catch(error => {
      if (error.code === "ENOENT") return undefined;
      throw error;
    });
  if (!snapshot) return false;
  const version: StudioContent = JSON.parse(snapshot);
  return serialize(() => commit(() => version, "restore"));
}
