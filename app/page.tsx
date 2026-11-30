import { StudioHome } from "@/components/studio-home";
import { readSiteContent } from "@/lib/cms/site-content";
import { serviceHighlights, storyHighlights, studioServices } from "@/lib/cms/catalog";

export default async function Home() {
  const content = await readSiteContent();
  const { stories, services, team, packages, ...homepage } = content;
  return <StudioHome content={homepage} stories={storyHighlights(content)}
    programs={serviceHighlights(content)} serviceCount={studioServices(content).length} />;
}
