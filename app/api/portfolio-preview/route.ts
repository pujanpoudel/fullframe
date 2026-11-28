import { featuredServices, featuredStories, homepageCopy } from "@/content/studio-home";
import { services } from "@/content/site";
import { readContent } from "@/lib/cms/store";
import { footerSocialLinks } from "@/lib/social-links";

export async function GET() {
  const content = await readContent();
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
    servicesCount: services.length,
    services: featuredServices,
    stories: featuredStories,
    projects: content.projects.filter(project => project.published).map(project => ({
      slug: project.slug,
      client: project.client,
      image: project.image,
      alt: project.alt,
      video: project.video?.src,
    })),
  }, { headers: { "Cache-Control": "no-store" } });
}
