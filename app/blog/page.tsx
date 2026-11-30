import { ArticleArchive } from "@/components/blog-sections";
import { StudioStories } from "@/components/studio-home";
import { blogCopy } from "@/content/blog";
import { pageMetadata } from "@/lib/seo";

import { readSiteContent } from "@/lib/cms/site-content";
import { storyHighlights } from "@/lib/cms/catalog";

const path = "/blog";
export const metadata = { ...pageMetadata({ title: "Stories", description: blogCopy.description, path }),
  alternates: { canonical: path, types: { "application/rss+xml": "/feed.xml" } } };

export default async function BlogPage() {
  const content = await readSiteContent();
  return <main id="main" className="studio-stories-page">
    <header className="studio-stories-page-intro">
      <h1>Stories</h1>
      <p>A closer look at the work.</p>
    </header>
    <StudioStories directory stories={storyHighlights(content)} />
    <section className="studio-stories-overview" aria-labelledby="stories-introduction">
      <h2 id="stories-introduction">Introduction</h2>
      <p>{blogCopy.description}</p>
    </section>
    <ArticleArchive />
  </main>;
}
