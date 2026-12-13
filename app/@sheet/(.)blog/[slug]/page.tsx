import { notFound } from "next/navigation";
import { StorySheetModal } from "@/components/story-sheet";
import { StorySheetArticle } from "@/components/story-sheet-article";
import { resolveStoryDetail } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";

type Props = { params: Promise<{ slug: string }> };

export default async function InterceptedStoryPage({ params }: Props) {
  const { slug } = await params;
  const content = await readSiteContent();
  const detail = resolveStoryDetail(content, slug);
  if (!detail) notFound();
  const { post, service, related } = detail;

  return (
    <StorySheetModal slug={slug} mode="intercepted">
      <StorySheetArticle post={post} service={service} related={related} replaceLinks />
    </StorySheetModal>
  );
}
