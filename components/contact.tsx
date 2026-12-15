import { pages } from "@/content/pages";
import { site } from "@/content/site";
import { whatsappNumber } from "@/lib/contact-config";
import { readSiteContent } from "@/lib/cms/site-content";
import { studioPackages, studioServices } from "@/lib/cms/catalog";
import { formatPhoneNumber, whatsappLink } from "@/lib/whatsapp";
import { Arrow, Cta } from "./ui";

export async function Contact({ enquiry }: { enquiry: Record<string, string | string[] | undefined> }) {
  const content = await readSiteContent();
  const number = whatsappNumber(content.whatsappNumber);
  const tier = studioPackages(content).find(({ id }) => id === enquiry.package);
  const service = studioServices(content).find(({ slug }) => slug === enquiry.service);
  const billing = enquiry.billing === "monthly" || enquiry.billing === "project" ? enquiry.billing : undefined;
  const currency = enquiry.currency === "NPR" || enquiry.currency === "USD" ? enquiry.currency : "";
  const scope = tier && billing ? tier[billing] : undefined;
  const price = scope?.prices && currency ? `${currency} ${scope.prices[currency].toLocaleString("en-US")}` : "";
  const packageLabel = tier && [tier.name, billing && site.pricing[billing]].filter(Boolean).join(" · ");
  const priceLabel = scope && (price ? `From ${price} ${billing === "monthly" ? "per month" : "per project"}` : scope.prices === null ? site.pricing.custom : "");
  const message = [
    "Hi Fullframe Studio! I’d like to discuss a project.",
    packageLabel && `Package: ${packageLabel}`,
    priceLabel && `Indicative price: ${priceLabel}`,
    service && `Service: ${service.name}`,
  ].filter(Boolean).join("\n");

  return <main id="main" className="studio-contact-page">
    <div id="contact">
      <header className="studio-page-intro">
        <h1>{pages.contact.label}</h1>
        <p className="studio-page-deck">{pages.contact.title}</p>
        {packageLabel && <p>{[packageLabel, priceLabel].filter(Boolean).join(" · ")}</p>}
      </header>
      {number ? <div className="studio-contact-actions">
        <Cta href={whatsappLink(number, message)} variant="button" source="contact_whatsapp">
          Message on WhatsApp <Arrow diagonal />
        </Cta>
        <Cta href={`tel:+${number}`} variant="outline" source="contact_call">Call {formatPhoneNumber(number)}</Cta>
      </div> : <p className="studio-contact-unavailable">WhatsApp and phone contact are currently unavailable.</p>}
    </div>
  </main>;
}
