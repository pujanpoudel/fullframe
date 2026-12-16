import { cookies } from "next/headers";
import QRCode from "qrcode";
import { generateRegistrationOptions, verifyRegistrationResponse, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { adminUsername, challengeCookie, isAdmin, isFresh, relyingParty, sameOrigin, seal, setShortCookie, unseal } from "@/lib/cms/auth";
import {
  issueRecoveryCodes, mfaEnabled, readSecurity, securitySummary, SecurityConflict, tidyAfterRemoval, updateSecurity,
} from "@/lib/cms/security";
import { matchTotp, newTotpSecret, totpUri } from "@/lib/cms/totp";

export const dynamic = "force-dynamic";
const fail = (error: string, status = 400) => Response.json({ error }, { status });

export async function GET() {
  if (!await isAdmin()) return fail("Sign in again.", 401);
  return Response.json({ ...securitySummary(await readSecurity()), fresh: await isFresh() });
}

type Action =
  | { action: "passkey-options" }
  | { action: "passkey-add"; name?: string; response: RegistrationResponseJSON }
  | { action: "passkey-rename"; id: string; name: string }
  | { action: "passkey-remove"; id: string }
  | { action: "totp-start" }
  | { action: "totp-enable"; code: string }
  | { action: "totp-disable" }
  | { action: "recovery-codes" };

export async function POST(request: Request) {
  if (!sameOrigin(request)) return fail("Invalid origin.", 403);
  if (!await isAdmin()) return fail("Sign in again.", 401);
  let body: Action;
  try { body = await request.json(); } catch { return fail("Invalid request."); }
  // Renaming is harmless; anything that changes how you sign in needs a recent check.
  if (body.action !== "passkey-rename" && !await isFresh()) {
    return Response.json({ error: "Confirm it’s you to change security settings.", confirm: true }, { status: 403 });
  }
  try {
    return await handle(request, body);
  } catch (error) {
    if (error instanceof SecurityConflict) return fail("Security settings changed in another tab. Reload and try again.", 409);
    throw error;
  }
}

async function handle(request: Request, body: Action) {
  const { origin, rpID } = relyingParty(request);
  const name = (value: unknown) => typeof value === "string" ? value.trim().slice(0, 60) : "";

  switch (body.action) {
    case "passkey-options": {
      const security = await updateSecurity(security => security);
      const options = await generateRegistrationOptions({
        rpName: "Fullframe Studio", rpID, userName: adminUsername(), userDisplayName: "Studio admin",
        userID: new TextEncoder().encode(security.userId), attestationType: "none", timeout: 120000,
        excludeCredentials: security.passkeys.map(({ id, transports }) => ({ id, transports: transports as never })),
        authenticatorSelection: { residentKey: "required", userVerification: "required" },
      });
      await setShortCookie(request, challengeCookie, seal("passkey-add", { challenge: options.challenge }, 180), 180);
      return Response.json(options);
    }

    case "passkey-add": {
      const jar = await cookies();
      const pending = unseal<{ challenge: string }>("passkey-add", jar.get(challengeCookie)?.value);
      jar.delete({ name: challengeCookie, path: "/api/admin" });
      if (!pending || !body.response) return fail("The passkey request timed out. Try again.");
      let verification;
      try {
        verification = await verifyRegistrationResponse({
          response: body.response, expectedChallenge: pending.challenge, expectedOrigin: origin, expectedRPID: rpID,
          requireUserVerification: true,
        });
      } catch { return fail("Your device’s response couldn’t be verified. Try again."); }
      if (!verification.verified) return fail("Your device’s response couldn’t be verified. Try again.");
      const { credential } = verification.registrationInfo;
      const result = await updateSecurity(security => {
        const firstFactor = !mfaEnabled(security);
        security.passkeys.push({
          id: credential.id, publicKey: Buffer.from(credential.publicKey).toString("base64url"), counter: credential.counter,
          transports: credential.transports, name: name(body.name) || `Passkey ${security.passkeys.length + 1}`,
          createdAt: new Date().toISOString(),
        });
        return { recoveryCodes: firstFactor ? issueRecoveryCodes(security) : undefined, summary: securitySummary(security) };
      });
      return Response.json(result);
    }

    case "passkey-rename": {
      const summary = await updateSecurity(security => {
        const passkey = security.passkeys.find(item => item.id === body.id);
        if (passkey && name(body.name)) passkey.name = name(body.name);
        return securitySummary(security);
      });
      return Response.json({ summary });
    }

    case "passkey-remove": {
      const summary = await updateSecurity(security => {
        security.passkeys = security.passkeys.filter(item => item.id !== body.id);
        tidyAfterRemoval(security);
        return securitySummary(security);
      });
      return Response.json({ summary });
    }

    case "totp-start": {
      const secret = newTotpSecret();
      await updateSecurity(security => { security.pendingTotp = { secret, expires: Date.now() + 600000 }; });
      const uri = totpUri(secret, adminUsername());
      const qr = await QRCode.toString(uri, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
      return Response.json({ secret, uri, qr });
    }

    case "totp-enable": {
      const result = await updateSecurity(security => {
        const pending = security.pendingTotp;
        if (!pending || pending.expires < Date.now()) return { error: "Setup timed out. Start again." };
        const step = matchTotp(pending.secret, String(body.code ?? ""));
        if (!step) return { error: "That code didn’t match. Check the time on your phone and try again." };
        const firstFactor = !mfaEnabled(security);
        security.totp = { secret: pending.secret, lastStep: step, enabledAt: new Date().toISOString() };
        delete security.pendingTotp;
        return { recoveryCodes: firstFactor ? issueRecoveryCodes(security) : undefined, summary: securitySummary(security) };
      });
      return "error" in result ? fail(result.error!) : Response.json(result);
    }

    case "totp-disable": {
      const summary = await updateSecurity(security => {
        delete security.totp;
        delete security.pendingTotp;
        tidyAfterRemoval(security);
        return securitySummary(security);
      });
      return Response.json({ summary });
    }

    case "recovery-codes": {
      const result = await updateSecurity(security => mfaEnabled(security)
        ? { recoveryCodes: issueRecoveryCodes(security), summary: securitySummary(security) }
        : null);
      return result ? Response.json(result) : fail("Add a passkey or authenticator app first.");
    }

    default:
      return fail("Unknown action.");
  }
}
