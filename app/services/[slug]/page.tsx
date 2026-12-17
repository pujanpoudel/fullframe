import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ScrollRevealText } from "@/components/scroll-reveal-text";
import { StudioProgramList } from "@/components/studio-program-list";
import {
  ServiceDetailShell,
  ServiceHeroShowcase,
  ServiceImpactCarousel,
} from "@/components/studio-service-detail";
import { getServiceProgramProfile } from "@/content/service-pages";
import { portfolioProjects } from "@/content/work/portfolio";
import { areaServed, organizationId, pageMetadata, serializeSchema, siteUrl } from "@/lib/seo";
import { readSiteContent } from "@/lib/cms/site-content";
import { studioServices, studioStories } from "@/lib/cms/catalog";
import { readPublishedContent } from "@/lib/cms/published-content";

type Props = { params: Promise<{ slug: string }> };

// Pre-built at deploy and refreshed when the admin publishes; the hourly refresh is a backup.
export const revalidate = 3600;
export async function generateStaticParams() {
  return studioServices(await readPublishedContent()).map(service => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const content = await readSiteContent();
  const service = studioServices(content).find((item) => item.slug === slug);
  if (!service) notFound();
  return pageMetadata({ title: `${service.name} in Kathmandu, Nepal`, description: service.intro, path: `/services/${slug}` });
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const content = await readSiteContent();
  const allServices = studioServices(content);
  const service = allServices.find((item) => item.slug === slug);
  if (!service) notFound();

  const profile = getServiceProgramProfile(service);
  const showcaseWork = portfolioProjects(content.projects)
    .filter(project => project.image && project.services.includes(service.name))
    .slice(0, 3);
  const stories = new Map(studioStories(content).map(story => [`/blog/${story.slug}`, story]));
  const guides = profile.slides.flatMap(slide => {
    const story = stories.get(slide.href);
    if (!story) return [];
    return [{ ...slide, image: story.cover?.src || slide.image, alt: story.cover?.alt ?? slide.alt }];
  });
  const slides = [
    ...showcaseWork.map(project => ({
      image: project.image,
      alt: project.alt,
      label: project.client,
      href: `/work/${project.slug}`,
    })),
    ...guides,
  ].slice(0, 4);
  const otherServices = allServices
    .filter((item) => item.slug !== slug)
    .map((item) => ({
      slug: item.slug,
      name: item.name,
      description: item.homeDescription || item.outcome,
    }));

  const path = `/services/${slug}`;
  const [question, answer] = service.faq;
  const hasFaq = Boolean(question?.trim() && answer?.trim());
  const schema = [{
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    serviceType: service.name,
    description: service.intro,
    url: new URL(path, siteUrl).href,
    provider: { "@id": organizationId },
    areaServed,
  }, ...(hasFaq ? [{
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [{ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } }],
  }] : [])];

  return (
    <ServiceDetailShell>
      <ServiceHeroShowcase
        eyebrow="Service"
        title={service.name}
        outcome={service.outcome}
        slides={slides}
      />

      <div className="program-meta-story-grid">
        <ScrollRevealText text={profile.statement} className="program-story" />

        <div className="program-meta">
          <dl>
            <dt>Used for achieving</dt>
            {profile.achieving.map((item) => (
              <dd key={item}>{item}</dd>
            ))}
          </dl>

          {showcaseWork.length > 0 && (
            <dl>
              <dt>Selected project work</dt>
              <div className="program-logo-marks">
                {showcaseWork.map((project) => (
                  <dd key={project.slug}>
                    <Link href={`/work/${project.slug}`}>
                      <Image src={project.image} alt={project.alt} width={40} height={40} />
                      <small className="program-tooltip">
                        <span>{project.client}</span>
                      </small>
                    </Link>
                  </dd>
                ))}
              </div>
            </dl>
          )}
        </div>
      </div>

      <section className="program-wrapper">
        <div className="program-features" data-theme="dark">
          <hgroup className="program-features__head">
            <h2>Service Features</h2>
            <p>{profile.featuresSubtitle}</p>
          </hgroup>
          <dl>
            {profile.features.map((feature) => (
              <div key={feature.title}>
                <dt>{feature.title}</dt>
                <dd>{feature.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <ServiceImpactCarousel title={profile.impactTitle} items={profile.impact} />

      <section className="program-wrapper">
        <div className="program-features" data-theme="alt">
          <hgroup className="program-features__head">
            <h2>Common Challenges</h2>
            <p>{profile.challengesSubtitle}</p>
          </hgroup>
          <dl>
            {profile.challenges.map((challenge) => (
              <div key={challenge.title}>
                <dt>{challenge.title}</dt>
                <dd>{challenge.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {hasFaq && (
        <section className="program-wrapper">
          <div className="program-features" data-theme="dark">
            <hgroup className="program-features__head">
              <h2>Questions</h2>
            </hgroup>
            <dl>
              <div>
                <dt>{question}</dt>
                <dd>{answer}</dd>
              </div>
            </dl>
          </div>
        </section>
      )}

      <section className="program-explore" data-theme="alt">
        <hgroup className="program-explore__head">
          <h2>More Services</h2>
        </hgroup>
        <StudioProgramList programs={otherServices} />
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} />
    </ServiceDetailShell>
  );
}
