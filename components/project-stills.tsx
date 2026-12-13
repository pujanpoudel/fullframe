"use client";

import { useRef, useState } from "react";

export function ProjectStills({ images }: { images: { src: string; alt: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(0);
  const active = images[selected] ?? images[0];

  function move(direction: number) {
    setSelected(index => (index + direction + images.length) % images.length);
  }

  return (
    <>
      <ul className="work-detail__stills">
        {images.map(({ src, alt }, index) => (
          <li key={`${src}-${index}`}>
            <button type="button" aria-haspopup="dialog" aria-label={`Enlarge image ${index + 1}, ${alt}`}
              onClick={() => {
                setSelected(index);
                dialog.current?.showModal();
              }}>
              <img src={src} alt={alt} loading="lazy" decoding="async" />
              <span aria-hidden="true">↗</span>
            </button>
          </li>
        ))}
      </ul>
      <dialog ref={dialog} className="work-detail__lightbox" aria-label="Project gallery"
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onKeyDown={event => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}>
        <div className="work-detail__viewer">
          <button className="work-detail__close" type="button" aria-label="Close gallery"
            onClick={() => dialog.current?.close()}>×</button>
          <img src={active.src} alt={active.alt} decoding="async" loading="lazy" />
          {images.length > 1 && (
            <div className="work-detail__viewer-controls" aria-label="Gallery controls">
              <button type="button" aria-label="Previous image" onClick={() => move(-1)}>←</button>
              <span aria-live="polite">{selected + 1} / {images.length}</span>
              <button type="button" aria-label="Next image" onClick={() => move(1)}>→</button>
            </div>
          )}
        </div>
      </dialog>
    </>
  );
}
