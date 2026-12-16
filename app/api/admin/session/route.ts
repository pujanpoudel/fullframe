import { cookies, draftMode } from "next/headers";
import {
  adminPasswordConfigured, clearFailures, cookieName, limited, matchesAdminCredentials, mfaCookie,
  recordFailure, sameOrigin, seal, setShortCookie, startSession, tooManyAttempts,
} from "@/lib/cms/auth";
import { mfaEnabled, readSecurity } from "@/lib/cms/security";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({error:"Invalid origin."},{status:403});
  if (!adminPasswordConfigured(request.headers.get("host"))) return Response.json({error:"Set ADMIN_PASSWORD to at least 16 characters on the server."},{status:503});
  if (await limited("password")) return tooManyAttempts();
  let username: unknown;
  let password: unknown;
  try { ({username, password} = await request.json()); } catch { return Response.json({error:"Invalid request."},{status:400}); }
  if (!matchesAdminCredentials(username, password)) {
    await recordFailure("password");
    return Response.json({error:"Incorrect username or password."},{status:401});
  }
  await clearFailures("password");
  const security = await readSecurity();
  if (mfaEnabled(security)) {
    // The password alone is not enough: hold a 5-minute pass for the second step.
    await setShortCookie(request, mfaCookie, seal("mfa", {}, 300), 300);
    return Response.json({ mfa: true, totp: Boolean(security.totp) });
  }
  await startSession(request);
  return Response.json({ok:true});
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return Response.json({error:"Invalid origin."},{status:403});
  (await cookies()).delete(cookieName); (await draftMode()).disable(); return Response.json({ok:true});
}
