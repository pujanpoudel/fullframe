import Image from "next/image";
import { AuditLink } from "@/components/page-parts";
import { ScrollRevealText } from "@/components/scroll-reveal-text";
import { Arrow, Cta } from "@/components/ui";
import { pages } from "@/content/pages";
import { site } from "@/content/site";
import { pageMetadata } from "@/lib/seo";

const copy = pages.about;
const path = "/about";
const artwork = [
  { src: "/work/ridgeline.webp", alt: "A hiker in a rust jacket on a wooded trail" },
  { src: "/work/citrus.webp", alt: "A red drink can and citrus on an orange set" },
  { src: "/work/form.webp", alt: "Sunlight and shadow on a concrete staircase" },
];

export const metadata = pageMetadata({ title: copy.label, description: copy.description, path });

export default function AboutPage() {
  return <main id="main" className="studio-about">
    <header className="studio-page-intro studio-about-intro">
      <h1>{copy.title}</h1>
      <p>{copy.description}</p>
    </header>

    <figure className="studio-about-artwork">
      {artwork.map(({ src, alt }) => <div key={src}>
        <Image src={src} alt={alt} fill sizes="(max-width: 620px) 51vw, (max-width: 1300px) 40vw, 502px"
          loading="eager" />
      </div>)}
    </figure>

    <section className="studio-page-overview" aria-labelledby="about-overview">
      <h2 id="about-overview">The studio</h2>
      <ScrollRevealText text={copy.intro} />
    </section>

    <section className="studio-about-audience" aria-labelledby="about-audience">
      <h2 id="about-audience">{copy.audienceTitle}</h2>
      <ul>
        {copy.audience.map(([title, description]) => <li key={title}>
          <h3>{title}</h3><p>{description}</p>
        </li>)}
      </ul>
    </section>

    <section className="studio-about-process" aria-labelledby="about-process">
      <div>
        <h2 id="about-process">{copy.stepsTitle}</h2>
        <AuditLink source="about">{site.audit} <Arrow diagonal /></AuditLink>
      </div>
      <ol>
        {site.process.steps.map(([title, description]) => <li key={title}>
          <h3>{title}</h3><p>{description}</p>
        </li>)}
      </ol>
    </section>

    <div className="studio-about-action">
      <Cta href="/work" source="about_to_work">{site.links.work} <Arrow /></Cta>
    </div>
  </main>;
}
