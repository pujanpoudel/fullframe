"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  muxPosterUrl,
  muxStreamUrl,
  sanityImageUrl,
  type CollinsImageMedia,
  type CollinsRichBlock,
  type CollinsVideoMedia,
} from "@/content/work/collins";

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return reduced;
}

export function ExpandArrowIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`collins-arrow collins-arrow--expand ${className}`.trim()}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <path d="M8 1H13V6" strokeWidth="2" stroke="currentColor" />
      <path d="M1 8V13H6" strokeWidth="2" stroke="currentColor" />
    </svg>
  );
}

export function ForwardArrowIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`collins-arrow collins-arrow--forward ${className}`.trim()}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 8H13" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M8.5 3.5L13.5 8L8.5 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CloseGlyphIcon() {
  return (
    <svg viewBox="0 0 911 911" fill="none" aria-hidden="true">
      <path
        d="M803.095 192.757L718.245 107.897L455.495 370.647L192.925 108.077L108.075 192.927L370.645 455.497L108.245 717.897L193.095 802.757L455.495 540.357L718.075 802.927L802.925 718.077L540.355 455.497L803.095 192.757Z"
        fill="currentColor"
      />
    </svg>
  );
}

const IMPACT_ARROW_ROTATION: Record<string, number> = {
  ne: 0,
  e: 45,
  se: 90,
  s: 135,
  sw: 180,
  w: 225,
  nw: 270,
  n: 315,
};

export function ImpactArrowIcon({ direction = "ne" }: { direction?: string }) {
  if (direction === "s") {
    return (
      <svg className="collins-impact-arrow" viewBox="0 0 69 70" fill="none" aria-hidden="true">
        <path
          d="M37.4785 2.12305L31.521 2.12305L31.4939 58.2914L5.97415 32.7717L1.69531 37.0505L34.4998 69.8549L67.3042 37.0505L63.0253 32.7717L37.5056 58.2914L37.4785 2.12305Z"
          fill="currentColor"
        />
      </svg>
    );
  }
  const deg = IMPACT_ARROW_ROTATION[direction] ?? 0;
  return (
    <svg
      className="collins-impact-arrow"
      viewBox="0 0 69 69"
      fill="none"
      aria-hidden="true"
      style={deg ? { transform: `rotate(${deg}deg)` } : undefined}
    >
      <path
        d="M9.5 55.2874L13.7126 59.5L53.4488 19.8022L53.4488 55.8925H59.5L59.5 9.5L13.1075 9.5L13.1075 15.5512L49.1978 15.5512L9.5 55.2874Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function CollinsImage({
  media,
  altFallback = "",
  width = 1200,
  quality = 80,
  className = "",
  loading = "lazy",
  draggable,
  style,
}: {
  media: CollinsImageMedia;
  altFallback?: string;
  width?: number;
  quality?: number;
  className?: string;
  loading?: "lazy" | "eager";
  draggable?: boolean;
  style?: CSSProperties;
}) {
  const [loaded, setLoaded] = useState(false);
  const src = sanityImageUrl(media.url, width, quality);
  const lqipStyle: CSSProperties =
    !loaded && media.lqip
      ? { backgroundImage: `url(${media.lqip})`, backgroundSize: "cover", backgroundPosition: "center" }
      : {};

  return (
    <img
      src={src}
      alt={media.alt || altFallback}
      width={media.width}
      height={media.height}
      loading={loading}
      decoding="async"
      draggable={draggable}
      className={className}
      style={{ ...lqipStyle, ...style }}
      onLoad={() => setLoaded(true)}
    />
  );
}

export function CollinsVideo({
  media,
  altFallback = "",
  className = "",
  posterWidth = 800,
  controls = false,
  playOnIntersect = true,
  eager = false,
  style,
}: {
  media: CollinsVideoMedia;
  altFallback?: string;
  className?: string;
  posterWidth?: number;
  controls?: boolean;
  playOnIntersect?: boolean;
  eager?: boolean;
  style?: CSSProperties;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(eager);
  const [inView, setInView] = useState(false);
  const [ready, setReady] = useState(false);
  const reduced = usePrefersReducedMotion();

  const poster = media.posterSrc || (media.playbackId ? muxPosterUrl(media.playbackId, posterWidth) : undefined);
  const isLocal = Boolean(media.localSrc);
  const streamSrc = media.localSrc || (media.playbackId ? muxStreamUrl(media.playbackId) : "");

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    if (eager) {
      setNear(true);
    } else {
      const preloadObs = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setNear(true);
            preloadObs.disconnect();
          }
        },
        { rootMargin: "150px 0px 600px 0px" },
      );
      preloadObs.observe(node);
      return () => preloadObs.disconnect();
    }
  }, [eager]);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node || !playOnIntersect) return;
    const playObs = new IntersectionObserver(
      ([entry]) => setInView(entry.intersectionRatio >= 0.2),
      { threshold: [0, 0.2, 0.5] },
    );
    playObs.observe(node);
    return () => playObs.disconnect();
  }, [playOnIntersect]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !near || !streamSrc) return;

    if (isLocal || video.canPlayType("application/vnd.apple.mpegurl")) {
      if (video.src !== streamSrc) video.src = streamSrc;
      return;
    }

    let destroyed = false;
    let hlsInstance: { destroy: () => void } | null = null;

    void import("hls.js").then(({ default: Hls }) => {
      if (destroyed || !videoRef.current) return;
      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          capLevelToPlayerSize: true,
          startLevel: -1,
        });
        hls.loadSource(streamSrc);
        hls.attachMedia(videoRef.current);
        hlsInstance = hls;
      }
    });

    return () => {
      destroyed = true;
      hlsInstance?.destroy();
    };
  }, [near, streamSrc, isLocal]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !near) return;

    function syncPlayback() {
      if (!video) return;
      const shouldPlay =
        !reduced &&
        document.visibilityState === "visible" &&
        (controls ? true : !playOnIntersect || inView);
      if (shouldPlay) {
        if (video.paused) void video.play().catch(() => {});
      } else if (!controls) {
        video.pause();
      }
    }

    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      document.removeEventListener("visibilitychange", syncPlayback);
      if (!controls) video.pause();
    };
  }, [near, inView, playOnIntersect, reduced, controls]);

  return (
    <div
      ref={wrapRef}
      className={`collins-video-wrap ${ready ? "ready" : ""} ${className}`.trim()}
      data-orientation={media.height > media.width ? "portrait" : "landscape"}
      style={{
        aspectRatio: `${media.width} / ${media.height}`,
        ...style,
      }}
    >
      <video
        ref={videoRef}
        className="collins-video-player"
        poster={poster}
        muted
        loop
        playsInline
        controls={controls}
        preload={near ? "metadata" : "none"}
        aria-label={altFallback || media.title || "Case study video"}
        onCanPlay={() => setReady(true)}
        onPlaying={() => setReady(true)}
      />
      {poster && (
        <img
          src={poster}
          alt={altFallback || media.title || ""}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="collins-video-poster"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export function CollinsRichText({ blocks }: { blocks: CollinsRichBlock[] }) {
  return (
    <>
      {blocks.map((block, bIdx) => {
        const markMap = new Map(block.markDefs.map((m) => [m.key, m.href]));
        const nodes = block.children.map((span, sIdx) => {
          let el: React.ReactNode = span.text;
          for (const mark of span.marks) {
            if (mark === "strong") {
              el = <strong key={`s-${sIdx}`}>{el}</strong>;
            } else if (mark === "em") {
              el = <em key={`e-${sIdx}`}>{el}</em>;
            } else if (markMap.has(mark)) {
              el = (
                <a
                  key={`a-${sIdx}`}
                  href={markMap.get(mark)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {el}
                </a>
              );
            }
          }
          return <span key={sIdx}>{el}</span>;
        });

        if (block.style === "h2") return <h2 key={bIdx}>{nodes}</h2>;
        if (block.style === "h3") return <h3 key={bIdx}>{nodes}</h3>;
        if (block.style === "blockquote") return <blockquote key={bIdx}>{nodes}</blockquote>;
        return <p key={bIdx}>{nodes}</p>;
      })}
    </>
  );
}
