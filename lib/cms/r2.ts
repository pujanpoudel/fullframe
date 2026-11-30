import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { Upload } from "@aws-sdk/lib-storage";
import type { Readable } from "node:stream";
import {
  CopyObjectCommand, DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client,
} from "@aws-sdk/client-s3";

let connection: { client: S3Client; bucket: string; prefix: string } | undefined;

function r2() {
  if (process.env.CMS_STORAGE === "local") return undefined;
  if (connection) return connection;

  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME } = process.env;
  const values = [R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME];
  if (!values.some(Boolean) && process.env.CMS_STORAGE !== "r2") return undefined;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET_NAME) {
    throw new Error("Incomplete CMS R2 configuration.");
  }

  const prefix = process.env.CMS_R2_PREFIX || "fullframe-studio";
  if (!/^[a-z0-9_-]+(?:\/[a-z0-9_-]+)*$/.test(prefix)) {
    throw new Error("Invalid CMS R2 prefix.");
  }

  connection = {
    bucket: R2_BUCKET_NAME,
    prefix,
    client: new S3Client({
      region: "auto",
      requestChecksumCalculation: "WHEN_REQUIRED",
      endpoint: `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY },
    }),
  };
  return connection;
}

export function r2Status(error: unknown) {
  return (error as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
}

export async function readR2Object(key: string, range?: string) {
  const storage = r2();
  if (!storage) return undefined;
  try {
    return await storage.client.send(new GetObjectCommand({
      Bucket: storage.bucket,
      Key: `${storage.prefix}/${key}`,
      Range: range,
    }));
  } catch (error) {
    if (r2Status(error) === 404) return undefined;
    throw error;
  }
}

export async function writeR2Object(key: string, body: Uint8Array | string, contentType: string, previousETag?: string | null) {
  const storage = r2();
  if (!storage) return false;
  await storage.client.send(new PutObjectCommand({
    Bucket: storage.bucket,
    Key: `${storage.prefix}/${key}`,
    Body: body,
    ContentType: contentType,
    IfMatch: previousETag ?? undefined,
    IfNoneMatch: previousETag === null ? "*" : undefined,
  }));
  return true;
}

export async function streamR2Video(key: string, body: Readable) {
  const storage = r2();
  if (!storage) return false;
  await new Upload({
    client: storage.client,
    params: {
      Bucket: storage.bucket,
      Key: `${storage.prefix}/${key}`,
      Body: body,
      ContentType: "video/mp4",
    },
    partSize: 8 * 1024 * 1024,
    queueSize: 2,
  }).done();
  return true;
}

export const listR2Media = () => listR2Keys("media/");

export async function listR2Keys(directory: string) {
  const storage = r2();
  if (!storage) return [];
  const prefix = `${storage.prefix}/${directory}`;
  const keys: string[] = [];
  let continuationToken: string | undefined;
  do {
    const page = await storage.client.send(new ListObjectsV2Command({
      Bucket: storage.bucket, Prefix: prefix, ContinuationToken: continuationToken,
    }));
    for (const object of page.Contents ?? []) {
      if (object.Key?.startsWith(prefix)) keys.push(object.Key.slice(prefix.length));
    }
    continuationToken = page.NextContinuationToken;
  } while (continuationToken);
  return keys;
}

export function hasR2Storage() {
  return Boolean(r2());
}

export async function presignVideoUpload(key: string, bytes: number, expiresIn: number) {
  const storage = r2();
  if (!storage) return undefined;
  return getSignedUrl(storage.client, new PutObjectCommand({
    Bucket: storage.bucket,
    Key: `${storage.prefix}/${key}`,
    ContentType: "video/mp4",
    ContentLength: bytes,
    IfNoneMatch: "*",
  }), {
    expiresIn,
    signableHeaders: new Set(["content-type", "content-length", "if-none-match"]),
  });
}

export async function storedVideoSize(key: string) {
  const storage = r2();
  if (!storage) return undefined;
  try {
    const object = await storage.client.send(new HeadObjectCommand({
      Bucket: storage.bucket, Key: `${storage.prefix}/${key}`,
    }));
    return object.ContentLength;
  } catch (error) {
    if (r2Status(error) === 404) return undefined;
    throw error;
  }
}

export async function finishVideoUpload(source: string, target: string, etag: string) {
  const storage = r2();
  if (!storage) throw new Error("R2 storage is unavailable.");
  const key = `${storage.prefix}/${source}`;
  const copySource = `${storage.bucket}/${key}`.split("/").map(encodeURIComponent).join("/");
  await storage.client.send(new CopyObjectCommand({
    Bucket: storage.bucket,
    Key: `${storage.prefix}/${target}`,
    CopySource: copySource,
    CopySourceIfMatch: etag,
  }));
  await storage.client.send(new DeleteObjectCommand({ Bucket: storage.bucket, Key: key }))
    .catch(() => console.error("Could not remove temporary video from R2."));
}
