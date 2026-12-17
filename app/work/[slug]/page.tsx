import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { ProjectStills } from "@/components/project-stills";
import { WorkRail } from "@/components/work-rail";
import { WorkFilm } from "@/components/work-film";
import { projectNameParts, relatedPortfolioProjects } from "@/content/work/portfolio";
import stillManifest from "@/content/work/project-stills.json";
import filmManifest from "@/content/work/film-frames.json";
import { knownFilmStyle } from "@/lib/letterbox";
import { studioServices } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";
import { pageMetadata } from "@/lib/seo";
import "./project-detail.css";
import { readPublishedContent } from "@/lib/cms/published-content";

type Props = { params: Promise<{ slug: string }> };
const filmStills: Record<string, { width: number; height: number; stills: string[] }> = stillManifest;
// Each film's size and baked-in black bands, measured with ffmpeg cropdetect.
const filmFrames: Record<string, { width: number; height: number; top: number; bottom: number }> = filmManifest;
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
  const film = video ? filmFrames[video.src] : undefined;
  const filmStyle = knownFilmStyle(film);
  const ratioStyle = frames ? { "--work-frame-ratio": frames.width / frames.height } as CSSProperties : undefined;
  const related = relatedPortfolioProjects(project, content.projects);
  const services = new Map(studioServices(content).map(service => [service.name, service.slug]));

  return (
    <main id="main" className="work-detail">
      {/* Head and film. A wide film sits under the head; a vertical one sits beside it (see the CSS). */}
      <div className="work-detail__intro">
      <header className="work-detail__header">
        <div className="work-detail__label">
          <Link className="work-detail__back" href="/work">
            <span aria-hidden="true">←</span> All work
          </Link>
          {brand && <p>{brand}</p>}
        </div>
        <div className="work-detail__head">
          <h1>{title}</h1>
          {(project.headline || project.services.length > 0) && (
            <dl className="work-detail__facts">
              {project.headline && <div><dt>Format</dt><dd>{project.headline}</dd></div>}
              {project.services.length > 0 && <div><dt>Services</dt><dd>
                {project.services.map((service, index) => {
                  const serviceSlug = services.get(service);
                  return <span key={service}>{index > 0 && ", "}{serviceSlug
                    ? <Link href={`/services/${serviceSlug}`}>{service}</Link>
                    : service}</span>;
                })}
              </dd></div>}
            </dl>
          )}
        </div>
      </header>

      {video ? (
        <WorkFilm src={video.src} poster={project.image} title={project.client}
          ratio={frames ? frames.width / frames.height : 16 / 9} known={filmStyle} />
      ) : project.image && <img className="work-detail__cover" src={project.image} alt={project.alt} />}
      </div>

      {gallery.length > 0 && (
        <section className="work-detail__section" aria-labelledby="work-stills-heading" style={ratioStyle}>
          <h2 id="work-stills-heading">{video ? "Film stills" : "Gallery"}</h2>
          <ProjectStills images={gallery} fromFilm={Boolean(frames)}
            known={frames && film && (film.top || film.bottom) ? filmStyle : undefined} />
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
        <WorkRail id="work-related-heading" heading={related.heading}
          items={related.projects.map(item => {
            const name = projectNameParts(item.client);
            return {
              slug: item.slug,
              title: name.title,
              brand: related.sameBrand ? undefined : name.brand || undefined,
              format: item.headline || undefined,
              image: item.image!,
            };
          })} />
      )}
    </main>
  );
}
