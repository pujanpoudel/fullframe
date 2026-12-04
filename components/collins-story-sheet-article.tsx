"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import type { CollinsStoryBodyNode, CollinsStoryDetail } from "@/content/stories/collins";
import {
  isPortraitMedia,
  muxPosterUrl,
  type CollinsMedia,
  type CollinsRichSpan,
} from "@/content/work/collins";
import { CollinsImage, CollinsVideo } from "./collins-media";
import { CollinsModalSheet } from "./collins-modal-sheet";

function renderSpans(
  children: CollinsRichSpan[],
  markDefs: { key: string; href: string }[],
) {
  const markMap = new Map(markDefs.map((m) => [m.key, m.href]));
  return children.map((span, idx) => {
    let el: React.ReactNode = span.text;
    for (const mark of span.marks) {
      if (mark === "strong") el = <strong key={`s-${idx}`}>{el}</strong>;
      else if (mark === "em") el = <em key={`e-${idx}`}>{el}</em>;
      else if (markMap.has(mark)) {
        el = (
          <a key={`a-${idx}`} href={markMap.get(mark)} target="_blank" rel="noopener noreferrer">
            {el}
          </a>
        );
      }
    }
    return <span key={idx}>{el}</span>;
  });
}

function EmailCopyPill({
  label,
  email,
  success,
}: {
  label: string;
  email: string;
  success: string;
}) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="collins-story-cta">
      <button
        type="button"
        className="collins-email-pill"
        data-status={copied ? "success" : undefined}
        onClick={() => {
          void navigator.clipboard?.writeText(email).catch(() => {});
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2500);
        }}
      >
        <span className="p cta"><span>{label}</span></span>
        <span className="p email"><span>{email}</span></span>
        <span className="p success"><span>{success}</span></span>
      </button>
    </div>
  );
}

function PortableStoryCarousel({
  media,
  title,
  onSelect,
}: {
  media: CollinsMedia[];
  title: string;
  onSelect: (item: CollinsMedia) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, moved: false, startX: 0, scrollLeft: 0 });
  const [dragging, setDragging] = useState(false);

  const onPointerDown = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !trackRef.current) return;
    dragRef.current = { active: true, moved: false, startX: e.clientX, scrollLeft: trackRef.current.scrollLeft };
  }, []);

  const onPointerMove = useCallback((e: PointerEvent<HTMLDivElement>) => {
    const s = dragRef.current;
    const el = trackRef.current;
    if (!s.active || !el) return;
    const dx = e.clientX - s.startX;
    if (!s.moved && Math.abs(dx) < 5) return;
    if (!s.moved) {
      s.moved = true;
      setDragging(true);
      el.setPointerCapture(e.pointerId);
    }
    el.scrollLeft = s.scrollLeft - dx;
  }, []);

  const endDrag = useCallback((e: PointerEvent<HTMLDivElement>) => {
    const s = dragRef.current;
    if (!s.active) return;
    s.active = false;
    setDragging(false);
    if (trackRef.current?.hasPointerCapture?.(e.pointerId)) {
      trackRef.current.releasePointerCapture(e.pointerId);
    }
    window.setTimeout(() => {
      dragRef.current.moved = false;
    }, 0);
  }, []);

  return (
    <div
      ref={trackRef}
      className="collins-story-inline-carousel"
      data-dragging={dragging ? "true" : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {media.map((item, idx) => {
        const portrait = isPortraitMedia(item);
        return (
          <div
            key={`${item.id}-${idx}`}
            className="collins-story-inline-carousel__asset"
            data-orientation={portrait ? "portrait" : "landscape"}
            style={{ aspectRatio: `${item.width} / ${item.height}` }}
            onClick={() => {
              if (!dragRef.current.moved) onSelect(item);
            }}
          >
            {item.type === "image" ? (
              <CollinsImage
                media={item}
                altFallback={`${title} ${idx + 1}`}
                width={portrait ? 600 : 900}
                draggable={false}
              />
            ) : (
              <CollinsVideo media={item} altFallback={`${title} ${idx + 1}`} posterWidth={700} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function renderBodyNodes(
  nodes: CollinsStoryBodyNode[],
  title: string,
  onSelectMedia: (item: CollinsMedia) => void,
) {
  const out: React.ReactNode[] = [];
  let i = 0;

  while (i < nodes.length) {
    const node = nodes[i];

    // Group consecutive list items into <ul> or <ol>
    if (node.type === "block" && node.listItem) {
      const listType = node.listItem;
      const items: CollinsStoryBodyNode[] = [];
      while (i < nodes.length) {
        const cur = nodes[i];
        if (cur.type === "block" && cur.listItem === listType) {
          items.push(cur);
          i++;
        } else {
          break;
        }
      }
      const Tag = listType === "number" ? "ol" : "ul";
      out.push(
        <Tag key={`list-${i}`}>
          {items.map((li, liIdx) =>
            li.type === "block" ? <li key={liIdx}>{renderSpans(li.children, li.markDefs)}</li> : null,
          )}
        </Tag>,
      );
      continue;
    }

    if (node.type === "block") {
      const content = renderSpans(node.children, node.markDefs);
      if (node.style === "h2") out.push(<h2 key={`b-${i}`}>{content}</h2>);
      else if (node.style === "h3") out.push(<h3 key={`b-${i}`}>{content}</h3>);
      else if (node.style === "blockquote") out.push(<blockquote key={`b-${i}`}>{content}</blockquote>);
      else out.push(<p key={`b-${i}`}>{content}</p>);
    } else if (node.type === "image") {
      const orientation = isPortraitMedia(node.asset) ? "portrait" : "landscape";
      out.push(
        <figure key={`img-${i}`} data-orientation={orientation}>
          <CollinsImage
            media={node.asset}
            altFallback={node.caption || title}
            width={orientation === "landscape" ? 1244 : 600}
          />
          {node.caption && <figcaption>{node.caption}</figcaption>}
        </figure>,
      );
    } else if (node.type === "video") {
      const orientation = isPortraitMedia(node.asset) ? "portrait" : "landscape";
      out.push(
        <div
          key={`vid-${i}`}
          className="collins-story-video-block"
          data-orientation={orientation}
          style={{ aspectRatio: `${node.asset.width} / ${node.asset.height}` }}
        >
          <CollinsVideo
            media={node.asset}
            altFallback={title}
            posterWidth={1244}
            controls={Boolean(node.asset.controls)}
            playOnIntersect={!node.asset.controls}
          />
        </div>,
      );
    } else if (node.type === "carousel") {
      out.push(
        <PortableStoryCarousel
          key={`car-${i}`}
          media={node.media}
          title={title}
          onSelect={onSelectMedia}
        />,
      );
    } else if (node.type === "hr") {
      out.push(
        <hr
          key={`hr-${i}`}
          className="collins-story-page__hr"
          style={{ borderStyle: node.style || "dotted" }}
        />,
      );
    } else if (node.type === "button") {
      out.push(
        <div key={`btn-${i}`} className="collins-story-cta">
          <a href={node.url} target="_blank" rel="noopener noreferrer" className="collins-button">
            {node.label}
          </a>
        </div>,
      );
    } else if (node.type === "emailButton") {
      out.push(
        <EmailCopyPill
          key={`ebtn-${i}`}
          label={node.label}
          email={node.email}
          success={node.success}
        />,
      );
    }

    i++;
  }

  return out;
}

/**
 * COLLINS /story/[slug] article body inside StorySheetModal:
 * edge-to-1244px cover image, floating dark "Explore the gallery" pill with
 * 3 tilted stacked thumbnails opening a nested Level-2 GallerySheet + lightbox zoom,
 * 490px editorial text column, 1244px breakout landscape media & inline carousels.
 */
export function CollinsStorySheetArticle({ story }: { story: CollinsStoryDetail }) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [initialIndex, setInitialIndex] = useState(0);
  const [enlarged, setEnlarged] = useState<CollinsMedia | null>(null);
  const [zoomStyle, setZoomStyle] = useState<CSSProperties | undefined>(undefined);
  const contentRef = useRef<HTMLDivElement>(null);

  const galleryMedia = story.galleryMedia;

  const spans = useMemo(() => {
    const res = galleryMedia.map(() => 2);
    for (let i = 0; i < galleryMedia.length - 1; i++) {
      if (isPortraitMedia(galleryMedia[i]) && isPortraitMedia(galleryMedia[i + 1])) {
        res[i] = 1;
        res[i + 1] = 1;
        i++;
      }
    }
    return res;
  }, [galleryMedia]);

  useEffect(() => {
    if (!galleryOpen || initialIndex <= 0) return;
    const timer = window.setTimeout(() => {
      const child = contentRef.current?.children[initialIndex] as HTMLElement | undefined;
      child?.scrollIntoView({ behavior: "instant", block: "center", inline: "center" });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [galleryOpen, initialIndex]);

  useEffect(() => {
    if (!enlarged) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        setEnlarged(null);
        setZoomStyle(undefined);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [enlarged]);

  function openGalleryAt(item?: CollinsMedia) {
    const idx = item ? Math.max(0, galleryMedia.findIndex((m) => m.id === item.id)) : 0;
    setInitialIndex(idx);
    setGalleryOpen(true);
  }

  function openEnlarged(item: CollinsMedia) {
    if (enlarged === item) {
      setEnlarged(null);
      setZoomStyle(undefined);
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
    setZoomStyle({
      width: `${w}px`,
      height: `${h}px`,
      left: `calc(50% - ${w / 2}px)`,
      top: `calc(50% - ${h / 2}px)`,
    });
    setEnlarged(item);
  }

  return (
    <article className="collins-story-page__content">
      {story.coverImage && (
        <div className="collins-story-page__cover">
          <CollinsImage
            media={story.coverImage}
            altFallback={story.title}
            width={1462}
            loading="eager"
            className="collins-story-page__cover-img"
          />

          {galleryMedia.length > 1 && (
            <button
              type="button"
              className="collins-button collins-story-gallery-btn"
              data-theme="dark"
              onClick={() => openGalleryAt()}
            >
              <span>Explore the gallery</span>
              <div className="collins-story-gallery-btn__preview" aria-hidden="true">
                {galleryMedia.slice(0, 3).map((m, idx) =>
                  m.type === "image" ? (
                    <CollinsImage key={`${m.id}-${idx}`} media={m} width={120} />
                  ) : (
                    <img
                      key={`${m.id}-${idx}`}
                      src={muxPosterUrl(m.playbackId, 120)}
                      alt=""
                      loading="lazy"
                    />
                  ),
                )}
              </div>
            </button>
          )}
        </div>
      )}

      {story.tag && <small className="collins-story-page__tag">{story.tag}</small>}
      <h1>{story.title}</h1>

      {renderBodyNodes(story.body, story.title, openGalleryAt)}

      {galleryMedia.length > 1 && (
        <CollinsModalSheet
          open={galleryOpen}
          onClose={() => {
            setGalleryOpen(false);
            setEnlarged(null);
            setZoomStyle(undefined);
          }}
          theme="light"
          level={2}
          className={`collins-gallerysheet ${enlarged ? "collins-gallerysheet--zoomed" : ""}`.trim()}
          controlsInert={Boolean(enlarged)}
          ariaLabel={`${story.title} gallery`}
        >
          <div ref={contentRef} className="collins-gallerysheet__content">
            {galleryMedia.map((item, idx) => {
              const full = spans[idx] === 2;
              const isZoomed = enlarged === item;
              return (
                <div
                  key={`${item.id}-${idx}`}
                  className={`collins-gallerysheet__asset ${full ? "collins-gallerysheet__media--full" : ""}`.trim()}
                  role={!isZoomed ? "button" : undefined}
                  tabIndex={!isZoomed ? 0 : undefined}
                  inert={Boolean(enlarged && !isZoomed) || undefined}
                  aria-label={`Enlarge gallery asset ${idx + 1}`}
                  onClick={() => {
                    if (!enlarged) openEnlarged(item);
                  }}
                >
                  <div
                    className={`collins-asset-motion ${isZoomed ? "collins-asset-motion--enlarged" : ""}`.trim()}
                    style={
                      isZoomed
                        ? zoomStyle
                        : { aspectRatio: `${item.width} / ${item.height}` }
                    }
                  >
                    {item.type === "image" ? (
                      <CollinsImage
                        media={item}
                        altFallback={`${story.title} gallery ${idx + 1}`}
                        width={full ? 1400 : 750}
                        className="collins-gallerysheet__media"
                      />
                    ) : (
                      <CollinsVideo
                        media={item}
                        altFallback={`${story.title} gallery ${idx + 1}`}
                        posterWidth={960}
                        controls={isZoomed}
                        className="collins-gallerysheet__media"
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {enlarged && (
            <div
              className="collins-asset-backdrop"
              aria-hidden="true"
              onClick={() => {
                setEnlarged(null);
                setZoomStyle(undefined);
              }}
            />
          )}
        </CollinsModalSheet>
      )}
    </article>
  );
}
