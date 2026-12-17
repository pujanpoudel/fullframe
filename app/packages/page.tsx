import { Pricing } from "@/components/pricing";
import { pages } from "@/content/pages";
import { readSiteContent } from "@/lib/cms/site-content";
import { whatsappNumber } from "@/lib/contact-config";
import { pageMetadata } from "@/lib/seo";

const copy = pages.packages;
const path = "/packages";
export const metadata = pageMetadata({ title: copy.label, description: copy.description, path });

/** Packages, Start a project and Contact in one page: build a quote, then send it on WhatsApp. */
export default async function PackagesPage() {
  const content = await readSiteContent();
  return <main id="main" className="studio-packages">
    <Pricing whatsapp={whatsappNumber(content.whatsappNumber)} reel={content.reel} poster={content.reelPoster} />
  </main>;
}
