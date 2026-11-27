import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import { mediaName, mediaPath, mediaType } from "@/lib/cms/media";
import { r2Status, readR2Object } from "@/lib/cms/r2";

function serveLocal(file: string, length: number, range: string | null, headers: Headers) {
  let start = 0;
  let end = length - 1;
  if (range) {
    const [, first, last] = /^bytes=(\d*)-(\d*)$/.exec(range) ?? [];
    if (first === "") start = Math.max(0, length - Number(last));
    else {
      start = Number(first);
      if (last) end = Math.min(end, Number(last));
    }
    if (start > end || start >= length) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${length}` } });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${length}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  const stream = Readable.toWeb(createReadStream(mediaPath(file), { start, end })) as ReadableStream<Uint8Array>;
  return new Response(stream, { status: range ? 206 : 200, headers });
}

export async function GET(request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!mediaName.test(file)) return new Response(null, { status: 404 });
  const range = request.headers.get("range");
  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return new Response(null, { status: 416 });
  const headers = new Headers({
    "Content-Type": mediaType(file),
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
    "Accept-Ranges": "bytes",
  });

  try {
    const local = await stat(mediaPath(file)).catch(error => {
      if (error.code === "ENOENT") return undefined;
      throw error;
    });
    if (local?.isFile() && local.size > 0) return serveLocal(file, local.size, range, headers);
    const object = await readR2Object(`media/${file}`, range ?? undefined);
    if (!object?.Body) return new Response(null, { status: 404 });
    if (object.ContentLength !== undefined) headers.set("Content-Length", String(object.ContentLength));
    if (object.ContentRange) headers.set("Content-Range", object.ContentRange);
    if (object.ETag) headers.set("ETag", object.ETag);
    return new Response(object.Body.transformToWebStream(), {
      status: object.ContentRange ? 206 : 200, headers,
    });
  } catch (error) {
    return new Response(null, { status: r2Status(error) === 416 ? 416 : 503 });
  }
}
