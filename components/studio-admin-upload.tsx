"use client";

import { useId, useState } from "react";

export type UploadResult = { tone: "success" | "error"; message: string };

export function AdminMediaUpload({ label, value, onChange, onUpload, video = false, disabled }: {
  label: string;
  value?: string;
  onChange?: (src: string) => void;
  onUpload: (file: File) => Promise<UploadResult>;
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
        placeholder="Choose a file or paste its media path" />
      {control}
    </div>
    {notice}
  </div>;
}
