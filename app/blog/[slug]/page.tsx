import { notFound } from "next/navigation";
import { BlogStoriesView } from "@/components/blog-stories-view";
import { ArticleArchive } from "@/components/blog-sections";
import { CollinsStorySheetArticle } from "@/components/collins-story-sheet-article";
import { StorySheetModal } from "@/components/story-sheet";
import { StorySheetArticle } from "@/components/story-sheet-article";
import { readCollinsStoriesIndex, readCollinsStoryDetail } from "@/content/stories/collins-server";
import { sanityImageUrl } from "@/content/work/collins";
import { resolveStoryDetail } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";
import { organizationId, pageMetadata, serializeSchema, siteUrl } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const collins = await readCollinsStoryDetail(slug);
  if (collins) {
    return pageMetadata({
      title: collins.title,
      description: collins.excerpt || collins.title,
      image: collins.coverImage
        ? { src: sanityImageUrl(collins.coverImage.url, 1200), alt: collins.title }
        : undefined,
      path: `/blog/${slug}`,
    });
  }

  const content = await readSiteContent();
  const detail = resolveStoryDetail(content, slug);
  if (!detail) notFound();
  const { post } = detail;
  return pageMetadata({ ...post, image: post.cover, path: `/blog/${slug}` });
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const [indexData, collinsStory] = await Promise.all([
    readCollinsStoriesIndex(),
    readCollinsStoryDetail(slug),
  ]);

  if (collinsStory) {
    return (
      <>
        <BlogStoriesView data={indexData}><ArticleArchive /></BlogStoriesView>
        <StorySheetModal slug={slug} mode="standalone">
          <CollinsStorySheetArticle story={collinsStory} />
        </StorySheetModal>
      </>
    );
  }

  const content = await readSiteContent();
  const detail = resolveStoryDetail(content, slug);
  if (!detail) notFound();
  const { post, service, related } = detail;

  const path = `/blog/${slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": new URL(path, siteUrl).href,
    mainEntityOfPage: new URL(path, siteUrl).href,
    headline: post.title,
    description: post.description,
    datePublished: post.published,
    author: { "@type": "Organization", name: post.author, url: new URL("/team", siteUrl).href },
    publisher: { "@id": organizationId },
    ...(post.cover ? { image: [new URL(post.cover.src, siteUrl).href] } : {}),
  };

  return (
    <>
      <BlogStoriesView data={indexData}><ArticleArchive /></BlogStoriesView>
      <StorySheetModal slug={slug} mode="standalone">
        <StorySheetArticle post={post} service={service} related={related} replaceLinks />
      </StorySheetModal>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} />
    </>
  );
}
