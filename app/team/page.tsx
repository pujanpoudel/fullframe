import Image from "next/image";
import { pageMetadata } from "@/lib/seo";

const roles = [
  { title: "Creative direction", image: "/work/blue-hour-installation.webp", artwork: "Blue Hour" },
  { title: "Film & photography", image: "/work/ember-roast.webp", artwork: "Ember Roast" },
  { title: "Design & development", image: "/work/form.webp", artwork: "Form" },
  { title: "Strategy & campaigns", image: "/work/switchback-cycling.webp", artwork: "Switchback" },
];

export const metadata = pageMetadata({
  title: "Team",
  description: "The disciplines behind Fullframe Studio, a Kathmandu creative studio.",
  path: "/team",
});

export default function TeamPage() {
  return <main id="main" className="studio-team">
    <header className="studio-team-intro">
      <hgroup>
        <h1>Team</h1>
        <p>The people behind the work.</p>
      </hgroup>
      <figure className="studio-team-hero-image">
        <Image src="/work/studio-concepts-poster.webp" alt="A Fullframe study in coffee, cycling and installation design"
          fill sizes="(max-width: 767px) 95vw, (max-width: 1300px) 92vw, 1244px" preload />
      </figure>
    </header>
    <section className="studio-team-overview" aria-labelledby="team-overview">
      <h2 id="team-overview">Overview</h2>
      <p>We bring strategy, design and production together in Kathmandu. These studies show how each discipline shapes the work, from the first question to the final frame.</p>
    </section>
    <section className="studio-team-grid" aria-label="Studio disciplines">
      {roles.map(role => <figure className="studio-team-card" key={role.title}>
        <div><Image src={role.image} alt="" fill sizes="(max-width: 959px) 45vw, 320px" /></div>
        <figcaption><h2>{role.title}</h2><p>{role.artwork}</p></figcaption>
      </figure>)}
    </section>
  </main>;
}
