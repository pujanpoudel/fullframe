"use client";

import Link from "next/link";
import { StudioCaseShelf } from "./studio-case-shelf";
import { StudioProgramList } from "./studio-program-list";
import { Arrow } from "./ui";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useInView, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { homepageCopy, type featuredStories, type featuredServices } from "@/content/studio-home";
import type { Project, StudioContent } from "@/lib/cms/model";
import { CollinsHeroReel } from "./collins-hero-reel";

function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  return reduced;
}

function SectionHead({title, description, href, action = "Explore"}: {
  title: string; description: string; href?: string; action?: string;
}) {
  return <div className="studio-section-head">
    <h2>{title}</h2><p>{description}</p>
    {href && <Link href={href} className="studio-pill">{action}</Link>}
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

export function StudioStories({ directory = false, description = homepageCopy.storiesTitle, stories }: { directory?: boolean; description?: string; stories: typeof featuredStories }) {
  const [position, setIndex] = useState(0);
  const index = Math.min(position, Math.max(0, stories.length - 1));
  const [paused, setPaused] = useState(false);
  const [storyLinkFocused, setStoryLinkFocused] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);
  const ref = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: backdrop, offset: ["start end", "center center"] });

  useMotionValueEvent(scrollYProgress, "change", latest => {
    if (directory || reduced || !backdrop.current) return;
    backdrop.current.style.setProperty("--story-scroll", String(Math.min(1, Math.max(0, latest))));
  });

  useEffect(() => {
    if (directory || !backdrop.current) return;
    const value = reduced ? 1 : Math.min(1, Math.max(0, scrollYProgress.get()));
    backdrop.current.style.setProperty("--story-scroll", String(value));
  }, [directory, reduced, scrollYProgress]);

  useEffect(() => {
    const update = () => setDocumentVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  const playing = stories.length > 1 && inView && documentVisible && !paused && !storyLinkFocused && reduced === false;
  function move(direction: number) {
    setIndex(current => (current + direction + stories.length) % stories.length);
  }
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => setIndex(current => (current + 1) % stories.length), 8000);
    return () => window.clearTimeout(timer);
  }, [index, playing, stories.length]);
  if (!stories.length) return directory ? null : <section className="studio-section"><SectionHead title="Stories" description={description} href="/blog" action="Read the stories" /></section>;
  const panel = <section ref={ref} className={directory ? "studio-stories studio-stories-feature" : "studio-stories"} aria-label="Featured stories"
    style={{
      "--story-surface": stories[index].background,
    } as CSSProperties}>
    {!directory && <div className="studio-stories-copy">
      <SectionHead title="Stories" description={description} href="/blog" action="Read the stories" />
    </div>}
    {directory && <div className="studio-archive-feature-copy">
      <p>Featured story</p>
      <h2><Link href={`/blog/${stories[index].slug}`} onFocus={() => setStoryLinkFocused(true)} onBlur={() => setStoryLinkFocused(false)}>
        {stories[index].title} <Arrow diagonal />
      </Link></h2>
    </div>}
    <div className="studio-story-media">
      {stories.map((story, i) => <img key={story.slug} src={story.image} alt={story.alt}
        loading={directory && i === 0 ? "eager" : "lazy"} decoding="async"
        aria-hidden={index !== i} data-active={index === i} />)}
      {stories.length > 1 && <div className="studio-story-hit-areas">
        <button aria-label="Previous story" onClick={() => move(-1)} />
        <button aria-label={paused ? "Play slideshow" : "Pause slideshow"} aria-pressed={paused} onClick={() => setPaused(p => !p)} />
        <button aria-label="Next story" onClick={() => move(1)} />
      </div>}
      {!directory && <Link key={index} className="studio-pill studio-story-link" href={`/blog/${stories[index].slug}`}
        onFocus={() => setStoryLinkFocused(true)} onBlur={() => setStoryLinkFocused(false)}>
        <span>{stories[index].title}</span>
        <Arrow />
      </Link>}
    </div>
    {stories.length > 1 && <div className="studio-story-nav" role="group" aria-label="Choose a story">
      {stories.map((story, i) => <button key={story.slug} aria-label={story.title} aria-pressed={index === i}
        onClick={() => setIndex(i)}><span className={index === i ? "story-progress" : undefined} data-playing={playing} /></button>)}
    </div>}
  </section>;
  return directory ? panel : <div className="studio-stories-backdrop" ref={backdrop}>{panel}</div>;
}

export function StudioHome({ content, stories, programs, serviceCount }: { content: StudioContent; stories: typeof featuredStories; programs: typeof featuredServices; serviceCount: number }) {
  const heroRef = useRef<HTMLElement>(null);
  const caseSection = useRef<HTMLDivElement>(null);
  const [dark, setDark] = useState(false);
  const reduced = useReducedMotion();
  const { scrollYProgress: heroScroll } = useScroll({ target: heroRef, offset: ["start start", "end start"] });
  const introY = useTransform(heroScroll, [0, 0.7], [0, -64]);

  useEffect(() => {
    const node = caseSection.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      setDark(entry.isIntersecting || entry.boundingClientRect.top < 0);
    }, { rootMargin: "0px 0px -50% 0px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return <main id="main" className="studio-home" data-dark={dark}>
    <section className="studio-hero" ref={heroRef}>
      <h1>{content.headline}</h1>
      <motion.div className="studio-intro-scroll" style={reduced ? undefined : { y: introY }}>
        <p className="studio-signature">{content.introduction}</p>
      </motion.div>
    </section>
    <CollinsHeroReel src={content.reel} poster={content.reelPoster} heroRef={heroRef} />
    <section className="studio-section studio-programs">
      <SectionHead title="Services" description={content.programsTitle} href="/services" action="Explore services" />
      <StudioProgramList programs={programs} />
      <Link className="studio-underlink" href="/services">All services ({serviceCount}) <span aria-hidden="true">→</span></Link>
    </section>
    <div ref={caseSection}>
      <StudioCaseShelf projects={content.projects} description={content.projectsTitle} />
      <StudioStories stories={stories} description={content.storiesTitle || homepageCopy.storiesTitle} />
    </div>
  </main>;
}
