"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CloseGlyphIcon, usePrefersReducedMotion } from "./collins-media";

const SWEEP_EASE = "cubic-bezier(0.5, 0.3, 0, 1)";
const SHEET_DURATION = 600;

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function mapRange(val: number, inMin: number, inMax: number, outMin: number, outMax: number): number {
  if (inMax === inMin) return outMin;
  return outMin + ((val - inMin) / (inMax - inMin)) * (outMax - outMin);
}

/**
 * COLLINS ModalSheet: native dialog sliding up from bottom while scaling down
 * and desaturating either `.studio-stage` (level 1) or the parent `<dialog>` (level 2),
 * with mobile swipe-to-dismiss.
 */
export function CollinsModalSheet({
  open,
  onClose,
  theme = "alt",
  level = 1,
  className = "",
  controlsInert = false,
  ariaLabel,
  sheetRef: externalRef,
  children,
}: {
  open: boolean;
  onClose: () => void;
  theme?: "light" | "alt" | "dark";
  level?: 1 | 2;
  className?: string;
  controlsInert?: boolean;
  ariaLabel: string;
  sheetRef?: React.RefObject<HTMLDialogElement | null>;
  children: ReactNode;
}) {
  const internalRef = useRef<HTMLDialogElement>(null);
  const dialogRef = externalRef ?? internalRef;
  const [scrolled, setScrolled] = useState(false);
  const reduced = usePrefersReducedMotion();
  const closingRef = useRef(false);
  const scrollYRef = useRef(0);
  const parentDialogRef = useRef<HTMLDialogElement | null>(null);
  const prevParentTransformRef = useRef("");
  const prevParentFilterRef = useRef("");
  const dialogOpenAnimRef = useRef<Animation | null>(null);
  const bgOpenAnimRef = useRef<Animation | null>(null);

  const getBackgroundTargets = useCallback(() => {
    const stage = document.querySelector<HTMLElement>(".studio-stage");
    const root = document.documentElement;
    return { stage, root };
  }, []);

  const findParentDialog = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return null;
    const ancestor = dialog.parentElement?.closest("dialog");
    if (ancestor) return ancestor as HTMLDialogElement;
    // Also support portal-rendered level-1 story-sheet
    const storySheet = document.querySelector<HTMLDialogElement>("dialog.story-sheet[open]");
    return storySheet && storySheet !== dialog ? storySheet : null;
  }, [dialogRef]);

  const restoreBackground = useCallback(() => {
    dialogOpenAnimRef.current?.cancel();
    dialogOpenAnimRef.current = null;
    bgOpenAnimRef.current?.cancel();
    bgOpenAnimRef.current = null;

    if (level > 1) {
      const parent = parentDialogRef.current;
      if (parent) {
        parent.style.transform = prevParentTransformRef.current;
        parent.style.filter = prevParentFilterRef.current;
        parent.removeAttribute("inert");
      }
      prevParentTransformRef.current = "";
      prevParentFilterRef.current = "";
      parentDialogRef.current = null;
      return;
    }

    const { stage, root } = getBackgroundTargets();
    root.style.removeProperty("--color-html");
    root.style.removeProperty("background-color");
    root.style.overflow = "";
    root.style.overscrollBehavior = "";
    document.body.style.overflow = "";
    document.body.style.overscrollBehavior = "";
    if (stage) {
      stage.style.transform = "";
      stage.style.transformOrigin = "";
      stage.style.clipPath = "";
      stage.style.filter = "";
      stage.style.opacity = "";
      stage.style.transition = "";
      stage.removeAttribute("inert");
    }
  }, [getBackgroundTargets, level]);

  const animateOpen = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!dialog.open) {
      dialog.showModal();
    }
    setScrolled(false);
    dialogOpenAnimRef.current?.cancel();
    bgOpenAnimRef.current?.cancel();

    if (level > 1) {
      const parent = findParentDialog();
      parentDialogRef.current = parent;
      prevParentTransformRef.current = parent?.style.transform ?? "";
      prevParentFilterRef.current = parent?.style.filter ?? "";
      if (parent) parent.setAttribute("inert", "true");

      if (reduced) {
        dialog.style.transform = "translateY(0)";
        if (parent) {
          parent.style.transform = "translateY(-10px) scale(0.95)";
          parent.style.filter = "saturate(0.4) brightness(0.4)";
        }
        return;
      }

      dialogOpenAnimRef.current = dialog.animate(
        [{ transform: "translateY(100vh)" }, { transform: "translateY(0vh)" }],
        { duration: 450, easing: SWEEP_EASE, fill: "forwards" },
      );

      if (parent) {
        const startTransform = prevParentTransformRef.current || "translateY(0px) scale(1)";
        const startFilter = prevParentFilterRef.current || "saturate(1) brightness(1)";
        bgOpenAnimRef.current = parent.animate(
          [
            { transform: startTransform, filter: startFilter },
            { transform: "translateY(-10px) scale(0.95)", filter: "saturate(0.4) brightness(0.4)" },
          ],
          { duration: SHEET_DURATION, easing: SWEEP_EASE, fill: "forwards" },
        );
      }
      return;
    }

    const { stage, root } = getBackgroundTargets();
    const y = window.scrollY;
    scrollYRef.current = y;

    root.style.overflow = "hidden";
    root.style.overscrollBehavior = "none";
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    root.style.backgroundColor = "#2F2E2E";

    if (stage) {
      stage.setAttribute("inert", "true");
      stage.style.transformOrigin = `center ${y}px`;
    }

    if (reduced) {
      dialog.style.transform = "translateY(0)";
      if (stage) {
        stage.style.clipPath = `inset(${y}px 0px calc(100% - ${y}px - 100lvh) 0px round 24px)`;
        stage.style.transform = "translateY(10px) scale(0.95)";
        stage.style.opacity = "0.4";
        stage.style.filter = "saturate(0.4)";
      }
      return;
    }

    dialogOpenAnimRef.current = dialog.animate(
      [{ transform: "translateY(100vh)" }, { transform: "translateY(0vh)" }],
      { duration: 450, easing: SWEEP_EASE, fill: "forwards" },
    );

    if (stage) {
      bgOpenAnimRef.current = stage.animate(
        [
          {
            clipPath: `inset(${y}px 0px calc(100% - ${y}px - 100lvh) 0px round 0px)`,
            transform: "translateY(0px) scale(1)",
            opacity: 1,
            filter: "saturate(1)",
          },
          {
            clipPath: `inset(${y}px 0px calc(100% - ${y}px - 100lvh) 0px round 24px)`,
            transform: "translateY(10px) scale(0.95)",
            opacity: 0.4,
            filter: "saturate(0.4)",
          },
        ],
        { duration: SHEET_DURATION, easing: SWEEP_EASE, fill: "forwards" },
      );
    }
  }, [dialogRef, findParentDialog, getBackgroundTargets, level, reduced]);

  const handleRequestClose = useCallback(() => {
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open || closingRef.current) return;
    closingRef.current = true;

    if (reduced) {
      dialog.close();
      restoreBackground();
      closingRef.current = false;
      onClose();
      return;
    }

    const background = level > 1 ? parentDialogRef.current : getBackgroundTargets().stage;
    const dialogStart = getComputedStyle(dialog).transform;
    const backgroundStyles = background ? getComputedStyle(background) : null;
    const backgroundStart = backgroundStyles ? {
      clipPath: backgroundStyles.clipPath,
      transform: backgroundStyles.transform,
      opacity: backgroundStyles.opacity,
      filter: backgroundStyles.filter,
    } : null;

    dialogOpenAnimRef.current?.cancel();
    dialogOpenAnimRef.current = null;
    bgOpenAnimRef.current?.cancel();
    bgOpenAnimRef.current = null;

    const sheetAnim = dialog.animate(
      [{ transform: dialogStart }, { transform: "translateY(100vh)" }],
      { duration: 450, easing: SWEEP_EASE, fill: "forwards" },
    );

    let bgAnim: Animation | undefined;
    if (level > 1) {
      const parent = parentDialogRef.current;
      const targetTransform = prevParentTransformRef.current || "translateY(0px) scale(1)";
      const targetFilter = prevParentFilterRef.current || "saturate(1) brightness(1)";
      bgAnim = parent?.animate(
        [
          {
            transform: backgroundStart?.transform ?? "translateY(-10px) scale(0.95)",
            filter: backgroundStart?.filter ?? "saturate(0.4) brightness(0.4)",
          },
          { transform: targetTransform, filter: targetFilter },
        ],
        { duration: SHEET_DURATION, easing: SWEEP_EASE, fill: "forwards" },
      );
    } else {
      const { stage } = getBackgroundTargets();
      const y = scrollYRef.current;
      bgAnim = stage?.animate(
        [
          backgroundStart ?? {
            clipPath: `inset(${y}px 0px calc(100% - ${y}px - 100lvh) 0px round 24px)`,
            transform: "translateY(10px) scale(0.95)",
            opacity: 0.4,
            filter: "saturate(0.4)",
          },
          {
            clipPath: `inset(${y}px 0px calc(100% - ${y}px - 100lvh) 0px round 0px)`,
            transform: "translateY(0px) scale(1)",
            opacity: 1,
            filter: "saturate(1)",
          },
        ],
        { duration: SHEET_DURATION, easing: SWEEP_EASE, fill: "forwards" },
      );
    }

    Promise.all([sheetAnim.finished, bgAnim?.finished ?? Promise.resolve()]).finally(() => {
      restoreBackground();
      sheetAnim.cancel();
      bgAnim?.cancel();
      dialog.style.transform = "";
      if (dialog.open) dialog.close();
      closingRef.current = false;
      onClose();
    });
  }, [dialogRef, getBackgroundTargets, level, onClose, reduced, restoreBackground]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      closingRef.current = false;
      animateOpen();
    } else if (!open && dialog.open && !closingRef.current) {
      handleRequestClose();
    }
  }, [open, animateOpen, handleRequestClose, dialogRef]);

  useEffect(() => {
    return () => {
      restoreBackground();
    };
  }, [restoreBackground]);

  // Mobile swipe-down to dismiss
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;

    let startY = 0;
    let startTime = 0;
    let currentY = 0;
    let active = false;
    let fromHandle = false;

    function onTouchStart(e: TouchEvent) {
      if (controlsInert || closingRef.current) return;
      const target = e.target as HTMLElement | null;
      if (!target || target.nodeName === "DIALOG") return;
      fromHandle = Boolean(target.closest(".collins-sheet__handle-wrap"));
      const scrollTop = dialog?.scrollTop ?? 0;
      active = fromHandle || scrollTop <= 0;
      if (!active) return;
      startY = e.touches[0].clientY;
      startTime = e.timeStamp;
      currentY = 0;
    }

    function onTouchMove(e: TouchEvent) {
      if (!active || !dialog || controlsInert) return;
      if (!fromHandle && dialog.scrollTop > 0 && currentY <= 0) return;
      const delta = e.touches[0].clientY - startY;
      if (delta <= 0) return;
      e.preventDefault();
      if (currentY === 0) {
        dialogOpenAnimRef.current?.cancel();
        dialogOpenAnimRef.current = null;
        bgOpenAnimRef.current?.cancel();
        bgOpenAnimRef.current = null;
      }
      currentY = delta;
      dialog.style.transform = `translateY(${delta}px)`;

      if (level > 1 && parentDialogRef.current) {
        const scale = clamp(mapRange(delta, 0, window.innerHeight, 0.95, 1), 0.95, 1);
        const ty = clamp(mapRange(delta, 0, window.innerHeight, -10, 0), -10, 0);
        const lum = clamp(mapRange(delta, 0, window.innerHeight, 0.4, 1), 0.4, 1);
        parentDialogRef.current.style.transform = `translateY(${ty}px) scale(${scale})`;
        parentDialogRef.current.style.filter = `saturate(${lum}) brightness(${lum})`;
        return;
      }

      const { stage } = getBackgroundTargets();
      if (stage) {
        const y = scrollYRef.current;
        const radius = clamp(mapRange(delta, 0, window.innerHeight, 24, 0), 0, 24);
        const scale = clamp(mapRange(delta, 0, window.innerHeight, 0.95, 1), 0.95, 1);
        const ty = clamp(mapRange(delta, 0, window.innerHeight, 10, 0), 0, 10);
        const opacity = clamp(mapRange(delta, 0, window.innerHeight, 0.4, 1), 0.4, 1);
        stage.style.clipPath = `inset(${y}px 0px calc(100% - ${y}px - 100lvh) 0px round ${radius}px)`;
        stage.style.transform = `translateY(${ty}px) scale(${scale})`;
        stage.style.opacity = String(opacity);
      }
    }

    function onTouchEnd(e: TouchEvent) {
      if (!active || !dialog) return;
      active = false;
      const elapsed = Math.max(1, e.timeStamp - startTime);
      const velocity = currentY / elapsed;
      if (velocity >= 0.5 || currentY >= 200) {
        handleRequestClose();
      } else if (currentY > 0) {
        dialogOpenAnimRef.current = dialog.animate(
          [{ transform: `translateY(${currentY}px)` }, { transform: "translateY(0px)" }],
          { duration: 250, easing: SWEEP_EASE, fill: "forwards" },
        );
        if (level > 1 && parentDialogRef.current) {
          bgOpenAnimRef.current = parentDialogRef.current.animate(
            [
              { transform: parentDialogRef.current.style.transform || "translateY(-10px) scale(0.95)" },
              { transform: "translateY(-10px) scale(0.95)", filter: "saturate(0.4) brightness(0.4)" },
            ],
            { duration: 250, easing: SWEEP_EASE, fill: "forwards" },
          );
        } else {
          const { stage } = getBackgroundTargets();
          const y = scrollYRef.current;
          bgOpenAnimRef.current = stage?.animate(
            [
              { transform: stage.style.transform || "translateY(10px) scale(0.95)" },
              {
                clipPath: `inset(${y}px 0px calc(100% - ${y}px - 100lvh) 0px round 24px)`,
                transform: "translateY(10px) scale(0.95)",
                opacity: 0.4,
              },
            ],
            { duration: 250, easing: SWEEP_EASE, fill: "forwards" },
          ) ?? null;
        }
      }
      currentY = 0;
    }

    dialog.addEventListener("touchstart", onTouchStart, { passive: true });
    dialog.addEventListener("touchmove", onTouchMove, { passive: false });
    dialog.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      dialog.removeEventListener("touchstart", onTouchStart);
      dialog.removeEventListener("touchmove", onTouchMove);
      dialog.removeEventListener("touchend", onTouchEnd);
    };
  }, [open, controlsInert, dialogRef, getBackgroundTargets, handleRequestClose, level]);

  return (
    <dialog
      ref={dialogRef}
      className={`collins-sheet ${level > 1 ? "collins-sheet--nested" : ""} ${className}`.trim()}
      data-theme={theme}
      aria-label={ariaLabel}
      onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 10)}
      onCancel={(e) => {
        e.preventDefault();
        if (!controlsInert) handleRequestClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !controlsInert) {
          handleRequestClose();
        }
      }}
    >
      <div className="collins-sheet__background">
        <div className="collins-sheet__inner">
          <div
            className="collins-sheet__handle-wrap"
            data-scrolled={scrolled ? "true" : undefined}
            inert={controlsInert || undefined}
          >
            <div className="collins-sheet__handle" />
          </div>
          <button
            type="button"
            className="collins-close-btn collins-sheet__close"
            aria-label="Close"
            inert={controlsInert || undefined}
            onClick={handleRequestClose}
          >
            <span className="collins-close-icon">
              <CloseGlyphIcon />
            </span>
          </button>
          {children}
        </div>
      </div>
    </dialog>
  );
}
