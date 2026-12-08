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
