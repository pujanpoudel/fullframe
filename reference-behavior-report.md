# Fullframe reference behavior and effects

Reviewed November 21, 2026 using the supplied footer screenshot, the public COLLINS pages, the local reference capture, and both local Fullframe previews.

## Navigation and page entry

- **Reference.** The homepage opens with a serif headline that fades and rises. The site header hides as visitors scroll down and returns when they scroll up. Opening the menu brings up a full-screen dark navigation panel with staggered text.
- **Fullframe.** The editable site uses the headline entrance, direction-aware header, and an animated full-screen menu. The menu links to Case Studies, Services, Stories, About, and Team. Start a project opens Packages. The branded capture keeps the reference header and menu runtime with Fullframe destinations. [COLLINS homepage](https://wearecollins.com/) · [Studio shell](components/studio-shell.tsx)

## Homepage media and sections

- **Hero and reel.** The reference pairs the headline entrance with a reel that opens its crop and zooms as the visitor scrolls. Fullframe autoplays its muted studio reel in view and varies its crop, scale, and position with scroll progress. The visitor can click the reel itself to open the player and use Escape to close it.
- **Services.** The reference lists Programs with supporting copy and changes the active row treatment on hover. Fullframe uses a services list with a corresponding keyboard-focus treatment and links to individual service pages.
- **Case Studies.** The reference changes to a dark section and reveals a horizontal row of rotating covers. Fullframe uses the dark section, staggered cover rotation, drag and touch scrolling, and in-view playback for covers with video. The index offers Shelf, Spines, and search. Case study pages use a dedicated media viewer and expandable editorial copy.
- **Stories.** The reference uses a large image-led Arts & Culture panel that opens on scroll and advances through featured items. Fullframe keeps the scroll reveal, manual browsing, eight-second progress, and per-story backgrounds. The reading index and articles use Fullframe’s editorial content. [COLLINS homepage](https://wearecollins.com/) · [COLLINS Case Studies](https://wearecollins.com/case-studies/) · [Fullframe homepage](components/studio-home.tsx) · [Case shelf](components/studio-case-shelf.tsx)

## Footer and contact

- **Reference.** At a 1,440 × 900 viewport, the captured footer measured 900 CSS pixels high. Its surface was #140700 and the page behind it was #f8f8f7. Moving up 620 pixels moved the dark footer down with the document. The visible contact control exposes the studio email and confirms a successful copy.
- **Fullframe.** The footer uses the same dark color edge to edge at rest and during scroll, oversized centered navigation, a white pill, and a lower row with the studio wordmark and links to Instagram, TikTok and Facebook. The end of the homepage has a dark backing behind Stories, and Stories remains revealed when visitors scroll back from the footer. The newsletter is removed.
- **Contact us.** The page combines contact information with the enquiry form. When a public email is configured, visitors can open their email app or use Copy email. When a studio WhatsApp number is published, the contact page also links directly to that number. Local email and form delivery credentials were unavailable in this review. [COLLINS homepage](https://wearecollins.com/) · [Shared footer styles](app/studio-footer.css) · [Fullframe contact](components/contact.tsx)

## Team

- **Reference.** The Team page opens with a short heading and large hero image, followed by an Overview and a responsive grid of artwork with names and roles beneath it.
- **Fullframe.** Team follows the same section order and uses a three-column desktop gallery that switches to two columns on smaller screens. The gallery shows Fullframe disciplines and existing concept artwork. Individual team profiles require approved names and imagery. [COLLINS Team](https://wearecollins.com/team/) · [Fullframe team page](app/team/page.tsx)

## Project enquiry

Start a project opens Packages. Visitors can compare one-time projects and monthly retainers, read indicative prices in NPR or USD, add requirements, and choose Launch, Growth, or Full Frame. Each tier opens WhatsApp with the selected engagement, scope, price if listed, and requirements. The visitor sends the message from WhatsApp. Existing links to the former project page redirect to Packages.

The demo number is +1 202 555 0147. Edit it under **Admin → Contact settings** and **Publish changes**. An empty field uses the environment default if configured, then the demo number. Saving a draft preserves the public destination. [WhatsApp click-to-chat format](https://faq.whatsapp.com/5913398998672934/) · [NANPA reserved demo numbers](https://nanpa.com/numbering/555-line-numbers) · [Package enquiries](components/pricing.tsx)

## Verification

- Headless Chrome checked the shared footer on both local sites, including newsletter removal and navigation to Team and Packages. The mobile checks covered a single-column tier layout, reduced motion, and horizontal overflow.
- All three WhatsApp URLs carried the expected demo destination, scope, engagement type, and typed requirements. Validation stopped at the URL. The demo number cannot receive messages.
- An isolated CMS verified the editor field, normalization of a formatted number, rejected invalid input, and draft isolation.
- The comparison covers shared navigation, the homepage sections, and the main Fullframe route patterns. Individual article and portfolio detail animations and actual mobile overscroll physics were outside the browser checks.
