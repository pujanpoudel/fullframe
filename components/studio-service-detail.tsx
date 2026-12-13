"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import type { ServiceProgramProfile } from "@/content/service-pages";

const SLIDE_MS = 8000;

function useReducedMotionPref() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Wraps the service detail page and switches page/header theme when More Services reaches the top. */
export function ServiceDetailShell({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLElement>(null);
  const [scrollTheme, setScrollTheme] = useState<"light" | "alt">("light");

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const explore = root.querySelector<HTMLElement>(".program-explore");
    if (!explore) return;

    const syncTheme = () => {
      setScrollTheme(explore.getBoundingClientRect().top <= 0 ? "alt" : "light");
    };

    const observer = new IntersectionObserver(syncTheme, {
      rootMargin: "0px 0px -100% 0px",
    });
    observer.observe(explore);
    const raf = requestAnimationFrame(syncTheme);
    window.addEventListener("scroll", syncTheme, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", syncTheme);
    };
  }, []);

  return (
    <main id="main" ref={rootRef} className="program-page" data-scroll-theme={scrollTheme}>
      {children}
    </main>
  );
}

/** Hero header + interactive 3:2 multi-slide showcase matching COLLINS /programs/[slug]. */
export function ServiceHeroShowcase({
  eyebrow,
  title,
  outcome,
  slides,
}: {
  eyebrow: string;
  title: string;
  outcome: string;
  slides: ServiceProgramProfile["slides"];
}) {
  const reduced = useReducedMotionPref();
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [progress, setProgress] = useState(0);
  const [inView, setInView] = useState(true);
  const [docVisible, setDocVisible] = useState(true);
  const count = slides.length;

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      rootMargin: "600px 0px",
    });
    observer.observe(el);
    const onVisibility = () => setDocVisible(document.visibilityState === "visible");
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    if (count < 2 || reduced || !inView || !docVisible) return;
    setProgress(0);
    const start = performance.now();
    let frame = 0;

    function tick(now: number) {
      const elapsed = now - start;
      const ratio = Math.min(1, elapsed / SLIDE_MS);
      setProgress(ratio);
      if (ratio >= 1) {
        setActive((prev) => (prev + 1) % count);
        return;
      }
      frame = requestAnimationFrame(tick);
    }

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [active, count, reduced, inView, docVisible]);

  const step = useCallback(
    (delta: number) => {
      if (count < 2) return;
      setActive((prev) => (prev + delta + count) % count);
      setProgress(0);
    },
    [count]
  );

  useEffect(() => {
    if (count < 2) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") step(-1);
      else if (event.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [count, step]);

  return (
    <div className="program-page__hero">
      <header className="program-hero">
        <div className="program-hero__head">
          <small className="program-text-title-sm">{eyebrow}</small>
          <hgroup className="program-head">
            <h1 className="program-title program-text-xl">{title}</h1>
            <p className="program-excerpt program-text-title-sm">{outcome}</p>
          </hgroup>
        </div>
      </header>

      {count > 0 && <div className="program-stories" ref={rootRef}>
        <div className="program-stories__images">
          {slides.map((slide, index) => (
            <Image
              key={`${slide.image}-${index}`}
              src={slide.image}
              alt={slide.alt}
              fill
              preload={index === 0}
              sizes="(max-width: 640px) 400px, (max-width: 768px) 650px, (max-width: 1024px) 800px, (max-width: 1280px) 1500px, 2000px"
              className="program-stories__bg-img"
              data-active={index === active ? "true" : "false"}
            />
          ))}
        </div>

        {count > 1 && (
          <div className="program-stories__controls">
            <button type="button" aria-label="Previous slide" onClick={() => step(-1)} />
            <button type="button" aria-label="Next slide" onClick={() => step(1)} />
          </div>
        )}

        <div className="program-stories__shell">
          {count > 1 && (
            <div className="program-stories__nav" role="tablist" aria-label="Showcase slides">
              {slides.map((slide, index) => {
                const value = index < active ? 1 : index === active ? (reduced ? 1 : progress) : 0;
                const clipRight = `${Math.max(0, (1 - value) * 100)}%`;
                return (
                  <button
                    key={slide.label}
                    type="button"
                    role="tab"
                    aria-selected={index === active}
                    aria-label={`View slide ${index + 1}: ${slide.label}`}
                    className="program-stories__progress"
                    data-active={index === active ? "true" : "false"}
                    onClick={() => {
                      setActive(index);
                      setProgress(0);
                    }}
                  >
                    <span
                      className="program-stories__progress-inner"
                      style={{ clipPath: `inset(0 ${clipRight} 0 0 round 4px)` }}
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="program-stories__links">
            {slides.map((slide, index) => (
              <Link
                key={slide.label}
                href={slide.href}
                className="program-translucent-pill"
                data-active={index === active ? "true" : "false"}
                tabIndex={index === active ? 0 : -1}
              >
                <span>{slide.label}</span>
                <svg
                  width="21"
                  height="20"
                  viewBox="0 0 21 20"
                  fill="none"
                  aria-hidden="true"
                  style={{ marginInline: "-0.25rem" }}
                >
                  <path
                    d="M8.5 15L13.5 10L8.5 5L7.33333 6.16667L11.1667 10L7.33333 13.8333L8.5 15Z"
                    fill="currentColor"
                  />
                </svg>
              </Link>
            ))}
          </div>
        </div>
      </div>}
    </div>
  );
}

/** Drag-scrollable horizontal carousel of white impact cards matching COLLINS Impact + BlossomCarousel. */
export function ServiceImpactCarousel({
  title,
  items,
}: {
  title: string;
  items: ServiceProgramProfile["impact"];
}) {
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef({ active: false, moved: false, x: 0, scrollLeft: 0 });
  const [dragging, setDragging] = useState(false);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch" || !track.current) return;
    drag.current = { active: true, moved: false, x: event.clientX, scrollLeft: track.current.scrollLeft };
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current.active || !track.current) return;
    const delta = event.clientX - drag.current.x;
    if (Math.abs(delta) > 4) drag.current.moved = true;
    track.current.scrollLeft = drag.current.scrollLeft - delta;
  }

  function onPointerUp() {
    drag.current.active = false;
    setDragging(false);
  }

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (drag.current.moved) {
      event.preventDefault();
      event.stopPropagation();
      drag.current.moved = false;
    }
  }

  return (
    <section className="program-impact">
      <hgroup className="program-impact__head">
        <h2>{title}</h2>
      </hgroup>
      <div
        ref={track}
        className="program-impact__carousel"
        data-dragging={dragging ? "true" : undefined}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onClickCapture={onClickCapture}
      >
        {items.map((item) => (
          <article key={item.title} className="program-impact-card">
            <div className="program-impact-card__impact">
              {item.arrow ? (
                <span className="program-impact-card__arrow" aria-hidden="true">
                  <svg width="69" height="70" viewBox="0 0 69 70" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path
                      d="M37.4785 67.8764H31.521L31.4939 11.7081L5.97415 37.2278L1.69531 32.949L34.4998 0.144531L67.3042 32.949L63.0253 37.2278L37.5056 11.7081L37.4785 67.8764Z"
                      fill="currentColor"
                    />
                  </svg>
                </span>
              ) : (
                <p>{item.stat}</p>
              )}
            </div>
            <div className="program-impact-card__body">
              <h3>{item.title}</h3>
              <p>{item.excerpt}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
