import { site } from "@/content/site";
import { contactEmail, contactReady, whatsappNumber } from "@/lib/contact-config";
import { readContent } from "@/lib/cms/store";
import { demoWhatsAppNumber } from "@/lib/whatsapp";
import { ContactForm } from "./contact-form";
import { Cta } from "./ui";
import { ContactEmail } from "./contact-email";

export async function Contact() {
  const copy = site.contact;
  const email = contactEmail();
  const whatsapp = whatsappNumber((await readContent()).whatsappNumber);
  return <section className="contact-section" id="contact" aria-labelledby="contact-title">
    <div className="container">
      <p className="mono section-label">{copy.label}</p>
      <h2 id="contact-title" tabIndex={-1}>{copy.title}</h2>
      <div className="contact-grid">
        <div className="contact-intro">
          <p>{copy.copy}</p>
          <address>{site.location}</address>
          {email && <ContactEmail email={email} />}
          {whatsapp !== demoWhatsAppNumber && <Cta href={`https://wa.me/${whatsapp}`} variant="outline" source="whatsapp">{copy.whatsapp}</Cta>}
        </div>
        <ContactForm enabled={contactReady()} />
      </div>
    </div>
  </section>;
}
