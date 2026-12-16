import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
const cookieName = "fullframe_admin";
export { cookieName };
function secret() { return process.env.ADMIN_PASSWORD || ""; }
function username() { return process.env.ADMIN_USERNAME || "pujan"; }
function sign(value: string) { return createHmac("sha256", secret()).update(`${username()}:${value}`).digest("hex"); }
export function equal(a: string, b: string) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x,y); }
export function adminPasswordConfigured(host: string | null) {
  return secret().length >= 16 || (
    process.env.NODE_ENV === "development" && Boolean(secret()) &&
    /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host ?? "")
  );
}
export function matchesAdminCredentials(name: unknown, password: unknown) {
  return typeof name === "string" && typeof password === "string" &&
    equal(name, username()) && equal(password, secret());
}
export function createSession() { const expires = String(Date.now() + 8 * 60 * 60 * 1000); return `${expires}.${sign(expires)}`; }
export async function isAdmin() {
  if (!adminPasswordConfigured((await headers()).get("host"))) return false;
  const token = (await cookies()).get(cookieName)?.value || "";
  const [expires, signature] = token.split(".");
  return !!signature && Number(expires) > Date.now() && equal(signature, sign(expires));
}
export function sameOrigin(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  return request.headers.get("origin") === `${url.protocol}//${host}`;
}

export const adminUsername = username;

/** A tamper-proof, expiring value for short-lived cookies (sign-in steps, passkey challenges). */
export function seal(purpose: string, data: Record<string, unknown>, seconds: number) {
  const body = Buffer.from(JSON.stringify({ ...data, purpose, expires: Date.now() + seconds * 1000 })).toString("base64url");
  return `${body}.${sign(`${purpose}:${body}`)}`;
}
export function unseal<T extends Record<string, unknown>>(purpose: string, token: string | undefined): T | null {
  const [body, signature] = (token ?? "").split(".");
  if (!body || !signature || !equal(signature, sign(`${purpose}:${body}`))) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
    return data.purpose === purpose && data.expires > Date.now() ? data : null;
  } catch { return null; }
}

const secure = (request: Request) => new URL(request.url).protocol === "https:";
export async function setShortCookie(request: Request, name: string, value: string, seconds: number) {
  (await cookies()).set(name, value, { httpOnly: true, sameSite: "strict", secure: secure(request), path: "/api/admin", maxAge: seconds });
}
export async function startSession(request: Request) {
  const jar = await cookies();
  jar.set(cookieName, createSession(), { httpOnly: true, sameSite: "strict", secure: secure(request), path: "/", maxAge: 28800 });
  jar.delete({ name: mfaCookie, path: "/api/admin" });
  await markFresh(request);
}
export const mfaCookie = "fullframe_mfa";
export const challengeCookie = "fullframe_webauthn";

/** The WebAuthn relying party: passkeys are tied to this domain. Set ADMIN_RP_ID to share them across subdomains. */
export function relyingParty(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  return { origin: `${url.protocol}//${host}`, rpID: process.env.ADMIN_RP_ID || new URL(`${url.protocol}//${host}`).hostname };
}

// One administrator: global attempt budgets avoid trusting spoofable proxy headers.
// Counted in Upstash Redis when configured, so every Vercel instance shares the same budget.
const windowSeconds = 900;
const memory = new Map<string, { count: number; until: number }>();
const attemptKey = (name: string) => `fullframe:admin-attempts:${process.env.VERCEL_ENV || "local"}:${name}`;
async function redis(command: unknown[]) {
  const url = process.env.UPSTASH_REDIS_REST_URL, token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return undefined;
  try {
    const response = await fetch(url, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(command), cache: "no-store", signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return undefined;
    return { result: (await response.json()).result as unknown };
  } catch { return undefined; } // Redis unreachable: fall back to this instance's memory rather than lock you out.
}
export async function limited(name: string, max = 10) {
  const shared = await redis(["GET", attemptKey(name)]);
  if (shared) return Number(shared.result ?? 0) >= max;
  const limit = memory.get(name);
  return !!limit && limit.until > Date.now() && limit.count >= max;
}
export async function recordFailure(name: string) {
  const script = "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n";
  if (await redis(["EVAL", script, 1, attemptKey(name), windowSeconds])) return;
  const limit = memory.get(name);
  const active = limit && limit.until > Date.now();
  memory.set(name, { count: active ? limit.count + 1 : 1, until: active ? limit.until : Date.now() + windowSeconds * 1000 });
}
export async function clearFailures(name: string) {
  await redis(["DEL", attemptKey(name)]);
  memory.delete(name);
}
export const tooManyAttempts = () => Response.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });

// Security changes need a check from the last 10 minutes, so a stolen login can't swap in its own passkey.
export const freshCookie = "fullframe_fresh";
const freshSeconds = 600;
export async function markFresh(request: Request) {
  await setShortCookie(request, freshCookie, seal("fresh", {}, freshSeconds), freshSeconds);
}
export async function isFresh() {
  return Boolean(unseal("fresh", (await cookies()).get(freshCookie)?.value));
}
