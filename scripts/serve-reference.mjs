import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import http from "node:http";
import path from "node:path";
import { Readable } from "node:stream";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../.reference-site/", import.meta.url));
const port = Number(process.env.REFERENCE_PORT || 3100);
const studioOrigin = process.env.FULLFRAME_STUDIO_ORIGIN || "http://localhost:3000";
const original = process.env.FULLFRAME_REFERENCE_ORIGINAL === "1";
const studioAssets = new Map([
  ["/icons/favicon.svg", "/icon.svg"],
  ["/icons/favicon.ico", "/favicon.ico"],
  ["/favicon.ico", "/favicon.ico"],
  ["/icons/favicon-96x96.png", "/icons/fullframe-96.png"],
  ["/icons/apple-touch-icon.png", "/apple-icon.png"],
  ["/manifest.json", "/manifest.webmanifest"],
  ["/icons/fullframe-192.png", "/icons/fullframe-192.png"],
  ["/icons/fullframe-512.png", "/icons/fullframe-512.png"],
  ["/wordmark.svg", "/wordmark.svg"],
  ["/wordmark-inverse.svg", "/wordmark-inverse.svg"],
  ["/api/portfolio-preview", "/api/portfolio-preview"],
]);
const brandFiles = new Map([
  ["/_fullframe/brand.css", new URL("./reference-brand.css", import.meta.url)],
  ["/_fullframe/footer.css", new URL("../app/studio-footer.css", import.meta.url)],
  ["/_fullframe/brand.js", new URL("./reference-brand.js", import.meta.url)],
]);
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp4": "video/mp4",
  ".vtt": "text/vtt",
};
const policy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://cdn.sanity.io https://*.mux.com",
  "media-src 'self' data: blob: https://*.mux.com",
  "connect-src 'self' https://*.mux.com https://*.sanity.io",
  "frame-src https://*.mux.com",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "form-action 'none'",
  "base-uri 'self'",
].join("; ");

const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8").catch(error => {
  if (error.code === "ENOENT") throw new Error("Run python3 scripts/sync-reference.py before starting the reference preview.");
  throw error;
}));
const pages = new Set(manifest.pages);
const assets = new Set(manifest.assets.map(decodeURIComponent));

const commonHeaders = {
  "Content-Security-Policy": policy,
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
};

function studioAsset(pathname) {
  return studioAssets.get(pathname) ??
    (/^\/(?:work\/[a-z0-9_-]+|media\/[a-f0-9-]{36})\.(webp|png|jpg|mp4)$/.test(pathname) ? pathname : null);
}

async function relayAsset(request, response, pathname) {
  const headers = {};
  if (request.headers.range) headers.Range = request.headers.range;
  const upstream = await fetch(new URL(pathname, studioOrigin), {
    method: request.method, headers, redirect: "manual", signal: AbortSignal.timeout(30_000),
  });
  const reply = { ...commonHeaders };
  for (const name of ["content-type", "content-range", "accept-ranges", "etag", "cache-control"]) {
    const value = upstream.headers.get(name);
    if (value !== null) reply[name] = value;
  }
  const length = upstream.headers.get("content-length");
  if (length && !upstream.headers.has("content-encoding")) reply["content-length"] = length;
  response.writeHead(upstream.status, reply);
  if (!upstream.body) response.end();
  else {
    const stream = Readable.fromWeb(upstream.body);
    response.once("close", () => stream.destroy());
    stream.on("error", () => response.destroy()).pipe(response);
  }
}

function brandHtml(html) {
  const marker = '<link rel="stylesheet" href="/_fullframe/brand.css">' +
    '<link rel="stylesheet" href="/_fullframe/footer.css">' +
    '<script defer src="/_fullframe/brand.js"></script>';
  return html.replace("<title>COLLINS</title>", "<title>Fullframe Studio</title>")
    .replace(/ \| COLLINS<\/title>/, " | Fullframe Studio</title>")
    .replace(/(<link[^>]*href=")(\/icons\/favicon[^"]+)"/g, '$1$2?v=fullframe-ribbon-f"')
    .replace(/(<link[^>]*href=")(\/icons\/apple-touch-icon\.png|\/manifest\.json)"/g, '$1$2?v=fullframe-slab-f"')
    .replace("</head>", marker + "</head>");
}

http.createServer(async (request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }
  if (!["GET", "HEAD"].includes(request.method)) {
    response.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  if (pathname === "/admin" || pathname === "/admin/") {
    response.writeHead(302, { Location: new URL("/admin", studioOrigin).href }).end();
    return;
  }
  if (!original) {
    const asset = studioAsset(pathname);
    const branding = brandFiles.get(pathname);
    const editorial = pathname.replace(/\/+$/, "");
    const target = {
      "/programs": "/services",
      "/case-studies": "/work",
      "/arts-culture": "/blog",
      "/start-a-project": "/packages",
      "/start-a-project/embed": "/packages",
    }[editorial] ?? (/^\/(?:work|services|blog)(?:\/[a-z0-9-]+)*$|^\/(?:about|contact|privacy|team|packages)$/.test(editorial) ? editorial : null);
    if (target) {
      response.writeHead(302, { Location: new URL(target, studioOrigin).href }).end();
      return;
    }
    if (asset || branding) {
      try {
        if (asset) await relayAsset(request, response, asset);
        else {
          const data = await readFile(branding);
          response.writeHead(200, { ...commonHeaders, "Content-Type": types[path.extname(pathname)] });
          response.end(request.method === "HEAD" ? undefined : data);
        }
      } catch {
        if (response.headersSent) response.destroy();
        else response.writeHead(502).end("The editable Fullframe site did not respond.");
      }
      return;
    }
  }
  const page = pathname.replace(/\/+$/, "") || "/";
  const relative = pages.has(page)
    ? `pages${page === "/" ? "" : page}/index.html`
    : assets.has(pathname) ? `assets${pathname}` : "";
  const file = path.resolve(root, relative);
  if (!relative || !file.startsWith(root)) {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("This URL was not in the public reference capture.");
    return;
  }
  try {
    if (!original && relative.endsWith("/index.html")) {
      const body = Buffer.from(brandHtml(await readFile(file, "utf8")));
      response.writeHead(200, { ...commonHeaders, "Content-Type": types[".html"], "Content-Length": body.length });
      response.end(request.method === "HEAD" ? undefined : body);
      return;
    }
    const info = await stat(file);
    response.writeHead(200, {
      "Content-Type": types[path.extname(file)] || "application/octet-stream",
      "Content-Length": info.size,
      ...commonHeaders,
    });
    if (request.method === "HEAD") response.end();
    else createReadStream(file).on("error", () => response.destroy()).pipe(response);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`${original ? "Original reference" : "Fullframe frontend"} preview: http://127.0.0.1:${port} (${pages.size} pages, ${assets.size} local assets)`);
  console.log(`Fullframe admin: ${studioOrigin}/admin`);
});
