import { blogCopy } from "@/content/blog";
import { storyHighlights } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";
import { ArticleArchive } from "./blog-sections";
import { StoriesHeroCarousel } from "./stories-hero-carousel";

export async function BlogStoriesView({ backdrop = false }: { backdrop?: boolean } = {}) {
  const stories = storyHighlights(await readSiteContent());
  // Behind a standalone article the list is only a backdrop, so the article keeps the page's one h1.
  const Title = backdrop ? "div" : "h1";

  return (
    <main id="main" className="stories-index-page collins-ac-page">
      <section className="stories-page-hero">
        <hgroup className="stories-page-head">
          <Title className="stories-page-title">{blogCopy.title}</Title>
          <p>{blogCopy.description}</p>
        </hgroup>
        <StoriesHeroCarousel stories={stories} />
      </section>
      <ArticleArchive />
    </main>
  );
}
