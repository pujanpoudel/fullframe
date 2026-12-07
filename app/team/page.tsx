import Image from "next/image";
import { ScrollRevealText } from "@/components/scroll-reveal-text";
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
    <header className="studio-page-intro">
      <h1>{team.title}</h1>
      <p className="studio-page-deck">{team.subtitle}</p>
    </header>
    {team.image && <figure className="studio-team-hero-image">
      <Image src={team.image} alt={team.alt} fill sizes="(max-width: 1300px) 92vw, 1244px" preload />
    </figure>}
    <section className="studio-page-overview" aria-labelledby="team-overview">
      <h2 id="team-overview">Overview</h2>
      <ScrollRevealText text={team.overview} />
    </section>
    {team.roles.length > 0 && <section className="studio-team-directory" aria-labelledby="team-directory">
      <h2 id="team-directory">Behind the work</h2>
      <ul className="studio-team-grid">
        {team.roles.map((role, index) => <li key={index}>
          <figure className="studio-team-card">
            {role.image && <div><Image src={role.image} alt="" fill sizes="(max-width: 767px) 44vw, (max-width: 1099px) 30vw, 295px" /></div>}
            <figcaption><h3>{role.title}</h3>{role.artwork && <p>{role.artwork}</p>}</figcaption>
          </figure>
        </li>)}
      </ul>
    </section>}
  </main>;
}
