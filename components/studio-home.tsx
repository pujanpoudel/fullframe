"use client";

import Link from "next/link";
import { StudioCaseShelf } from "./studio-case-shelf";
import { StudioProgramList } from "./studio-program-list";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useInView } from "framer-motion";
import { homepageCopy, type featuredStories, type featuredServices } from "@/content/studio-home";
import type { Project, StudioContent } from "@/lib/cms/model";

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

function StudioReel({ src, poster }: { src: string; poster: string }) {
  const section = useRef<HTMLElement>(null);
  const preview = useRef<HTMLVideoElement>(null);
  const player = useRef<HTMLVideoElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const inView = useInView(section, { amount: 0.25 });
  const nearViewport = useInView(section, { margin: "160px 0px", once: true });
  useEffect(() => {
    const video = preview.current;
    if (!video) return;
    function syncPlayback() {
      if (src && inView && !open && reduced === false && document.visibilityState === "visible") {
        void video!.play().catch(() => {});
      } else video!.pause();
    }
    syncPlayback();
    document.addEventListener("visibilitychange", syncPlayback);
    return () => document.removeEventListener("visibilitychange", syncPlayback);
  }, [src, inView, open, reduced]);
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);
  function close() {
    player.current?.pause();
    setOpen(false);
  }
  return <section className="studio-reel" ref={section} aria-label="Studio reel">
    <button className="studio-reel-preview"
      aria-label="Play studio reel" disabled={!src}
      onClick={() => { dialog.current?.showModal(); setOpen(true); player.current?.play().catch(() => {}); }}>
      <video ref={preview} src={src || undefined} poster={poster} playsInline muted loop
        preload={nearViewport && reduced === false ? "metadata" : "none"} aria-hidden="true" />
    </button>
    <dialog ref={dialog} className="studio-reel-dialog" aria-label="Studio reel" onClose={close}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <button className="studio-circle" onClick={() => dialog.current?.close()} aria-label="Close reel">×</button>
      <video ref={player} src={src || undefined} poster={poster} controls playsInline preload="none" />
    </dialog>
  </section>;
}

export function StudioStories({ directory = false, description = homepageCopy.storiesTitle, stories }: { directory?: boolean; description?: string; stories: typeof featuredStories }) {
  const [position, setIndex] = useState(0);
  const index = Math.min(position, Math.max(0, stories.length - 1));
  const [paused, setPaused] = useState(false);
  const [storyLinkFocused, setStoryLinkFocused] = useState(false);
  const [documentVisible, setDocumentVisible] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.2 });
  useEffect(() => {
    const update = () => setDocumentVisible(document.visibilityState === "visible");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    const node = backdrop.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && entry.boundingClientRect.bottom > 0) return;
      setRevealed(true);
      observer.disconnect();
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [directory]);
  const reduced = useReducedMotion();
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
    data-reveal={directory ? undefined : revealed} style={{
      "--story-surface": stories[index].background,
    } as CSSProperties}>
    {!directory && <div className="studio-stories-copy">
      <SectionHead title="Stories" description={description} href="/blog" action="Read the stories" />
    </div>}
    <div className="studio-story-media">
      {stories.map((story, i) => <img key={story.slug} src={story.image} alt={story.alt}
        loading={directory && i === 0 ? "eager" : "lazy"} decoding="async"
        aria-hidden={index !== i} data-active={index === i} />)}
      {stories.length > 1 && <div className="studio-story-hit-areas">
        <button aria-label="Previous story" onClick={() => move(-1)} />
        <button aria-label="Next story" onClick={() => move(1)} />
      </div>}
      <Link key={index} className="studio-pill studio-story-link" href={`/blog/${stories[index].slug}`}
        onFocus={() => setStoryLinkFocused(true)} onBlur={() => setStoryLinkFocused(false)}>
        {stories[index].title}
      </Link>
    </div>
    {stories.length > 1 && <div className="studio-story-nav" role="group" aria-label="Choose a story">
      {stories.map((story, i) => <button key={story.slug} aria-label={story.title} aria-pressed={index === i}
        onClick={() => setIndex(i)}><span className={index === i && playing ? "story-progress" : undefined} /></button>)}
      <button className="story-pause" onClick={() => setPaused(!paused)} aria-label={paused ? "Play slideshow" : "Pause slideshow"}>{paused ? "▶" : "Ⅱ"}</button>
    </div>}
  </section>;
  return directory ? panel : <div className="studio-stories-backdrop" ref={backdrop}>{panel}</div>;
}

export function StudioHome({ content, stories, programs, serviceCount }: { content: StudioContent; stories: typeof featuredStories; programs: typeof featuredServices; serviceCount: number }) {
  const caseSection = useRef<HTMLDivElement>(null);
  const [dark, setDark] = useState(false);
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
    <section className="studio-hero">
      <h1>{content.headline}</h1>
      <div className="studio-intro-scroll"><p className="studio-signature">{content.introduction}</p></div>
    </section>
    <StudioReel src={content.reel} poster={content.reelPoster} />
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
