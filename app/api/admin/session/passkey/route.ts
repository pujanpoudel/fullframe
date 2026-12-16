import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import {
  adminPasswordConfigured, clearFailures, limited, recordFailure, sameOrigin, startSession, tooManyAttempts,
} from "@/lib/cms/auth";
import { passkeyChallenge, verifyPasskey } from "@/lib/cms/verify";

/**
 * Passkey sign-in. A passkey needs the device and its biometric or PIN, so it counts as two factors on its own.
 * Send `{}` for a challenge, then `{ response }` with what the browser returned.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid origin." }, { status: 403 });
  if (!adminPasswordConfigured(request.headers.get("host"))) return Response.json({ error: "Sign-in is not configured." }, { status: 503 });
  if (await limited("passkey")) return tooManyAttempts();
  let body: { response?: AuthenticationResponseJSON };
  try { body = await request.json(); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }

  if (!body.response) {
    const options = await passkeyChallenge(request, "passkey-login");
    return options ? Response.json(options)
      : Response.json({ error: "No passkeys are set up yet. Sign in with your password." }, { status: 404 });
  }

  const result = await verifyPasskey(request, "passkey-login", body.response);
  if (result === "expired") return Response.json({ error: "The passkey request timed out. Try again." }, { status: 401 });
  if (!result) {
    await recordFailure("passkey");
    return Response.json({ error: "That passkey isn’t registered for this studio." }, { status: 401 });
  }
  await clearFailures("passkey");
  await startSession(request);
  return Response.json({ ok: true });
}
