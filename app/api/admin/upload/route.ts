import { randomUUID } from "node:crypto";
import { isAdmin, sameOrigin } from "@/lib/cms/auth";
import { MAX_PHOTO_BYTES, MAX_VIDEO_BYTES } from "@/lib/cms/upload-limits";
import { hasR2Storage } from "@/lib/cms/r2";
import { listMedia, mediaExtension, saveMedia, saveVideo, VideoUploadError } from "@/lib/cms/media";

async function uploadVideo(request: Request) {
  const length = request.headers.get("content-length");
  const size = length === null ? undefined : Number(length);
  if (size !== undefined && size > MAX_VIDEO_BYTES) {
    return Response.json({ error: "MP4 videos must be 500 MB or smaller." }, { status: 413 });
  }
  if (!request.body) return Response.json({ error: "Choose an MP4 video." }, { status: 400 });

  const name = `${randomUUID()}.mp4`;
  try {
    await saveVideo(name, request.body, size);
    return Response.json({ src: `/media/${name}`, type: "video" });
  } catch (error) {
    if (error instanceof VideoUploadError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("CMS video storage failed.", error instanceof Error ? error.name : "Unknown error");
    return Response.json({ error: "The video could not be stored. Try uploading it again." }, { status: 502 });
  }
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) {
    return Response.json({ error: "Sign in required." }, { status: 401 });
  }
  if (process.env.VERCEL === "1") {
    try {
      if (!hasR2Storage()) throw new Error();
    } catch {
      return Response.json({ error: "R2 is not configured for this deployment. Set the production R2 environment variables and redeploy." }, { status: 503 });
    }
  }
  if (request.headers.get("content-type") === "video/mp4") return uploadVideo(request);
  if (Number(request.headers.get("content-length")) > MAX_PHOTO_BYTES + 2 * 1024 * 1024) {
    return Response.json({ error: "Photos must be 50 MB or smaller. Upload larger MP4 files from the video field." }, { status: 413 });
  }

  try {
    const file = (await request.formData()).get("file");
    if (!(file instanceof File) || !file.size || file.size > MAX_PHOTO_BYTES) {
      return Response.json({ error: "Choose a file under 50 MB." }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const extension = mediaExtension(bytes);
    if (!extension) return Response.json({ error: "Use JPG, PNG, WebP or MP4 files." }, { status: 400 });

    const name = `${randomUUID()}.${extension}`;
    await saveMedia(name, bytes);
    return Response.json({ src: `/media/${name}`, type: extension === "mp4" ? "video" : "image" });
  } catch {
    return Response.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}

export async function GET() {
  if (!await isAdmin()) return Response.json({ error: "Sign in required." }, { status: 401 });
  try {
    return Response.json(await listMedia(), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ error: "Unable to read the media library." }, { status: 503 });
  }
}
