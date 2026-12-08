import { isAdmin, sameOrigin } from "@/lib/cms/auth";
import { draftMode } from "next/headers";
import { isPublishScope, previewPaths } from "@/lib/cms/sections";

export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return new Response("Sign in required.", { status: 401 });
  const form = await request.formData();
  const mode = form.get("mode");
  if (mode === "exit" || mode === "editor") {
    (await draftMode()).disable();
    return new Response(null, { status: 303, headers: { Location: mode === "editor" ? "/admin" : "/" } });
  }
  (await draftMode()).enable();
  const scope = form.get("scope");
  return new Response(null, { status: 303, headers: { Location: isPublishScope(scope) ? previewPaths[scope] : "/", "X-Robots-Tag": "noindex, nofollow" } });
}
