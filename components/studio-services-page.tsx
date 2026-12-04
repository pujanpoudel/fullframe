"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { StudioProgramList } from "./studio-program-list";

const heroImages = [
  { src: "/work/ember-roast.webp", alt: "Ember Roast brand photography" },
  { src: "/work/blue-hour-installation.webp", alt: "Blue Hour spatial light installation" },
  { src: "/work/switchback-cycling.webp", alt: "Switchback Cycling campaign frame" },
  { src: "/work/citrus.webp", alt: "Citrus Club beverage direction" },
  { src: "/work/form.webp", alt: "Form & Field architectural photography" },
  { src: "/work/ridgeline.webp", alt: "Ridgeline Outdoors editorial frame" },
  { src: "/work/studio-concepts-poster.webp", alt: "Fullframe Studio concepts poster" },
  { src: "/blog/brand-photography-brief.jpg", alt: "Editorial photography direction" },
  { src: "/blog/local-seo-kathmandu.jpg", alt: "Kathmandu brand architecture" },
  { src: "/blog/meta-ads-budgeting.jpg", alt: "Campaign strategy composition" },
];

const DESKTOP_OFFSETS = [0, 200, 100, 200, 300, 300, 100, 0, 100, 150];
const PORTRAIT_OFFSETS = [0, 50, 50, 75, 120, 0, 0, 0, 0, 0];

const outcomes = [
  "Establish Market Distinction",
  "Create Cultural Relevance",
  "Command Premium Attention",
  "Unify Your Brand Signals",
  "Accelerate Growth",
  "Open Market Opportunity",
];

function ParallaxHeroCard({
  img,
  index,
  progress,
  offsetY,
  reduced,
}: {
  img: { src: string; alt: string };
  index: number;
  progress: MotionValue<number>;
  offsetY: number;
  reduced: boolean;
}) {
  const y = useTransform(progress, [0, 1], [0, offsetY]);

  return (
    <div className="studio-programs-img" style={{ "--index": index } as CSSProperties}>
      {reduced || offsetY === 0 ? (
        <img
          src={img.src}
          alt={img.alt}
          width={400}
          height={500}
          loading={index < 4 ? "eager" : "lazy"}
          decoding="async"
        />
      ) : (
        <motion.img
          src={img.src}
          alt={img.alt}
          width={400}
          height={500}
          loading={index < 4 ? "eager" : "lazy"}
          decoding="async"
          style={{ y }}
        />
      )}
    </div>
  );
}

export function StudioServicesPage({
  description,
  programs,
  capabilitiesTitle,
}: {
  description: string;
  programs: { slug: string; name: string; description: string }[];
  capabilitiesTitle: string;
}) {
  const pageRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const valueListRef = useRef<HTMLUListElement>(null);
  const exploreRef = useRef<HTMLElement>(null);
  const capabilitiesRef = useRef<HTMLElement>(null);

  const [reduced, setReduced] = useState(false);
  const [portraitMobile, setPortraitMobile] = useState(false);
  const [scrollTheme, setScrollTheme] = useState<"light" | "alt" | "dark">("light");

  useEffect(() => {
    const pref = matchMedia("(prefers-reduced-motion: reduce)");
    const updatePref = () => setReduced(pref.matches);
    const updateSize = () => setPortraitMobile(window.innerWidth < 768 && window.innerWidth < window.innerHeight);
    updatePref();
    updateSize();
    pref.addEventListener("change", updatePref);
    window.addEventListener("resize", updateSize, { passive: true });
    return () => {
      pref.removeEventListener("change", updatePref);
      window.removeEventListener("resize", updateSize);
    };
  }, []);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ["end end", "end start"],
  });

  useEffect(() => {
    const list = valueListRef.current;
    if (!list) return;
    const items = [...list.querySelectorAll("li")];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle("in-view", entry.isIntersecting);
        }
      },
      { rootMargin: "-50% 0% -49.9% 0%", threshold: 0.01 }
    );
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const explore = exploreRef.current;
    const capabilities = capabilitiesRef.current;
    if (!explore || !capabilities) return;

    const syncTheme = () => {
      if (capabilities.getBoundingClientRect().top <= 0) {
        setScrollTheme("dark");
      } else if (explore.getBoundingClientRect().top <= 0) {
        setScrollTheme("alt");
      } else {
        setScrollTheme("light");
      }
    };

    const observer = new IntersectionObserver(syncTheme, {
      rootMargin: "0px 0px -100% 0px",
    });
    observer.observe(explore);
    observer.observe(capabilities);
    const raf = requestAnimationFrame(syncTheme);
    window.addEventListener("scroll", syncTheme, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("scroll", syncTheme);
    };
  }, []);

  const offsets = portraitMobile ? PORTRAIT_OFFSETS : DESKTOP_OFFSETS;

  return (
    <main id="main" ref={pageRef} className="studio-program-directory" data-scroll-theme={scrollTheme}>
      <div className="studio-programs-hero" ref={heroRef}>
        <hgroup className="studio-programs-head">
          <h1>Services</h1>
          <p>{description}</p>
        </hgroup>
        <div className="studio-programs-images">
          {heroImages.map((img, index) => (
            <ParallaxHeroCard
              key={img.src}
              img={img}
              index={index}
              progress={scrollYProgress}
              offsetY={offsets[index] ?? 0}
              reduced={reduced}
            />
          ))}
        </div>
      </div>

      <section className="studio-services-value" aria-labelledby="services-outcomes">
        <p id="services-outcomes">Our Services Deliver Impact</p>
        <ul ref={valueListRef}>
          {outcomes.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section ref={exploreRef} className="studio-explore-programs" data-theme="alt" aria-label="Services">
        <hgroup className="studio-head-group">
          <h2 className="secondary">Services</h2>
        </hgroup>
        <StudioProgramList programs={programs} />
      </section>

      <section ref={capabilitiesRef} className="studio-capabilities" data-theme="dark" aria-labelledby="capabilities-heading">
        <small>Capabilities</small>
        <div className="studio-capabilities__content">
          <h2 id="capabilities-heading" className="studio-capabilities__title">
            {capabilitiesTitle}
          </h2>
          <div className="studio-capabilities__body">
            <p>
              We partner with founders and marketing teams ready to move their brand upmarket—to become more
              differentiated, more desired, and more valuable.
            </p>
            <p>
              Real momentum takes more than media spend alone. More than design alone. We blend commercial logic with
              creative craft—uncovering what makes your offer unmistakable and building the films, identity and web
              systems to command it.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
