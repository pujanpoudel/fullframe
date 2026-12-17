import type { Metadata } from "next";
import localFont from "next/font/local";
import { Analytics } from "@/components/analytics";
import { isDraftPreview, readSiteContent } from "@/lib/cms/site-content";
import { StudioShell } from "@/components/studio-shell";
import { storyHighlights } from "@/lib/cms/catalog";
import { footerSocialLinks } from "@/lib/social-links";
import { site } from "@/content/site";
import { contactEmail, whatsappNumber } from "@/lib/contact-config";
import { indexable, organizationSchema, serializeSchema, siteUrl, websiteSchema } from "@/lib/seo";
import "./globals.css";
import "./studio.css";
import "./collins-work.css";
import "./studio-footer.css";
import "./studio-cms.css";

const graphik = localFont({ src: "./fonts/graphik-400.woff2", weight: "400", variable: "--studio-sans", display: "swap" });
const portrait = localFont({ src: "./fonts/portrait-text-400.woff2", weight: "400", variable: "--studio-serif", display: "swap" });
const syne = localFont({ src: "./fonts/syne.woff2", weight: "400 800", variable: "--font-display", display: "swap" });
const inter = localFont({ src: "./fonts/inter.woff2", weight: "100 900", variable: "--font-body", display: "swap" });
const mono = localFont({ src: "./fonts/jetbrains-mono.woff2", weight: "100 800", variable: "--font-mono", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: { default: `${site.name} — Marketing & Social Media Agency in Kathmandu`, template: `%s | ${site.name}` },
  description: site.description,
  robots: { index: indexable, follow: indexable },
  openGraph: { type: "website", siteName: site.name, title: site.name, description: site.description },
  twitter: { card: "summary_large_image" },
  // Search Console's HTML-tag check: set GOOGLE_SITE_VERIFICATION in Vercel to the code Google gives.
  ...(process.env.GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } } : {}),
};

export default async function RootLayout({
  children,
  sheet,
}: Readonly<{ children: React.ReactNode; sheet: React.ReactNode }>) {
  const [content, preview] = await Promise.all([readSiteContent(), isDraftPreview()]);
  const socials = footerSocialLinks(content.socialProfiles);
  const schema = [organizationSchema({ phone: whatsappNumber(content.whatsappNumber), sameAs: socials.map(({ url }) => url) }), websiteSchema];
  return <html lang="en" data-scroll-behavior="smooth" className={`${syne.variable} ${inter.variable} ${mono.variable} ${graphik.variable} ${portrait.variable}`}>
    <body>
      <a className="skip-link" href="#main">{site.skip}</a>
      {preview && <>
        <meta name="robots" content="noindex, nofollow" />
        <form className="studio-draft-banner" action="/api/admin/preview" method="post">
          <span>Draft preview</span>
          <button type="submit" name="mode" value="editor">Back to CMS</button>
          <button type="submit" name="mode" value="exit">Exit preview</button>
        </form>
      </>}
      <StudioShell socials={socials} featured={storyHighlights(content).slice(0, 3)}
        invitation={content.contactTitle} email={contactEmail()} phone={whatsappNumber(content.whatsappNumber)}>{children}</StudioShell>
      {sheet}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeSchema(schema) }} />
      <Analytics />
    </body>
  </html>;
}
