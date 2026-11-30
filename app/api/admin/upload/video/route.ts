import { createHmac, randomUUID } from "node:crypto";
import { equal, isAdmin, sameOrigin } from "@/lib/cms/auth";
import { isMp4Header, mediaName } from "@/lib/cms/media";
import { finishVideoUpload, presignVideoUpload, readR2Object, storedVideoSize } from "@/lib/cms/r2";
import { MAX_VIDEO_BYTES } from "@/lib/cms/upload-limits";

const uploadWindow = 30 * 60;
const headers = { "Cache-Control": "no-store" };

function signature(ticket: string) {
  return createHmac("sha256", process.env.ADMIN_PASSWORD ?? "").update(`studio-video:${ticket}`).digest("hex");
}

function fail(error: string, status: number) {
  return Response.json({ error }, { status, headers });
}

async function finish(token: string) {
  const [name, bytes, expiration, mac, extra] = token.split(":");
  if (!mac || extra !== undefined || !mediaName.test(name) || !name.endsWith(".mp4") ||
    !/^\d{1,9}$/.test(bytes) || !/^\d{13}$/.test(expiration) ||
    Number(expiration) <= Date.now() || !equal(mac, signature(`${name}:${bytes}:${expiration}`))) {
    return fail("This upload session is invalid or expired. Select the video again.", 400);
  }

  const target = `media/${name}`;
  const source = `uploads/video/${name}`;
  const success = () => Response.json({ src: `/${target}`, type: "video" }, { headers });
  if (await storedVideoSize(target) === Number(bytes)) return success();

  const object = await readR2Object(source, "bytes=0-11");
  if (!object?.Body) return fail("The video did not reach R2. Try uploading it again.", 400);
  if (object.ContentRange !== `bytes 0-11/${bytes}` || !object.ETag) {
    await object.Body.transformToWebStream().cancel();
    return fail("The video upload was incomplete. Try again.", 400);
  }
  const prefix = Buffer.from(await object.Body.transformToByteArray());
  if (!isMp4Header(prefix)) return fail("Choose an MP4 video. Export MOV files to MP4 first.", 415);
  try {
    await finishVideoUpload(source, target, object.ETag);
  } catch (error) {
    if (await storedVideoSize(target) !== Number(bytes)) throw error;
  }
  return success();
}

export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdmin()) return fail("Sign in required.", 401);
  const body = await request.json().catch(() => null);
  try {
    if (typeof body?.token === "string" && body.token.length <= 180) return await finish(body.token);
    const bytes = body?.bytes;
    if (!Number.isSafeInteger(bytes) || bytes < 12 || bytes > MAX_VIDEO_BYTES) {
      return fail("Choose an MP4 video up to 500 MB.", 400);
    }

    if (process.env.VERCEL !== "1") return Response.json({ relay: true }, { headers });
    const name = `${randomUUID()}.mp4`;
    const uploadUrl = await presignVideoUpload(`uploads/video/${name}`, bytes, uploadWindow);
    if (!uploadUrl) return fail("R2 is not configured for this deployment. Set the production R2 environment variables and redeploy.", 503);
    const ticket = `${name}:${bytes}:${Date.now() + uploadWindow * 1000}`;
    return Response.json({ uploadUrl, token: `${ticket}:${signature(ticket)}` }, { headers });
  } catch (error) {
    console.error("CMS direct video upload failed.", error instanceof Error ? error.name : "Unknown error");
    return fail("Could not connect to R2. Check this deployment’s R2 settings and try again.", 502);
  }
}
