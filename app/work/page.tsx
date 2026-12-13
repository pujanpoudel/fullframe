import { StudioWorkIndex } from "@/components/studio-work-index";
import { projectToIndexItem } from "@/content/work/collins";
import { portfolioProjects } from "@/content/work/portfolio";
import { readSiteContent } from "@/lib/cms/site-content";

export const metadata = {
  title: "Portfolio",
  description: "Explore the films and video projects in Fullframe Studio’s portfolio.",
  alternates: { canonical: "/work" },
};

export default async function WorkPage() {
  const content = await readSiteContent();
  const cases = portfolioProjects(content.projects).map(projectToIndexItem);

  return (
    <main id="main" className="studio-work-index">
      <StudioWorkIndex
        title="Portfolio"
        subtitle="Film and video by Fullframe Studio."
        cases={cases}
        placeholders={cases.slice(0, 3).map(project => project.title)}
      />
    </main>
  );
}
