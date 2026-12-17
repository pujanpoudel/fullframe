import { notFound } from "next/navigation";
import { BlogStoriesView } from "@/components/blog-stories-view";
import { StorySheetModal } from "@/components/story-sheet";
import { StorySheetArticle } from "@/components/story-sheet-article";
import { resolveStoryDetail, studioStories } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";
import { organizationId, pageMetadata, serializeSchema, siteUrl } from "@/lib/seo";
import { readPublishedContent } from "@/lib/cms/published-content";

type Props = { params: Promise<{ slug: string }> };

// Pre-built at deploy and refreshed when the admin publishes; the hourly refresh is a backup.
export const revalidate = 3600;
export async function generateStaticParams() {
  return studioStories(await readPublishedContent()).map(post => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const content = await readSiteContent();
  const detail = resolveStoryDetail(content, slug);
  if (!detail) notFound();
  const { post } = detail;
  return pageMetadata({ ...post, image: post.cover, path: `/blog/${slug}` });
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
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
      <BlogStoriesView backdrop />
      <StorySheetModal slug={slug} mode="standalone">
        <StorySheetArticle post={post} service={service} related={related} replaceLinks />
      </StorySheetModal>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} />
    </>
  );
}
