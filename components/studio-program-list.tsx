"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

type Program = { slug: string; name: string; description: string };

export function StudioProgramList({
  programs,
  underlineLastChild = false,
}: {
  programs: Program[];
  underlineLastChild?: boolean;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const [hoverIndex, setHoverIndex] = useState(0);

  const syncHighlight = useCallback((row: HTMLLIElement | null) => {
    const list = listRef.current;
    if (!row || !list) return;
    list.style.setProperty("--program-highlight-top", `${row.offsetTop}px`);
    list.style.setProperty("--program-highlight-height", `${row.offsetHeight}px`);
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const rows = list.querySelectorAll<HTMLLIElement>(".studio-program-row");
    const target = rows[hoverIndex] ?? rows[0] ?? null;
    syncHighlight(target);

    const onResize = () => {
      const currentRows = list.querySelectorAll<HTMLLIElement>(".studio-program-row");
      syncHighlight(currentRows[hoverIndex] ?? currentRows[0] ?? null);
    };
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, [hoverIndex, programs.length, syncHighlight]);

  return (
    <ul
      className={underlineLastChild ? "studio-program-list underline-last-child" : "studio-program-list"}
      ref={listRef}
    >
      {programs.map(({ slug, name, description }, index) => (
        <li
          className={hoverIndex === index ? "studio-program-row hover" : "studio-program-row"}
          key={slug}
        >
          <Link
            href={`/services/${slug}`}
            onPointerEnter={(event) => {
              setHoverIndex(index);
              syncHighlight(event.currentTarget.parentElement as HTMLLIElement);
            }}
            onFocus={(event) => {
              setHoverIndex(index);
              syncHighlight(event.currentTarget.parentElement as HTMLLIElement);
            }}
          >
            <span className="studio-program-name">{name}</span>
            <span className="studio-program-description">{description}</span>
            <svg className="studio-program-arrow" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
              <path fill="currentColor" d="M9.7 6.6H0V5.4h9.7L5.14.84 6 0l6 6-6 6-.86-.84z" />
            </svg>
          </Link>
        </li>
      ))}
    </ul>
  );
}
