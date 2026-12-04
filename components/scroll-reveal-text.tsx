"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";

/**
 * Progressively fills editorial copy with a continuous left-to-right gradient sweep
 * matching COLLINS TextScrollFill.
 */
export function ScrollRevealText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.8", "start 0.2"],
  });

  const backgroundSize = useTransform(scrollYProgress, [0, 1], ["0% 100%", "200% 100%"]);
  const classes = className ? `text-scroll-fill ${className}` : "text-scroll-fill";

  if (reduced) {
    return (
      <div className={classes} data-noscroll="true">
        <p>
          <span>{text}</span>
        </p>
      </div>
    );
  }

  return (
    <div className={classes}>
      <p>
        <motion.span ref={ref} style={{ backgroundSize }}>
          {text}
        </motion.span>
      </p>
    </div>
  );
}
