"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { CollinsIndexItem } from "@/content/work/collins";
import { CollinsImage, CollinsVideo, usePrefersReducedMotion } from "./collins-media";

const SPINE_DIMENSIONS: Record<
  CollinsIndexItem["spineHeight"],
  { sm: string; lg: string; radius: string }
> = {
  xs: { sm: "3rem", lg: "4rem", radius: "6px" },
  sm: { sm: "3.5rem", lg: "5rem", radius: "6px" },
  md: { sm: "4rem", lg: "7rem", radius: "6px" },
  lg: { sm: "4.5rem", lg: "10rem", radius: "4px" },
  xl: { sm: "5rem", lg: "12rem", radius: "2px" },
};

function ShelfToggleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4.5" y="4.5" width="6" height="6.5" rx="1.2" fill="currentColor" />
      <rect x="13.5" y="4.5" width="6" height="6.5" rx="1.2" fill="currentColor" />
      <rect x="4.5" y="13" width="6" height="6.5" rx="1.2" fill="currentColor" />
      <rect x="13.5" y="13" width="6" height="6.5" rx="1.2" fill="currentColor" />
    </svg>
  );
}

function SpinesToggleIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="4.5" y="5" width="15" height="3.2" rx="1" fill="currentColor" />
      <rect x="6" y="10.4" width="12" height="3.2" rx="1" fill="currentColor" />
      <rect x="4" y="15.8" width="16" height="3.2" rx="1" fill="currentColor" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg viewBox="0 0 911 911" fill="none" aria-hidden="true">
      <path
        d="M802.93 718.07L569.81 484.95C592.61 447.25 605.73 403.04 605.73 355.77C605.74 217.71 493.81 105.78 355.74 105.78C217.67 105.78 105.74 217.71 105.74 355.78C105.74 493.85 217.67 605.78 355.74 605.78C403.04 605.78 447.26 592.64 484.97 569.82L718.07 802.92L802.92 718.07H802.93ZM215.74 355.78C215.74 278.46 278.42 215.78 355.74 215.78C433.06 215.78 495.74 278.46 495.74 355.78C495.74 433.1 433.06 495.78 355.74 495.78C278.42 495.78 215.74 433.1 215.74 355.78Z"
        fill="currentColor"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 911 911" fill="none" aria-hidden="true">
      <path
        d="M803.095 192.757L718.245 107.897L455.495 370.647L192.925 108.077L108.075 192.927L370.645 455.497L108.245 717.897L193.095 802.757L455.495 540.357L718.075 802.927L802.925 718.077L540.355 455.497L803.095 192.757Z"
        fill="currentColor"
      />
    </svg>
  );
}

/**
 * Case Studies index matching wearecollins.com/case-studies:
 * dark #140700 theme, floating Shelf/Spines pill + blur-cycling search bar,
 * 3D perspective portrait shelf, and interactive stacked book spines.
 */
export function StudioWorkIndex({
  title,
  subtitle,
  cases,
  placeholders,
}: {
  title: string;
  subtitle: string;
  cases: CollinsIndexItem[];
  placeholders: string[];
}) {
  const [mode, setMode] = useState<"shelf" | "spines">("shelf");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [controlsHidden, setControlsHidden] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchButtonRef = useRef<HTMLButtonElement>(null);
  const placeholderRef = useRef<HTMLDivElement>(null);
  const prevQueryLen = useRef(0);
  const reduced = usePrefersReducedMotion();

  const pool = useMemo(
    () => (placeholders.length ? placeholders : ["Search by project name"]),
    [placeholders],
  );

  // Sync initial query params (?view=spines&q=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const v = params.get("view");
    if (v === "shelf" || v === "spines") setMode(v);
    const q = params.get("q");
    if (q) {
      setSearchOpen(true);
      setQuery(q);
      setDebouncedQuery(q);
    }
  }, []);

  // Sync mode to URL query without pushing history
  function switchMode(next: "shelf" | "spines") {
    setMode(next);
    window.scrollTo({ top: 0, behavior: "instant" });
    const url = new URL(window.location.href);
    url.searchParams.set("view", next);
    window.history.replaceState(null, "", url.toString());
  }

  // Debounce search query (150ms like COLLINS) & scroll to top on first character
  useEffect(() => {
    if (prevQueryLen.current === 0 && query.length === 1) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    prevQueryLen.current = query.length;
    const timer = window.setTimeout(() => setDebouncedQuery(query), 150);
    return () => window.clearTimeout(timer);
  }, [query]);

  // Hide floating controls when footer enters viewport
  useEffect(() => {
    const footer = document.querySelector(".studio-footer");
    if (!footer) return;
    const observer = new IntersectionObserver(
      ([entry]) => setControlsHidden(entry.isIntersecting),
      { threshold: 0.05 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  // Cycle search placeholder with blur/vertical transition when open
  useEffect(() => {
    if (!searchOpen) return;
    inputRef.current?.focus();

    if (reduced || pool.length < 2) return;
    let intervalId = 0;

    function cyclePlaceholder() {
      const node = placeholderRef.current;
      if (!node) return;
      const outAnim = node.animate(
        [
          { transform: "translateY(-50%)", filter: "blur(0px)", opacity: 0.5 },
          { transform: "translateY(-70%)", filter: "blur(2px)", opacity: 0 },
        ],
        { duration: 400, easing: "ease-out" },
      );
      outAnim.onfinish = () => {
        setPlaceholderIndex((prev) => {
          const next = Math.floor(Math.random() * pool.length);
          return next === prev ? (prev + 1) % pool.length : next;
        });
        placeholderRef.current?.animate(
          [
            { transform: "translateY(-30%)", filter: "blur(2px)", opacity: 0 },
            { transform: "translateY(-50%)", filter: "blur(0px)", opacity: 0.5 },
          ],
          { duration: 400, easing: "ease-out" },
        );
      };
    }

    const startTimer = window.setTimeout(() => {
      cyclePlaceholder();
      intervalId = window.setInterval(cyclePlaceholder, 3000);
    }, 1000);

    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(intervalId);
    };
  }, [searchOpen, pool, reduced]);

  const closeSearch = useCallback(() => {
    setQuery("");
    setDebouncedQuery("");
    setSearchOpen(false);
    searchButtonRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") closeSearch();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeSearch, searchOpen]);

  // Reorder matches first and dim non-matches to 0.2 opacity
  const { ordered, matchedIds } = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    if (!q) return { ordered: cases, matchedIds: null as Set<string> | null };
    const matched: CollinsIndexItem[] = [];
    const rest: CollinsIndexItem[] = [];
    const ids = new Set<string>();
    for (const item of cases) {
      const haystack = [item.title, item.excerpt, item.caption, ...item.programs].join(" ").toLowerCase();
      if (haystack.includes(q)) {
        matched.push(item);
        ids.add(item.id);
      } else {
        rest.push(item);
      }
    }
    return { ordered: [...matched, ...rest], matchedIds: ids };
  }, [cases, debouncedQuery]);

  const anyMatch = !matchedIds || matchedIds.size > 0;

  return (
    <div className="collins-work-page" data-theme="dark">
      <div className="collins-controls" data-invisible={controlsHidden ? "true" : "false"}>
        <div
          className="collins-toggle"
          role="radiogroup"
          aria-label="Portfolio view"
          data-collapsed={searchOpen ? "true" : "false"}
        >
          <label>
            <input
              type="radio"
              name="work-view"
              value="shelf"
              checked={mode === "shelf"}
              onChange={() => switchMode("shelf")}
            />
            <span className="collins-toggle__icon" aria-hidden="true">
              <ShelfToggleIcon />
            </span>
            <span className="collins-toggle__label">Shelf</span>
          </label>
          <label>
            <input
              type="radio"
              name="work-view"
              value="spines"
              checked={mode === "spines"}
              onChange={() => switchMode("spines")}
            />
            <span className="collins-toggle__icon" aria-hidden="true">
              <SpinesToggleIcon />
            </span>
            <span className="collins-toggle__label">Spines</span>
          </label>
        </div>

        <div className="collins-search" data-collapsed={!searchOpen ? "true" : "false"}>
          <button
            type="button"
            className="collins-search__close"
            aria-label="Close search"
            onClick={closeSearch}
          >
            <CloseIcon />
          </button>
          <form
            className="collins-search__form"
            autoComplete="off"
            onSubmit={(e) => e.preventDefault()}
            onClick={() => {
              if (searchOpen) inputRef.current?.focus();
              else setSearchOpen(true);
            }}
          >
            <button
              type="button"
              ref={searchButtonRef}
              className="collins-search__icon"
              aria-label="Search projects"
              aria-expanded={searchOpen}
              onClick={(e) => {
                e.stopPropagation();
                if (searchOpen) inputRef.current?.focus();
                else setSearchOpen(true);
              }}
            >
              <SearchIcon />
            </button>
            <input
              ref={inputRef}
              type="search"
              name="search"
              aria-label="Search projects"
              placeholder="Search"
              spellCheck={false}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {!query && (
              <div ref={placeholderRef} className="collins-search__placeholder" aria-hidden="true">
                {pool[placeholderIndex % pool.length]}
              </div>
            )}
          </form>
        </div>
      </div>

      <hgroup className="collins-work-head">
        <h1 className="collins-work-head__eyebrow">{title}</h1>
        <p className="collins-work-head__subtitle">{subtitle}</p>
      </hgroup>

      <section className="collins-work-overview" aria-label="Projects">
        {mode === "shelf" ? (
          <div className="collins-shelf" key="shelf">
            {ordered.map((item, index) => {
              const inactive = Boolean(matchedIds && !matchedIds.has(item.id));
              const href = item.comingSoon || !item.slug ? null : `/work/${item.slug}`;
              return (
                <article
                  key={item.id}
                  className="collins-shelf-card"
                  data-inactive={inactive ? "true" : undefined}
                  data-disabled={item.comingSoon ? "true" : undefined}
                  style={
                    {
                      "--index": Math.min(14, index),
                      "--card-ratio": item.aspectRatio,
                    } as CSSProperties
                  }
                >
                  <div className="collins-shelf-card__inner">
                    {item.coverVideo ? (
                      <CollinsVideo
                        media={item.coverVideo}
                        altFallback={item.title}
                        className="collins-shelf-card__cover collins-shelf-card__cover--video"
                        posterWidth={500}
                        eager={index < 6}
                      />
                    ) : item.coverImage ? (
                      <CollinsImage
                        media={item.coverImage}
                        altFallback={item.title}
                        width={600}
                        className="collins-shelf-card__cover"
                        loading={index < 6 ? "eager" : "lazy"}
                      />
                    ) : null}

                    {item.comingSoon && <p className="collins-coming-soon">Coming soon</p>}

                    <p className="collins-shelf-card__link">
                      {href ? (
                        <Link href={href} aria-label={`${item.title} — ${item.excerpt}`}>
                          <span>{item.title}</span>
                        </Link>
                      ) : (
                        <span className="collins-shelf-card__disabled" aria-label={`${item.title} (Coming soon)`}>
                          <span>{item.title}</span>
                        </span>
                      )}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="collins-spines" key="spines">
            {ordered.map((item, index) => {
              const inactive = Boolean(matchedIds && !matchedIds.has(item.id));
              const dim = SPINE_DIMENSIONS[item.spineHeight] ?? SPINE_DIMENSIONS.md;
              const href = item.comingSoon || !item.slug ? null : `/work/${item.slug}`;
              const styleVars = {
                "--index": index,
                "--spine-bg": item.color,
                "--spine-fg": item.contrastColor,
                "--spine-w-sm": `${item.spineWidthSm}%`,
                "--spine-w-lg": `${item.spineWidthLg}%`,
                "--spine-h-sm": dim.sm,
                "--spine-h-lg": dim.lg,
                "--spine-radius": dim.radius,
              } as CSSProperties;

              const inner = (
                <>
                  {item.comingSoon && <p className="collins-spine__coming-soon">Coming soon</p>}
                  <p className="collins-spine__title">{item.caption || item.excerpt}</p>
                  {item.clientLogo ? (
                    <div
                      className="collins-spine__logo"
                      dangerouslySetInnerHTML={{ __html: item.clientLogo }}
                    />
                  ) : (
                    <span className="collins-spine__client-text">{item.title}</span>
                  )}
                </>
              );

              return (
                <div
                  key={item.id}
                  className="collins-spine-wrapper"
                  data-inactive={inactive ? "true" : undefined}
                  data-disabled={item.comingSoon ? "true" : undefined}
                  style={styleVars}
                >
                  {href ? (
                    <Link href={href} className="collins-spine" aria-label={`View project ${item.title}`}>
                      {inner}
                    </Link>
                  ) : (
                    <div className="collins-spine" aria-label={`${item.title} (Coming soon)`}>
                      {inner}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!anyMatch && (
          <p className="collins-work-empty" role="status">
            No matching projects found.
          </p>
        )}
      </section>
    </div>
  );
}
