import { StudioWorkIndex } from "@/components/studio-work-index";
import { projectToIndexItem } from "@/content/work/collins";
import { readCollinsIndex } from "@/content/work/collins-server";
import { readSiteContent } from "@/lib/cms/site-content";

export const metadata = {
  title: "Case Studies",
  description: "Design a future so irresistible, it becomes inevitable.",
};

export default async function WorkPage() {
  const [collinsIndex, content] = await Promise.all([readCollinsIndex(), readSiteContent()]);
  const collinsSlugs = new Set(collinsIndex.cases.map((c) => c.slug).filter(Boolean));
  const extraCmsCases = content.projects
    .filter((p) => p.published && !collinsSlugs.has(p.slug))
    .map((p, idx) => projectToIndexItem(p, idx));

  const cases = [...collinsIndex.cases, ...extraCmsCases];

  return (
    <main id="main" className="studio-work-index">
      <StudioWorkIndex
        title={collinsIndex.title}
        subtitle={collinsIndex.subtitle}
        cases={cases}
        placeholders={collinsIndex.queryPlaceholders}
      />
    </main>
  );
}
