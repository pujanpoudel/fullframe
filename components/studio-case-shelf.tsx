"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import type { Project } from "@/lib/cms/model";

const portraitRatios = [2 / 3, 3 / 4, 4 / 5];

function ShelfCard({ project, index }: { project: Project; index: number }) {
  return <article className="studio-shelf-card"
    style={{
      "--shelf-ratio": portraitRatios[index % portraitRatios.length],
      "--shelf-delay": `${60 + Math.min(index, 4) * 45}ms`,
    } as React.CSSProperties}>
    <div className="studio-shelf-cover">
      {project.video
        ? <video src={project.video.src} poster={project.image} muted loop playsInline preload="none" aria-hidden="true" />
        : <img src={project.image} alt={project.alt} loading="lazy" decoding="async" draggable={false} />}
      <Link href={`/work/${project.slug}`} draggable={false}>
        <span className="sr-only">{project.client}</span>
      </Link>
    </div>
  </article>;
}

export function StudioCaseShelf({ projects, description }: { projects: Project[]; description: string }) {
  const shelf = useRef<HTMLDivElement>(null);
  const [entered, setEntered] = useState(false);
  const drag = useRef<{
    pointer: number;
    x: number;
    lastX: number;
    lastT: number;
    vx: number;
    left: number;
    target: number;
    moved: boolean;
  } | null>(null);
  const frame = useRef(0);
  const momentumFrame = useRef(0);
  const suppressClick = useRef(false);
  const visible = projects.filter(project => project.published);
  const hasProjects = visible.length > 0;
  useEffect(() => {
    const node = shelf.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => {
      setEntered(entry.isIntersecting || entry.boundingClientRect.bottom < 0);
    }, { rootMargin: "0px 0px 56px" });
    observer.observe(node);
    const videos = [...node.querySelectorAll("video")];
    const playing = new Set<HTMLVideoElement>();
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    function syncPlayback() {
      const allowPlayback = !reduced.matches && document.visibilityState === "visible";
      for (const video of videos) {
        if (allowPlayback && playing.has(video)) {
          if (video.paused) void video.play().catch(() => {});
        } else video.pause();
      }
    }
    const visibility = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const video = entry.target as HTMLVideoElement;
        if (entry.intersectionRatio >= .3) playing.add(video);
        else playing.delete(video);
      }
      syncPlayback();
    }, { threshold: .3 });
    videos.forEach(video => visibility.observe(video));
    reduced.addEventListener("change", syncPlayback);
    document.addEventListener("visibilitychange", syncPlayback);
    return () => {
      observer.disconnect();
      visibility.disconnect();
      reduced.removeEventListener("change", syncPlayback);
      document.removeEventListener("visibilitychange", syncPlayback);
      videos.forEach(video => video.pause());
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(momentumFrame.current);
      frame.current = 0;
      momentumFrame.current = 0;
    };
  }, [hasProjects, projects]);

  function move(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const delta = event.clientX - state.x;
    if (!state.moved && Math.abs(delta) < 5) return;
    const element = event.currentTarget;
    if (!state.moved) {
      state.moved = true;
      element.setPointerCapture(event.pointerId);
      element.dataset.dragging = "true";
    }
    const now = performance.now();
    const dt = Math.max(1, now - state.lastT);
    state.vx = ((state.lastX - event.clientX) / dt) * 16;
    state.lastX = event.clientX;
    state.lastT = now;
    state.target = state.left - delta;
    if (!frame.current) frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      element.scrollLeft = state.target;
    });
  }

  function release(event: PointerEvent<HTMLDivElement>) {
    const state = drag.current;
    if (!state || state.pointer !== event.pointerId) return;
    const element = event.currentTarget;
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    if (state.moved) element.scrollLeft = state.target;
    suppressClick.current = state.moved;
    let velocity = Math.max(-45, Math.min(45, state.vx * 1.1));
    drag.current = null;
    if (state.moved && Math.abs(velocity) > 0.6) {
      let prev = performance.now();
      const glide = (now: number) => {
        const dt = Math.min(32, Math.max(1, now - prev));
        prev = now;
        velocity *= Math.pow(0.92, dt / 16);
        element.scrollLeft += velocity * (dt / 16);
        if (Math.abs(velocity) > 0.35) {
          momentumFrame.current = requestAnimationFrame(glide);
        } else {
          momentumFrame.current = 0;
          delete element.dataset.dragging;
        }
      };
      momentumFrame.current = requestAnimationFrame(glide);
    } else {
      delete element.dataset.dragging;
    }
  }

  return <section className="studio-case-shelf" aria-labelledby="studio-case-heading">
    <div className="studio-section-head">
      <hgroup><h2 id="studio-case-heading">Case Studies</h2><p>{description}</p></hgroup>
      <Link href="/work" className="studio-pill">See the work</Link>
    </div>
    {hasProjects && <div className="studio-project-shelf" ref={shelf} data-entered={entered}
      onPointerDown={event => {
        if (event.pointerType === "mouse" && event.button === 0) {
          cancelAnimationFrame(momentumFrame.current);
          momentumFrame.current = 0;
          const left = event.currentTarget.scrollLeft;
          suppressClick.current = false;
          drag.current = {
            pointer: event.pointerId,
            x: event.clientX,
            lastX: event.clientX,
            lastT: performance.now(),
            vx: 0,
            left,
            target: left,
            moved: false,
          };
        }
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onPointerLeave={event => { if (!drag.current?.moved) release(event); }}
      onClickCapture={event => {
        if (suppressClick.current && event.detail > 0) { event.preventDefault(); event.stopPropagation(); }
        suppressClick.current = false;
      }}>
      {visible.map((project, index) => <ShelfCard key={project.slug} project={project} index={index} />)}
    </div>}
  </section>;
}
