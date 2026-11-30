import { isAdmin, sameOrigin } from "@/lib/cms/auth";
import { readContent, writeContent } from "@/lib/cms/store";
import { catalogError, validateContent, type StudioContent } from "@/lib/cms/model";
import { publishDraft } from "@/lib/cms/publishing";
import { isPublishScope } from "@/lib/cms/sections";
import { r2Status } from "@/lib/cms/r2";
import { invalidatePublishedContent } from "@/lib/cms/published-content";

export async function GET() {
  if (!await isAdmin()) return Response.json({ error: "Sign in required." }, { status: 401 });
  return Response.json(await readContent("draft"), { headers: { "Cache-Control": "no-store" } });
}

export async function PUT(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return Response.json({ error: "Sign in required." }, { status: 401 });

  let content: unknown;
  let publish: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 1000000) return Response.json({ error: "Content is too large." }, { status: 413 });
    ({ content, publish } = JSON.parse(raw));
  } catch {
    return Response.json({ error: "Invalid content." }, { status: 400 });
  }

  const scope = publish === true ? "all" : publish;
  if (scope && !isPublishScope(scope)) return Response.json({ error: "Choose a section to publish." }, { status: 400 });
  if (!validateContent(content)) {
    const details = content && typeof content === "object" && catalogError(content as StudioContent);
    return Response.json({ error: details || "Check project URL names and media paths. Each URL name must be unique." }, { status: 400 });
  }

  try {
    await writeContent(content, "draft");
    if (isPublishScope(scope)) {
      await publishDraft(content, scope);
      invalidatePublishedContent();
    }
    return Response.json({ ok: true });
  } catch (error) {
    if ([409, 412].includes(r2Status(error) ?? 0)) {
      return Response.json({ error: "Someone just published an update. Your draft was saved. Try publishing again." }, { status: 409 });
    }
    return Response.json({ error: "Unable to save changes. Check studio storage and try again." }, { status: 500 });
  }
}
