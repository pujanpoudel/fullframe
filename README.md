# Fullframe Studio

A full-service digital marketing agency website for a Kathmandu creative and growth studio. It uses the Next.js App Router, TypeScript, Tailwind CSS, Framer Motion, and variable fonts served locally through `next/font`.

## Run locally

Use Node.js 22 or newer. Run `pnpm install --frozen-lockfile`, then `pnpm dev`. Open http://localhost:3000. Use `pnpm check` for TypeScript and `pnpm build` for a production build.

## Site map

- /services and /services/[slug] for the directory and individual service scopes.
- /work and /work/[slug] for the concept portfolio and case studies.
- /packages for retainer and project scopes in NPR or USD, with a WhatsApp enquiry for each tier.
- /team and /contact for the studio team and project enquiries.
- /team for the studio disciplines.
- /blog, /blog/topic/[topic] and /blog/[slug] for articles, topic archives and search. /feed.xml is the RSS feed.
- /privacy for a description of enquiry data and optional analytics.

## Edit the site

| Change | File |
| --- | --- |
| Navigation, homepage copy, service scopes, stats and testimonials | `content/site.ts` |
| Dedicated service-page descriptions, deliverables and FAQs | `content/service-pages.ts` |
| About, contact, portfolio and privacy page copy | `content/pages.ts` |
| Blog posts, topic labels and sources | `content/blog.ts` |
| Package scopes and NPR/USD prices for both billing options | `content/packages.ts` |
| Service questions and answers | `content/faq.ts` |
| Work pages and gallery/video references | `content/work/cases.json` |
| Accent, theme colors and layout spacing | `app/globals.css` |
| Wordmark and monogram | `public/wordmark.svg` and `public/monogram.svg` |

Change `--accent` once in `app/globals.css` and check text contrast against `--on-accent`. The viewfinder inherits the same accent. The site uses a light palette and respects the visitor’s reduced-motion preference.

NPR is the default for every visitor. A manual currency selection is remembered in that browser. NPR and USD are independently editable price lists so neither moves with exchange rates. Set a scope’s `prices` to `null` for custom pricing. Billing and currency are included in package enquiries.

### Publish a blog post

1. Add an entry to `content/blog.ts` with a unique slug, topic, title, description, author, timezone-aware publication date, related service and article sections.
2. Link to relevant sources and add an optional optimized cover in `public/` with alt text. Keep the featured article first in the list.
3. Run `pnpm build` to update the article page, category archive, RSS, sitemap and social metadata.

The blog is edited in source and published on rebuild. It does not require a CMS account or database.

### Add a case study

1. Add optimized artwork to `public/work/`.
2. Copy an entry in `content/work/cases.json`. Assign a unique URL-safe `slug` and add the client, headline, image path, image alt text, services, challenge, solution and results. The first result appears in the homepage list.
3. Optionally add `"gallery": [{"src": "/work/detail.webp", "alt": "..."}]` or `"video": {"src": "/work/film.mp4", "captions": "/work/film.vtt"}`. The lead image is the video poster. Video loads after a visitor chooses to load it. Supply captions for spoken content.
4. Rebuild to generate the case route, metadata and sitemap entry. Change the concept and target labels in `content/site.ts` when replacing the demo portfolio with published client work.

## Enquiries and deployment

Copy `.env.example` to `.env.local` for local setup. Add the same values to your Vercel project's environments. Import this folder with the Next.js preset and set the root directory to this folder if it lives in a larger repository.

- Set `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin for canonical URLs and indexing. Vercel Preview is set to noindex.
- Set and publish the studio’s number in **Admin → Contact settings**. The Contact and Packages pages use it for WhatsApp and calls. If the CMS field is empty, the site uses `NEXT_PUBLIC_WHATSAPP_NUMBER`. Configure footer profiles under **Contact settings → Social links**.
- The existing form API uses the Resend settings in `.env.example` and requires Upstash in Vercel production for rate limiting. The public Contact page uses WhatsApp and phone links.
- GA4 and Meta Pixel require their respective IDs and the visitor's opt-in. Visitors can reopen Analytics preferences from the footer. The site tracks contact and package clicks without recording conversations or calls.
- For GA4 reports in CMS Overview, [enable the Analytics Data API](https://developers.google.com/analytics/devguides/reporting/data/v1/quickstart) and add a Google Cloud service account as a Viewer on your GA4 property. Set the numeric `GA4_PROPERTY_ID`, `GA4_CLIENT_EMAIL`, and `GA4_PRIVATE_KEY` as server-only environment variables. A private key with literal `\n` escapes also works. Reporting reads existing data and is configured separately from visitor tracking.
- Overview lists traffic sources and landing pages by sessions, with historical website form enquiries from `fullframe_enquiry_sent`. Match `NEXT_PUBLIC_GA_ID` to the web stream in the reporting property.
- The prices, work and quotes are illustrative. Replace them with approved pricing, portfolio material and testimonials before going live.
- Run a mobile Lighthouse audit on the deployed URL and verify the WhatsApp and call destinations.

## Research behind the site

- Digital Terai provides a local benchmark for pairing specialized service pages with educational content. [Digital Terai](https://digitalterai.com/)
- WebFX makes its lead-generation offer prominent. Fullframe uses the free audit as the main action and carries the visitor’s service or package choice into the enquiry. [WebFX](https://www.webfx.com/)
- Siege Media gives readers topic archives and article search. The Fullframe journal uses both and links readers to relevant services. [Siege Media](https://www.siegemedia.com/strategy)
- Google’s search documentation informed the crawlable internal links, useful headings and article metadata. [Search Essentials](https://developers.google.com/search/docs/essentials) · [Article structured data](https://developers.google.com/search/docs/appearance/structured-data/article)

[Next.js metadata documentation](https://nextjs.org/docs/app/getting-started/metadata-and-og-images) · [Upstash Redis REST API](https://upstash.com/docs/redis/features/restapi)

### Photo and video showcase

The homepage and `/work` share `components/project-gallery.tsx`. Photo cards come from `content/work/cases.json`; the opening film card points to `public/work/concept-reel.mp4`. This nine-second silent motion study animates existing concept artwork and is not client footage. Replace the reel and poster with approved work when available. Videos play only after a visitor opens the viewer; the native controls support pause, seeking and fullscreen. Escape or Close dismisses the viewer. All motion respects reduced-motion preferences.

## Studio admin

Open `/admin`. Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `.env.local`, which Git ignores. The username defaults to `pujan`. Use a unique password of at least 16 characters outside localhost development. Sessions last eight hours, use HTTP-only same-site cookies, and use secure cookies over HTTPS. All admin writes require an authenticated session and a matching request origin. Login attempts are limited within the server process.

The dashboard edits homepage copy, the hero reel/poster, and projects (cover, gallery, film, services, story, results, visibility, and order). **Save draft** preserves your working copy without changing public pages. **Publish changes** updates the public homepage, project index, detail routes, and sitemap. Media uploads accept JPG, PNG, and WebP up to 50 MB and MP4 up to 500 MB. Uploaded media paths remain publicly accessible; use this library only for portfolio assets intended for publication.

Set `CMS_STORAGE=r2` and configure `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_BUCKET_NAME` in the server environment. Fullframe uses the same S3-compatible setup as Luma and stores uploaded media at `fullframe-studio/media/` and published content at `fullframe-studio/content/published.json`. The optional `CMS_R2_PREFIX` lets you isolate staging. The media library reads R2 and any existing uploads on disk. Public media continues to use `/media/` URLs, including byte-range reads for video. The app does not use the bucket's public URL for downloads.

When R2 is enabled, drafts are stored at `<prefix>/content/draft.json`. Local-only installs store content and media in `CMS_DATA_DIR` (default `.studio-data`). Use `CMS_STORAGE=local` for isolated filesystem testing. On a local server with R2 enabled, MP4 uploads stream through Node into R2. Photo uploads through a Vercel Function remain subject to the host's request limit.

On Vercel, the CMS uploads MP4s directly to R2 using a temporary signed URL. The Function only authorizes and finalizes the upload. Set the same R2 configuration in Vercel's Production environment and redeploy. In the R2 bucket's CORS policy, add a rule allowing `PUT` from your exact Studio origin (currently `https://fullframestudio.vercel.app`) with the `Content-Type` and `If-None-Match` request headers. Keep existing rules for other apps on the shared bucket. The CMS moves completed videos from `<prefix>/uploads/video/` to `<prefix>/media/`. You can expire abandoned uploads using a lifecycle rule scoped to `<prefix>/uploads/video/`.

The design follows the editorial structure of the COLLINS reference using Fullframe copy, local artwork, and a system serif rather than COLLINS's proprietary brand assets or typefaces.

### Local reference preview

The authorized reference preview runs on a separate local origin. It serves the captured public pages, Nuxt runtime, styles, and fonts. The existing Next.js app and its editable CMS run on port 3000.

1. Run `python3 scripts/sync-reference.py` to capture the public sitemap, linked pages, and their local assets into the ignored `.reference-site/` directory.
2. Run `pnpm reference` and open `http://127.0.0.1:3100`. Set `REFERENCE_PORT` to use a different port.
3. Run `pnpm dev` for the editable Fullframe site and `/admin`. The preview's `/admin` link redirects there.

The preview uses the Fullframe wordmark and slab-F icons, and loads the homepage copy, reel and case studies from the editable site's published CMS content. Fullframe project links open the editable site. Other captured editorial pages still use reference content, including public Sanity and Mux media. Set `FULLFRAME_REFERENCE_ORIGINAL=1` to run the captured baseline without branding changes. The preview processes read requests only. Form submissions and third-party analytics are disabled. The capture manifest lists unresolved source URLs.
