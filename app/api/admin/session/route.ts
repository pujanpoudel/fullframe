import { cookies, draftMode } from "next/headers";
import { adminPasswordConfigured, cookieName, createSession, matchesAdminCredentials, sameOrigin } from "@/lib/cms/auth";
const attempts = new Map<string, { count: number; until: number }>();
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({error:"Invalid origin."},{status:403});
  if (!adminPasswordConfigured(request.headers.get("host"))) return Response.json({error:"Set ADMIN_PASSWORD to at least 16 characters on the server."},{status:503});
  // One administrator: a global attempt budget avoids trusting spoofable proxy headers.
  const key = "admin";
  const limit = attempts.get(key);
  if (limit && limit.until > Date.now() && limit.count >= 10) return Response.json({error:"Too many attempts. Try again in 15 minutes."},{status:429});
  let username: unknown;
  let password: unknown;
  try { ({username, password} = await request.json()); } catch { return Response.json({error:"Invalid request."},{status:400}); }
  if (!matchesAdminCredentials(username, password)) {
    attempts.set(key, {count: limit && limit.until > Date.now() ? limit.count + 1 : 1, until: limit && limit.until > Date.now() ? limit.until : Date.now()+900000});
    return Response.json({error:"Incorrect username or password."},{status:401});
  }
  attempts.delete(key);
  (await cookies()).set(cookieName,createSession(),{httpOnly:true,sameSite:"strict",secure:new URL(request.url).protocol === "https:",path:"/",maxAge:28800});
  return Response.json({ok:true});
}
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return Response.json({error:"Invalid origin."},{status:403});
  (await cookies()).delete(cookieName); (await draftMode()).disable(); return Response.json({ok:true});
}
