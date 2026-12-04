"use client";

import { animate } from "framer-motion";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

const SHEET_EASE = [0.5, 0.3, 0, 1] as const;
const ENTER_DURATION = 0.45;
const STAGE_DURATION = 0.6;
const BACKDROP_COLOR = "#2F2E2E";

function stageClipPath(scrollY: number, radiusPx: number) {
  return `inset(${scrollY}px 0px calc(100% - ${scrollY}px - 100lvh) 0px round ${radiusPx}px)`;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getSafeAreaTop() {
  if (typeof window === "undefined") return 0;
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--studio-safe-top");
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : 0;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function mapRange(value: number, inMin: number, inMax: number, outMin: number, outMax: number) {
  if (inMax === inMin) return outMin;
  return outMin + ((value - inMin) * (outMax - outMin)) / (inMax - inMin);
}

/**
 * COLLINS ModalSheet presentation: slides up from the bottom leaving a 20px iOS-style top margin,
 * recedes and rounds the underlying page behind it, and supports top-right close, Escape, backdrop click,
 * and mobile swipe-down-to-dismiss.
 */
export function StorySheetModal({
  slug,
  mode,
  children,
}: {
  slug: string;
  mode: "intercepted" | "standalone";
  children: ReactNode;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const closingRef = useRef(false);
  const openScrollYRef = useRef(0);
  const prevHtmlBgRef = useRef("");
  const prevBodyBgRef = useRef("");
  const restoredRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const restoreBackground = useCallback(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;

    const stage = document.querySelector<HTMLElement>(".studio-stage");
    const header = stage?.querySelector<HTMLElement>(".studio-header-shell");

    if (header) {
      header.style.top = "";
    }
    if (stage) {
      stage.style.transform = "";
      stage.style.transformOrigin = "";
      stage.style.clipPath = "";
      stage.style.filter = "";
      stage.style.opacity = "";
      stage.removeAttribute("inert");
    }

    document.documentElement.style.overscrollBehavior = "";
    document.body.style.overscrollBehavior = "";
    document.documentElement.style.overflow = "";
    document.body.style.overflow = "";
    document.documentElement.style.backgroundColor = prevHtmlBgRef.current;
    document.body.style.backgroundColor = prevBodyBgRef.current;

    const dialog = dialogRef.current;
    if (dialog?.open) {
      dialog.close();
    }
  }, []);

  const handleClose = useCallback(async () => {
    if (closingRef.current) return;
    closingRef.current = true;

    const dialog = dialogRef.current;
    const stage = document.querySelector<HTMLElement>(".studio-stage");
    const scrollY = openScrollYRef.current;
    const reduced = prefersReducedMotion();

    if (!reduced && dialog) {
      const sheetAnim = animate(
        dialog,
        { transform: "translate3d(0, 100vh, 0)" },
        { duration: ENTER_DURATION, ease: SHEET_EASE },
      );

      const stageAnim = stage
        ? animate(
            stage,
            {
              clipPath: stageClipPath(scrollY, 0),
              transform: "translate3d(0, 0px, 0) scale(1)",
              opacity: 1,
              filter: "saturate(1)",
            },
            { duration: STAGE_DURATION, ease: SHEET_EASE },
          )
        : Promise.resolve();

      const htmlAnim = animate(
        document.documentElement,
        { backgroundColor: prevHtmlBgRef.current || "#f8f8f7" },
        { duration: 0.3, delay: STAGE_DURATION - 0.3, ease: "easeInOut" },
      );

      const stageDone = stageAnim instanceof Promise ? stageAnim : stageAnim.finished;
      await Promise.all([sheetAnim.finished, stageDone, htmlAnim.finished]).catch(() => {});
    }

    restoreBackground();

    if (mode === "intercepted") {
      router.back();
    } else {
      router.push("/blog", { scroll: false });
    }
  }, [mode, restoreBackground, router]);

  useEffect(() => {
    if (!mounted) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    restoredRef.current = false;
    closingRef.current = false;

    const scrollY = window.scrollY;
    openScrollYRef.current = scrollY;
    const safeTop = getSafeAreaTop();
    const targetY = Math.max(10, safeTop - 5);
    const stage = document.querySelector<HTMLElement>(".studio-stage");
    const header = stage?.querySelector<HTMLElement>(".studio-header-shell");

    prevHtmlBgRef.current = document.documentElement.style.backgroundColor;
    prevBodyBgRef.current = document.body.style.backgroundColor;
    const baseBg = getComputedStyle(document.body).backgroundColor || "#f8f8f7";

    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.overscrollBehavior = "none";
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.backgroundColor = "transparent";

    if (!dialog.open) {
      dialog.showModal();
    }
    dialog.focus({ preventScroll: true });
    dialog.scrollTop = 0;

    if (stage) {
      stage.setAttribute("inert", "");
      if (header) {
        header.style.top = `${scrollY}px`;
      }
      stage.style.transformOrigin = `center ${scrollY}px`;
    }

    const reduced = prefersReducedMotion();
    if (reduced) {
      dialog.style.transform = "translate3d(0, 0, 0)";
      document.documentElement.style.backgroundColor = BACKDROP_COLOR;
      if (stage) {
        stage.style.clipPath = stageClipPath(scrollY, 24);
        stage.style.transform = `translate3d(0, ${targetY}px, 0) scale(0.95)`;
        stage.style.opacity = "0.4";
        stage.style.filter = "saturate(0.4)";
      }
    } else {
      dialog.style.transform = "translate3d(0, 100vh, 0)";
      const dialogAnim = animate(
        dialog,
        { transform: "translate3d(0, 0vh, 0)" },
        { duration: ENTER_DURATION, ease: SHEET_EASE },
      );
      void dialogAnim.finished.then(() => {
        if (closingRef.current || restoredRef.current) return;
        dialog.style.transform = "translate3d(0, 0, 0)";
      }).catch(() => {});

      document.documentElement.style.backgroundColor = BACKDROP_COLOR;
      animate(
        document.documentElement,
        { backgroundColor: [baseBg, BACKDROP_COLOR] },
        { duration: 0.25, ease: "easeIn" },
      );

      if (stage) {
        const anim = animate(
          stage,
          {
            clipPath: [stageClipPath(scrollY, safeTop), stageClipPath(scrollY, 24)],
            transform: ["translate3d(0, 0px, 0) scale(1)", `translate3d(0, ${targetY}px, 0) scale(0.95)`],
            opacity: [1, 0.4],
            filter: ["saturate(1)", "saturate(0.4)"],
          },
          { duration: STAGE_DURATION, ease: SHEET_EASE },
        );
        void anim.finished.then(() => {
          if (closingRef.current || restoredRef.current) return;
          stage.style.clipPath = stageClipPath(scrollY, 24);
          stage.style.transform = `translate3d(0, ${targetY}px, 0) scale(0.95)`;
          stage.style.opacity = "0.4";
          stage.style.filter = "saturate(0.4)";
        }).catch(() => {});
      }
    }

    const onScroll = () => {
      setScrolled(dialog.scrollTop > 10);
    };
    dialog.addEventListener("scroll", onScroll, { passive: true });

    let touchStartY = 0;
    let touchStartTime = 0;
    let touchStartScrollY = 0;
    let deltaY = 0;
    let prevDeltaY = 0;
    let totalTravel = 0;
    let isHandleTouch = false;
    let isTracking = false;

    const springBack = () => {
      const springOpts = { duration: 0.25, ease: SHEET_EASE };
      animate(dialog, { transform: "translate3d(0, 0, 0)" }, springOpts);
      if (stage) {
        animate(
          stage,
          {
            clipPath: stageClipPath(scrollY, 24),
            transform: `translate3d(0, ${targetY}px, 0) scale(0.95)`,
          },
          springOpts,
        );
      }
    };

    const onTouchStart = (event: TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.nodeName === "DIALOG" || closingRef.current) return;
      isHandleTouch = Boolean(target.closest(".story-sheet-handle-wrapper"));
      touchStartY = event.touches[0].clientY;
      touchStartScrollY = isHandleTouch ? 0 : dialog.scrollTop;
      touchStartTime = event.timeStamp;
      isTracking = isHandleTouch || touchStartScrollY === 0;
    };

    const onTouchMove = (event: TouchEvent) => {
      if (!isTracking || closingRef.current) return;
      if (!isHandleTouch && dialog.scrollTop > 0 && deltaY <= 0) return;

      const lastDelta = deltaY;
      deltaY = event.touches[0].clientY - touchStartY - touchStartScrollY;
      const upwardSpeed = (deltaY - lastDelta) * -1;
      totalTravel += Math.abs(deltaY - prevDeltaY);
      prevDeltaY = lastDelta;

      if (upwardSpeed > 0 && deltaY <= 0) return;
      if (deltaY <= 0) return;

      event.preventDefault();
      dialog.style.transform = `translate3d(0, ${deltaY}px, 0)`;

      if (stage) {
        const radius = clamp(mapRange(deltaY, 0, window.innerHeight, 24, safeTop), 0, 24);
        const scale = clamp(mapRange(deltaY, 0, window.innerHeight, 0.95, 1), 0.95, 1);
        const stageY = clamp(mapRange(deltaY, 0, window.innerHeight, targetY, 0), 0, targetY);
        stage.style.clipPath = stageClipPath(scrollY, radius);
        stage.style.transform = `translate3d(0, ${stageY}px, 0) scale(${scale})`;
      }
    };

    const onTouchEnd = (event: TouchEvent) => {
      if (!isTracking) {
        deltaY = 0;
        prevDeltaY = 0;
        totalTravel = 0;
        return;
      }
      if (totalTravel <= 10) {
        if (deltaY > 0) springBack();
      } else {
        const elapsed = Math.max(1, event.timeStamp - touchStartTime);
        const velocity = deltaY / elapsed;
        if (velocity >= 0.5 || deltaY >= 200) {
          void handleClose();
        } else {
          springBack();
        }
      }
      isTracking = false;
      deltaY = 0;
      prevDeltaY = 0;
      totalTravel = 0;
    };

    const touchTimer = window.setTimeout(() => {
      if (closingRef.current) return;
      window.addEventListener("touchstart", onTouchStart, { passive: true });
      window.addEventListener("touchmove", onTouchMove, { passive: false });
      window.addEventListener("touchend", onTouchEnd, { passive: true });
    }, 500);

    return () => {
      window.clearTimeout(touchTimer);
      dialog.removeEventListener("scroll", onScroll);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      restoreBackground();
    };
  }, [mounted, handleClose, restoreBackground]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (dialog.scrollTop > 0) {
      dialog.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }, [slug]);

  if (!mounted) {
    return mode === "standalone" ? <div className="story-sheet-ssr">{children}</div> : null;
  }

  return createPortal(
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      className="story-sheet"
      aria-label="Story"
      onCancel={(event) => {
        event.preventDefault();
        void handleClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          void handleClose();
        }
      }}
    >
      <div className="story-sheet-surface">
        <div className="story-sheet-inner">
          <div className="story-sheet-handle-wrapper" data-scrolled={scrolled}>
            <div className="story-sheet-handle" />
          </div>
          <button
            type="button"
            className="story-sheet-close"
            aria-label="Close story"
            onClick={() => {
              void handleClose();
            }}
          >
            <svg viewBox="0 0 911 911" fill="none" aria-hidden="true">
              <path
                d="M803.095 192.757L718.245 107.897L455.495 370.647L192.925 108.077L108.075 192.927L370.645 455.497L108.245 717.897L193.095 802.757L455.495 540.357L718.075 802.927L802.925 718.077L540.355 455.497L803.095 192.757Z"
                fill="currentColor"
              />
            </svg>
          </button>
          {children}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
