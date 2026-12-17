"use client";

import { useEffect } from "react";

/**
 * Site-wide scroll reveal. Content blocks ease up and sharpen as they enter the screen, a few at a time.
 * Blocks already on screen when the page first loads are left alone, so server-rendered text never flickers.
 * Anything with its own motion (framer-motion inline styles) or inside [data-reveal-skip] is skipped.
 */
const targets = [
  ".studio-page-intro > *", ".studio-section-head", ".studio-program-row",
  ".pricing-controls", ".pricing-card", ".wedding-quote > header", ".wedding-quote-options > *", ".wedding-quote-summary",
  ".studio-packages-next", ".studio-team-hero-image", ".studio-page-overview > *", ".studio-team-card",
  ".studio-services-value", ".program-head", ".program-impact-card",
  ".studio-contact-actions", ".contact-form", ".inner-intro > *", ".inner-section", "details.service",
].join(",");
// The homepage and footer follow the reference site's motion, where these blocks don't reveal on scroll.
const exempt = ".studio-home, .studio-footer";
const stagger = 70;
const maxStagger = 6;
const duration = 1100;

export function StudioReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const root = document.querySelector(".studio-stage") ?? document.body;
    const seen = new WeakSet<Element>();
    const timers = new Set<number>();

    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left)
        .forEach((entry, index) => {
          const element = entry.target as HTMLElement;
          observer.unobserve(element);
          const delay = Math.min(index, maxStagger) * stagger;
          element.style.setProperty("--reveal-delay", `${delay}ms`);
          element.dataset.reveal = "in";
          // Hand the element back to its own styles and transitions once it has arrived.
          const timer = window.setTimeout(() => {
            timers.delete(timer);
            delete element.dataset.reveal;
            element.style.removeProperty("--reveal-delay");
          }, delay + duration);
          timers.add(timer);
        });
    }, { rootMargin: "0px 0px -8% 0px" });

    const scan = (firstPass: boolean) => {
      for (const element of root.querySelectorAll<HTMLElement>(targets)) {
        if (seen.has(element)) continue;
        seen.add(element);
        if (element.closest(`[data-reveal-skip], ${exempt}`) || element.style.transform || element.style.opacity) continue;
        if (firstPass && element.getBoundingClientRect().top < innerHeight) continue;
        element.dataset.reveal = "out";
        observer.observe(element);
      }
    };
    scan(true);

    // New pages and late content arrive as DOM changes. Mutation callbacks run before paint, so new blocks
    // are hidden before they are ever shown and then revealed, with no flash.
    // Batched to one scan per frame; animation frames still run before that frame is painted.
    let frame = 0;
    const mutations = new MutationObserver(() => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; scan(false); });
    });
    mutations.observe(root, { childList: true, subtree: true });

    return () => {
      mutations.disconnect();
      cancelAnimationFrame(frame);
      observer.disconnect();
      timers.forEach(clearTimeout);
      root.querySelectorAll<HTMLElement>("[data-reveal]").forEach(element => {
        delete element.dataset.reveal;
        element.style.removeProperty("--reveal-delay");
      });
    };
  }, []);
  return null;
}
