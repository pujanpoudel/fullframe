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
    <header className="studio-page-intro">
      <h1>{team.title}</h1>
      <p className="studio-page-deck">{team.subtitle}</p>
    </header>
    {team.image && <div className="studio-team-hero-image">
      <Image src={team.image} alt={team.alt} fill sizes="(max-width: 767px) 94vw, 92vw" preload />
    </div>}
    <section className="studio-page-overview" aria-labelledby="team-overview">
      <h2 id="team-overview">About Fullframe</h2>
      <p>{team.overview}</p>
    </section>
    {team.roles.length > 0 && <section className="studio-team-directory" aria-labelledby="team-directory">
      <h2 id="team-directory">Behind the work</h2>
      <ul className="studio-team-grid">
        {team.roles.map((role, index) => <li key={index} className="studio-team-card">
          {role.image && <div><Image src={role.image} alt="" fill sizes="(max-width: 479px) 90vw, (max-width: 959px) 44vw, 22vw" /></div>}
          <h3>{role.title}</h3>
          {role.artwork && <p>{role.artwork}</p>}
        </li>)}
      </ul>
    </section>}
  </main>;
}
