import { createHash, createHmac, randomBytes } from "node:crypto";
import { equal } from "./auth";

// RFC 6238 time-based one-time codes, compatible with Google Authenticator, 1Password, Authy and similar apps.
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const period = 30;

function toBase32(bytes: Uint8Array) {
  let bits = 0, value = 0, output = "";
  for (const byte of bytes) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) { output += alphabet[(value >>> (bits - 5)) & 31]; bits -= 5; }
  }
  return bits > 0 ? output + alphabet[(value << (5 - bits)) & 31] : output;
}

function fromBase32(text: string) {
  let bits = 0, value = 0;
  const bytes: number[] = [];
  for (const char of text.replace(/=+$/, "").toUpperCase()) {
    const index = alphabet.indexOf(char);
    if (index === -1) throw new Error("Invalid base32 secret.");
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) { bytes.push((value >>> (bits - 8)) & 255); bits -= 8; }
  }
  return Buffer.from(bytes);
}

export const newTotpSecret = () => toBase32(randomBytes(20));

function codeAt(secret: string, step: number) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", fromBase32(secret)).update(counter).digest();
  const offset = digest[digest.length - 1] & 15;
  return String(digest.readUInt32BE(offset) & 0x7fffffff).padStart(10, "0").slice(-6);
}

/** Returns the matched time step, or null. Steps at or before `lastStep` are refused so a code works once. */
export function matchTotp(secret: string, input: string, lastStep = -1) {
  const code = input.replace(/\s/g, "");
  if (!/^\d{6}$/.test(code)) return null;
  const current = Math.floor(Date.now() / 1000 / period);
  for (const step of [current - 1, current, current + 1]) {
    if (step > lastStep && equal(codeAt(secret, step), code)) return step;
  }
  return null;
}

export function totpUri(secret: string, account: string) {
  const issuer = "Fullframe Studio";
  const label = encodeURIComponent(`${issuer}:${account}`);
  return `otpauth://totp/${label}?${new URLSearchParams({ secret, issuer, algorithm: "SHA1", digits: "6", period: String(period) })}`;
}

export const hashRecoveryCode = (code: string) =>
  createHash("sha256").update(code.replace(/[\s-]/g, "").toLowerCase()).digest("hex");

export function newRecoveryCodes(count = 10) {
  return Array.from({ length: count }, () => {
    const raw = toBase32(randomBytes(7)).slice(0, 10).toLowerCase();
    return `${raw.slice(0, 5)}-${raw.slice(5)}`;
  });
}
