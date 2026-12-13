"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { StudioProgramList } from "./studio-program-list";

const DESKTOP_OFFSETS = [0, 200, 100, 200, 300, 300, 100, 0, 100, 150];
const PORTRAIT_OFFSETS = [0, 50, 50, 75, 120, 0, 0, 0, 0, 0];

const deliverables = [
  "Campaign films and social cutdowns",
  "Brand identity and creative direction",
  "Websites and landing pages",
  "Content planning and publishing",
  "Paid media and local search",
  "Reporting and customer follow-up",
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
  heroImages,
  programs,
}: {
  description: string;
  heroImages: { src: string; alt: string }[];
  programs: { slug: string; name: string; description: string }[];
}) {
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
    <main id="main" className="studio-program-directory" data-scroll-theme={scrollTheme}>
      <div className="studio-programs-hero" ref={heroRef} data-has-images={heroImages.length > 0}>
        <div className="studio-programs-head">
          <hgroup>
            <h1>Services</h1>
            <p>{description}</p>
          </hgroup>
          <a className="studio-pill" href="#services-list">Browse services</a>
        </div>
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

      <section className="studio-services-value" aria-labelledby="services-deliverables">
        <p id="services-deliverables">What we make</p>
        <ul ref={valueListRef}>
          {deliverables.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section id="services-list" ref={exploreRef} className="studio-explore-programs" data-theme="alt" aria-labelledby="services-list-heading">
        <hgroup className="studio-head-group">
          <h2 className="secondary" id="services-list-heading">Explore our services</h2>
        </hgroup>
        <StudioProgramList programs={programs} />
      </section>

      <section ref={capabilitiesRef} className="studio-capabilities" data-theme="dark" aria-labelledby="capabilities-heading">
        <div className="studio-capabilities__content">
          <h2 id="capabilities-heading" className="studio-capabilities__title">
            Planning a launch or ongoing campaign?
          </h2>
          <div className="studio-capabilities__body">
            <p>
              Tell us what you’re making, when it needs to go live, and which channels it needs to work across.
            </p>
            <div className="studio-service-actions">
              <Link className="studio-pill" href="/contact">Discuss your project</Link>
              <Link className="studio-pill" href="/work">View the portfolio</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
