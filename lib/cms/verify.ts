import { cookies } from "next/headers";
import { generateAuthenticationOptions, verifyAuthenticationResponse, type AuthenticationResponseJSON } from "@simplewebauthn/server";
import { challengeCookie, equal, relyingParty, seal, setShortCookie, unseal } from "./auth";
import { readSecurity, updateSecurity } from "./security";
import { hashRecoveryCode, matchTotp } from "./totp";

/** Shared by sign-in and the security re-check: one place decides what counts as a valid second factor. */

export async function passkeyChallenge(request: Request, purpose: string) {
  const security = await readSecurity();
  if (!security.passkeys.length) return null;
  const options = await generateAuthenticationOptions({
    rpID: relyingParty(request).rpID, userVerification: "required", timeout: 120000,
    allowCredentials: purpose === "passkey-login" ? [] : security.passkeys.map(({ id, transports }) => ({ id, transports: transports as never })),
  });
  await setShortCookie(request, challengeCookie, seal(purpose, { challenge: options.challenge }, 180), 180);
  return options;
}

export async function verifyPasskey(request: Request, purpose: string, response: AuthenticationResponseJSON) {
  const jar = await cookies();
  const pending = unseal<{ challenge: string }>(purpose, jar.get(challengeCookie)?.value);
  jar.delete({ name: challengeCookie, path: "/api/admin" });
  if (!pending) return "expired" as const;
  const stored = (await readSecurity()).passkeys.find(passkey => passkey.id === response?.id);
  if (!stored) return false;
  const { origin, rpID } = relyingParty(request);
  try {
    const verification = await verifyAuthenticationResponse({
      response, expectedChallenge: pending.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: true,
      credential: {
        id: stored.id, publicKey: new Uint8Array(Buffer.from(stored.publicKey, "base64url")), counter: stored.counter,
        transports: stored.transports as never,
      },
    });
    if (!verification.verified) return false;
    await updateSecurity(security => {
      const passkey = security.passkeys.find(item => item.id === stored.id);
      if (!passkey) return;
      passkey.counter = verification.authenticationInfo.newCounter;
      passkey.lastUsedAt = new Date().toISOString();
    });
    return true;
  } catch { return false; }
}

/** Accepts an authenticator code (once per time window) or uses up a recovery code. */
export function acceptCode(code: string) {
  return updateSecurity(security => {
    const step = security.totp && matchTotp(security.totp.secret, code, security.totp.lastStep);
    if (security.totp && step) { security.totp.lastStep = step; return "totp" as const; }
    const hash = hashRecoveryCode(code);
    const index = security.recoveryCodes.findIndex(stored => equal(stored, hash));
    if (index === -1) return null;
    security.recoveryCodes.splice(index, 1);
    return "recovery" as const;
  });
}
