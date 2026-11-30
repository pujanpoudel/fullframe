import { createWriteStream } from "node:fs";
import { mkdir, readdir, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import { MAX_VIDEO_BYTES } from "./upload-limits";
import { listR2Media, streamR2Video, writeR2Object } from "./r2";
import { dataDirectory } from "./store";

export const mediaName = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}\.(jpg|png|webp|mp4)$/;
const mediaTypes: Record<string, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4",
};

export function mediaType(name: string) {
  return mediaTypes[name.split(".").at(-1) ?? ""] ?? "application/octet-stream";
}

export function mediaExtension(bytes: Buffer) {
  if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) return "jpg";
  if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (bytes.toString("ascii", 4, 8) === "ftyp") return "mp4";
  return undefined;
}

export function isMp4Header(bytes: Buffer) {
  return bytes.length >= 12 && mediaExtension(bytes) === "mp4" && bytes.toString("ascii", 8, 12) !== "qt  ";
}

export function mediaPath(file: string) {
  return path.join(dataDirectory, "media", file);
}

export async function saveMedia(name: string, bytes: Buffer) {
  if (await writeR2Object(`media/${name}`, bytes, mediaType(name))) return;
  await mkdir(path.dirname(mediaPath(name)), { recursive: true });
  await writeFile(mediaPath(name), bytes);
}

export async function listMedia() {
  const local = readdir(path.join(dataDirectory, "media")).catch(error => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const [localFiles, storedFiles] = await Promise.all([local, listR2Media()]);
  return [...new Set([...localFiles, ...storedFiles])]
    .filter(file => mediaName.test(file))
    .map(file => `/media/${file}`);
}


export class VideoUploadError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function* verifyVideo(body: ReadableStream<Uint8Array>, expectedSize?: number) {
  const input = Readable.fromWeb(body as NodeReadableStream<Uint8Array>);
  let received = 0;
  let header: Buffer | undefined = Buffer.alloc(0);
  for await (const chunk of input as AsyncIterable<Buffer>) {
    received += chunk.length;
    if (received > MAX_VIDEO_BYTES) throw new VideoUploadError("MP4 videos must be 500 MB or smaller.", 413);
    if (header) {
      header = Buffer.concat([header, chunk]);
      if (header.length < 12) continue;
      if (!isMp4Header(header)) {
        throw new VideoUploadError("Choose an MP4 video. Export MOV files to MP4 first.", 415);
      }
      yield header;
      header = undefined;
    } else {
      yield chunk;
    }
  }
  if (header) throw new VideoUploadError("The MP4 is empty or incomplete.", 400);
  if (expectedSize !== undefined && received !== expectedSize) {
    throw new VideoUploadError("The video upload was interrupted. Try again.", 400);
  }
}

export async function saveVideo(name: string, body: ReadableStream<Uint8Array>, expectedSize?: number) {
  const stream = Readable.from(verifyVideo(body, expectedSize), { objectMode: false });
  if (await streamR2Video(`media/${name}`, stream)) return;
  const target = mediaPath(name);
  const temporary = `${target}.part`;
  await mkdir(path.dirname(target), { recursive: true });
  try {
    await pipeline(stream, createWriteStream(temporary, { flags: "wx", mode: 0o600 }));
    await rename(temporary, target);
  } catch (error) {
    await unlink(temporary).catch(() => {});
    throw error;
  }
}
