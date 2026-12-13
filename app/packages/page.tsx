import { Pricing } from "@/components/pricing";
import { Arrow } from "@/components/ui";
import { pages } from "@/content/pages";
import { studioPackages } from "@/lib/cms/catalog";
import { readSiteContent } from "@/lib/cms/site-content";
import { whatsappNumber } from "@/lib/contact-config";
import { pageMetadata } from "@/lib/seo";
import { whatsappLink } from "@/lib/whatsapp";

const copy = pages.packages;
const path = "/packages";
export const metadata = pageMetadata({ title: copy.label, description: copy.description, path });

export default async function PackagesPage() {
  const content = await readSiteContent();
  const whatsapp = whatsappNumber(content.whatsappNumber);
  return <main id="main" className="studio-packages">
    <header className="studio-page-intro">
      <h1>{copy.label}</h1>
      <p className="studio-page-deck">Find the right scope for your next project or ongoing work.</p>
    </header>
    <Pricing packages={studioPackages(content)} whatsapp={whatsapp} />
    <section className="studio-packages-next" aria-labelledby="packages-next-title">
      <div>
        <h2 id="packages-next-title">Need a tailored scope?</h2>
        <p>Prices are indicative. Your quote will confirm deliverables, timing, and any production or third-party costs. You pay ad spend through your own ad account.</p>
      </div>
      <a className="studio-pill" href={whatsapp ? whatsappLink(whatsapp, "Hi Fullframe Studio! I’d like to discuss a tailored project.") : "/contact"}>
        Tell us what you need <Arrow diagonal />
      </a>
    </section>
  </main>;
}
