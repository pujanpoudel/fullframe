"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";

type Entry = {
  slug: string; title: string; description: string; topic: string;
  date: string; published: string; minutes: number; cover?: { src: string; alt: string };
};

export function BlogIndex({ entries, copy }: {
  entries: Entry[];
  copy: { search: string; searchPlaceholder: string; empty: string };
}) {
  const [search, setSearch] = useState("");
  const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const results = entries.filter((entry) => {
    const text = `${entry.title} ${entry.description} ${entry.topic}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return <>
    <label className="blog-search">
      <span>{copy.search}</span>
      <input type="search" placeholder={copy.searchPlaceholder} value={search} maxLength={120} onChange={(event) => setSearch(event.target.value)} />
    </label>
    <p className="sr-only" aria-live="polite">{results.length} {results.length === 1 ? "article" : "articles"}</p>
    {results.length ? <div className="blog-grid">
      {results.map(({ slug, title, description, topic, date, published, minutes, cover }) => <article key={slug} className="blog-card">
        {cover && <div className="blog-card-cover">
          <Image src={cover.src} alt={cover.alt} fill sizes="(max-width: 599px) 90vw, (max-width: 959px) 45vw, 400px" />
        </div>}
        <div className="blog-card-body">
          <p className="blog-card-meta">{topic} · {minutes} min read</p>
          <h3><Link href={`/blog/${slug}`}>{title}</Link></h3>
          <p>{description}</p>
          <time dateTime={published}>{date}</time>
        </div>
      </article>)}
    </div> : <p className="inner-callout">{copy.empty}</p>}
  </>;
}
