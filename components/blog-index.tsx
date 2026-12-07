"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

type Entry = {
  slug: string;
  title: string;
  description: string;
  topic: string;
  date: string;
  published: string;
  minutes: number;
  cover?: { src: string; alt: string };
};

export function BlogIndex({
  entries,
  copy,
  filters,
}: {
  entries: Entry[];
  filters: ReactNode;
  copy: { search: string; searchPlaceholder: string; empty: string };
}) {
  const [search, setSearch] = useState("");
  const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = entries.filter((entry) => {
    const text = `${entry.title} ${entry.description} ${entry.topic}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <>
      <div className="stories-toolbar">
        {filters}
        <label className="stories-search">
          <span className="sr-only">{copy.search}</span>
          <input
            type="search"
            placeholder={copy.searchPlaceholder}
            value={search}
            maxLength={120}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>

      <p className="sr-only" aria-live="polite">
        {results.length} {results.length === 1 ? "article" : "articles"}
      </p>

      {results.length ? (
        <div className="stories-grid">
          {results.map(({ slug, title, description, topic, date, published, minutes, cover }) => (
            <article key={slug} className="stories-card" data-has-cover={Boolean(cover)}>
              <div className="stories-card-img">
                {cover && (
                  <Image
                    src={cover.src}
                    alt={cover.alt}
                    fill
                    sizes="(max-width: 539px) 92vw, (max-width: 959px) 46vw, 362px"
                  />
                )}
              </div>
              <div className="stories-card-content">
                <h3>
                  <Link href={`/blog/${slug}`} scroll={false} draggable={false}>
                    {title}
                  </Link>
                </h3>
                <p>{description}</p>
                <span className="stories-card-meta">
                  {topic} · {minutes} min read · <time dateTime={published}>{date}</time>
                </span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="stories-empty-wrap">
          <p className="inner-callout">{copy.empty}</p>
        </div>
      )}
    </>
  );
}
