"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";

const EASE = [0.19, 1, 0.22, 1] as const;

function useReducedMotionPref() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return reduced;
}

/** Fixed hairline reading progress indicator at the top of the viewport. */
export function BlogReadingProgress() {
  const reduced = useReducedMotionPref();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  if (reduced) return null;
  return <motion.div className="studio-blog-progress" style={{ scaleX }} aria-hidden="true" />;
}

/** Page-open staggered entrance for the article header and metadata. */
export function BlogHeroEntrance({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const reduced = useReducedMotionPref();
  if (reduced) return <>{children}</>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.85, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

/** Hero cover with page-open reveal and scroll-scrubbed zoom/parallax like COLLINS case studies. */
export function BlogCoverParallax({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotionPref();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const scale = useTransform(scrollYProgress, [0, 0.5, 1], [0.97, 1.03, 1.08]);
  const y = useTransform(scrollYProgress, [0, 1], ["-2%", "4%"]);

  if (reduced) {
    return <div className="studio-blog-cover">{children}</div>;
  }

  return (
    <motion.div
      ref={ref}
      className="studio-blog-cover"
      initial={{ opacity: 0, y: 36, clipPath: "inset(6% 0% 0% 0% round 1rem)" }}
      animate={{ opacity: 1, y: 0, clipPath: "inset(0% 0% 0% 0% round 1rem)" }}
      transition={{ duration: 0.95, delay: 0.16, ease: EASE }}
    >
      <motion.div className="studio-blog-cover-inner" style={{ scale, y }}>
        {children}
      </motion.div>
    </motion.div>
  );
}

/** Scroll-triggered rise-in reveal for article sections, visuals, and related cards. */
export function BlogScrollSection({
  children,
  id,
  className,
}: {
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  const reduced = useReducedMotionPref();
  if (reduced) {
    return (
      <section id={id} className={className}>
        {children}
      </section>
    );
  }

  return (
    <motion.section
      id={id}
      className={className}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.72, ease: EASE }}
    >
      {children}
    </motion.section>
  );
}
