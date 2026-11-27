"use client";

import { useId, useState, type ReactNode } from "react";

export type AdminPageSummary = {
  title: string;
  href: string;
  description: string;
  preview?: string;
  details?: string;
};

export function AdminListRow({ title, description, meta, preview, children, expanded, onToggle }: {
  title: string;
  description?: string;
  meta: string;
  preview?: string;
  children: ReactNode;
  expanded?: boolean;
  onToggle?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const visible = expanded ?? open;

  return <li className="admin-list-row">
    <button type="button" className="admin-list-toggle" aria-expanded={visible} aria-controls={id}
      onClick={() => (onToggle ?? setOpen)(!visible)}>
      <span className="admin-list-thumb" aria-hidden="true">
        {preview ? <img src={preview} alt="" loading="lazy" /> : <span>▤</span>}
      </span>
      <span className="admin-list-copy">
        <strong>{title}</strong>
        {description && <span className="admin-list-description">{description}</span>}
        <span className="admin-list-meta">{meta}</span>
      </span>
      <span className="admin-list-expand" aria-hidden="true">{visible ? "−" : "+"}</span>
    </button>
    <div id={id} className="admin-list-detail" hidden={!visible}>{visible && children}</div>
  </li>;
}

export function AdminMediaPreview({ src, poster, alt }: { src: string; poster?: string; alt: string }) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  return <div className="admin-media-preview">
    {status === "loading" && <p role="status">Loading preview…</p>}
    {status === "error" && <p role="status">Preview couldn’t load.</p>}
    {/\.mp4$/i.test(src)
      ? <video controls playsInline preload="metadata" src={src} poster={poster}
        onLoadedMetadata={() => setStatus("ready")} onError={() => setStatus("error")} />
      : <img src={src} alt={alt} onLoad={() => setStatus("ready")} onError={() => setStatus("error")} />}
  </div>;
}
