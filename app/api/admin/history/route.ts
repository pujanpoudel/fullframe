import { isAdmin, sameOrigin } from "@/lib/cms/auth";
import { listVersions, restoreVersion } from "@/lib/cms/publishing";
import { invalidatePublishedContent } from "@/lib/cms/published-content";

export async function GET() {
  if (!await isAdmin()) return Response.json({ error: "Sign in required." }, { status: 401 });
  try {
    return Response.json(await listVersions(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Could not load version history." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return Response.json({ error: "Sign in required." }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.id !== "string") return Response.json({ error: "Choose a saved version." }, { status: 400 });
  try {
    const published = await restoreVersion(body.id);
    if (!published) return Response.json({ error: "This version was not found." }, { status: 404 });
    invalidatePublishedContent();
    return Response.json({ ok: true, published });
  } catch {
    return Response.json({ error: "Could not restore this version. Try again." }, { status: 500 });
  }
}
