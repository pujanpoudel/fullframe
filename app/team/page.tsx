import Image from "next/image";
import { pageMetadata } from "@/lib/seo";

import { studioTeam } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";

export async function generateMetadata() {
  const team = studioTeam(await readSiteContent());
  return pageMetadata({ title: team.title, description: team.overview, path: "/team",
    image: team.image ? { src: team.image, alt: team.alt } : undefined });
}

export default async function TeamPage() {
  const team = studioTeam(await readSiteContent());
  return <main id="main" className="studio-team">
    <header className="studio-team-intro">
      <hgroup>
        <h1>{team.title}</h1>
        <p>{team.subtitle}</p>
      </hgroup>
      {team.image && <figure className="studio-team-hero-image">
        <Image src={team.image} alt={team.alt}
          fill sizes="(max-width: 767px) 95vw, (max-width: 1300px) 92vw, 1244px" preload />
      </figure>}
    </header>
    <section className="studio-team-overview" aria-labelledby="team-overview">
      <h2 id="team-overview">Overview</h2>
      <p>{team.overview}</p>
    </section>
    <section className="studio-team-grid" aria-label="Studio disciplines">
      {team.roles.map((role, index) => <figure className="studio-team-card" key={index}>
        {role.image && <div><Image src={role.image} alt="" fill sizes="(max-width: 959px) 45vw, 320px" /></div>}
        <figcaption><h2>{role.title}</h2><p>{role.artwork}</p></figcaption>
      </figure>)}
    </section>
  </main>;
}
