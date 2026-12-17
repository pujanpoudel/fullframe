import { StudioServicesPage } from "@/components/studio-services-page";
import { servicePageCopy as copy } from "@/content/service-pages";
import { portfolioProjects } from "@/content/work/portfolio";
import { pageMetadata } from "@/lib/seo";
import { studioServices } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";

const path = "/services";
export const metadata = pageMetadata({ title: "Marketing, Social Media & Video Services in Kathmandu", description: copy.description, path });

export default async function ServicesPage() {
  const content = await readSiteContent();
  const servicePages = studioServices(content);
  const programs = servicePages.map(({ slug, name, outcome }) => ({
    slug,
    name,
    description: outcome,
  }));
  const heroImages = portfolioProjects(content.projects)
    .filter(project => project.image)
    .slice(0, 10)
    .map(project => ({ src: project.image, alt: project.alt }));

  return (
    <StudioServicesPage
      description={copy.description}
      heroImages={heroImages}
      programs={programs}
    />
  );
}
