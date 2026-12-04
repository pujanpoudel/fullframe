"use client";

import { motion } from "framer-motion";
import type { BlogVisual } from "@/content/blog";

const EASE = [0.19, 1, 0.22, 1] as const;

/** Renders editorial charts, diagrams, stat grids, and frame guides with scroll-triggered motion. */
export function BlogVisualBlock({ visual }: { visual: BlogVisual }) {
  return (
    <motion.figure
      className="blog-visual"
      aria-label={visual.title}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.7, ease: EASE }}
    >
      <figcaption className="blog-visual-head">
        <span className="mono muted">{visual.eyebrow}</span>
        <h3>{visual.title}</h3>
        {visual.subtitle && <p className="muted">{visual.subtitle}</p>}
      </figcaption>

      {visual.kind === "bars" && (
        <div className="blog-bars" role="list">
          {visual.items.map((item, idx) => (
            <div key={item.label} className="blog-bar-row" role="listitem">
              <div className="blog-bar-meta">
                <span className="blog-bar-label">{item.label}</span>
                <span className="mono blog-bar-val">{item.display}</span>
              </div>
              <div className="blog-bar-track" aria-hidden="true">
                <motion.div
                  className="blog-bar-fill"
                  data-highlight={item.highlight ? "true" : undefined}
                  style={{ width: `${Math.max(4, Math.min(100, item.value))}%`, transformOrigin: "left center" }}
                  initial={{ scaleX: 0 }}
                  whileInView={{ scaleX: 1 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.75, delay: idx * 0.08, ease: EASE }}
                />
              </div>
              {item.note && <p className="blog-bar-note muted">{item.note}</p>}
            </div>
          ))}
        </div>
      )}

      {visual.kind === "flow" && (
        <ol className="blog-flow">
          {visual.steps.map((step, idx) => (
            <motion.li
              key={step.title}
              className="blog-flow-step"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE }}
            >
              <span className="mono blog-flow-tag">
                {String(idx + 1).padStart(2, "0")} · {step.tag}
              </span>
              <strong>{step.title}</strong>
              <p>{step.detail}</p>
              {step.metric && <span className="mono blog-flow-metric">{step.metric}</span>}
            </motion.li>
          ))}
        </ol>
      )}

      {visual.kind === "stats" && (
        <div className="blog-stats">
          {visual.cards.map((card, idx) => (
            <motion.div
              key={card.label}
              className="blog-stat-card"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE }}
            >
              <span className="blog-stat-value display">{card.value}</span>
              <span className="mono blog-stat-label">{card.label}</span>
              <p>{card.detail}</p>
            </motion.div>
          ))}
        </div>
      )}

      {visual.kind === "frames" && (
        <div className="blog-frames">
          {visual.frames.map((frame, idx) => (
            <motion.div
              key={frame.label}
              className="blog-frame-card"
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.55, delay: idx * 0.07, ease: EASE }}
            >
              <div className="blog-frame-stage">
                <div
                  className="blog-frame-box"
                  style={{
                    aspectRatio: frame.aspect,
                    background: frame.swatch ?? "var(--bg)",
                  }}
                >
                  <span className="mono">{frame.ratio}</span>
                </div>
              </div>
              <strong>{frame.label}</strong>
              <p className="muted">{frame.detail}</p>
            </motion.div>
          ))}
        </div>
      )}

      {visual.caption && <p className="blog-visual-caption mono muted">{visual.caption}</p>}
    </motion.figure>
  );
}
