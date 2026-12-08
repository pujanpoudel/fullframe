import { isAdmin, sameOrigin } from "@/lib/cms/auth";
import { DraftConflict, readContent, readWorkspace, saveDraft } from "@/lib/cms/store";
import { catalogError, validateContent, type StudioContent } from "@/lib/cms/model";
import { publishDraft } from "@/lib/cms/publishing";
import { isPublishScope } from "@/lib/cms/sections";
import { r2Status } from "@/lib/cms/r2";
import { invalidatePublishedContent } from "@/lib/cms/published-content";

export async function GET(request: Request) {
  if (!await isAdmin()) return Response.json({ error: "Sign in required." }, { status: 401 });
  const data = new URL(request.url).searchParams.has("workspace") ? await readWorkspace() : await readContent("draft");
  return Response.json(data, { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return Response.json({ error: "Sign in required." }, { status: 401 });

  let content: unknown;
  let publish: unknown;
  let revision: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 1000000) return Response.json({ error: "Content is too large." }, { status: 413 });
    ({ content, publish, revision } = JSON.parse(raw));
  } catch {
    return Response.json({ error: "Invalid content." }, { status: 400 });
  }

  const scope = publish === true ? "all" : publish;
  if (revision !== undefined && (typeof revision !== "string" || !/^[a-f0-9]{64}$/.test(revision))) {
    return Response.json({ error: "Invalid draft revision." }, { status: 400 });
  }
  if (scope && !isPublishScope(scope)) return Response.json({ error: "Choose a section to publish." }, { status: 400 });
  if (!validateContent(content)) {
    const details = content && typeof content === "object" && catalogError(content as StudioContent);
    return Response.json({ error: details || "Check project URL names and media paths. Each URL name must be unique." }, { status: 400 });
  }

  let savedRevision: string | undefined;
  try {
    savedRevision = await saveDraft(content, revision);
    let published: StudioContent | undefined;
    if (isPublishScope(scope)) {
      published = await publishDraft(content, scope);
      invalidatePublishedContent();
    }
    return Response.json({ ok: true, revision: savedRevision, published });
  } catch (error) {
    const conflict = error instanceof DraftConflict || [409, 412].includes(r2Status(error) ?? 0);
    if (savedRevision) {
      return Response.json({ revision: savedRevision, error: conflict
        ? "Draft saved. The live site changed during publishing. Try publishing again."
        : "Draft saved, but publishing failed. Check studio storage and try again." }, { status: conflict ? 409 : 500 });
    }
    if (conflict) {
      return Response.json({ error: "A newer draft was saved in another tab or session. Your edits are still here. Copy any changes you want to keep before reloading." }, { status: 409 });
    }
    return Response.json({ error: "Unable to save changes. Check studio storage and try again." }, { status: 500 });
  }
}
