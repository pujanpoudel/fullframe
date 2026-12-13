"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  isPortraitMedia,
  type CollinsCaseDetail,
  type CollinsMedia,
  type RelatedCaseSummary,
} from "@/content/work/collins";
import type { Project } from "@/lib/cms/model";
import {
  CollinsImage,
  CollinsRichText,
  CollinsVideo,
  ExpandArrowIcon,
  ForwardArrowIcon,
  ImpactArrowIcon,
  usePrefersReducedMotion,
} from "./collins-media";
import { CollinsModalSheet } from "./collins-modal-sheet";

const PROGRAM_SERVICE_MAP: Record<string, string> = {
  "branding-creative": "branding-creative",
  "video-production": "video-production",
  "website-design-development": "website-design-development",
  "social-media-management": "social-media-management",
  "content-strategy": "content-strategy",
  "meta-ads": "meta-ads",
  seo: "seo",
};

function programHref(program: { title: string; slug: string }) {
  if (PROGRAM_SERVICE_MAP[program.slug]) {
    return `/services/${PROGRAM_SERVICE_MAP[program.slug]}`;
  }
  return `/work?q=${encodeURIComponent(program.title)}`;
}

function useDragScroll<T extends HTMLElement = HTMLDivElement>() {
  const trackRef = useRef<T>(null);
  const dragRef = useRef({ active: false, moved: false, startX: 0, scrollLeft: 0 });
  const [dragging, setDragging] = useState(false);

  const onPointerDown = useCallback((e: PointerEvent<T>) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !trackRef.current) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      scrollLeft: trackRef.current.scrollLeft,
    };
  }, []);

  const onPointerMove = useCallback((e: PointerEvent<T>) => {
    const state = dragRef.current;
    const el = trackRef.current;
    if (!state.active || !el) return;
    const dx = e.clientX - state.startX;
    if (!state.moved && Math.abs(dx) < 5) return;
    if (!state.moved) {
      state.moved = true;
      setDragging(true);
      el.setPointerCapture(e.pointerId);
    }
    el.scrollLeft = state.scrollLeft - dx;
  }, []);

  const endDrag = useCallback((e: PointerEvent<T>) => {
    const state = dragRef.current;
    if (!state.active) return;
    state.active = false;
    setDragging(false);
    const el = trackRef.current;
    if (el && el.hasPointerCapture?.(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 0);
  }, []);

  const wasMoved = useCallback(() => dragRef.current.moved, []);

  return { trackRef, dragging, onPointerDown, onPointerMove, endDrag, wasMoved };
}

function MediaAsset({
  item,
  altFallback,
  width = 1200,
  controls = false,
  eager = false,
  className = "",
}: {
  item: CollinsMedia;
  altFallback: string;
  width?: number;
  controls?: boolean;
  eager?: boolean;
  className?: string;
}) {
  if (item.type === "video") {
    return (
      <CollinsVideo
        media={item}
        altFallback={altFallback}
        posterWidth={Math.min(width, 960)}
        controls={controls}
        eager={eager}
        className={className}
      />
    );
  }
  return (
    <CollinsImage
      media={item}
      altFallback={altFallback}
      width={width}
      loading={eager ? "eager" : "lazy"}
      className={className}
    />
  );
}

function TextScrollFill({ text }: { text: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const sync = () => setIsDesktop(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.8", "start 0.2"],
  });
  const backgroundSize = useTransform(scrollYProgress, [0, 1], ["0% 100%", "200% 100%"]);
  const noScroll = reduced || !isDesktop;

  return (
    <div
      ref={containerRef}
      className="collins-text-scroll-fill"
      data-noscroll={noScroll ? "true" : "false"}
    >
      <p>
        {noScroll ? (
          <span>{text}</span>
        ) : (
          <motion.span style={{ backgroundSize }}>{text}</motion.span>
        )}
      </p>
    </div>
  );
}

function CaseGallerySection({
  title,
  media,
  open,
  onOpen,
  onClose,
  initialIndex,
}: {
  title: string;
  media: CollinsMedia[];
  open: boolean;
  onOpen: (index?: number) => void;
  onClose: () => void;
  initialIndex: number | null;
}) {
  const { trackRef, dragging, onPointerDown, onPointerMove, endDrag, wasMoved } = useDragScroll();
  const sheetContentRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const [enlarged, setEnlarged] = useState<CollinsMedia | null>(null);
  const [zoomTransform, setZoomTransform] = useState<CSSProperties | undefined>(undefined);
  const [pan, setPan] = useState({ x: 0, y: 0, scale: 1 });
  const assetRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const previewItems = useMemo(
    () => (media.length < 7 ? media.slice(0, 7) : media.slice(0, 4)),
    [media],
  );
  const stackItems = useMemo(() => (media.length >= 7 ? media.slice(4, 7).reverse() : []), [media]);

  // Exact COLLINS 2-column masonry span logic: pair adjacent portrait items
  const spans = useMemo(() => {
    const res = media.map(() => 2);
    for (let i = 0; i < media.length - 1; i++) {
      if (isPortraitMedia(media[i]) && isPortraitMedia(media[i + 1])) {
        res[i] = 1;
        res[i + 1] = 1;
        i++;
      }
    }
    return res;
  }, [media]);

  useEffect(() => {
    if (!open || initialIndex === null || initialIndex <= 0) return;
    const timer = window.setTimeout(() => {
      const child = sheetContentRef.current?.children[initialIndex] as HTMLElement | undefined;
      child?.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, initialIndex]);

  useEffect(() => {
    if (!open) {
      setEnlarged(null);
      setPan({ x: 0, y: 0, scale: 1 });
    }
  }, [open]);

  const closeEnlarged = useCallback(() => {
    setEnlarged(null);
    setZoomTransform(undefined);
    setPan({ x: 0, y: 0, scale: 1 });
  }, []);

  useEffect(() => {
    if (!enlarged) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeEnlarged();
      }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [enlarged, closeEnlarged]);

  function openEnlarged(item: CollinsMedia) {
    if (enlarged === item) {
      closeEnlarged();
      return;
    }
    const maxW = Math.min(window.innerWidth * 0.92, item.width || 1200);
    const maxH = window.innerHeight * 0.88;
    const ratio = (item.width || 16) / (item.height || 9);
    let w = maxW;
    let h = w / ratio;
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    setZoomTransform({
      width: `${w}px`,
      height: `${h}px`,
      left: `calc(50% - ${w / 2}px)`,
      top: `calc(50% - ${h / 2}px)`,
    });
    setPan({ x: 0, y: 0, scale: 1 });
    setEnlarged(item);
  }

  if (media.length === 0) return null;

  if (media.length === 1) {
    const single = media[0];
    return (
      <div className="collins-cover">
        <MediaAsset item={single} altFallback={title} width={1800} eager />
      </div>
    );
  }

  return (
    <>
      <section className="collins-gallery" aria-label={`${title} gallery preview`}>
        <div
          ref={trackRef}
          className="collins-gallery__carousel"
          data-dragging={dragging ? "true" : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {previewItems.map((item, idx) => {
            const portrait = isPortraitMedia(item);
            const ratio = item.width && item.height ? item.width / item.height : 1.5;
            return (
              <div
                key={item.id}
                className="collins-gallery__asset"
                data-orientation={portrait ? "portrait" : "landscape"}
                style={{ "--aspect-ratio": ratio } as CSSProperties}
                role="button"
                tabIndex={0}
                aria-label={`Open gallery at item ${idx + 1}`}
                onClick={() => {
                  if (!wasMoved()) onOpen(idx);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpen(idx);
                  }
                }}
              >
                <MediaAsset
                  item={item}
                  altFallback={`${title} preview ${idx + 1}`}
                  width={portrait ? 600 : 900}
                  eager={idx < 2}
                  className="collins-gallery__image"
                />
              </div>
            );
          })}

          {stackItems.length > 0 && (
            <div className="collins-explore-gallery" data-theme="alt">
              <div className="collins-explore-gallery__grid">
                <div className="collins-explore-gallery__stack">
                  {stackItems.map((item, idx) => (
                    <div key={`${item.id}-${idx}`} className="collins-explore-gallery__img">
                      <MediaAsset item={item} altFallback={`${title} stack ${idx + 1}`} width={320} />
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="collins-explore-btn-md"
                  aria-haspopup="dialog"
                  aria-expanded={open}
                  onClick={() => {
                    if (!wasMoved()) onOpen(0);
                  }}
                >
                  <span>Explore the gallery</span>
                  <ExpandArrowIcon />
                </button>
              </div>
            </div>
          )}

        </div>
        <button
          type="button"
          className="collins-explore-btn-sm"
          data-stacked={stackItems.length > 0}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={() => onOpen(0)}
        >
          <span>Explore the gallery</span>
          <ExpandArrowIcon />
        </button>
      </section>

      <CollinsModalSheet
        open={open}
        onClose={onClose}
        theme="alt"
        className={`collins-gallerysheet ${enlarged ? "collins-gallerysheet--zoomed" : ""}`.trim()}
        controlsInert={Boolean(enlarged)}
        ariaLabel={`${title} gallery`}
        sheetRef={sheetRef}
      >
        <div ref={sheetContentRef} className="collins-gallerysheet__content">
          {media.map((item, idx) => {
            const full = spans[idx] === 2;
            const isZoomed = enlarged === item;
            const portrait = isPortraitMedia(item);
            return (
              <div
                key={`${item.id}-${idx}`}
                ref={(el) => {
                  assetRefs.current[item.id] = el;
                }}
                className={`collins-gallerysheet__asset ${full ? "collins-gallerysheet__media--full" : ""}`.trim()}
                role={!isZoomed ? "button" : undefined}
                tabIndex={!isZoomed ? 0 : undefined}
                inert={Boolean(enlarged && !isZoomed) || undefined}
                aria-label={`Enlarge gallery asset ${idx + 1}`}
                onClick={() => {
                  if (!enlarged) openEnlarged(item);
                }}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && !enlarged) {
                    e.preventDefault();
                    openEnlarged(item);
                  }
                }}
              >
                <div
                  className={`collins-asset-motion ${isZoomed ? "collins-asset-motion--enlarged" : ""}`.trim()}
                  style={
                    isZoomed
                      ? ({
                          ...zoomTransform,
                          "--pinch-scale": pan.scale,
                          "--pan-x": `${pan.x}px`,
                          "--pan-y": `${pan.y}px`,
                        } as CSSProperties)
                      : ({
                          aspectRatio: `${item.width} / ${item.height}`,
                        } as CSSProperties)
                  }
                  onWheel={(e) => {
                    if (!isZoomed) return;
                    e.preventDefault();
                    setPan((prev) => ({
                      ...prev,
                      scale: Math.min(2.5, Math.max(1, prev.scale - e.deltaY * 0.002)),
                    }));
                  }}
                >
                  <MediaAsset
                    item={item}
                    altFallback={`${title} gallery ${idx + 1}`}
                    width={full ? 1400 : 750}
                    controls={isZoomed}
                    eager={idx < 3}
                    className={`collins-gallerysheet__media ${portrait ? "is-portrait" : "is-landscape"}`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {enlarged && (
          <div
            className="collins-asset-backdrop"
            aria-hidden="true"
            onClick={closeEnlarged}
          />
        )}
      </CollinsModalSheet>
    </>
  );
}

function FlipBook({ cases }: { cases: RelatedCaseSummary[] }) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const stackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const { trackRef, onPointerDown, onPointerMove, endDrag, wasMoved } = useDragScroll();
  const [activeIndex, setActiveIndex] = useState(0);

  const setCombinedScrollerRef = useCallback(
    (node: HTMLDivElement | null) => {
      scrollerRef.current = node;
      (trackRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
    },
    [trackRef],
  );

  const updateStackTransforms = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller || cases.length === 0) return;
    const slides = scroller.children;
    const firstSlide = slides[0] as HTMLElement | undefined;
    if (!firstSlide) return;
    const step = firstSlide.offsetWidth || 1;
    const progress = scroller.scrollLeft / step;
    const nearest = Math.round(progress);
    setActiveIndex(Math.min(cases.length - 1, Math.max(0, nearest)));

    cardRefs.current.forEach((card, c) => {
      if (!card) return;
      const diff = c - progress;
      const tx = Math.max(-25, Math.min(25, diff * 25));
      const tz = Math.abs(diff) * -200;
      const rotY = Math.max(-25, Math.min(25, -diff * 25));
      const cardOpacity = Math.max(0, 1 - Math.abs(diff));
      const visible = Math.abs(diff) < 2.2 ? 1 : 0;
      card.style.transform = `translate3d(${tx}%, 0, ${tz}px) rotateY(${rotY}deg)`;
      card.style.setProperty("--opacity", cardOpacity.toFixed(3));
      card.style.setProperty("--visibility", String(visible));
      card.style.zIndex = String(cases.length - Math.round(Math.abs(diff) * 10));
    });
  }, [cases.length]);

  useEffect(() => {
    updateStackTransforms();
    window.addEventListener("resize", updateStackTransforms);
    return () => window.removeEventListener("resize", updateStackTransforms);
  }, [updateStackTransforms]);

  return (
    <div className="collins-flipbook">
      <div
        ref={setCombinedScrollerRef}
        className="collins-flipbook__carousel"
        onScroll={updateStackTransforms}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {cases.map((item, idx) => (
          <div key={item.id} className="collins-flipbook__slide">
            <Link
              href={`/work/${item.slug}`}
              draggable={false}
              aria-label={`View ${item.title} case study`}
              onClick={(e) => {
                if (wasMoved()) {
                  e.preventDefault();
                  return;
                }
                if (idx !== activeIndex && scrollerRef.current) {
                  e.preventDefault();
                  const slide = scrollerRef.current.children[idx] as HTMLElement | undefined;
                  slide?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
                }
              }}
            >
              <span>{item.title}</span>
            </Link>
          </div>
        ))}
      </div>

      <div ref={stackRef} className="collins-flipbook__stack" aria-hidden="true">
        {cases.map((item, idx) => (
          <div
            key={item.id}
            ref={(el) => {
              cardRefs.current[idx] = el;
            }}
            className="collins-flipbook__card"
          >
            <div className="collins-flipbook__card-inner">
              <div className="collins-flipbook__cover">
                {item.coverImage ? (
                  <CollinsImage media={item.coverImage} altFallback={item.title} width={600} />
                ) : item.coverVideo ? (
                  <CollinsVideo media={item.coverVideo} altFallback={item.title} posterWidth={600} />
                ) : null}
              </div>
              <div className="collins-flipbook__body">
                <p className="collins-flipbook__title">{item.title}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function CollinsCaseDetailView({
  detail,
  relatedPool,
  project,
}: {
  detail: CollinsCaseDetail;
  relatedPool: RelatedCaseSummary[];
  project: Project;
}) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [storyOpen, setStoryOpen] = useState(false);
  const [complicationsOpen, setComplicationsOpen] = useState(false);

  const impactDrag = useDragScroll();
  const pressDrag = useDragScroll();
  const metaDrag = useDragScroll<HTMLDListElement>();

  // Track visited case studies in sessionStorage so FlipBook prioritizes unseen ones
  const [orderedRelated, setOrderedRelated] = useState<RelatedCaseSummary[]>(() => relatedPool.slice(0, 5));

  useEffect(() => {
    try {
      const key = "collins-visited-cases";
      const raw = window.sessionStorage.getItem(key);
      const visited = new Set<string>(raw ? JSON.parse(raw) : []);
      visited.add(detail.slug);
      window.sessionStorage.setItem(key, JSON.stringify([...visited]));
      const unseen = relatedPool.filter((item) => !visited.has(item.slug));
      const seen = relatedPool.filter((item) => visited.has(item.slug));
      setOrderedRelated([...unseen, ...seen].slice(0, 5));
    } catch {
      setOrderedRelated(relatedPool.slice(0, 5));
    }
  }, [detail.slug, relatedPool]);

  // Open modal sheets automatically if URL includes ?story, ?gallery, or ?complications
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("story")) setStoryOpen(true);
    else if (params.has("gallery")) setGalleryOpen(true);
    else if (params.has("complications") && detail.complications.length > 0) setComplicationsOpen(true);
  }, [detail.complications.length]);

  function syncQuery(param: "gallery" | "story" | "complications" | null) {
    const url = new URL(window.location.href);
    url.searchParams.delete("gallery");
    url.searchParams.delete("story");
    url.searchParams.delete("complications");
    if (param) url.searchParams.set(param, "true");
    window.history.replaceState(null, "", url.toString());
  }

  const fullStoryText = useMemo(
    () =>
      detail.body
        .map((b) => b.children.map((c) => c.text).join(""))
        .join(" ")
        .trim(),
    [detail.body],
  );
  const firstParagraphText = useMemo(() => {
    const first = detail.body[0]?.children.map((c) => c.text).join("") ?? fullStoryText;
    return first.slice(0, 180).trim() + (fullStoryText.length > 180 ? "..." : "");
  }, [detail.body, fullStoryText]);
  const hasMoreStory = fullStoryText.length > 180;
  const photoCredits = project.gallery?.flatMap(photo => photo.credit ? [photo.credit] : []) ?? [];

  return (
    <div className="collins-case-page" data-theme="light">
      <div className="collins-case-study">
        <div className="collins-case-study__head">
          <div className="collins-hero__head">
            <small className="collins-text-title-sm">Project</small>
            <hgroup className="collins-head collins-head--default">
              <h1 className="collins-text-xl">{detail.title}</h1>
              {detail.excerpt && <p className="collins-excerpt collins-text-title-sm">{detail.excerpt}</p>}
            </hgroup>
          </div>

          {project.video && (
            <section className="studio-project-film" aria-label={`${detail.title} film`}>
              <video controls playsInline preload="none" poster={project.image}
                src={project.video.src} aria-label={detail.title}>
                {project.video.captions && <track kind="captions" srcLang="en" label="English"
                  src={project.video.captions} default />}
                <a href={project.video.src}>Open the film</a>
              </video>
            </section>
          )}

          {(!project.video || detail.media.length > 1) && <CaseGallerySection
            title={detail.title}
            media={detail.media}
            open={galleryOpen}
            initialIndex={galleryIndex}
            onOpen={(idx = 0) => {
              setGalleryIndex(idx);
              setGalleryOpen(true);
              syncQuery("gallery");
            }}
            onClose={() => {
              setGalleryOpen(false);
              syncQuery(null);
            }}
          />}
          {photoCredits.length > 0 && (
            <section className="studio-project-photo-credits" aria-label="Reference photography credits">
              <h2>Reference photography</h2>
              <ul>{photoCredits.map(credit => (
                <li key={credit.source}>
                  <a href={credit.source}>{credit.title}</a> by {credit.creator}.{" "}
                  <a href={credit.licenseUrl}>{credit.license}</a>. Resized for the web.
                </li>
              ))}</ul>
            </section>
          )}
        </div>

        <div className="collins-meta-story-grid">
          {(detail.meta.programs.length > 0 || detail.meta.industry || detail.meta.companySize) && (
            <section className="collins-meta" aria-label="Project details">
              <dl
                ref={metaDrag.trackRef}
                className="collins-meta__carousel"
                onPointerDown={metaDrag.onPointerDown}
                onPointerMove={metaDrag.onPointerMove}
                onPointerUp={metaDrag.endDrag}
                onPointerCancel={metaDrag.endDrag}
              >
                {detail.meta.programs.length > 0 && (
                  <div>
                    <dt className="collins-meta__label">Program</dt>
                    <dd>
                      <ul>
                        {detail.meta.programs.map((program) => (
                          <li key={program.slug || program.title}>
                            <Link href={programHref(program)}>{program.title}</Link>
                          </li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                )}
                {detail.meta.industry && (
                  <div>
                    <dt className="collins-meta__label">Industry</dt>
                    <dd>{detail.meta.industry}</dd>
                  </div>
                )}
                {detail.meta.companySize && (
                  <div>
                    <dt className="collins-meta__label">Stage</dt>
                    <dd>{detail.meta.companySize}</dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          {detail.body.length > 0 && (
            <section className="collins-story" aria-label="Case study story">
              <div
                className="collins-story-card"
                data-theme="alt"
                onClick={() => {
                  if (window.innerWidth < 768 && hasMoreStory) {
                    setStoryOpen(true);
                    syncQuery("story");
                  }
                }}
              >
                <TextScrollFill text={firstParagraphText} />
                {hasMoreStory && (
                  <button
                    type="button"
                    className="collins-button collins-button--default"
                    data-theme="light"
                    aria-haspopup="dialog"
                    aria-expanded={storyOpen}
                    onClick={(e) => {
                      e.stopPropagation();
                      setStoryOpen(true);
                      syncQuery("story");
                    }}
                  >
                    <span>Read the full story</span>
                    <ExpandArrowIcon />
                  </button>
                )}
              </div>

              <CollinsModalSheet
                open={storyOpen}
                onClose={() => {
                  setStoryOpen(false);
                  syncQuery(null);
                }}
                theme="alt"
                className="collins-storysheet"
                ariaLabel={`${detail.title} full story`}
              >
                <div className="collins-storysheet__content">
                  <div className="collins-storysheet__body">
                    <CollinsRichText blocks={detail.body} />
                  </div>
                  {detail.credits.length > 0 && (
                    <>
                      <hr />
                      <dl className="collins-storysheet__credits">
                        {detail.credits.map((group) => (
                          <div key={group.label}>
                            <dt>{group.label}</dt>
                            <dd>
                              {group.names.map((name, idx) => (
                                <span key={`${name}-${idx}`}>{name}</span>
                              ))}
                            </dd>
                          </div>
                        ))}
                      </dl>
                    </>
                  )}
                </div>
              </CollinsModalSheet>
            </section>
          )}
        </div>

        {detail.complications.length > 0 && (
          <div className="collins-complications-wrap">
            <section
              className="collins-complications"
              data-theme="alt"
              onClick={() => {
                setComplicationsOpen(true);
                syncQuery("complications");
              }}
            >
              <div className="collins-complications__body">
                <hgroup className="collins-headgroup">
                  <h2 className="collins-headgroup__secondary">{detail.complicationsTitle}</h2>
                  {detail.complicationsSubtitle && <p>{detail.complicationsSubtitle}</p>}
                </hgroup>

                <div className="collins-complications__media">
                  {detail.complications.slice(0, 3).map((comp, idx) => {
                    const asset = comp.media[0];
                    if (!asset) return null;
                    return (
                      <div key={`${comp.title}-${idx}`} className="collins-complications__image">
                        <MediaAsset item={asset} altFallback={comp.title} width={500} />
                      </div>
                    );
                  })}
                </div>

                <button
                  type="button"
                  className="collins-button collins-button--default collins-complications__expand-btn"
                  aria-haspopup="dialog"
                  aria-expanded={complicationsOpen}
                  onClick={(e) => {
                    e.stopPropagation();
                    setComplicationsOpen(true);
                    syncQuery("complications");
                  }}
                >
                  <span>Explore {detail.complicationsTitle}</span>
                  <ExpandArrowIcon />
                </button>
              </div>
            </section>

            <CollinsModalSheet
              open={complicationsOpen}
              onClose={() => {
                setComplicationsOpen(false);
                syncQuery(null);
              }}
              theme="alt"
              ariaLabel={detail.complicationsTitle}
            >
              <div className="collins-complications__body collins-complications__sheet">
                <hgroup className="collins-headgroup">
                  <h2 className="collins-headgroup__secondary">{detail.complicationsTitle}</h2>
                  {detail.complicationsSubtitle && <p>{detail.complicationsSubtitle}</p>}
                </hgroup>
                {detail.complications.map((comp, idx) => {
                  const asset = comp.media[0];
                  return (
                    <div key={`${comp.title}-${idx}`} className="collins-complication">
                      <div className="collins-complication__text">
                        <p className="collins-complication__title">{comp.title}</p>
                        {comp.description.length > 0 && (
                          <div className="collins-complication__body">
                            <CollinsRichText blocks={comp.description} />
                          </div>
                        )}
                      </div>
                      {asset && (
                        <div className="collins-complication__image">
                          <MediaAsset item={asset} altFallback={comp.title} width={1000} controls />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </CollinsModalSheet>
          </div>
        )}

        {detail.impact.length > 0 && (
          <section className="collins-impact" aria-label={detail.impactTitle}>
            <hgroup className="collins-headgroup collins-impact__head">
              <h2 className="collins-headgroup__secondary">{detail.impactTitle}</h2>
              {detail.impactSubtitle && <p>{detail.impactSubtitle}</p>}
            </hgroup>

            <div
              ref={impactDrag.trackRef}
              className="collins-impact__carousel"
              data-dragging={impactDrag.dragging ? "true" : undefined}
              onPointerDown={impactDrag.onPointerDown}
              onPointerMove={impactDrag.onPointerMove}
              onPointerUp={impactDrag.endDrag}
              onPointerCancel={impactDrag.endDrag}
            >
              {detail.impact.map((card, idx) => (
                <article key={`${card.title}-${idx}`} className="collins-impact-card" data-theme="alt">
                  <div className="collins-impact-card__impact">
                    {card.metricType === "arrow" && card.arrow ? (
                      <ImpactArrowIcon direction={card.arrow} />
                    ) : (
                      <p>{card.metric}</p>
                    )}
                  </div>
                  <div className="collins-impact-card__body">
                    {card.title && <h3 className="collins-impact-card__title">{card.title}</h3>}
                    {card.description && <p className="collins-impact-card__excerpt">{card.description}</p>}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {detail.press.length > 0 && (
          <section className="collins-press" aria-label={detail.pressTitle}>
            <hgroup className="collins-headgroup collins-press__head">
              <h2 className="collins-headgroup__secondary">{detail.pressTitle}</h2>
              {detail.pressSubtitle && <p>{detail.pressSubtitle}</p>}
            </hgroup>

            <div
              ref={pressDrag.trackRef}
              className="collins-press__carousel"
              data-dragging={pressDrag.dragging ? "true" : undefined}
              onPointerDown={pressDrag.onPointerDown}
              onPointerMove={pressDrag.onPointerMove}
              onPointerUp={pressDrag.endDrag}
              onPointerCancel={pressDrag.endDrag}
            >
              {detail.press.map((item, idx) => (
                <article key={`${item.title}-${idx}`} className="collins-press-card">
                  <div className="collins-press-card__img">
                    {item.image && <CollinsImage media={item.image} altFallback={item.title} width={600} />}
                  </div>
                  <a
                    href={item.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="collins-press-card__title"
                    onClick={(e) => {
                      if (pressDrag.wasMoved()) e.preventDefault();
                    }}
                  >
                    <h3>{item.title}</h3>
                    <ForwardArrowIcon />
                  </a>
                  {item.description && <p className="collins-press-card__description">{item.description}</p>}
                </article>
              ))}
            </div>
          </section>
        )}

        {orderedRelated.length > 0 && (
          <section className="collins-explore" data-theme="dark" aria-label="More projects">
            <hgroup className="collins-headgroup collins-explore__head">
              <h2 className="collins-headgroup__secondary">More projects</h2>
            </hgroup>
            <FlipBook cases={orderedRelated} />
          </section>
        )}
      </div>
    </div>
  );
}
