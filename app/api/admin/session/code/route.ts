import { cookies } from "next/headers";
import {
  adminPasswordConfigured, clearFailures, limited, mfaCookie, recordFailure, sameOrigin, startSession, tooManyAttempts, unseal,
} from "@/lib/cms/auth";
import { SecurityConflict } from "@/lib/cms/security";
import { acceptCode } from "@/lib/cms/verify";

/** Second sign-in step after the password: an authenticator-app code or a one-time recovery code. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid origin." }, { status: 403 });
  if (!adminPasswordConfigured(request.headers.get("host"))) return Response.json({ error: "Sign-in is not configured." }, { status: 503 });
  if (!unseal("mfa", (await cookies()).get(mfaCookie)?.value)) {
    return Response.json({ error: "Your sign-in timed out. Enter your password again." }, { status: 401 });
  }
  if (await limited("code", 5)) return tooManyAttempts();
  let code: unknown;
  try { ({ code } = await request.json()); } catch { return Response.json({ error: "Invalid request." }, { status: 400 }); }
  if (typeof code !== "string" || code.length > 40) return Response.json({ error: "Invalid request." }, { status: 400 });

  let accepted: "totp" | "recovery" | null;
  try {
    accepted = await acceptCode(code);
  } catch (error) {
    if (error instanceof SecurityConflict) return Response.json({ error: "Try that code again." }, { status: 409 });
    throw error;
  }
  if (!accepted) {
    await recordFailure("code");
    return Response.json({ error: "That code didn’t work. Check it and try again." }, { status: 401 });
  }
  await clearFailures("code");
  await startSession(request);
  return Response.json({ ok: true, usedRecoveryCode: accepted === "recovery" });
}
