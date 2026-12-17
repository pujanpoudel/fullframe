import { StudioHome } from "@/components/studio-home";
import { readSiteContent } from "@/lib/cms/site-content";
import { serviceHighlights, storyHighlights, studioServices } from "@/lib/cms/catalog";
import { site } from "@/content/site";

export const metadata = {
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: site.name, title: site.name, description: site.description, url: "/" },
};

export default async function Home() {
  const content = await readSiteContent();
  const { stories, services, team, packages, projects, ...homepage } = content;
  const featuredProjects = projects.filter(project => project.published).slice(0, 8);
  return <StudioHome content={{ ...homepage, projects: featuredProjects }} stories={storyHighlights(content)}
    programs={serviceHighlights(content)} serviceCount={studioServices(content).length} />;
}
