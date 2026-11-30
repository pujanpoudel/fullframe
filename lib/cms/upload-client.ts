type UploadStatus = { progress: (percent: number) => void; processing: () => void };

function sendUpload(
  url: string, body: File | FormData, status: UploadStatus, video: boolean, direct = false,
): Promise<{ src?: string }> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open(direct ? "PUT" : "POST", url);
    if (!direct) request.responseType = "json";
    if (video) request.setRequestHeader("Content-Type", "video/mp4");
    if (direct) request.setRequestHeader("If-None-Match", "*");
    request.upload.addEventListener("progress", event => {
      if (event.lengthComputable && event.total > 0) {
        status.progress(Math.min(100, Math.round(event.loaded / event.total * 100)));
      }
    });
    request.upload.addEventListener("load", status.processing);
    request.addEventListener("load", () => {
      const result = direct ? {} : request.response;
      if (request.status >= 200 && request.status < 300 && (direct || typeof result?.src === "string")) {
        return resolve(result);
      }
      const fallback = request.status === 413
        ? "This host rejected the upload because the file is too large."
        : "The upload failed. Try again.";
      reject(new Error(result?.error || fallback));
    });
    request.addEventListener("error", () => reject(new Error(direct
      ? "Could not upload to R2. Check the connection and confirm the bucket allows uploads from this website."
      : "Connection interrupted. Try the upload again.")));
    request.addEventListener("abort", () => reject(new Error("Upload stopped.")));
    request.send(body);
  });
}

async function videoRequest(payload: { bytes: number } | { token: string }) {
  const response = await fetch("/api/admin/upload/video", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) throw new Error(result?.error || "Could not prepare the video upload.");
  return result;
}

export async function uploadMedia(file: File, video: boolean, status: UploadStatus): Promise<string> {
  if (video) {
    const { uploadUrl, token, relay } = await videoRequest({ bytes: file.size });
    if (typeof uploadUrl === "string" && typeof token === "string") {
      await sendUpload(uploadUrl, file, status, true, true);
      const { src } = await videoRequest({ token });
      if (typeof src === "string") return src;
      throw new Error("R2 received the video but the CMS could not finish the upload.");
    }
    if (relay !== true) throw new Error("Could not prepare the video upload.");
    const { src } = await sendUpload("/api/admin/upload", file, status, true);
    return src!;
  }

  const form = new FormData();
  form.set("file", file);
  const { src } = await sendUpload("/api/admin/upload", form, status, false);
  return src!;
}
