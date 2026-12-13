import { blogCopy } from "@/content/blog";
import { storyHighlights } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";
import { ArticleArchive } from "./blog-sections";
import { StoriesHeroCarousel } from "./stories-hero-carousel";

export async function BlogStoriesView() {
  const stories = storyHighlights(await readSiteContent());

  return (
    <main id="main" className="stories-index-page collins-ac-page">
      <section className="stories-page-hero">
        <hgroup className="stories-page-head">
          <h1>{blogCopy.title}</h1>
          <p>{blogCopy.description}</p>
        </hgroup>
        <StoriesHeroCarousel stories={stories} />
      </section>
      <ArticleArchive />
    </main>
  );
}
