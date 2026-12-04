import { site } from "./site";

export const topics = {
  strategy: "Strategy",
  seo: "Local SEO",
  "paid-media": "Paid media",
  creative: "Creative production",
  web: "Web & analytics",
} as const;

export const blogCopy = {
  label: "Fullframe stories",
  title: "Stories from the studio.",
  description: "Behind the scenes of the work, plus ideas you can put to work yourself.",
  archive: "All stories",
  topic: "Browse by topic",
  search: "Search articles",
  searchPlaceholder: "Try SEO, video or landing pages",
  empty: "No articles matched. Try a different search.",
  contents: "In this article",
  sources: "References",
  related: "Keep reading",
  service: "Explore the related service",
  back: "Back to all articles",
  feed: "RSS feed",
};

export type BlogVisual =
  | {
      kind: "bars";
      eyebrow: string;
      title: string;
      subtitle?: string;
      caption?: string;
      items: { label: string; value: number; display: string; highlight?: boolean; note?: string }[];
    }
  | {
      kind: "flow";
      eyebrow: string;
      title: string;
      subtitle?: string;
      caption?: string;
      steps: { tag: string; title: string; detail: string; metric?: string }[];
    }
  | {
      kind: "stats";
      eyebrow: string;
      title: string;
      subtitle?: string;
      caption?: string;
      cards: { value: string; label: string; detail: string }[];
    }
  | {
      kind: "frames";
      eyebrow: string;
      title: string;
      subtitle?: string;
      caption?: string;
      frames: { ratio: string; aspect: string; label: string; detail: string; swatch?: string }[];
    };

export type Topic = keyof typeof topics;
export type Post = {
  slug: string;
  topic: Topic;
  title: string;
  description: string;
  published: string;
  author: string;
  service: string;
  cover?: { src: string; alt: string };
  sections: {
    title: string;
    paragraphs: string[];
    checklist?: string[];
    visual?: BlogVisual;
  }[];
  sources?: { label: string; href: string }[];
};

export const posts: Post[] = [
  {
    slug: "making-the-fullframe-reel",
    topic: "creative",
    title: "Three worlds in twelve seconds: making the Fullframe reel",
    description: "What a coffee bag, a mountain road and a blue gallery taught us about cutting a short film.",
    published: "2026-11-21T15:00:00+05:45",
    author: site.name,
    service: "video-production",
    cover: { src: "/blog/making-the-fullframe-reel.jpg", alt: "Cinema lens, storyboard cards and colour-calibrated monitor on a studio editing desk" },
    sections: [
      { title: "Give every frame one job", paragraphs: [
        "We wanted three unmistakable scenes in twelve seconds. In the coffee frame, the cup gives the eye somewhere to land. The road carries the eye toward the rider in the cycling frame. In the gallery, the angled light makes the blue panels feel like a place you can step into.",
      ],
      visual: {
        kind: "flow",
        eyebrow: "Reel pacing",
        title: "Three scenes across twelve silent seconds",
        subtitle: "Each cut shifts camera distance and colour temperature so the sequence reads without audio.",
        steps: [
          { tag: "00–04s", title: "Ember Roast", detail: "Warm close-up tabletop frame that anchors the eye on texture.", metric: "Close · Warm" },
          { tag: "04–08s", title: "Switchback", detail: "Wide Himalayan road pulling focus toward a moving rider.", metric: "Wide · Daylight" },
          { tag: "08–12s", title: "Blue Hour", detail: "Saturated architectural interior with sharp angled light.", metric: "Medium · Cool" },
        ],
      } },
      { title: "Try the cut with the sound off", paragraphs: [
        "The reel plays silently on the homepage, so each cut has to work on its own. We start warm and close, cut to a distant rider, then end on a saturated blue interior. The change in distance and colour gives the three frames a rhythm without relying on a music cue.",
      ] },
      { title: "Use the concept to make production decisions", paragraphs: [
        "This is a motion study made from concept imagery. For a live shoot, we’d use it to agree on framing, pace and the shots that must survive a vertical crop. That makes the storyboard a useful production tool before anyone books a location or builds a set.",
      ] },
    ],
  },
  {
    slug: "google-business-profile-nepal-guide",
    topic: "seo",
    title: "Google Business Profile & local search signals for Nepal service brands",
    description: "How to structure categories, service areas, bilingual search terms and branch pages so nearby customers find the right location.",
    published: "2026-12-02T18:00:00+05:45",
    author: site.name,
    service: "seo",
    cover: {
      src: "/blog/local-seo-kathmandu.jpg",
      alt: "Terracotta brick and carved timber storefront in Kathmandu bathed in late-afternoon sunlight",
    },
    sections: [
      {
        title: "Choose categories and service areas that match how you operate",
        paragraphs: [
          "Your primary category shapes which local searches trigger your listing. Pick the most specific category that describes your core business, then add secondary categories only for distinct services you actively deliver—such as a clinic listing dental care alongside diagnostics.",
          "If customers visit a showroom or studio in Patan, Jhamsikhel or Thamel, keep your pin on the entrance and list opening hours accurately. Service-area businesses that travel to clients—like catering, home repairs or photography crews—should define realistic municipalities across Kathmandu, Lalitpur and Bhaktapur rather than claiming the whole country.",
        ],
        visual: {
          kind: "bars",
          eyebrow: "Listing audit",
          title: "Where local profile friction usually hides",
          subtitle: "Typical completeness gaps we fix first on Kathmandu service profiles.",
          items: [
            { label: "Specific primary & secondary categories", value: 92, display: "High impact", highlight: true, note: "Sets which map-pack searches your profile is eligible for." },
            { label: "Dedicated branch URL with local landmarks", value: 80, display: "High impact", highlight: true },
            { label: "Consistent hours & festive holiday updates", value: 68, display: "Medium-high" },
            { label: "Recent exterior, interior & team photos", value: 58, display: "Medium" },
          ],
        },
      },
      {
        title: "Connect each listing to a dedicated local landing page",
        paragraphs: [
          "Sending every branch listing to the same generic homepage forces visitors to hunt for directions, local phone numbers and parking or landmark notes. Give each physical location its own page with the exact address, embedded map link, neighbourhood landmarks and services offered at that branch.",
          "Write naturally for how people actually search in Nepal. Customers often mix English service terms with local place names or Nepali transliterations; clear headings, honest FAQs and real project photos help both search engines and first-time visitors confirm they are in the right place.",
        ],
      },
      {
        title: "Keep photos, updates and review responses current",
        paragraphs: [
          "Outdated festive hours or blurry storefront photos create hesitation before someone calls. Refresh exterior, interior and team photos every quarter, and update hours ahead of Dashain, Tihar and public holidays.",
          "Reply to customer reviews promptly with specific, helpful context rather than copied templates. Mentioning the service completed—without exposing private details—reinforces what your team is known for and shows prospective buyers that enquiries are answered.",
        ],
        checklist: [
          "Primary and secondary categories verified against core services",
          "Each branch linked to a location page with landmarks and hours",
          "Quarterly storefront photos and holiday hours scheduled",
        ],
      },
    ],
    sources: [
      { label: "Google Business Profile · Guidelines for representing your business", href: "https://support.google.com/business/answer/3038177" },
      { label: "Google Business Profile · Tips to improve your local ranking", href: "https://support.google.com/business/answer/7091" },
    ],
  },
  {
    slug: "brand-photography-direction-brief",
    topic: "creative",
    title: "Writing a brand photography brief that gives you usable campaign assets",
    description: "Plan framing, colour, lighting and negative space before shoot day so stills work across web heroes, social feeds and paid ads.",
    published: "2026-12-02T17:30:00+05:45",
    author: site.name,
    service: "branding-creative",
    cover: {
      src: "/blog/brand-photography-brief.jpg",
      alt: "Medium-format camera, printed colour swatches and ceramic samples on a stone studio table",
    },
    sections: [
      {
        title: "Start with where every frame needs to live",
        paragraphs: [
          "A great studio photograph can still fail on a website if the subject sits right behind the headline or gets sliced off in a 4:5 Instagram feed crop. Before booking talent or props, list every placement the shoot must serve: homepage heroes, service cards, vertical stories and paid ad variants.",
          "Assign aspect ratios and text-overlay requirements to each shot on the list. When the photographer knows a hero banner needs clean negative space on the left third, you get layouts that look intentional without heavy retouching later.",
        ],
        visual: {
          kind: "frames",
          eyebrow: "Aspect-ratio guide",
          title: "Plan every hero setup for four crops",
          subtitle: "Briefing safe zones upfront keeps subjects clear of headlines and UI chrome.",
          frames: [
            { ratio: "16:9", aspect: "16 / 9", label: "Web hero", detail: "Keep subject right-of-centre with clean negative space for copy." },
            { ratio: "4:5", aspect: "4 / 5", label: "Feed portrait", detail: "Extra headroom and base margin so key props never clip." },
            { ratio: "9:16", aspect: "9 / 16", label: "Reels & Stories", detail: "Avoid top 15% and bottom 25% where captions and CTAs sit." },
            { ratio: "1:1", aspect: "1 / 1", label: "Catalog & ad card", detail: "Balanced centre framing that holds detail at thumbnail size." },
          ],
        },
      },
      {
        title: "Lock colour, texture and light before you arrive on set",
        paragraphs: [
          "Collect physical references—packaging, fabric swatches, stone or timber surfaces and printed colour chips—alongside two or three lighting references. Describing mood in concrete terms such as warm late-afternoon window light or crisp overhead studio shadow keeps everyone aligned.",
          "Include a short 'do not shoot' note for visual clichés that clash with your positioning. Avoiding stock poses, cluttered backgrounds or off-brand colour casts saves hours during set dressing.",
        ],
      },
      {
        title: "Build a repeatable shot sequence for shoot day",
        paragraphs: [
          "Group shots by lighting setup and location rather than by webpage so the crew isn't rebuilding lights twice. Capture a wide environmental frame, a medium hero composition and tight material details for every key scene.",
          "Leave 30 minutes at the end of the day for unplanned pairings and quiet texture plates. Those clean background frames often become the most versatile assets in your design system.",
        ],
        checklist: [
          "Every placement mapped with required aspect ratios and safe zones",
          "Lighting direction and tactile prop palette approved pre-shoot",
          "Wide, medium and detail coverage planned per setup",
        ],
      },
    ],
    sources: [
      { label: "Google Search Central · Image SEO best practices", href: "https://developers.google.com/search/docs/appearance/google-images" },
    ],
  },
  {
    slug: "quarterly-content-roadmap-nepal",
    topic: "strategy",
    title: "Building a quarterly content roadmap around launches and seasonal demand",
    description: "Plan ninety days of search articles, social series and campaign assets around what your team can realistically ship.",
    published: "2026-12-02T17:00:00+05:45",
    author: site.name,
    service: "content-strategy",
    cover: {
      src: "/blog/quarterly-content-roadmap.jpg",
      alt: "Linen notebooks, grid planning cards and a brass pen on an oak desk in morning light",
    },
    sections: [
      {
        title: "Anchor the quarter around two or three commercial moments",
        paragraphs: [
          "Trying to invent fresh topics every Monday morning burns out small teams and scatters your message. Instead, map the next 90 days around real business priorities: a new service launch, a festive retail window around Dashain and Tihar, or a quieter off-peak period where B2B leads need extra education.",
          "Give each priority a clear commercial goal—such as booking discovery calls or moving pre-orders—so every article, reel and email supports a measurable outcome rather than filling a calendar.",
        ],
        visual: {
          kind: "flow",
          eyebrow: "90-day cadence",
          title: "One commercial anchor, four coordinated outputs",
          subtitle: "Turn each flagship topic into a connected cluster instead of isolated one-off posts.",
          steps: [
            { tag: "Month 1", title: "Search pillar", detail: "Publish the core guide answering buyer scope and pricing questions.", metric: "Evergreen SEO" },
            { tag: "Month 1–2", title: "Short-form cuts", detail: "Extract 2–3 vertical clips demonstrating real work and proof.", metric: "Social reach" },
            { tag: "Month 2–3", title: "Direct follow-up", detail: "Send a concise summary and booking link to opted-in leads.", metric: "WhatsApp / Email" },
            { tag: "Week 6 & 12", title: "Review & prune", detail: "Check which topics drove enquiries and retire low-signal formats.", metric: "Decision loop" },
          ],
        },
      },
      {
        title: "Pair evergreen search answers with timely social proof",
        paragraphs: [
          "Strong roadmaps balance two speeds of content. Evergreen guides and comparison pages answer the questions buyers search before they enquire, while short-form video and behind-the-scenes posts show your team doing the work this week.",
          "Turn every flagship piece into a cluster: one deep-dive article on your site, two short vertical clips answering common objections, and a concise summary for WhatsApp or email subscribers.",
        ],
      },
      {
        title: "Scope production to your team’s real capacity",
        paragraphs: [
          "An ambitious schedule that slips in week three helps nobody. Commit to a cadence your writers, designers and approvers can sustain alongside client work—for example, two deep articles and six focused social pieces a month.",
          "Book a 45-minute review at week six to check which topics drove actual enquiries and drop formats that aren't pulling their weight.",
        ],
        checklist: [
          "Two or three commercial anchors defined for the next 90 days",
          "Evergreen search guides paired with weekly social proof",
          "Realistic monthly cadence and mid-quarter review booked",
        ],
      },
    ],
    sources: [
      { label: "Google Search Central · Creating helpful, reliable, people-first content", href: "https://developers.google.com/search/docs/fundamentals/creating-helpful-content" },
    ],
  },
  {
    slug: "meta-ads-budgeting-nepal-smes",
    topic: "paid-media",
    title: "Setting a realistic Meta ads budget and pacing plan for growing businesses",
    description: "Work backwards from qualified enquiry targets, avoid underfunded ad sets and decide when to scale or pause.",
    published: "2026-12-02T16:30:00+05:45",
    author: site.name,
    service: "meta-ads",
    cover: {
      src: "/blog/meta-ads-budgeting.jpg",
      alt: "Matte geometric blocks and a warm amber glass prism casting architectural shadows",
    },
    sections: [
      {
        title: "Start from unit economics, not an arbitrary daily number",
        paragraphs: [
          "Picking a round daily budget without checking what a customer is worth makes it impossible to judge whether a campaign is working. Start with your average order or project value, estimate how many qualified enquiries typically turn into a sale, and set a ceiling for what you can afford to pay per qualified lead.",
          "Once you know your target cost per enquiry, check whether your monthly budget can buy enough conversions for Meta’s delivery system to learn. Spreading a small budget across five separate ad sets starves every campaign of signal.",
        ],
        visual: {
          kind: "bars",
          eyebrow: "Budget allocation",
          title: "Sample monthly spend split for a focused SME account",
          subtitle: "Concentrate spend on proven winners while keeping a controlled slice for fresh hooks.",
          items: [
            { label: "Proven prospecting creative & offer", value: 70, display: "70% spend", highlight: true, note: "Consolidated into 1–2 ad sets so delivery exits learning faster." },
            { label: "Controlled creative hook testing", value: 20, display: "20% spend", note: "Tests 2–3 new angles per month against your baseline." },
            { label: "Warm retargeting & follow-up", value: 10, display: "10% spend", note: "Reaches recent site visitors and engaged video viewers." },
          ],
        },
      },
      {
        title: "Match the destination to how your buyers actually enquire",
        paragraphs: [
          "In Nepal, many local buyers prefer starting a conversation on WhatsApp or Messenger, while higher-ticket B2B and consulting offers convert better on a fast landing page that answers scope and pricing questions first.",
          "Whichever destination you choose, track qualified outcomes—not just message opens or link clicks. A simple greeting template in WhatsApp or two qualifying fields on a web form separates genuine buyers from casual browsers.",
        ],
      },
      {
        title: "Use simple rules to pace spend and refresh creative",
        paragraphs: [
          "Avoid editing budgets or swapping creative every 24 hours; give new tests at least five to seven days unless tracking is broken. Increase spend in measured steps of 15 to 20 percent on winning ad sets rather than doubling overnight.",
          "Plan fresh creative hooks every three to four weeks before frequency climbs and enquiry quality dips. Keeping a small bench of tested stills and short vertical cuts ready prevents sudden performance drops.",
        ],
        checklist: [
          "Target cost per qualified enquiry calculated from real margins",
          "Budget consolidated into fewer ad sets with clear signal",
          "Weekly review cadence and creative refresh pipeline set",
        ],
      },
    ],
    sources: [
      { label: "Meta Business Help Center · About the learning phase", href: "https://www.facebook.com/business/help/112167992830700" },
      { label: "Meta Business Help Center · Tips for ad budgeting", href: "https://www.facebook.com/business/help/214319341922580" },
    ],
  },
  {
    slug: "digital-marketing-audit-checklist", topic: "strategy",
    title: "A digital marketing audit you can do in 60 minutes",
    description: "Find the gaps between discovery and enquiry. Leave with three changes your team can actually make this month.",
    published: "2026-11-20T17:00:00+05:45", author: site.name, service: "content-strategy",
    cover: { src: "/blog/digital-marketing-audit.jpg", alt: "Mechanical stopwatch, brass ruler and paper audit cards on warm travertine stone" },
    sections: [
      { title: "Minutes 0–15 · Walk the customer journey", paragraphs: [
        "Pick one offer and one realistic customer. On a phone, start where that customer might first hear about you: a map listing, an Instagram post or an ad. Follow the path to an enquiry or purchase. Write down where you hesitate and what information would help you proceed.",
        "Watch for mismatched names, offers that disappear after the click, and contact options that are buried. For a restaurant in Kathmandu, for example, check whether menus, opening hours and directions match across the listing, website and social profile.",
      ],
      visual: {
        kind: "bars",
        eyebrow: "60-minute split",
        title: "How to pace your one-hour audit",
        subtitle: "Spend the first 35 minutes gathering evidence on mobile before picking three fixes.",
        items: [
          { label: "00–15 min · Walk one mobile customer journey", value: 25, display: "15 min", highlight: true },
          { label: "15–35 min · Reconcile tracking with real enquiries", value: 33, display: "20 min" },
          { label: "35–60 min · Scope 3 fixes with owners & dates", value: 42, display: "25 min", highlight: true },
        ],
      } },
      { title: "Minutes 15–35 · Check what the team can measure", paragraphs: [
        "Pick one outcome, then identify the record that proves it happened. An enquiry reaches your inbox, a booking appears in your scheduler, or an order appears in your store. Check whether your reporting can connect that outcome to the channel where it started.",
        "Run one test on your own site and mark it as a test internally. Compare what the browser did with what your inbox, scheduler or store captured. That gives you a clearer baseline than page views alone.",
      ] },
      { title: "Minutes 35–60 · Choose the next three changes", paragraphs: [
        "List one fix that removes friction, one that makes your offer clearer and one that improves measurement. Give each fix an owner, a date and a way to check it.",
        "For example, a tutoring business could put availability on its service page, make its enquiry button visible on mobile and add a source field to its lead tracker. Recheck those three changes in two weeks before adding more work.",
      ], checklist: ["One customer journey documented", "One real business outcome defined", "Three changes with owners and review dates"] },
    ],
    sources: [
      { label: "Google Search Central · SEO Starter Guide", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide" },
      { label: "Google Analytics · About key events", href: "https://support.google.com/analytics/answer/9267568?hl=en" },
    ],
  },
  {
    slug: "local-seo-kathmandu-businesses", topic: "seo",
    title: "Local SEO for Kathmandu businesses",
    description: "A checklist for keeping your local business information accurate and making your priority services easier to find.",
    published: "2026-11-20T17:00:00+05:45", author: site.name, service: "seo",
    cover: { src: "/blog/kathmandu-local-search.jpg", alt: "Sunlit Kathmandu Valley lane with terracotta brick buildings, carved timber windows and courtyard greenery" },
    sections: [
      { title: "Start with the information customers actually use", paragraphs: [
        "If your business is eligible for a Google Business Profile, check that the name, category, phone number, opening hours and website match how you operate. Confirm holiday hours and add clear photos of the entrance, signage or work you do.",
        "Ask someone who has never visited to find you using only your listing. In a dense Kathmandu neighbourhood, an accurate pin and a familiar landmark may answer a question your street address leaves open.",
      ],
      visual: {
        kind: "stats",
        eyebrow: "Three core signals",
        title: "What shapes local map visibility",
        subtitle: "Google evaluates local results across three documented dimensions.",
        cards: [
          { value: "01", label: "Relevance", detail: "How closely your profile categories and service pages match the searcher’s intent." },
          { value: "02", label: "Distance", detail: "How close your verified pin or service area is to the person searching." },
          { value: "03", label: "Prominence", detail: "Consistent reviews, local mentions and clear website authority over time." },
        ],
      } },
      { title: "Give each priority service a useful web page", paragraphs: [
        "Explain who the service is for, what’s included and how to enquire. Answer local questions where they’re relevant, such as where you deliver or whether visits are by appointment.",
        "Link to these pages from your main service directory and relevant articles. Create a separate location page when you have a distinct location or a meaningful service-area explanation that will help a customer decide.",
      ] },
      { title: "Review the enquiries as well as the visibility", paragraphs: [
        "Google describes local results in terms of relevance, distance and prominence. Use those factors to understand why two people can see different results for the same search.",
        "Record website enquiries, calls or bookings you can reasonably attribute to local discovery. Revisit the pages and listing details customers use before deciding whether to invest in more content.",
      ], checklist: ["Profile details and hours checked", "Priority service pages connected to navigation", "Enquiry sources recorded where available"] },
    ],
    sources: [
      { label: "Google Business Profile · Tips to improve your local ranking", href: "https://support.google.com/business/answer/7091" },
      { label: "Google Search Central · SEO Starter Guide", href: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide" },
    ],
  },
  {
    slug: "meta-ads-creative-testing", topic: "paid-media",
    title: "How to plan a first Meta ads creative test",
    description: "Turn a small set of ads into a test you can interpret, from the brief to the review of actual leads.",
    published: "2026-11-20T17:00:00+05:45", author: site.name, service: "meta-ads",
    cover: { src: "/blog/meta-ads-creative-testing.jpg", alt: "Amber glass bottle, terracotta box and glazed ceramic cup arranged side by side for creative testing" },
    sections: [
      { title: "Write down the decision you want to make", paragraphs: [
        "Start with one offer and a measurable business outcome. A home-services business might test which opening message produces enquiries from people in its service area. A beverage brand might test which product story encourages first orders.",
        "Agree on what qualifies as a good enquiry or purchase before the ads go live. This gives the person reviewing lead quality a consistent standard and keeps the campaign discussion grounded in a business outcome.",
      ],
      visual: {
        kind: "flow",
        eyebrow: "Test matrix",
        title: "Three distinct angles against one control offer",
        subtitle: "Keep audience, landing page and budget steady so the creative hook is the variable you measure.",
        steps: [
          { tag: "Variant A", title: "Demonstration", detail: "Show the product or service in real use within the first three seconds.", metric: "Hook: Proof" },
          { tag: "Variant B", title: "Objection answer", detail: "Address the most common buyer hesitation around scope, delivery or fit.", metric: "Hook: Clarity" },
          { tag: "Variant C", title: "Direct offer", detail: "Lead with the starting package, turnaround or consultation next step.", metric: "Hook: Action" },
        ],
      } },
      { title: "Draft distinct creative ideas", paragraphs: [
        "Try a demonstration, an answer to a common objection and a clear offer. Each idea should have enough information to make sense on its own. For a controlled comparison, keep the parts unrelated to your question as consistent as your setup allows.",
        "Check the destination on a phone. If the ad promises a consultation or introductory offer, make the same wording and next step easy to find after the click.",
      ] },
      { title: "Use the review to decide what to do next", paragraphs: [
        "Read ad performance alongside website actions and actual lead quality. A video can attract attention without creating relevant enquiries, and a form can be easy to fill without screening for your service area.",
        "Write a short decision for each creative idea: keep it, revise it or gather more evidence. When the sample is small, treat the patterns as hypotheses you can investigate in the next round.",
      ] },
    ],
  },
  {
    slug: "one-shoot-content-plan", topic: "creative",
    title: "Plan a shoot that feeds a month of content",
    description: "Build a shot list around campaign deliverables, with time for vertical footage, stills and the details editors need.",
    published: "2026-11-20T17:00:00+05:45", author: site.name, service: "video-production",
    cover: { src: "/blog/one-shoot-content-plan.jpg", alt: "Cinema camera on tripod with diffusion scrims and equipment cases in a sunlit studio" },
    sections: [
      { title: "List the deliverables before you list the shots", paragraphs: [
        "Write a distribution plan with the main film, short edits, stills and any paid placements. Note the intended crop, whether the clip needs captions or room for text, and which product or benefit each asset needs to show.",
        "For a café launch, one list could include a short location tour, three preparation clips, a coffee close-up and exterior stills that help a first-time visitor find the entrance.",
      ],
      visual: {
        kind: "stats",
        eyebrow: "One-day yield",
        title: "What a structured single shoot day produces",
        subtitle: "Capturing wide, medium, vertical and still coverage in one session.",
        cards: [
          { value: "1", label: "Hero film", detail: "30–60s primary cut for homepage, YouTube and launch pinned post." },
          { value: "4–6", label: "Vertical clips", detail: "Dedicated 9:16 cuts answering common questions and showing craft." },
          { value: "15+", label: "Campaign stills", detail: "Clean horizontal and portrait frames for web, PR and paid ads." },
        ],
      } },
      { title: "Shoot for the edit", paragraphs: [
        "Schedule the scenes that depend on light, location access or a person’s availability first. Capture clean starts and ends for each action and get wide, medium and detail coverage where you need editing options.",
        "Use dedicated vertical captures for shots where a crop would lose important information. Get clean room sound, confirm usage permissions and store releases with the source files.",
      ] },
      { title: "Turn the footage into a publishing queue", paragraphs: [
        "Sort finished assets by goal, channel and deadline. Your strongest campaign cut can open the launch, while details and common customer questions can fill in the following weeks.",
        "Name versions with the campaign, aspect ratio and revision so a teammate can locate the right file later. The handover should also identify the captioned, clean and still-image versions.",
      ], checklist: ["Formats and captions planned", "Shot list organized by constraints", "Publishing queue and handover naming agreed"] },
    ],
  },
  {
    slug: "landing-page-enquiry-checklist", topic: "web",
    title: "A landing-page checklist for better enquiries",
    description: "Review the promise, proof, action and tracking before sending more visitors to a campaign page.",
    published: "2026-11-20T17:00:00+05:45", author: site.name, service: "web-design-development",
    cover: { src: "/blog/landing-page-checklist.jpg", alt: "Open laptop on a limestone plinth beside a stoneware espresso cup and linen notebook" },
    sections: [
      { title: "Match the page to the promise", paragraphs: [
        "Compare your campaign message with the first screen on the landing page. A visitor should quickly recognize the offer, see who it’s for and understand what they can do next.",
        "Replace generic claims with information that matters to a buyer: a starting scope, a real example, a location, an expected timeline or what happens after they click.",
      ],
      visual: {
        kind: "flow",
        eyebrow: "Page anatomy",
        title: "Four checks before you send paid traffic",
        subtitle: "Every high-intent visitor looks for these signals in sequence.",
        steps: [
          { tag: "Above fold", title: "Promise match", detail: "Echo the ad or search headline so visitors know they landed right.", metric: "< 3s clarity" },
          { tag: "Mid page", title: "Concrete proof", detail: "Show real work, starting scope or service area details.", metric: "Trust" },
          { tag: "Action", title: "Clear next step", detail: "Visible mobile CTA explaining what happens after submitting.", metric: "Low friction" },
          { tag: "Verify", title: "Event tracking", detail: "Fire key events only on confirmed submission, not button clicks.", metric: "Clean signal" },
        ],
      } },
      { title: "Give the primary action enough context", paragraphs: [
        "Use a clear button for the main outcome and explain the follow-up nearby. If the goal is a consultation, tell visitors what to bring or what you’ll review together.",
        "Test the form on mobile and with a keyboard. Use visible labels, collect the details you need for the next conversation and make success and error states easy to identify.",
      ] },
      { title: "Verify the enquiry and its source", paragraphs: [
        "Submit a test enquiry and confirm that it reaches the person who handles leads. Check the confirmation screen and verify that measurement records a successful enquiry rather than an attempted click.",
        "Review the quality of enquiries alongside the total. If the form is attracting people outside your service area or budget, clarify the offer before adding more fields or increasing spend.",
      ] },
    ],
    sources: [
      { label: "Google Analytics · About key events", href: "https://support.google.com/analytics/answer/9267568?hl=en" },
      { label: "Google Search Central · Understanding page experience", href: "https://developers.google.com/search/docs/appearance/page-experience" },
    ],
  },
  {
    slug: "small-business-marketing-dashboard", topic: "web",
    title: "What belongs on a small-business marketing dashboard?",
    description: "Build a simple reporting view around the enquiries, sales and decisions your team can verify.",
    published: "2026-11-20T17:00:00+05:45", author: site.name, service: "analytics-conversion-optimization",
    cover: { src: "/blog/marketing-dashboard-metrics.jpg", alt: "Stepped charcoal, travertine and burnt-orange geometric blocks arranged like a physical bar chart" },
    sections: [
      { title: "Pick the few outcomes that matter to the business", paragraphs: [
        "A service business can start with total enquiries, qualified enquiries, booked calls and confirmed sales. An ecommerce store might start with orders, net revenue and acquisition cost using a consistent cost definition.",
        "Write the definition next to each metric. For example, a qualified enquiry could mean a person in the service area who has shared a need you can address and a timeline you can meet.",
      ],
      visual: {
        kind: "bars",
        eyebrow: "Signal hierarchy",
        title: "Prioritise verified outcomes over surface metrics",
        subtitle: "Rank your dashboard rows from highest business certainty at the top.",
        items: [
          { label: "Confirmed sales & booked projects", value: 100, display: "Primary KPI", highlight: true, note: "Verified in your CRM, store or invoicing log." },
          { label: "Qualified enquiries (in-area & in-scope)", value: 82, display: "Core lead", highlight: true },
          { label: "Total form, call & WhatsApp enquiries", value: 60, display: "Volume check" },
          { label: "Sessions, impressions & click-through", value: 32, display: "Diagnostic only" },
        ],
      } },
      { title: "Reconcile reporting with the sales record", paragraphs: [
        "Use the inbox, scheduler, CRM or store to verify that the action happened. Separate unknown sources so your dashboard shows gaps in attribution rather than assigning credit without evidence.",
        "Report results by a consistent date range and include notable changes such as a new offer, a broken form or time off at the business. That context makes comparisons easier to interpret.",
      ] },
      { title: "Make each review lead to a decision", paragraphs: [
        "End the review with a short list of actions for the next period. One might be improving a landing page, one might be changing a creative brief and one might be fixing missing tracking.",
        "Keep a brief note on who owns each change and when you’ll check it again. The notes become a record of why the team made decisions as the campaign evolves.",
      ] },
    ],
    sources: [{ label: "Google Analytics · About key events", href: "https://support.google.com/analytics/answer/9267568?hl=en" }],
  },
];

export function readingMinutes(post: Post) {
  const passages = [post.description, ...post.sections.flatMap(({ title, paragraphs, checklist }) => [title, ...paragraphs, ...(checklist ?? [])])];
  return Math.max(1, Math.ceil(passages.join(" ").split(/\s+/).length / 200));
}

export const formatDate = (date: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Kathmandu" }).format(new Date(date));
