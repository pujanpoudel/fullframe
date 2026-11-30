import Link from "next/link";
import { blogCopy, formatDate, readingMinutes, topics, type Topic } from "@/content/blog";
import { BlogIndex } from "./blog-index";

import { studioStories } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";

export async function ArticleArchive({ topic }: { topic?: Topic }) {
  const entries = studioStories(await readSiteContent()).filter((post) => !topic || post.topic === topic).map((post) => ({
    slug: post.slug, title: post.title, description: post.description, topic: topics[post.topic],
    date: formatDate(post.published), published: post.published, minutes: readingMinutes(post), cover: post.cover,
  }));

  return <section className="studio-article-archive" id="articles" aria-label={topic ? `${topics[topic]} stories` : blogCopy.archive}>
    {!topic && <h2>{blogCopy.archive}</h2>}
    <nav className="topic-nav" aria-label={blogCopy.topic}>
      <Link href="/blog#articles" aria-current={!topic ? "page" : undefined}>{blogCopy.archive}</Link>
      {Object.entries(topics).map(([key, label]) => <Link key={key} href={`/blog/topic/${key}#articles`} aria-current={key === topic ? "page" : undefined}>{label}</Link>)}
    </nav>
    <BlogIndex entries={entries} copy={blogCopy} />
  </section>;
}
