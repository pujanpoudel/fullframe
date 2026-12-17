"use client";

import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type CSSProperties,
  type RefObject,
} from "react";
import { motion, useInView, useScroll, useSpring, useTransform } from "framer-motion";
import { CloseGlyphIcon, usePrefersReducedMotion } from "./collins-media";

export interface CollinsPlayerHandle {
  playFromUser: () => void;
  pause: () => void;
}

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function resolvePlayableUrl(src: string): { isHls: boolean; hlsUrl: string; directUrl: string } {
  if (!src) return { isHls: false, hlsUrl: "", directUrl: "" };
  if (src.includes(".m3u8")) {
    return { isHls: true, hlsUrl: src, directUrl: "" };
  }
  const muxMatch = src.match(/https?:\/\/(?:image|stream)\.mux\.com\/([^/?#.]+)/);
  if (muxMatch) {
    return { isHls: true, hlsUrl: `https://stream.mux.com/${muxMatch[1]}.m3u8`, directUrl: "" };
  }
  return { isHls: false, hlsUrl: "", directUrl: src };
}

function GerwigPlayIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 14" className="collins-gerwig__icon">
      <g className="collins-gerwig__play-icon">
        <path d="M15.5987 6.2911L3.45577 0.110898C2.83667 -0.204202 2.06287 0.189698 2.06287 0.819798V13.1802C2.06287 13.8103 2.83667 14.2042 3.45577 13.8891L15.5987 7.7089C16.2178 7.3938 16.2178 6.6061 15.5987 6.2911Z" />
      </g>
      <g className="collins-gerwig__pause-icon">
        <path
          className="collins-gerwig__pause-pt1"
          d="M5.90709 0H2.96889C2.46857 0 2.06299 0.405585 2.06299 0.9059V13.0941C2.06299 13.5944 2.46857 14 2.96889 14H5.90709C6.4074 14 6.81299 13.5944 6.81299 13.0941V0.9059C6.81299 0.405585 6.4074 0 5.90709 0Z"
        />
        <path
          className="collins-gerwig__pause-pt2"
          d="M15.1571 0H12.2189C11.7186 0 11.313 0.405585 11.313 0.9059V13.0941C11.313 13.5944 11.7186 14 12.2189 14H15.1571C15.6574 14 16.063 13.5944 16.063 13.0941V0.9059C16.063 0.405585 15.6574 0 15.1571 0Z"
        />
      </g>
    </svg>
  );
}

function GerwigMuteIcon() {
  return (
    <svg viewBox="0 0 18 14" aria-hidden="true" className="collins-gerwig__icon collins-gerwig__mute-icon">
      <g className="collins-gerwig__unmuted">
        <path d="M6.76786 1.21233L3.98606 3.98924H1.19937C0.593146 3.98924 0.101743 4.51375 0.101743 5.1607V6.96412L0 6.99998L0.101743 7.03583V8.83926C0.101743 9.48633 0.593146 10.0108 1.19937 10.0108H3.98606L6.76773 12.7877C7.23561 13.2547 8 12.9007 8 12.2171V1.78301C8 1.09925 7.23574 0.745258 6.76786 1.21233Z" />
        <path
          className="collins-gerwig__vol-low"
          d="M10 3.54781C10.7452 4.55141 11.1393 5.74511 11.1393 6.99991C11.1393 8.25471 10.7453 9.44791 10 10.4515L10.7988 11.0496C11.6734 9.87201 12.1356 8.47161 12.1356 6.99991C12.1356 5.52821 11.6735 4.12731 10.7988 2.94971L10 3.54781Z"
        />
        <path
          className="collins-gerwig__vol-med"
          d="M12.3778 2.40086C13.2709 3.76756 13.7428 5.35806 13.7428 7.00026C13.7428 8.64246 13.2709 10.233 12.3778 11.5992L13.2106 12.1484C14.2107 10.6185 14.739 8.83796 14.739 7.00016C14.739 5.16236 14.2107 3.38236 13.2106 1.85156L12.3778 2.40086Z"
        />
        <path
          className="collins-gerwig__vol-high"
          d="M15.5981 0.75L14.7478 1.2719C15.7937 2.9919 16.3468 4.9723 16.3468 7C16.3468 9.0277 15.7937 11.0082 14.7478 12.7281L15.5981 13.25C16.7398 11.3722 17.343 9.211 17.343 7C17.343 4.789 16.7398 2.6268 15.5981 0.75Z"
        />
      </g>
      <g className="collins-gerwig__muted">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M4.39976 4.98924H1.19937C1.19429 4.98924 1.17777 4.98961 1.15296 5.01609C1.1271 5.04369 1.10174 5.09245 1.10174 5.1607V8.83926C1.10174 8.90761 1.12714 8.95641 1.15299 8.984C1.17779 9.01047 1.1943 9.01084 1.19937 9.01084H4.39977L7 11.6066V2.39357L4.39976 4.98924ZM7.47434 1.92006C7.4743 1.9201 7.47439 1.92002 7.47434 1.92006V1.92006ZM6.76773 12.7877L3.98606 10.0108H1.19937C0.593146 10.0108 0.101743 9.48633 0.101743 8.83926V7.03583L0 6.99998L0.101743 6.96412V5.1607C0.101743 4.51375 0.593146 3.98924 1.19937 3.98924H3.98606L6.76786 1.21233C7.23574 0.745258 8 1.09925 8 1.78301V12.2171C8 12.9007 7.23561 13.2547 6.76773 12.7877Z"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M15.2677 9.30323C15.463 9.49849 15.7796 9.49849 15.9749 9.30323C16.1701 9.10796 16.1701 8.79138 15.9749 8.59612L14.2071 6.82841L15.9749 5.06066C16.1702 4.8654 16.1702 4.54882 15.9749 4.35355C15.7796 4.15829 15.4631 4.15829 15.2678 4.35355L13.5 6.1213L11.7322 4.35348C11.537 4.15822 11.2204 4.15822 11.0251 4.35348C10.8298 4.54874 10.8298 4.86532 11.0251 5.06058L12.7929 6.82841L11.0251 8.59619C10.8299 8.79146 10.8299 9.10804 11.0251 9.3033C11.2204 9.49856 11.537 9.49856 11.7323 9.3033L13.5 7.53552L15.2677 9.30323Z"
        />
      </g>
    </svg>
  );
}

export function attachVideoSource(
  video: HTMLVideoElement,
  src: string,
  cancelled: () => boolean,
  onError: () => void,
) {
  const resolved = resolvePlayableUrl(src);
  let hlsInstance: { destroy(): void } | null = null;

  if (!resolved.isHls) {
    if (resolved.directUrl) {
      video.src = resolved.directUrl;
    }
    return () => {};
  }

  if (video.canPlayType("application/vnd.apple.mpegurl")) {
    video.src = resolved.hlsUrl;
    return () => {};
  }

  import("hls.js")
    .then(({ default: Hls }) => {
      if (cancelled()) return;
      if (!Hls.isSupported()) {
        onError();
        return;
      }
      const hls = new Hls({ autoStartLoad: true, capLevelToPlayerSize: true });
      hlsInstance = hls;
      hls.loadSource(resolved.hlsUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.ERROR, (_evt, data) => {
        if (data.fatal) onError();
      });
    })
    .catch(() => {
      if (!cancelled()) onError();
    });

  return () => {
    hlsInstance?.destroy();
    hlsInstance = null;
  };
}

/**
 * COLLINS custom Gerwig video player matching https://wearecollins.com/:
 * supports both local MP4s and Mux HLS streams, minimalist white scrubber
 * with hover timestamp badge, animated Gerwig play/pause & mute buttons,
 * auto-hiding gradient control bar, keyboard shortcuts, and poster fade-in.
 */
export function CollinsGerwigPlayer({
  src,
  poster,
  active,
  muted: initialMuted = false,
  playerRef,
  frame,
}: {
  src: string;
  poster?: string;
  active: boolean;
  muted?: boolean;
  playerRef?: RefObject<CollinsPlayerHandle | null>;
  /** The film's shape (--player-ratio) and crop anchor (--player-position); 16:9 when absent. */
  frame?: CSSProperties;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const idleTimerRef = useRef<number | null>(null);
  const seekingRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(true);
  const [hasPlayed, setHasPlayed] = useState(false);
  const [muted, setMuted] = useState(initialMuted);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [userInactive, setUserInactive] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [errored, setErrored] = useState(false);
  const [hoverPct, setHoverPct] = useState<number | null>(null);

  const wakeControls = useCallback(() => {
    setUserInactive(false);
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused && !seekingRef.current) {
        setUserInactive(true);
      }
    }, 2400);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !src) return;
    let dead = false;
    setReady(false);
    setErrored(false);
    const cleanup = attachVideoSource(
      video,
      src,
      () => dead,
      () => setErrored(true),
    );
    return () => {
      dead = true;
      cleanup();
    };
  }, [src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
  }, [muted]);

  const playFromUser = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    setBlocked(false);
    setErrored(false);
    video.currentTime = 0;
    video.muted = initialMuted;
    setMuted(initialMuted);
    wakeControls();
    void video.play().catch((err: unknown) => {
      if (err instanceof DOMException && err.name === "NotAllowedError") {
        setBlocked(true);
      }
    });
  }, [initialMuted, wakeControls]);

  const pausePlayer = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    setUserInactive(false);
  }, []);

  useImperativeHandle(
    playerRef,
    () => ({
      playFromUser,
      pause: pausePlayer,
    }),
    [playFromUser, pausePlayer],
  );

  useEffect(() => {
    if (!active) pausePlayer();
  }, [active, pausePlayer]);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    wakeControls();
    if (video.paused || video.ended) {
      setBlocked(false);
      void video.play().catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "NotAllowedError") {
          setBlocked(true);
        }
      });
    } else {
      video.pause();
    }
  }, [wakeControls]);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    wakeControls();
    const next = !video.muted;
    video.muted = next;
    setMuted(next);
  }, [wakeControls]);

  const seekToClientX = useCallback((clientX: number) => {
    const track = trackRef.current;
    const video = videoRef.current;
    if (!track || !video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / Math.max(1, rect.width)));
    video.currentTime = ratio * video.duration;
    setCurrentTime(video.currentTime);
  }, []);

  const onTrackPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      seekingRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      wakeControls();
      seekToClientX(e.clientX);
    },
    [seekToClientX, wakeControls],
  );

  const onTrackPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
      setHoverPct(ratio);
      if (seekingRef.current) {
        wakeControls();
        seekToClientX(e.clientX);
      }
    },
    [seekToClientX, wakeControls],
  );

  const onTrackPointerUp = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (seekingRef.current) {
      seekingRef.current = false;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  }, []);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const video = videoRef.current;
      if (!video) return;
      if (e.key === " " || e.key === "k" || e.key === "K") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "m" || e.key === "M") {
        e.preventDefault();
        toggleMute();
      } else if (e.key === "ArrowLeft" && Number.isFinite(video.duration)) {
        e.preventDefault();
        wakeControls();
        video.currentTime = Math.max(0, video.currentTime - 5);
      } else if (e.key === "ArrowRight" && Number.isFinite(video.duration)) {
        e.preventDefault();
        wakeControls();
        video.currentTime = Math.min(video.duration, video.currentTime + 5);
      }
    },
    [toggleMute, togglePlay, wakeControls],
  );

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, Math.max(0, (buffered / duration) * 100)) : 0;

  return (
    <div
      ref={containerRef}
      className="collins-mux-wrapper collins-gerwig"
      style={frame}
      data-ready={ready ? "true" : undefined}
      data-paused={paused ? "true" : "false"}
      data-has-played={hasPlayed ? "true" : "false"}
      data-inactive={userInactive && !paused ? "true" : "false"}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={wakeControls}
      onMouseLeave={() => {
        setHoverPct(null);
        if (!paused && !seekingRef.current) setUserInactive(true);
      }}
    >
      <video
        ref={videoRef}
        className="collins-gerwig__video"
        poster={poster}
        playsInline
        loop
        preload="metadata"
        onClick={togglePlay}
        onDoubleClick={() => {
          const el = containerRef.current;
          if (!el) return;
          if (document.fullscreenElement) {
            void document.exitFullscreen().catch(() => {});
          } else {
            void el.requestFullscreen?.().catch(() => {});
          }
        }}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (Number.isFinite(v.duration)) setDuration(v.duration);
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget;
          setCurrentTime(v.currentTime);
          if (v.buffered.length > 0) {
            setBuffered(v.buffered.end(v.buffered.length - 1));
          }
        }}
        onProgress={(e) => {
          const v = e.currentTarget;
          if (v.buffered.length > 0) {
            setBuffered(v.buffered.end(v.buffered.length - 1));
          }
        }}
        onCanPlay={() => setReady(true)}
        onPlaying={() => {
          setReady(true);
          setPaused(false);
          setHasPlayed(true);
          setBlocked(false);
        }}
        onPause={() => {
          setPaused(true);
          setUserInactive(false);
        }}
        onError={() => setErrored(true)}
      />

      {poster && !ready && (
        <img
          src={poster}
          alt=""
          className="collins-gerwig__placeholder"
          decoding="async"
          aria-hidden="true"
        />
      )}

      {(blocked || errored) && (
        <button
          type="button"
          className="collins-gerwig__fallback"
          onClick={(e) => {
            e.stopPropagation();
            if (errored && videoRef.current) {
              setErrored(false);
              videoRef.current.load();
            }
            playFromUser();
          }}
        >
          {errored ? "Retry video" : "Play video"}
        </button>
      )}

      <div className="collins-gerwig__gradient" aria-hidden="true" />

      <div className="collins-gerwig__controls" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="collins-gerwig__btn collins-gerwig__play-btn"
          aria-label={paused ? "Play" : "Pause"}
          onClick={togglePlay}
        >
          <GerwigPlayIcon />
        </button>

        <button
          type="button"
          className="collins-gerwig__btn collins-gerwig__mute-btn"
          aria-label={muted ? "Unmute" : "Mute"}
          aria-pressed={muted}
          onClick={toggleMute}
        >
          <GerwigMuteIcon />
        </button>

        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label="Seek video"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          aria-valuetext={`${formatTime(currentTime)} of ${formatTime(duration)}`}
          className="collins-gerwig__time-range"
          onPointerDown={onTrackPointerDown}
          onPointerMove={onTrackPointerMove}
          onPointerUp={onTrackPointerUp}
          onPointerCancel={onTrackPointerUp}
          onPointerLeave={() => setHoverPct(null)}
        >
          {hoverPct !== null && duration > 0 && (
            <div className="collins-gerwig__preview-tip" style={{ left: `${hoverPct * 100}%` }}>
              <span>{formatTime(hoverPct * duration)}</span>
              <span className="collins-gerwig__preview-arrow" aria-hidden="true" />
            </div>
          )}
          <div className="collins-gerwig__track">
            <div className="collins-gerwig__buffered" style={{ width: `${bufferedPct}%` }} />
            <div className="collins-gerwig__played" style={{ width: `${progressPct}%` }} />
            <div className="collins-gerwig__thumb" style={{ left: `${progressPct}%` }} />
          </div>
        </div>

        <div className="collins-gerwig__time-display" aria-live="off">
          {formatTime(currentTime)}
          {duration > 0 ? ` / ${formatTime(duration)}` : ""}
        </div>
      </div>
    </div>
  );
}

/** Open/close state for the full-screen reel player, shared by the homepage reel and work films. */
export function useReelDialog(src: string) {
  const dialog = useRef<HTMLDialogElement>(null);
  const playerRef = useRef<CollinsPlayerHandle>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const close = useCallback(() => {
    playerRef.current?.pause();
    if (dialog.current?.open) dialog.current.close();
    setOpen(false);
  }, []);

  const openModal = useCallback(() => {
    if (!src || !dialog.current) return;
    if (!dialog.current.open) dialog.current.showModal();
    setOpen(true);
    playerRef.current?.playFromUser();
  }, [src]);

  return { dialog, playerRef, open, openModal, close };
}

/** Full-screen dark player with sound and controls, opened by clicking a muted preview. */
export function CollinsReelDialog({
  src,
  poster,
  label,
  reel,
  frame,
}: {
  src: string;
  poster?: string;
  label: string;
  reel: ReturnType<typeof useReelDialog>;
  frame?: CSSProperties;
}) {
  const { dialog, playerRef, open, close } = reel;
  return (
    <dialog
      ref={dialog}
      className="collins-reel-dialog"
      data-theme="dark"
      aria-label={label}
      onClose={close}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        const target = e.target as HTMLElement | null;
        if (!target?.closest(".collins-mux-wrapper")) {
          close();
        }
      }}
    >
      <div className="collins-reel-dialog__wrapper">
        <CollinsGerwigPlayer src={src} poster={poster} active={open} muted={false} playerRef={playerRef} frame={frame} />
      </div>
      <button
        type="button"
        className="collins-close-btn collins-reel-dialog__close"
        aria-label={`Close ${label.toLowerCase()}`}
        onClick={close}
      >
        <span className="collins-close-icon">
          <CloseGlyphIcon />
        </span>
      </button>
    </dialog>
  );
}

/**
 * Homepage Hero Reel matching https://wearecollins.com/ (`HomeReel`):
 * clip-path & vertical scroll reveal preview + full-viewport dark Gerwig modal player.
 */
export function CollinsHeroReel({
  src,
  poster,
  heroRef,
}: {
  src: string;
  poster: string;
  heroRef: RefObject<HTMLElement | null>;
}) {
  const section = useRef<HTMLElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const reel = useReelDialog(src);
  const { open, openModal } = reel;
  const [previewReady, setPreviewReady] = useState(false);

  const reduced = usePrefersReducedMotion();
  const inView = useInView(section, { amount: 0.25 });
  const nearViewport = useInView(section, { margin: "160px 0px", once: true });

  const { scrollYProgress } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 180, damping: 30, mass: 0.3 });
  const clipPath = useTransform(
    smoothProgress,
    [0, 0.85],
    ["inset(0% 10% 15% 10% round 1rem)", "inset(0% 0% 0% 0% round 1rem)"],
  );
  const wrapperY = useTransform(smoothProgress, [0, 0.85], ["0svh", "10svh"]);
  const videoScale = useTransform(smoothProgress, [0, 0.85], [0.9, 1]);

  useEffect(() => {
    const video = preview.current;
    if (!video || !src) return;
    let dead = false;
    setPreviewReady(false);
    const cleanup = attachVideoSource(
      video,
      src,
      () => dead,
      () => {},
    );
    return () => {
      dead = true;
      cleanup();
    };
  }, [src]);

  useEffect(() => {
    const video = preview.current;
    if (!video) return;
    function syncPlayback() {
      if (src && inView && !open && reduced === false && document.visibilityState === "visible") {
        void video!.play().catch(() => {});
      } else {
        video!.pause();
      }
    }
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => document.removeEventListener("visibilitychange", syncPlayback);
  }, [src, inView, open, reduced]);

  return (
    <section className="studio-reel collins-reel" ref={section} aria-label="Studio reel">
      <motion.button
        type="button"
        className="studio-reel-preview collins-reel__preview-wrapper"
        style={reduced ? undefined : { clipPath, y: wrapperY }}
        aria-label="Play studio reel"
        disabled={!src}
        data-ready={previewReady ? "true" : undefined}
        onClick={openModal}
      >
        <motion.video
          ref={preview}
          poster={poster}
          playsInline
          muted
          loop
          onCanPlay={() => setPreviewReady(true)}
          onPlaying={() => setPreviewReady(true)}
          style={reduced ? undefined : { scale: videoScale }}
          preload={nearViewport && reduced === false ? "metadata" : "none"}
          aria-hidden="true"
        />
        {poster && !previewReady && (
          <img
            src={poster}
            alt=""
            className="collins-reel__poster"
            loading="eager"
            decoding="async"
            aria-hidden="true"
          />
        )}
      </motion.button>

      <CollinsReelDialog src={src} poster={poster} label="Studio reel" reel={reel} />
    </section>
  );
}
