import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollinsCaseDetailView } from "@/components/collins-case-detail";
import { projectToCollinsDetail, projectToIndexItem } from "@/content/work/collins";
import { readSiteContent } from "@/lib/cms/site-content";
import { site } from "@/content/site";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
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
  const { projects } = await readSiteContent();
  const published = projects.filter(project => project.published);
  const entry = published.find(project => project.slug === slug);
  if (!entry) notFound();
  const relatedPool = published.filter(project => project.slug !== slug && project.image)
    .slice(0, 12).map(projectToIndexItem);

  return (
    <main id="main" className="studio-case-detail">
      <CollinsCaseDetailView detail={projectToCollinsDetail(entry)} relatedPool={relatedPool} project={entry} />
    </main>
  );
}
