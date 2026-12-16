import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { r2Status, readR2Object, writeR2Object } from "./r2";
import { dataDirectory } from "./store";
import { hashRecoveryCode, newRecoveryCodes } from "./totp";

export type StoredPasskey = {
  id: string; publicKey: string; counter: number; transports?: string[];
  name: string; createdAt: string; lastUsedAt?: string;
};
export type AdminSecurity = {
  userId: string;
  passkeys: StoredPasskey[];
  totp?: { secret: string; lastStep: number; enabledAt: string };
  pendingTotp?: { secret: string; expires: number };
  recoveryCodes: string[];
};

// Kept outside content/ and media/, so it is never published or served.
const key = "auth/security.json";
const localFile = () => path.join(dataDirectory, "security.json");
const blank = (): AdminSecurity => ({ userId: randomUUID(), passkeys: [], recoveryCodes: [] });

async function load(): Promise<{ data: AdminSecurity; etag: string | null | undefined }> {
  const remote = await readR2Object(key);
  if (remote?.Body) return { data: JSON.parse(await remote.Body.transformToString()), etag: remote.ETag };
  try { return { data: JSON.parse(await readFile(localFile(), "utf8")), etag: undefined }; }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    // null tells R2 to write only if nobody created the file in the meantime.
    return { data: blank(), etag: null };
  }
}

export const readSecurity = async () => (await load()).data;
export const mfaEnabled = (security: AdminSecurity) => Boolean(security.totp) || security.passkeys.length > 0;

export class SecurityConflict extends Error {}
let queue: Promise<unknown> = Promise.resolve();

/** Applies `change` to the latest stored settings and saves them. Returns whatever `change` returns. */
export function updateSecurity<T>(change: (security: AdminSecurity) => T): Promise<T> {
  const result = queue.then(async () => {
    const { data, etag } = await load();
    const value = change(data);
    const body = JSON.stringify(data);
    try {
      if (await writeR2Object(key, body, "application/json", etag)) return value;
    } catch (error) {
      if (r2Status(error) === 412) throw new SecurityConflict();
      throw error;
    }
    await mkdir(dataDirectory, { recursive: true });
    const temporary = path.join(dataDirectory, `security-${randomUUID()}.tmp`);
    await writeFile(temporary, JSON.stringify(data, null, 2), { mode: 0o600 });
    await rename(temporary, localFile());
    return value;
  });
  queue = result.catch(() => {});
  return result;
}

/** Issues fresh recovery codes, replacing any old ones. Only hashes are stored. */
export function issueRecoveryCodes(security: AdminSecurity) {
  const codes = newRecoveryCodes();
  security.recoveryCodes = codes.map(hashRecoveryCode);
  return codes;
}

/** Turning MFA off entirely also retires the recovery codes. */
export function tidyAfterRemoval(security: AdminSecurity) {
  if (!mfaEnabled(security)) security.recoveryCodes = [];
}

export function securitySummary(security: AdminSecurity) {
  return {
    enabled: mfaEnabled(security),
    totp: Boolean(security.totp),
    recoveryCodesLeft: security.recoveryCodes.length,
    passkeys: security.passkeys.map(({ id, name, createdAt, lastUsedAt }) => ({ id, name, createdAt, lastUsedAt })),
  };
}
export type SecuritySummary = ReturnType<typeof securitySummary>;
