"use client";

import { useEffect, useId, useRef, useState } from "react";

export type UploadResult = { tone: "success" | "error"; message: string };
export type MediaAsset = { uses: Set<string>; poster?: string };
export type MediaSelection = { label: string; value: string; video: boolean; select: (src: string) => void };

export function AdminMediaUpload({ label, value, onChange, onUpload, onBrowse, video = false, disabled }: {
  label: string;
  value?: string;
  onChange?: (src: string) => void;
  onUpload: (file: File) => Promise<UploadResult>;
  onBrowse?: () => void;
  video?: boolean;
  disabled: boolean;
}) {
  const feedbackId = useId();
  const [feedback, setFeedback] = useState<UploadResult>();
  const field = value !== undefined;
  const accept = video ? "video/mp4,.mp4" : field ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png,image/webp,video/mp4,.mp4";
  const control = <label className={field ? "admin-upload" : "admin-upload admin-primary"}>
    {field ? "Upload" : label}
    <input type="file" aria-label={field ? `Upload ${label.toLowerCase()}` : label} accept={accept}
      aria-describedby={feedback ? feedbackId : undefined} disabled={disabled} onChange={async event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;
        setFeedback(undefined);
        setFeedback(await onUpload(file));
      }} />
  </label>;
  const notice = feedback && <p id={feedbackId} className="admin-upload-feedback" data-tone={feedback.tone}
    role={feedback.tone === "error" ? "alert" : "status"}>{feedback.message}</p>;

  if (!field) return <div className="admin-library-upload">{control}{notice}</div>;
  return <div className="admin-field">
    <span>{label}</span>
    <div className="admin-media-input">
      <input aria-label={label} value={value} onChange={event => onChange?.(event.target.value)}
        placeholder="Paste a media path" />
      {onBrowse && <button type="button" className="admin-upload" disabled={disabled}
        aria-label={`Browse media library for ${label.toLowerCase()}`} aria-haspopup="dialog" onClick={onBrowse}>Browse library</button>}
      {control}
    </div>
    {notice}
  </div>;
}

export function AdminMediaPicker({ assets, selection, status, onClose }: {
  assets: Map<string, MediaAsset>;
  selection: MediaSelection;
  status: "loading" | "ready" | "error";
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const titleId = useId();
  const term = query.trim().toLowerCase();
  const matches = [...assets].filter(([src, { uses }]) =>
    /\.mp4$/i.test(src) === selection.video && [src, ...uses].some(value => value.toLowerCase().includes(term)));

  useEffect(() => {
    dialog.current?.showModal();
    search.current?.focus();
  }, []);

  return <dialog className="admin-confirm admin-media-picker" ref={dialog} aria-labelledby={titleId} onClose={onClose}>
    <header>
      <h2 id={titleId}>Choose {selection.video ? "a video" : "an image"}</h2>
      <button type="button" className="studio-pill" onClick={() => dialog.current?.close()}>Close</button>
    </header>
    <label className="admin-field">
      Search media for {selection.label.toLowerCase()}
      <input type="search" ref={search} value={query} onChange={event => setQuery(event.target.value)}
        placeholder="Search by filename or where it’s used" />
    </label>
    {status === "loading" && <p role="status">Loading uploaded files…</p>}
    {status === "error" && <p role="status">Uploaded files couldn’t be loaded. Reload to try again.</p>}
    {matches.length ? <ul className="admin-media-picker-grid">{matches.map(([src, { uses, poster }]) => {
      const name = src.split("/").pop() || src;
      const image = selection.video ? poster : src;
      return <li key={src}>
        <button type="button" onClick={() => {
          selection.select(src);
          dialog.current?.close();
        }}>
          <span className="admin-media-picker-thumb" aria-hidden="true">
            {image ? <img src={image} alt="" loading="lazy" /> : "MP4"}
          </span>
          <strong>{name}</strong>
          {src === selection.value ? <span>Currently selected</span> : uses.size > 0 && <span>{[...uses][0]}</span>}
        </button>
      </li>;
    })}</ul> : status === "ready" && <p>{term ? "No files match your search." : "No files of this type in the library."}</p>}
  </dialog>;
}
