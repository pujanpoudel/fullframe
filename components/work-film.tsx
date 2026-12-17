"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useInView } from "framer-motion";
import { attachVideoSource, CollinsReelDialog, useReelDialog } from "./collins-hero-reel";
import { usePrefersReducedMotion } from "./collins-media";
import { cachedLetterbox, letterboxStyle, measureLetterbox, rememberLetterbox, type Letterbox } from "@/lib/letterbox";

// The project film plays muted and without controls while it is on screen, like the
// homepage reel. Clicking it opens the full player with sound and controls.
export function WorkFilm({ src, poster, title, ratio, known }: {
  src: string; poster?: string; title: string; ratio: number;
  /** Shape measured ahead of time; when present nothing is measured in the browser. */
  known?: Record<string, string>;
}) {
  const box = useRef<HTMLButtonElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const reel = useReelDialog(src);
  const reduced = usePrefersReducedMotion();
  const inView = useInView(box, { amount: 0.2 });
  const [ready, setReady] = useState(false);
  const [crop, setCrop] = useState<{ bands: Letterbox; width: number; height: number } | null>(null);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    let dead = false;
    const cleanup = attachVideoSource(element, src, () => dead, () => {});
    return () => { dead = true; cleanup(); };
  }, [src]);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const sync = () => {
      if (inView && !reel.open && reduced === false && document.visibilityState === "visible") {
        void element.play().catch(() => {});
      } else {
        element.pause();
      }
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [inView, reel.open, reduced]);

  // Films uploaded after the manifest was made: take the shape from the file, then crop any
  // black bands measured a second in (the very first frame is often a fade from black).
  function onMetadata(element: HTMLVideoElement) {
    if (known) return;
    const saved = cachedLetterbox(src);
    setCrop({ bands: saved ?? { top: 0, bottom: 0 }, width: element.videoWidth, height: element.videoHeight });
  }
  function onTime(element: HTMLVideoElement) {
    if (known || cachedLetterbox(src) || element.currentTime < 1.2) return;
    const bands = measureLetterbox(element) ?? { top: 0, bottom: 0 };
    rememberLetterbox(src, bands);
    setCrop({ bands, width: element.videoWidth, height: element.videoHeight });
  }

  const style = (known
    ?? (crop?.width ? letterboxStyle(crop.width, crop.height, crop.bands) : { "--film-ratio": String(ratio) })) as CSSProperties;

  return (
    <>
      <button ref={box} type="button" className="work-film" style={style} data-ready={ready || undefined}
        data-portrait={Number((style as Record<string, string>)["--film-ratio"]) < 1 || undefined}
        aria-label={`Play ${title} with sound`} onClick={reel.openModal}>
        <video ref={video} muted loop playsInline preload={reduced === false ? "metadata" : "none"} poster={poster}
          aria-hidden="true" tabIndex={-1}
          onLoadedMetadata={event => onMetadata(event.currentTarget)}
          onTimeUpdate={event => onTime(event.currentTarget)}
          onPlaying={() => setReady(true)} />
        {poster && !ready && <img src={poster} alt="" aria-hidden="true" decoding="async" />}
        <span className="work-film__hint" aria-hidden="true">
          <svg viewBox="0 0 18 14"><path d="M15.6 6.29 3.46.11C2.84-.2 2.06.19 2.06.82v12.36c0 .63.78 1.02 1.4.71l12.14-6.18c.62-.32.62-1.1 0-1.42Z" /></svg>
          Play with sound
        </span>
      </button>
      <CollinsReelDialog src={src} poster={poster} label={title} reel={reel} frame={{
        "--player-ratio": (style as Record<string, string>)["--film-ratio"],
        "--player-position": (style as Record<string, string>)["--film-position"] ?? "50% 50%",
      } as CSSProperties} />
    </>
  );
}
