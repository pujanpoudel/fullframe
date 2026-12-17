import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { ProjectStills } from "@/components/project-stills";
import { projectNameParts, relatedPortfolioProjects } from "@/content/work/portfolio";
import stillManifest from "@/content/work/project-stills.json";
import { studioServices } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";
import { pageMetadata } from "@/lib/seo";
import "./project-detail.css";
import { readPublishedContent } from "@/lib/cms/published-content";

type Props = { params: Promise<{ slug: string }> };
const filmStills: Record<string, { width: number; height: number; stills: string[] }> = stillManifest;
const frameDescriptions: Record<string, string[]> = {
  skatepark: [
    "A skater fits a Lenyes earbud before a run",
    "A skateboarder rides over a concrete ramp",
    "A cyclist lifts off on the skatepark track",
  ],
  fika: [
    "A hand reaches for an alarm clock",
    "Coffee grounds inside a metal filter basket",
    "Milk pours into a Fika Takeaway cup",
  ],
};

// Pre-built at deploy and refreshed when the admin publishes; the hourly refresh is a backup.
export const revalidate = 3600;
export async function generateStaticParams() {
  const content = await readPublishedContent();
  return content.projects.filter(project => project.published).map(project => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const entry = (await readSiteContent()).projects.find(project => project.slug === slug && project.published);
  if (!entry) notFound();
  return pageMetadata({
    title: entry.client,
    description: entry.headline,
    path: `/work/${slug}`,
    image: entry.image ? { src: entry.image, alt: entry.alt } : undefined,
  });
}

export default async function CasePage({ params }: Props) {
  const { slug } = await params;
  const content = await readSiteContent();
  const project = content.projects.find(item => item.slug === slug && item.published);
  if (!project) notFound();

  const { brand, title } = projectNameParts(project.client);
  const video = project.video?.src ? project.video : null;
  const frames = video ? filmStills[video.src] : undefined;
  const gallery = frames
    ? frames.stills.map((src, index) => ({
        src,
        alt: frameDescriptions[slug]?.[index] ?? `Frame ${index + 1} from ${project.client}`,
      }))
    : video && project.image
      ? [{ src: project.image, alt: project.alt }]
      : (project.gallery ?? []).filter(item => !item.credit && item.src);
  const ratioStyle = frames ? { "--work-frame-ratio": frames.width / frames.height } as CSSProperties : undefined;
  const related = relatedPortfolioProjects(project, content.projects);
  const services = new Map(studioServices(content).map(service => [service.name, service.slug]));

  return (
    <main id="main" className="work-detail">
      <header className="work-detail__header">
        <Link className="work-detail__back" href="/work">
          <span aria-hidden="true">←</span> All work
        </Link>
        <hgroup>
          {brand && <p className="work-detail__brand">{brand}</p>}
          <h1>{title}</h1>
          {project.headline && <p className="work-detail__format">{project.headline}</p>}
        </hgroup>
        {project.services.length > 0 && (
          <ul className="work-detail__services" aria-label="Project services">
            {project.services.map(service => {
              const serviceSlug = services.get(service);
              return <li key={service}>{serviceSlug
                ? <Link href={`/services/${serviceSlug}`}>{service}</Link>
                : <span>{service}</span>}
              </li>;
            })}
          </ul>
        )}
      </header>

      {video ? (
        <div className="work-detail__film" style={ratioStyle}>
          <video controls playsInline preload="none" poster={project.image}
            src={video.src} aria-label={project.client}>
            {video.captions && <track kind="captions" srcLang="en" label="English" src={video.captions} default />}
            <a href={video.src}>Open the film</a>
          </video>
        </div>
      ) : project.image && <img className="work-detail__cover" src={project.image} alt={project.alt} />}

      {gallery.length > 0 && (
        <section className="work-detail__section" aria-labelledby="work-stills-heading" style={ratioStyle}>
          <h2 id="work-stills-heading">{video ? "Film stills" : "Gallery"}</h2>
          <ProjectStills images={gallery} />
        </section>
      )}

      {(project.challenge || project.solution || project.results.length > 0) && (
        <section className="work-detail__section" aria-labelledby="work-overview-heading">
          <h2 id="work-overview-heading">Project overview</h2>
          <div className="work-detail__overview">
            {project.challenge && <div><h3>The challenge</h3><p>{project.challenge}</p></div>}
            {project.solution && <div><h3>Our approach</h3><p>{project.solution}</p></div>}
            {project.results.length > 0 && <dl className="work-detail__results">
              {project.results.map((result, index) => (
                <div key={index}><dt>{result.label}</dt><dd>{result.value}</dd></div>
              ))}
            </dl>}
          </div>
        </section>
      )}

      {related.projects.length > 0 && (
        <section className="work-detail__section" aria-labelledby="work-related-heading">
          <h2 id="work-related-heading">{related.heading}</h2>
          <ul className="work-detail__related">
            {related.projects.map(item => {
              const name = projectNameParts(item.client);
              return <li key={item.slug}>
                <Link href={`/work/${item.slug}`}>
                  <img src={item.image} alt="" loading="lazy" decoding="async" />
                  {name.brand && <span>{name.brand}</span>}
                  <h3>{name.title}</h3>
                </Link>
              </li>;
            })}
          </ul>
        </section>
      )}
    </main>
  );
}
