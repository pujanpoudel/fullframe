"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import { sanityImageUrl } from "@/content/work/collins";

export type HeroSlide = {
  slug: string;
  title: string;
  image: string;
  alt: string;
  lqip?: string;
};

function ExpandArrow() {
  return (
    <svg className="stories-expand-arrow" viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <path d="M8 1H13V6" stroke="currentColor" strokeWidth="2" />
      <path d="M1 8V13H6" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

/**
 * Full-width 3:2 (2:3 on mobile) hero slideshow matching COLLINS /arts-culture:
 * cross-fading zoom images, 8s progress bars bottom-left, frosted translucent pill bottom-right.
 */
export function StoriesHeroCarousel({ stories }: { stories: HeroSlide[] }) {
  const [position, setPosition] = useState(0);
  const index = Math.min(position, Math.max(0, stories.length - 1));
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2 });

  useEffect(() => {
    const pref = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(pref.matches);
    update();
    pref.addEventListener("change", update);
    return () => pref.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const update = () => setVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const playing = stories.length > 1 && inView && visible && !paused && !focused && !reduced;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setPosition((current) => (current + 1) % stories.length);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [index, playing, stories.length]);

  if (!stories.length) return null;

  const move = (direction: number) => {
    setPosition((current) => (current + direction + stories.length) % stories.length);
  };

  return (
    <div ref={ref} className="stories-hero-carousel" aria-label="Featured stories">
      <div className="stories-hero-images">
        {stories.map((story, i) => (
          <img
            key={story.slug}
            src={sanityImageUrl(story.image, 1600, 82)}
            alt={story.alt}
            loading={i === 0 ? "eager" : "lazy"}
            decoding="async"
            aria-hidden={index !== i}
            data-active={index === i}
            style={
              story.lqip
                ? { backgroundImage: `url(${story.lqip})`, backgroundSize: "cover", backgroundPosition: "center" }
                : undefined
            }
          />
        ))}
      </div>

      {stories.length > 1 && (
        <div className="stories-hero-controls">
          <button type="button" aria-label="Previous story" onClick={() => move(-1)} />
          <button
            type="button"
            aria-label={paused ? "Play slideshow" : "Pause slideshow"}
            aria-pressed={paused}
            onClick={() => setPaused((value) => !value)}
          />
          <button type="button" aria-label="Next story" onClick={() => move(1)} />
        </div>
      )}

      <div className="stories-hero-shell">
        {stories.length > 1 && (
          <div className="stories-hero-nav" role="group" aria-label="Choose a story">
            {stories.map((story, i) => (
              <button
                key={story.slug}
                type="button"
                aria-label={story.title}
                aria-pressed={index === i}
                onClick={() => setPosition(i)}
              >
                <span className={index === i ? "stories-hero-progress" : undefined} data-playing={playing} />
              </button>
            ))}
          </div>
        )}

        <div className="stories-hero-links">
          <Link
            key={stories[index].slug}
            href={`/blog/${stories[index].slug}`}
            scroll={false}
            className="stories-translucent-pill"
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          >
            <span>{stories[index].title}</span>
            <ExpandArrow />
          </Link>
        </div>
      </div>
    </div>
  );
}
