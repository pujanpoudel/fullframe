import { StudioServicesPage } from "@/components/studio-services-page";
import { servicePageCopy as copy } from "@/content/service-pages";
import { pageMetadata } from "@/lib/seo";
import { studioServices } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";

const path = "/services";
export const metadata = pageMetadata({ title: "Services", description: copy.description, path });

export default async function ServicesPage() {
  const servicePages = studioServices(await readSiteContent());
  const programs = servicePages.map(({ slug, name, outcome }) => ({
    slug,
    name,
    description: outcome,
  }));

  return (
    <StudioServicesPage
      description={copy.description}
      programs={programs}
      capabilitiesTitle={copy.directoryHeading}
    />
  );
}
