import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import {
  clearFailures, isAdmin, limited, markFresh, matchesAdminCredentials, adminUsername, recordFailure, sameOrigin, tooManyAttempts,
} from "@/lib/cms/auth";
import { mfaEnabled, readSecurity, SecurityConflict } from "@/lib/cms/security";
import { acceptCode, passkeyChallenge, verifyPasskey } from "@/lib/cms/verify";

/**
 * Re-check before changing security settings. With two-step sign-in on: a passkey, an authenticator code
 * or a recovery code. With it off: the password. Grants 10 minutes for security changes.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid origin." }, { status: 403 });
  if (!await isAdmin()) return Response.json({ error: "Sign in again." }, { status: 401 });
  if (await limited("confirm", 5)) return tooManyAttempts();
  let body: { passkey?: boolean; response?: AuthenticationResponseJSON; code?: string; password?: string };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }

  const enabled = mfaEnabled(await readSecurity());
  if (body.passkey) {
    const options = await passkeyChallenge(request, "passkey-confirm");
    return options ? Response.json(options) : Response.json({ error: "No passkeys are set up." }, { status: 404 });
  }

  let ok: boolean | "expired" = false;
  try {
    if (body.response) ok = await verifyPasskey(request, "passkey-confirm", body.response);
    else if (enabled && typeof body.code === "string" && body.code.length <= 40) ok = Boolean(await acceptCode(body.code));
    else if (!enabled) ok = matchesAdminCredentials(adminUsername(), body.password);
  } catch (error) {
    if (error instanceof SecurityConflict) return Response.json({ error: "Try again." }, { status: 409 });
    throw error;
  }
  if (ok === "expired") return Response.json({ error: "The passkey request timed out. Try again." }, { status: 401 });
  if (!ok) {
    await recordFailure("confirm");
    return Response.json({ error: enabled ? "That didn’t work. Check your code and try again." : "Incorrect password." }, { status: 401 });
  }
  await clearFailures("confirm");
  await markFresh(request);
  return Response.json({ ok: true });
}
