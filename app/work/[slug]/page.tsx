import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollinsCaseDetailView } from "@/components/collins-case-detail";
import {
  muxPosterUrl,
  projectToCollinsDetail,
  sanityImageUrl,
  type RelatedCaseSummary,
} from "@/content/work/collins";
import { readCollinsDetail, readCollinsIndex } from "@/content/work/collins-server";
import { readSiteContent } from "@/lib/cms/site-content";
import { site } from "@/content/site";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const collins = await readCollinsDetail(slug);
  if (collins) {
    const path = `/work/${collins.slug}`;
    const ogImage = collins.coverImage
      ? sanityImageUrl(collins.coverImage.url, 1200)
      : collins.coverVideo
        ? muxPosterUrl(collins.coverVideo.playbackId, 1200)
        : undefined;
    return {
      title: collins.title,
      description: collins.caption || collins.excerpt,
      alternates: { canonical: path },
      openGraph: {
        url: path,
        title: `${collins.title} | ${site.name}`,
        description: collins.caption || collins.excerpt,
        images: ogImage ? [{ url: ogImage, alt: collins.title }] : undefined,
      },
      twitter: {
        card: "summary_large_image",
        images: ogImage ? [ogImage] : undefined,
      },
    };
  }

  const entry = (await readSiteContent()).projects.find((item) => item.slug === slug && item.published);
  if (!entry) notFound();
  const path = `/work/${entry.slug}`;
  return {
    title: entry.client,
    description: entry.headline,
    alternates: { canonical: path },
    openGraph: {
      url: path,
      title: `${entry.client} | ${site.name}`,
      description: entry.headline,
      images: [{ url: entry.image, alt: entry.alt }],
    },
    twitter: { card: "summary_large_image", images: [entry.image] },
  };
}

export default async function CasePage({ params }: Params) {
  const { slug } = await params;
  const [collinsDetail, collinsIndex, siteContent] = await Promise.all([
    readCollinsDetail(slug),
    readCollinsIndex(),
    readSiteContent(),
  ]);

  const indexMap = new Map(
    collinsIndex.cases
      .filter((c) => c.slug && !c.comingSoon)
      .map((c) => [c.slug, c]),
  );

  let detail = collinsDetail;
  if (!detail) {
    const entry = siteContent.projects.find((item) => item.slug === slug && item.published);
    if (!entry) notFound();
    detail = projectToCollinsDetail(entry, collinsIndex.cases);
  }

  const relatedPool: RelatedCaseSummary[] = [];
  const seenSlugs = new Set<string>([detail.slug]);

  for (const rSlug of detail.relatedSlugs) {
    if (seenSlugs.has(rSlug)) continue;
    const item = indexMap.get(rSlug);
    if (!item || (!item.coverImage && !item.coverVideo)) continue;
    seenSlugs.add(rSlug);
    relatedPool.push({
      id: item.id,
      slug: item.slug,
      title: item.title,
      coverImage: item.coverImage,
      coverVideo: item.coverVideo,
    });
    if (relatedPool.length >= 12) break;
  }

  if (relatedPool.length < 5) {
    for (const item of collinsIndex.cases) {
      if (!item.slug || item.comingSoon || seenSlugs.has(item.slug)) continue;
      if (!item.coverImage && !item.coverVideo) continue;
      seenSlugs.add(item.slug);
      relatedPool.push({
        id: item.id,
        slug: item.slug,
        title: item.title,
        coverImage: item.coverImage,
        coverVideo: item.coverVideo,
      });
      if (relatedPool.length >= 5) break;
    }
  }

  return (
    <main id="main" className="studio-case-detail">
      <CollinsCaseDetailView detail={detail} relatedPool={relatedPool} />
    </main>
  );
}
