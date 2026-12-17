"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Item = { slug: string; title: string; brand?: string; format?: string; image: string };

// A horizontal row of projects. It scrolls with touch, trackpad or the arrow buttons,
// and the buttons only appear when the row is wider than the page.
export function WorkRail({ id, heading, items }: { id: string; heading: string; items: Item[] }) {
  const rail = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const list = rail.current;
    if (!list) return;
    const update = () => setEdges({
      start: list.scrollLeft <= 4,
      end: list.scrollLeft + list.clientWidth >= list.scrollWidth - 4,
    });
    update();
    list.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(list);
    return () => { list.removeEventListener("scroll", update); observer.disconnect(); };
  }, []);

  function move(direction: number) {
    const list = rail.current;
    const card = list?.firstElementChild as HTMLElement | null;
    if (!list || !card) return;
    const step = card.offsetWidth + parseFloat(getComputedStyle(list).columnGap || "0");
    list.scrollBy({ left: direction * step * Math.max(1, Math.floor(list.clientWidth / step) - 1), behavior: "smooth" });
  }

  const scrollable = !(edges.start && edges.end);

  return (
    <section className="work-detail__more" aria-labelledby={id}>
      <div className="work-detail__more-head">
        <h2 id={id}>{heading}</h2>
        <span className="work-detail__count">{items.length} {items.length === 1 ? "project" : "projects"}</span>
        {scrollable && (
          <div className="work-detail__rail-controls">
            <button type="button" aria-label="Previous projects" disabled={edges.start} onClick={() => move(-1)}>←</button>
            <button type="button" aria-label="Next projects" disabled={edges.end} onClick={() => move(1)}>→</button>
          </div>
        )}
      </div>
      <ul ref={rail} className="work-detail__rail">
        {items.map(item => (
          <li key={item.slug}>
            <Link href={`/work/${item.slug}`}>
              <img src={item.image} alt="" loading="lazy" decoding="async" />
              {item.brand && <span className="work-detail__card-brand">{item.brand}</span>}
              <h3>{item.title}</h3>
              {item.format && <span className="work-detail__card-format">{item.format}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
