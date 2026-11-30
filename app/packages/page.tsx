import { Pricing } from "@/components/pricing";
import { pages } from "@/content/pages";
import { readSiteContent } from "@/lib/cms/site-content";
import { whatsappNumber } from "@/lib/contact-config";
import { pageMetadata } from "@/lib/seo";

import { studioPackages } from "@/lib/cms/catalog";

const copy = pages.packages;
const path = "/packages";
export const metadata = pageMetadata({ title: copy.label, description: copy.description, path });

export default async function PackagesPage() {
  const content = await readSiteContent();
  return <main id="main" className="studio-packages">
    <header className="studio-packages-intro">
      <h1>{copy.label}</h1>
      <p>Compare monthly retainers and one-time projects, then tell us what you need on WhatsApp.</p>
    </header>
    <Pricing packages={studioPackages(content)} whatsapp={whatsappNumber(content.whatsappNumber)} />
    <p className="studio-packages-note">Prices are indicative. We confirm deliverables, timing, and any production or third-party costs in your quote. Ad spend is paid through your own ad account.</p>
  </main>;
}
