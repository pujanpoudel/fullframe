"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { letterboxStyle, measureLetterbox } from "@/lib/letterbox";

// Film stills carry the same black bands as the film, so `fromFilm` crops them the same way,
// measured once from the first still.
export function ProjectStills({ images, fromFilm = false, known }: {
  images: { src: string; alt: string }[]; fromFilm?: boolean; known?: Record<string, string>;
}) {
  const [crop, setCrop] = useState<CSSProperties | undefined>(known as CSSProperties | undefined);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const first = list.current?.querySelector("img");
    if (!fromFilm || known || !first) return;
    const measure = () => {
      const bands = measureLetterbox(first);
      if (bands) setCrop(letterboxStyle(first.naturalWidth, first.naturalHeight, bands) as CSSProperties);
    };
    // The first still may have loaded before this ran; otherwise wait for it.
    if (first.complete && first.naturalWidth) measure();
    else first.addEventListener("load", measure, { once: true });
    return () => first.removeEventListener("load", measure);
  }, [fromFilm, known]);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState(0);
  const active = images[selected] ?? images[0];

  function move(direction: number) {
    setSelected(index => (index + direction + images.length) % images.length);
  }

  return (
    <>
      <ul ref={list} className="work-detail__stills" style={crop}>
        {images.map(({ src, alt }, index) => (
          <li key={`${src}-${index}`}>
            <button type="button" aria-haspopup="dialog" aria-label={`Enlarge image ${index + 1}, ${alt}`}
              onClick={() => {
                setSelected(index);
                dialog.current?.showModal();
              }}>
              <img src={src} alt={alt} loading="lazy" decoding="async" />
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
