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
import { organizationId, pageMetadata, serializeSchema, siteUrl } from "@/lib/seo";
import { readSiteContent } from "@/lib/cms/site-content";
import { studioServices } from "@/lib/cms/catalog";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const content = await readSiteContent();
  const service = studioServices(content).find((item) => item.slug === slug);
  if (!service) notFound();
  return pageMetadata({ title: service.name, description: service.intro, path: `/services/${slug}` });
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const content = await readSiteContent();
  const allServices = studioServices(content);
  const service = allServices.find((item) => item.slug === slug);
  if (!service) notFound();

  const profile = getServiceProgramProfile(service);
  const relatedWork = content.projects.filter(
    (entry) => entry.published && entry.services.includes(service.name)
  );
  const showcaseWork = (relatedWork.length > 0 ? relatedWork : content.projects.filter((e) => e.published)).slice(0, 3);
  const otherServices = allServices
    .filter((item) => item.slug !== slug)
    .map((item) => ({
      slug: item.slug,
      name: item.name,
      description: item.homeDescription || item.outcome,
    }));

  const path = `/services/${slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.intro,
    url: new URL(path, siteUrl).href,
    provider: { "@id": organizationId },
  };

  return (
    <ServiceDetailShell>
      <ServiceHeroShowcase
        eyebrow="Service"
        title={service.name}
        outcome={service.outcome}
        slides={profile.slides}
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
              <dt>Featured in concept work</dt>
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
