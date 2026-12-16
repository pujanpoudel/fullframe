"use client";

import Link from "next/link";
import { StudioCaseShelf } from "./studio-case-shelf";
import { StudioProgramList } from "./studio-program-list";
import { Arrow } from "./ui";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { motion, useInView, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { homepageCopy, type featuredStories, type featuredServices } from "@/content/studio-home";
import type { Project, StudioContent } from "@/lib/cms/model";
import { CollinsHeroReel } from "./collins-hero-reel";
import { usePrefersReducedMotion } from "./collins-media";

function SectionHead({title, description, href, action = "Explore", actionControl}: {
  title: string; description: string; href?: string; action?: string; actionControl?: ReactNode;
}) {
  const link = href && <Link href={href} className="studio-pill">{action}</Link>;
  return <div className="studio-section-head">
    <h2>{title}</h2><p>{description}</p>
    {actionControl ? <div className="studio-story-actions">{link}{actionControl}</div> : link}
  </div>;
}

export function StudioProjects({ projects }: { projects: Project[] }) {
  const [mode, setMode] = useState<"Shelf" | "Spines">("Shelf");
  const [query, setQuery] = useState("");
  const visible = projects.filter(project => project.published &&
    [project.client, project.headline, ...project.services].join(" ").toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <div className="studio-index-controls">
      <div role="group" aria-label="Project view">
        {(["Shelf", "Spines"] as const).map(view =>
          <button key={view} aria-pressed={mode === view} onClick={() => setMode(view)}>{view}</button>
        )}
      </div>
      <input type="search" aria-label="Search case studies" placeholder="Search" value={query}
        onChange={event => setQuery(event.target.value)} />
    </div>
    <div className={mode === "Spines" ? "studio-project-grid studio-project-spines" : "studio-project-grid"}>
      {visible.map(project => <article className="studio-project" key={project.slug}>
        <Link href={`/work/${project.slug}`} className="studio-project-image" aria-label={project.client}>
          <img src={project.image} alt={project.alt} loading="lazy" />
          <span>{project.client}</span>
        </Link>
        <div className="studio-project-meta">
          <h3><Link href={`/work/${project.slug}`}>{project.client}</Link></h3>
          <p>{project.services.join(" / ")}</p>
        </div>
      </article>)}
    </div>
    {!visible.length && <p className="studio-empty" role="status">No projects found.</p>}
  </>;
}

function storyLuminance(background: string) {
  const [red, green, blue] = [1, 3, 5].map(offset => {
    const channel = Number.parseInt(background.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function StudioStories({ directory = false, description = homepageCopy.storiesTitle, stories }: { directory?: boolean; description?: string; stories: typeof featuredStories }) {
  const [position, setIndex] = useState(0);
  const index = Math.min(position, Math.max(0, stories.length - 1));
  const [paused, setPaused] = useState(false);
  const [storyLinkFocused, setStoryLinkFocused] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);
  const [imageStatuses, setImageStatuses] = useState(() => new Map<string, "ready" | "failed">());
  const imageStatus = imageStatuses.get(stories[index]?.image ?? "");
  const updateImageStatus = useCallback((image: HTMLImageElement | null) => {
    if (!image?.complete) return;
    const source = image.getAttribute("src");
    if (!source) return;
    const status = image.naturalWidth > 0 ? "ready" : "failed";
    setImageStatuses(current => current.get(source) === status ? current : new Map(current).set(source, status));
  }, []);
  const ref = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: backdrop, offset: ["start end", "center center"] });
  const smoothScroll = useSpring(scrollYProgress, { stiffness: 160, damping: 28, mass: 0.35 });

  useMotionValueEvent(smoothScroll, "change", latest => {
    if (directory || reduced || !backdrop.current) return;
    backdrop.current.style.setProperty("--story-scroll", String(Math.min(1, Math.max(0, latest))));
  });

  useEffect(() => {
    if (directory || !backdrop.current) return;
    const value = reduced ? 1 : Math.min(1, Math.max(0, smoothScroll.get()));
    backdrop.current.style.setProperty("--story-scroll", String(value));
  }, [directory, reduced, smoothScroll]);

  useEffect(() => {
    const update = () => setDocumentVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const playing = stories.length > 1 && imageStatus !== undefined && inView && documentVisible &&
    !paused && !storyLinkFocused && reduced === false;
  function move(direction: number) {
    setIndex(current => (current + direction + stories.length) % stories.length);
  }
  if (!stories.length) return directory ? null : <section className="studio-section"><SectionHead title="Stories" description={description} href="/blog" action="Read the stories" /></section>;
  const surface = stories[index].background;
  const luminance = storyLuminance(surface);
  const lightContrast = 1.05 / (luminance + 0.05);
  const darkContrast = (luminance + 0.05) / 0.05;
  const playbackControl = stories.length > 1 && <button type="button" className="studio-story-playback"
    aria-label={paused ? "Play slideshow" : "Pause slideshow"} onClick={() => setPaused(value => !value)}>
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <path d={paused ? "M5 3l8 5-8 5z" : "M4.5 3h2v10h-2zm5 0h2v10h-2z"} />
    </svg>
  </button>;
  const panel = <section ref={ref} className={directory ? "studio-stories studio-stories-feature" : "studio-stories"} aria-label="Featured stories"
    data-light-rail={lightContrast >= 3}
    style={{
      "--story-surface": surface,
      "--story-copy-ink": lightContrast > darkContrast ? "#fff" : "#000",
    } as CSSProperties}>
    {!directory && <div className="studio-stories-copy">
      <SectionHead title="Stories" description={description} href="/blog" action="Read the stories" actionControl={playbackControl} />
    </div>}
    {directory && <div className="studio-archive-feature-copy">
      <p>Featured story</p>
      <h2><Link href={`/blog/${stories[index].slug}`} scroll={false} onFocus={() => setStoryLinkFocused(true)} onBlur={() => setStoryLinkFocused(false)}>
        {stories[index].title} <Arrow diagonal />
      </Link></h2>
    </div>}
    <div className="studio-story-media" aria-busy={imageStatus === undefined}>
      {stories.map((story, i) => <img key={`${story.slug}:${story.image}`} src={story.image} alt={story.alt}
        loading={directory && i === 0 ? "eager" : "lazy"} decoding="async"
        ref={updateImageStatus} onLoad={event => updateImageStatus(event.currentTarget)}
        onError={event => updateImageStatus(event.currentTarget)}
        aria-hidden={index !== i || imageStatuses.get(story.image) === "failed"} data-active={index === i} />)}
      {imageStatus === undefined && <div className="studio-story-placeholder studio-story-skeleton" aria-hidden="true" />}
      {imageStatus === "failed" && <div className="studio-story-placeholder" role="status">Image unavailable</div>}
      {stories.length > 1 && <div className="studio-story-controls" role="group" aria-label="Slideshow controls"
        onKeyDown={event => {
          if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
          event.preventDefault();
          move(event.key === "ArrowLeft" ? -1 : 1);
        }}>
        <button type="button" aria-label="Previous story" onClick={() => move(-1)}><span><Arrow /></span></button>
        <button type="button" aria-label="Next story" onClick={() => move(1)}><span><Arrow /></span></button>
      </div>}
      {!directory && <Link key={index} className="studio-pill studio-story-link" href={`/blog/${stories[index].slug}`} scroll={false}
        onFocus={() => setStoryLinkFocused(true)} onBlur={() => setStoryLinkFocused(false)}>
        <span>{stories[index].title}</span>
        <Arrow />
      </Link>}
    </div>
    {stories.length > 1 && <div className="studio-story-nav" role="group" aria-label="Story playback">
      {stories.map((story, i) => <button key={story.slug} type="button" className="studio-story-step" aria-label={story.title} aria-pressed={index === i}
        onClick={() => setIndex(i)}>
        {index === i && <span className="story-progress" data-playing={playing} onAnimationEnd={() => {
          if (playing) move(1);
        }} />}
      </button>)}
      {directory && playbackControl}
    </div>}
  </section>;
  return directory ? panel : <div className="studio-stories-backdrop" ref={backdrop}>{panel}</div>;
}

export function StudioHome({ content, stories, programs, serviceCount }: { content: StudioContent; stories: typeof featuredStories; programs: typeof featuredServices; serviceCount: number }) {
  const heroRef = useRef<HTMLElement>(null);
  const caseSection = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress: heroScroll } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const smoothHero = useSpring(heroScroll, { stiffness: 180, damping: 30, mass: 0.3 });
  const introY = useTransform(smoothHero, [0, 0.7], [0, -64]);

  // Light to dark follows the scroll: the blend starts as the work shelf enters the bottom of the screen
  // and finishes once its top passes a third of the way up, so the page dims gradually instead of flipping.
  const { scrollYProgress: darkScroll } = useScroll({ target: caseSection, offset: ["start 100%", "start 30%"] });
  const darkSpring = useSpring(darkScroll, { stiffness: 70, damping: 22, mass: 0.6, restDelta: 0.0005 });
  const paintDark = useCallback((progress: number) => {
    const eased = progress * progress * (3 - 2 * progress); // smoothstep: soft at both ends
    const root = document.documentElement;
    root.style.setProperty("--studio-dark-amount", `${(eased * 100).toFixed(2)}%`);
    // A small dead zone stops the ink flickering when scrolling stops right at the midpoint.
    if (eased > 0.55) root.dataset.studioInk = "light";
    else if (eased < 0.45) delete root.dataset.studioInk;
  }, []);
  useMotionValueEvent(darkSpring, "change", value => { if (!reduced) paintDark(value); });
  useMotionValueEvent(darkScroll, "change", value => { if (reduced) paintDark(value); });
  useEffect(() => {
    // Start from the right shade when the page opens mid-scroll (back navigation, reload).
    paintDark(darkScroll.get());
    darkSpring.jump(darkScroll.get());
    return () => {
      document.documentElement.style.removeProperty("--studio-dark-amount");
      delete document.documentElement.dataset.studioInk;
    };
  }, [darkScroll, darkSpring, paintDark]);

  return <main id="main" className="studio-home">
    <section className="studio-hero" ref={heroRef}>
      <h1>{content.headline}</h1>
      <motion.div className="studio-intro-scroll" style={reduced ? undefined : { y: introY }}>
        <p className="studio-signature">{content.introduction}</p>
      </motion.div>
    </section>
    <CollinsHeroReel src={content.reel} poster={content.reelPoster} heroRef={heroRef} />
    <section className="studio-section studio-programs">
      <SectionHead title="Services" description={content.programsTitle} href="/services" action={`All ${serviceCount} services`} />
      <StudioProgramList programs={programs} />
    </section>
    <div ref={caseSection}>
      <StudioCaseShelf projects={content.projects} description={content.projectsTitle} />
      <StudioStories stories={stories} description={content.storiesTitle || homepageCopy.storiesTitle} />
    </div>
  </main>;
}
