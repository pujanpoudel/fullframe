import { homepageCopy } from "@/content/studio-home";
import { serviceHighlights, storyHighlights, studioServices } from "@/lib/cms/catalog";
import { readPublishedContent } from "@/lib/cms/published-content";
import { footerSocialLinks } from "@/lib/social-links";

export async function GET() {
  const content = await readPublishedContent();
  return Response.json({
    headline: content.headline,
    introduction: content.introduction,
    location: content.location,
    reel: content.reel,
    reelPoster: content.reelPoster,
    projectsTitle: content.projectsTitle,
    programsTitle: content.programsTitle,
    storiesTitle: content.storiesTitle || homepageCopy.storiesTitle,
    socials: footerSocialLinks(content.socialProfiles),
    servicesCount: studioServices(content).length,
    services: serviceHighlights(content),
    stories: storyHighlights(content),
    projects: content.projects.filter(project => project.published).map(project => ({
      slug: project.slug,
      client: project.client,
      image: project.image,
      alt: project.alt,
      video: project.video?.src,
    })),
  }, { headers: { "Cache-Control": "no-store" } });
}
