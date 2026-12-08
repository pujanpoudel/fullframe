"use client";

import Link from "next/link";
import { useCallback, useRef, useState, type PointerEvent, type ReactNode } from "react";
import type {
  CollinsStoriesIndexData,
  CollinsStoryCard,
  CollinsStoryTagGroup,
} from "@/content/stories/collins";
import { CollinsImage } from "./collins-media";
import { ScrollRevealText } from "./scroll-reveal-text";
import { StoriesHeroCarousel, type HeroSlide } from "./stories-hero-carousel";

function StoryCardItem({
  story,
  wasMoved,
}: {
  story: CollinsStoryCard;
  wasMoved?: () => boolean;
}) {
  const isLandscape = story.cardLayout === "landscape";
  const href = story.contentType === "article" ? `/blog/${story.slug}` : `/work/${story.slug}`;

  return (
    <article
      className="collins-ac-story-card"
      data-layout={story.cardLayout || "portrait"}
    >
      <div className="collins-ac-story-card__img">
        {story.coverImage && (
          <CollinsImage
            media={story.coverImage}
            altFallback={story.title}
            width={isLandscape ? 800 : 500}
            draggable={false}
          />
        )}
      </div>
      <div className="collins-ac-story-card__content">
        <h3>
          <Link
            href={href}
            scroll={story.contentType === "article" ? false : undefined}
            draggable={false}
            onClick={(e) => {
              if (wasMoved?.()) e.preventDefault();
            }}
          >
            {story.title}
          </Link>
        </h3>
        {story.excerpt && <p>{story.excerpt}</p>}
      </div>
    </article>
  );
}

function StoryTagSection({ group }: { group: CollinsStoryTagGroup }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ active: false, moved: false, startX: 0, scrollLeft: 0 });
  const [dragging, setDragging] = useState(false);

  const onPointerDown = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !trackRef.current) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      scrollLeft: trackRef.current.scrollLeft,
    };
  }, []);

  const onPointerMove = useCallback((e: PointerEvent<HTMLDivElement>) => {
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

  const endDrag = useCallback((e: PointerEvent<HTMLDivElement>) => {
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

  return (
    <section className="collins-ac-articles" aria-label={group.title}>
      <hgroup className="collins-ac-articles__head">
        <h2>{group.title}</h2>
        {group.description && <p>{group.description}</p>}
      </hgroup>

      {group.layout === "grid" ? (
        <div className="collins-ac-story-grid">
          {group.stories.map((story) => (
            <StoryCardItem key={story.id} story={story} />
          ))}
        </div>
      ) : (
        <div
          ref={trackRef}
          className="collins-ac-story-carousel"
          data-dragging={dragging ? "true" : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          {group.stories.map((story) => (
            <StoryCardItem key={story.id} story={story} wasMoved={wasMoved} />
          ))}
        </div>
      )}
    </section>
  );
}

/**
 * Arts & Culture / Stories index page matching https://wearecollins.com/arts-culture:
 * Hero head + 3:2 slideshow, Edmond de Goncourt scroll-fill Introduction,
 * and 5 curated sections (Collaborations 3-col grid + Gatherings, Leadership Sojourns,
 * Treehaus, Reflections horizontal drag-carousels).
 */
export function BlogStoriesView({ data, children }: { data: CollinsStoriesIndexData; children?: ReactNode }) {
  const heroSlides: HeroSlide[] = data.latestStories
    .filter((s) => s.coverImage)
    .map((s) => ({
      slug: s.slug,
      title: s.title,
      image: s.coverImage!.url,
      alt: s.coverImage!.alt || s.title,
      lqip: s.coverImage!.lqip,
    }));

  return (
    <main id="main" className="stories-index-page collins-ac-page">
      <section className="stories-page-hero">
        <hgroup className="stories-page-head">
          <h1>{data.title}</h1>
          <p>{data.subtitle}</p>
        </hgroup>
        <StoriesHeroCarousel stories={heroSlides} />
      </section>

      <section className="stories-intro-wrapper" aria-labelledby="stories-introduction">
        <hgroup>
          <h2 id="stories-introduction">{data.introLabel}</h2>
        </hgroup>
        <div className="stories-intro-statement">
          <ScrollRevealText text={data.introText} className="stories-intro-fill" />
        </div>
      </section>

      {children}
      {data.tags.map((group) => (
        <StoryTagSection key={group.id || group.title} group={group} />
      ))}
    </main>
  );
}
