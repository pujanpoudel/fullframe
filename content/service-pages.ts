import { services } from "./site";

export const servicePageCopy = {
  title: "Digital marketing services",
  directoryHeading: "One team for your digital presence.",
  description: "Films people finish. Brands people remember. Websites that make the next step clear.",
  scope: "What we can deliver",
  fitTitle: "Is this the right fit?",
  fit: "Who it’s for",
  measurement: "What we measure",
  questions: "Common questions",
  relevant: "Related reading",
  examples: "See a concept project",
  audit: "Discuss this service",
  back: "All services",
};

type ServiceDetail = {
  intro: string;
  audience: string;
  measure: string;
  faq: [question: string, answer: string];
};

const details = {
  "video-production": {
    intro: "Plan and produce campaign films, product videos and social cutdowns from a shared brief. We work through the message, shot list, locations and delivery formats before production starts.",
    audience: "Brands preparing a launch, building a social library or looking for campaign footage that can serve multiple channels.",
    measure: "Agree on the purpose of each cut. Look at retention for story-led work and qualified actions for campaign assets.",
    faq: ["Can one shoot cover several formats?", "Yes. We agree on the required aspect ratios, channels and cutdowns before the shoot so the crew can capture the right coverage."],
  },
  "social-media-management": {
    intro: "Build a manageable publishing rhythm with clear content themes, original creative and reporting that helps you decide what to repeat.",
    audience: "Small teams that need consistent execution or a partner to coordinate planning, design, production and publishing.",
    measure: "Review saves, meaningful comments, profile actions and qualified conversations alongside reach.",
    faq: ["Do I approve content before it goes live?", "We agree on a review schedule and approval workflow at the start of the engagement."],
  },
  "meta-ads": {
    intro: "Connect campaign creative, the landing experience and campaign reporting so each test answers a question about your audience or offer.",
    audience: "Local lead-generation teams and ecommerce brands with a defined offer, fulfilment capacity and an agreed media budget.",
    measure: "Review cost per qualified lead or purchase alongside sales feedback, and use creative-level reporting to plan the next test.",
    faq: ["Does the management fee include the ad budget?", "Media spend is paid directly through your ad account. We scope management and creative production separately."],
  },
  "web-design-development": {
    intro: "Design and build responsive websites, landing pages and ecommerce experiences around the action each visitor needs to take.",
    audience: "Businesses launching a website, replacing an outdated one or running campaigns that need dedicated landing pages.",
    measure: "Check usability on mobile and follow meaningful actions such as enquiries, bookings or checkout starts.",
    faq: ["Can you work with our existing site?", "We review the current platform and maintenance setup, then scope either targeted improvements or a rebuild."],
  },
  seo: {
    intro: "Improve how clearly your website explains what you do, where you work and why customers should choose you. We cover technical foundations, service content and local discovery where relevant.",
    audience: "Local service businesses and growth teams looking to earn more relevant organic traffic over time.",
    measure: "Track priority search topics, organic landing pages and enquiries that can be attributed to organic discovery.",
    faq: ["Can you guarantee a ranking?", "Search rankings vary. We agree on priorities and report on work completed, visibility and leads over time."],
  },
  "branding-creative": {
    intro: "Define what your brand stands for and turn that into a visual and verbal system your team can apply across campaigns, websites and social channels.",
    audience: "Startups launching a brand and established teams that need more consistency across their creative work.",
    measure: "Assess whether the system is consistent across touchpoints, easy for your team to apply and clear to the people you want to reach.",
    faq: ["Can you work with an existing logo?", "Yes. We can develop campaign direction and practical guidelines around an existing identity."],
  },
  "content-strategy": {
    intro: "Map audience questions to content your team can actually produce. We build an editorial plan, assign formats and define how each piece will reach people.",
    audience: "Teams publishing across a blog, social channels or sales materials with competing priorities and limited production time.",
    measure: "Review the topics that attract relevant visitors, help buyers decide and can be reused across channels.",
    faq: ["Can our team handle production internally?", "Yes. Strategy can be a standalone engagement with briefs, priorities and a handover plan."],
  },
  "email-whatsapp-marketing": {
    intro: "Plan practical follow-up for people who choose to hear from you, from welcome messages to enquiry follow-up and product reminders.",
    audience: "Businesses with opt-in audiences and a clear reason to send each message.",
    measure: "Review replies, clicks, qualified follow-ups and opt-outs to balance results with audience trust.",
    faq: ["Can you send campaigns to a purchased list?", "Our work is designed for audiences who have opted in and can unsubscribe or stop messages."],
  },
  "analytics-conversion-optimization": {
    intro: "Start with the business action you need to understand. Review tracking, reporting and landing pages, then prioritize fixes and experiments your team can evaluate.",
    audience: "Teams already marketing across channels that need a clearer view of attribution, lead quality or landing-page performance.",
    measure: "Define a baseline, instrument meaningful events and review changes alongside sales feedback and traffic quality.",
    faq: ["Can you audit our existing analytics account?", "Yes. We review the current measurement plan, event implementation and reporting with the access you choose to provide."],
  },
} satisfies Record<(typeof services)[number]["slug"], ServiceDetail>;

export const servicePages = services.map((service) => ({ ...service, ...details[service.slug] }));

export type StudioService = ServiceDetail & {
  slug: string; name: string; outcome: string; details: readonly string[]; packages: readonly string[];
  homeName?: string; homeDescription?: string;
};

export type ServiceProgramProfile = {
  achieving: string[];
  statement: string;
  slides: { image: string; alt: string; label: string; href: string }[];
  featuresSubtitle: string;
  features: { title: string; description: string }[];
  impactTitle: string;
  impact: { stat?: string; arrow?: boolean; title: string; excerpt: string }[];
  challengesSubtitle: string;
  challenges: { title: string; description: string }[];
};

const programProfiles: Record<(typeof services)[number]["slug"], ServiceProgramProfile> = {
  "video-production": {
    achieving: ["Brand Distinction", "Multi-Channel Assets", "Higher Watch-Through", "Launch Momentum"],
    statement:
      "Most campaign films fail before a camera rolls—shot without clear distribution crops or a single-minded visual hook. Our Video Production engagement builds from the story backward, capturing hero films, vertical cutdowns and stills in one disciplined shoot.",
    slides: [
      { image: "/work/studio-concepts-poster.webp", alt: "Three concept frames from the Fullframe studio reel", label: "Studio Concept Reel", href: "/blog/making-the-fullframe-reel" },
      { image: "/work/ember-roast.webp", alt: "Ember Roast warm studio tabletop still", label: "Ember Roast", href: "/work/ember-roast" },
      { image: "/work/switchback-cycling.webp", alt: "Switchback Cycling Himalayan road campaign frame", label: "Switchback Cycling", href: "/work/switchback-cycling" },
      { image: "/blog/one-shoot-content-plan.jpg", alt: "Sunlit cinema camera setup for multi-format capture", label: "One-Shoot Plan", href: "/blog/one-shoot-content-plan" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: [
      { title: "Creative Treatment & Storyboard", description: "Lock the visual rhythm, opening three-second hook and pacing before production costs begin." },
      { title: "Multi-Ratio Shot List", description: "Plan dedicated framing for 16:9 web heroes, 4:5 feeds and 9:16 vertical cuts on the same shoot day." },
      { title: "Location, Casting & Art Direction", description: "Coordinate talent, wardrobe, props and daylight schedules around Kathmandu and regional locations." },
      { title: "On-Set Direction & Clean Audio", description: "Capture crisp camera movement, controlled lighting and clean sound for voiceover or dialogue." },
      { title: "Editorial Cut & Colour Grade", description: "Cut silent-ready hero edits and kinetic social versions with cohesive studio colour." },
      { title: "Campaign Stills & Handover", description: "Deliver captioned, clean and thumbnail frames organized by channel for immediate publishing." },
    ],
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { stat: "4×", title: "Formats Per Shoot Day", excerpt: "Simultaneous capture of hero films, vertical reels, detail loops and web stills from one brief." },
      { stat: "15+", title: "Usable Launch Assets", excerpt: "A single production sprint supplies weeks of coordinated organic and paid campaign creative." },
      { arrow: true, title: "Clearer Story Retention", excerpt: "Intentional opening frames hold attention silently in feeds before viewers ever tap for sound." },
      { stat: "100%", title: "Channel-Ready Delivery", excerpt: "Every export arrives sized, captioned and graded for web, Reels, YouTube and Meta placements." },
    ],
    challengesSubtitle: "If you’re facing any of these challenges, we can customize our Video Production service to help.",
    challenges: [
      { title: "Disjointed Shoots", description: "Hiring separate crews for stills and video leaves your site and social feeds looking unrelated." },
      { title: "Awkward Vertical Crops", description: "Horizontal films cropped after the fact lose subjects, products or crucial headline space." },
      { title: "Weak First Three Seconds", description: "Slow logo intros lose mobile viewers before the product or offer ever appears on screen." },
      { title: "One-Time Use Footage", description: "Paying for a full production day only to walk away with a single 45-second export." },
      { title: "Inconsistent Lighting & Tone", description: "Ad-hoc clips fail to reflect the real quality of your space, hospitality or product." },
      { title: "Slow Post-Production", description: "Endless revision loops delay seasonal launches and paid campaign start dates." },
    ],
  },
  "social-media-management": {
    achieving: ["Consistent Presence", "Editorial Voice", "Audience Trust", "Qualified Conversations"],
    statement:
      "Posting just to fill a calendar dilutes your brand and exhausts your team. Our Social Media Management service pairs a sharp editorial point of view with repeatable visual systems—turning daily channels into proof of what your studio or business stands for.",
    slides: [
      { image: "/work/citrus.webp", alt: "Citrus Club beverage social campaign visual", label: "Citrus Club", href: "/work/citrus-club" },
      { image: "/work/ridgeline.webp", alt: "Ridgeline Outdoors editorial field visual", label: "Ridgeline Outdoors", href: "/work/ridgeline-outdoors" },
      { image: "/blog/quarterly-content-roadmap.jpg", alt: "Editorial notebooks and content planning cards", label: "90-Day Roadmap", href: "/blog/quarterly-content-roadmap-nepal" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: [
      { title: "Channel Positioning & Pillars", description: "Define three to four repeatable content themes tied directly to what customers ask and buy." },
      { title: "Monthly Editorial Calendar", description: "Map launches, seasonal Kathmandu retail windows and evergreen proof ahead of every month." },
      { title: "Design Templates & Carousels", description: "Custom typographic layouts and story frames built so your feed looks unmistakably yours." },
      { title: "Short-Form Reels & Captions", description: "Pair vertical video edits with direct, human-sounding copy in English or bilingual context." },
      { title: "Structured Approval Workflow", description: "Review batches cleanly on a fixed weekly schedule without last-minute chat chaos." },
      { title: "Outcome-Led Monthly Review", description: "Track saves, shares, profile actions and actual WhatsApp or DM enquiries—not vanity likes." },
    ],
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { stat: "90d", title: "Planned Editorial Horizon", excerpt: "Quarterly anchors eliminate reactive Monday-morning scrambling and off-brand filler posts." },
      { arrow: true, title: "Higher Save & Share Intent", excerpt: "Educational carousels and clear product proof earn deeper consideration from real buyers." },
      { stat: "1", title: "Cohesive Brand Voice", excerpt: "Visual grids, captions and story replies read like they come from one confident team." },
      { stat: "Weekly", title: "Predictable Sign-Off Loop", excerpt: "Clear review checkpoints keep founders informed without pulling them into daily posting." },
    ],
    challengesSubtitle: "If you’re facing any of these challenges, we can customize our Social Media Management service to help.",
    challenges: [
      { title: "Inconsistent Cadence", description: "Bursts of posting followed by three quiet weeks erode momentum and recall." },
      { title: "Generic Template Feeds", description: "Stock graphics make your business indistinguishable from every competitor in your category." },
      { title: "Low Enquiry Conversion", description: "Reels gather casual views from outside your market without bringing in qualified buyers." },
      { title: "Founder Bottlenecks", description: "Every caption and story stalls waiting for ad-hoc internal feedback." },
      { title: "Disconnected Promotions", description: "Social posts announce offers that don’t match your website or landing pages." },
      { title: "No Clear Learning Loop", description: "Publishing continues month after month without dropping formats that underperform." },
    ],
  },
  "meta-ads": {
    achieving: ["Lower Cost Per Lead", "Disciplined Testing", "Creative Velocity", "Verified Attribution"],
    statement:
      "Boosting posts without a testing hypothesis burns budget on clicks that never enquire. Our Meta Ads service connects unit economics, distinct creative hooks and fast mobile destinations so every rupee spent teaches you what actually moves customers.",
    slides: [
      { image: "/blog/meta-ads-budgeting.jpg", alt: "Sculptural geometric blocks representing paid media budget pacing", label: "Budget & Pacing Guide", href: "/blog/meta-ads-budgeting-nepal-smes" },
      { image: "/blog/meta-ads-creative-testing.jpg", alt: "Three distinct product variations arranged for A/B/C ad testing", label: "Creative Testing", href: "/blog/meta-ads-creative-testing" },
      { image: "/work/citrus.webp", alt: "Citrus Club beverage launch creative", label: "Citrus Club", href: "/work/citrus-club" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: [
      { title: "Unit-Economics & Target CPA", description: "Work backwards from margins and close rates to set realistic cost-per-enquiry ceilings." },
      { title: "Consolidated Account Structure", description: "Avoid fragmented ad sets so Meta’s delivery system exits learning cleanly on local budgets." },
      { title: "Hypothesis-Driven Ad Creative", description: "Test demonstration, objection-handling and direct-offer concepts side by side." },
      { title: "WhatsApp, Lead & Web Flows", description: "Configure greeting qualifiers, lead forms or landing pages matched to how your buyers enquire." },
      { title: "Pixel & Conversion Hygiene", description: "Verify key events fire on real enquiries and purchases rather than surface button taps." },
      { title: "Weekly Pacing & Creative Refresh", description: "Scale winning ad sets methodically and rotate fresh hooks before frequency climbs." },
    ],
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { stat: "3+", title: "Distinct Angles Per Test", excerpt: "Every testing round isolates demonstration, clarity and offer hooks rather than minor colour tweaks." },
      { arrow: true, title: "Cleaner Lead Qualification", excerpt: "Pre-qualifying landing copy and WhatsApp prompts filter out out-of-area browsers." },
      { stat: "70/20/10", title: "Disciplined Budget Split", excerpt: "Concentrates 70% on proven winners while dedicating 20% to controlled creative discovery." },
      { stat: "7d", title: "Protected Learning Windows", excerpt: "Structured review cadences prevent knee-jerk edits that reset campaign delivery." },
    ],
    challengesSubtitle: "If you’re facing any of these challenges, we can customize our Meta Ads service to help.",
    challenges: [
      { title: "Low-Quality Messages", description: "Your inbox fills up with price-only DMs that rarely match your target scope." },
      { title: "Underfunded Ad Sets", description: "Splitting a modest budget across too many campaigns prevents delivery from stabilizing." },
      { title: "Creative Fatigue", description: "Costs creep up week after week because the same two graphics have run unchanged for months." },
      { title: "Broken Attribution", description: "Ad Manager reports conversions that your sales sheet or inbox cannot verify." },
      { title: "Post-Click Drop-Off", description: "Strong ads send traffic to slow, confusing pages where visitors immediately bounce." },
      { title: "Unpredictable Scaling", description: "Doubling spend on a good week causes cost per enquiry to spike overnight." },
    ],
  },
  "web-design-development": {
    achieving: ["Conversion Clarity", "Mobile Speed", "Editorial Craft", "Search Foundations"],
    statement:
      "A slow, cluttered website quietly taxes every ad, reel and referral you earn. Our Website Design & Development service pairs architectural visual craft with fast modern engineering—giving buyers an unmistakable path from first impression to enquiry.",
    slides: [
      { image: "/blog/landing-page-checklist.jpg", alt: "Minimalist laptop workspace on limestone plinth", label: "Landing-Page Guide", href: "/blog/landing-page-enquiry-checklist" },
      { image: "/work/form.webp", alt: "Form & Field architectural website showcase", label: "Form & Field", href: "/work/form-and-field" },
      { image: "/work/blue-hour-installation.webp", alt: "Blue Hour spatial installation digital flagship", label: "Blue Hour", href: "/work/blue-hour" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: [
      { title: "Information Architecture & UX", description: "Structure navigation, service pages and proof so visitors find scope and pricing without hunting." },
      { title: "Editorial Art Direction & UI", description: "Design custom responsive layouts with sharp typography, motion restraint and clear visual hierarchy." },
      { title: "Modern Next.js Engineering", description: "Build fast, accessible pages with clean semantic HTML, optimized media and edge performance." },
      { title: "Enquiry & WhatsApp Integration", description: "Route high-intent leads through reliable forms, pre-filled WhatsApp scopes or booking tools." },
      { title: "CMS & Self-Serve Publishing", description: "Give your team a clean interface to update case studies, copy, packages and imagery." },
      { title: "Technical SEO & Event QA", description: "Ship structured metadata, sitemaps, Open Graph cards and verified analytics events from day one." },
    ],
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { stat: "< 3s", title: "Immediate Offer Clarity", excerpt: "Above-the-fold messaging mirrors campaign promises so visitors know they are in the right place." },
      { arrow: true, title: "Higher Enquiry Completion", excerpt: "Mobile-first forms with clear expectations reduce abandonment at the final step." },
      { stat: "100%", title: "Mobile-Responsive Grid", excerpt: "Every layout, media gallery and table is engineered for Kathmandu’s mobile-first traffic." },
      { stat: "0", title: "Wasted Click Blind Spots", excerpt: "Verified form, WhatsApp and CTA event tracking replaces guesswork with clean conversion data." },
    ],
    challengesSubtitle: "If you’re facing any of these challenges, we can customize our Website Design & Development service to help.",
    challenges: [
      { title: "Dated Brand Impression", description: "Your work has evolved, yet your website still looks like an early template from five years ago." },
      { title: "Mobile Friction", description: "Tiny tap targets, heavy sliders and slow images frustrate visitors coming from Instagram or Maps." },
      { title: "Vague Service Pages", description: "Prospects leave without enquiring because they can’t tell who you serve or what’s included." },
      { title: "Fragile Site Edits", description: "Updating one headline or case study requires calling a developer or breaks page spacing." },
      { title: "Weak Campaign Match", description: "Sending paid ad clicks to a generic homepage forces buyers to start over." },
      { title: "Missing Search Basics", description: "Poor heading hierarchy, missing metadata and slow loads keep pages invisible on Google." },
    ],
  },
  seo: {
    achieving: ["Local Map Visibility", "High-Intent Traffic", "Clearer Architecture", "Compounding Demand"],
    statement:
      "Search isn’t about stuffing keywords into thin blog posts—it’s about making your expertise easy to verify for both buyers and search engines. Our SEO service strengthens technical foundations, local Kathmandu discovery and high-intent service pages.",
    slides: [
      { image: "/blog/local-seo-kathmandu.jpg", alt: "Terracotta brick and timber storefront in Kathmandu", label: "GBP Nepal Guide", href: "/blog/google-business-profile-nepal-guide" },
      { image: "/blog/kathmandu-local-search.jpg", alt: "Sunlit Kathmandu Valley lane and local business facade", label: "Local SEO Checklist", href: "/blog/local-seo-kathmandu-businesses" },
      { image: "/work/switchback-cycling.webp", alt: "Switchback Cycling regional outdoor search case", label: "Switchback Cycling", href: "/work/switchback-cycling" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: [
      { title: "Technical Crawl & Speed Audit", description: "Resolve indexing blocks, canonical mismatches, broken redirects and Core Web Vitals bottlenecks." },
      { title: "Google Business Profile Optimization", description: "Align primary categories, service areas, landmarks, photos and holiday hours for local map packs." },
      { title: "Service & Location Architecture", description: "Build dedicated, helpful pages for priority services and physical Kathmandu/valley branches." },
      { title: "Search-Led Editorial Briefs", description: "Plan guides and comparison articles mapped to real buyer questions and bilingual search intent." },
      { title: "Structured Data & Internal Links", description: "Implement clean JSON-LD schema and logical internal linking between articles and services." },
      { title: "Organic Enquiry Reporting", description: "Connect Search Console impressions and landing pages to actual calls, forms and bookings." },
    ],
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { stat: "3", title: "Core Local Signals Aligned", excerpt: "Relevance, distance and prominence reinforced across your website and Business Profile." },
      { arrow: true, title: "Compounding Organic Leads", excerpt: "Useful service and guide pages continue capturing demand months after publication." },
      { stat: "100%", title: "Clean Schema & Metadata", excerpt: "Structured Service, Article and Organization markup clarifies what you offer to search engines." },
      { stat: "0", title: "Thin Keyword-Stuffed Filler", excerpt: "Every page is written for real buyers making a decision, aligned with helpful-content standards." },
    ],
    challengesSubtitle: "If you’re facing any of these challenges, we can customize our SEO service to help.",
    challenges: [
      { title: "Invisible in Local Maps", description: "Nearby competitors appear first for your core services due to mismatched categories or weak branch pages." },
      { title: "Traffic Without Leads", description: "Blog articles pull broad informational clicks that never convert into enquiries." },
      { title: "Outdated Listing Details", description: "Wrong pins, old phone numbers or stale festive hours cost you walk-in and phone customers." },
      { title: "Overlapping Service Pages", description: "Multiple thin pages compete for the same search term instead of one authoritative guide." },
      { title: "Technical Debt", description: "Missing canonicals, slow mobile rendering or unindexed routes block organic growth." },
      { title: "Over-Reliance on Paid Ads", description: "Enquiries drop to zero the moment paid ad budgets pause." },
    ],
  },
  "branding-creative": {
    achieving: ["Market Distinction", "Visual Coherence", "Pricing Power", "Team-Ready Guidelines"],
    statement:
      "When your brand looks like everyone else in your category, price becomes the only lever left. Our Branding & Creative service distills what makes your business unmistakable into a sharp identity, art direction and toolkit your team can actually use.",
    slides: [
      { image: "/blog/brand-photography-brief.jpg", alt: "Medium-format camera and tactile colour swatches on stone", label: "Photography Brief Guide", href: "/blog/brand-photography-direction-brief" },
      { image: "/work/ember-roast.webp", alt: "Ember Roast specialty coffee packaging and identity", label: "Ember Roast", href: "/work/ember-roast" },
      { image: "/work/blue-hour-installation.webp", alt: "Blue Hour spatial identity concept", label: "Blue Hour", href: "/work/blue-hour" },
      { image: "/work/citrus.webp", alt: "Citrus Club bold packaging direction", label: "Citrus Club", href: "/work/citrus-club" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: [
      { title: "Positioning & Brand Narrative", description: "Define who you are for, what you stand against and the clear promise every channel echoes." },
      { title: "Visual Identity & Typography", description: "Craft marks, wordmarks, colour systems and editorial type pairings with distinctive character." },
      { title: "Packaging & Tactile Collateral", description: "Translate the system onto boxes, bags, menus, signage and physical brand touchpoints." },
      { title: "Photography & Motion Direction", description: "Establish lighting, framing, prop palettes and safe-zone rules so every shoot looks cohesive." },
      { title: "Campaign Design Templates", description: "Deliver practical social, deck and ad layouts your internal team can adapt rapidly." },
      { title: "Usable Brand Guidelines", description: "Document clear do’s, don’ts and ready-to-use files rather than a 90-page PDF nobody opens." },
    ],
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { arrow: true, title: "Stronger Brand Distinction", excerpt: "Cohesive typography, colour and art direction make work recognizable without reading the logo." },
      { stat: "4", title: "Ready Crop Systems", excerpt: "Visual layouts designed from day one for 16:9 web, 4:5 feed, 9:16 stories and print." },
      { stat: "1", title: "Shared Creative System", excerpt: "Replaces ad-hoc freelancer files with one unified visual language across every touchpoint." },
      { arrow: true, title: "Faster Campaign Production", excerpt: "Clear briefs and reusable templates cut design turnaround time on every new launch." },
    ],
    challengesSubtitle: "If you’re facing any of these challenges, we can customize our Branding & Creative service to help.",
    challenges: [
      { title: "Sea of Sameness", description: "Your packaging and feeds blend into competitors using the exact same stock aesthetics." },
      { title: "Outgrown Early Identity", description: "Your product quality has matured far beyond the quick logo you launched with." },
      { title: "Inconsistent Touchpoints", description: "Your website, Instagram and physical store look like three unrelated companies." },
      { title: "Unclear Briefing", description: "Every new photographer or designer interprets the brand differently from scratch." },
      { title: "Discount Pressure", description: "Without strong perceived value, buyers treat your offer as a commodity." },
      { title: "Slow Design Handoffs", description: "Teams lack practical templates and rules for everyday social and sales assets." },
    ],
  },
  "content-strategy": {
    achieving: ["Editorial Focus", "Seasonal Alignment", "Pillar-to-Cluster Reuse", "Sustainable Cadence"],
    statement:
      "Most teams don’t suffer from a shortage of ideas—they suffer from trying to say everything at once. Our Content Strategy service anchors 90 days of search, social and direct follow-up around your highest-margin commercial priorities.",
    slides: [
      { image: "/blog/quarterly-content-roadmap.jpg", alt: "Linen notebooks and grid planning cards in morning sunlight", label: "Quarterly Roadmap", href: "/blog/quarterly-content-roadmap-nepal" },
      { image: "/blog/digital-marketing-audit.jpg", alt: "Stopwatch and audit cards on travertine stone", label: "60-Min Audit", href: "/blog/digital-marketing-audit-checklist" },
      { image: "/work/form.webp", alt: "Form & Field editorial content case", label: "Form & Field", href: "/work/form-and-field" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: [
      { title: "Audience & Buyer-Question Audit", description: "Inventory real sales objections, search demand and existing content gaps across your funnel." },
      { title: "90-Day Commercial Anchors", description: "Tie editorial themes directly to launches, Dashain/Tihar peaks or off-peak B2B goals." },
      { title: "Pillar-to-Cluster Mapping", description: "Turn one deep guide into vertical clips, carousels, email summaries and sales talking points." },
      { title: "Production Briefs & Assignments", description: "Hand writers, designers and videographers sharp briefs with clear angles and references." },
      { title: "Distribution & Repurposing Plan", description: "Ensure every flagship piece gets distributed across search, social, WhatsApp and newsletters." },
      { title: "Mid-Quarter Review Cadence", description: "Evaluate what actually generated qualified conversations and prune low-return formats." },
    ],
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { stat: "90d", title: "Commercial Roadmap", excerpt: "Replaces reactive weekly brainstorming with two or three focused quarterly priorities." },
      { stat: "60 min", title: "Audit-to-Action Clarity", excerpt: "Pinpoints the top three friction fixes across discovery, proof and enquiry paths." },
      { arrow: true, title: "Higher Output Per Asset", excerpt: "Every core research piece fuels articles, reels and direct follow-up without extra shoots." },
      { stat: "100%", title: "Capacity-Matched Scope", excerpt: "Publishing schedules are scoped to what your team can realistically approve and ship." },
    ],
    challengesSubtitle: "If you’re facing any of these challenges, we can customize our Content Strategy service to help.",
    challenges: [
      { title: "Random Acts of Content", description: "Publishing disconnected tips with no link back to your core services or offers." },
      { title: "Team Burnout", description: "Over-ambitious daily posting plans collapse by week three under client workload." },
      { title: "Siloed Channels", description: "Your blog team, social manager and sales reps all tell slightly different stories." },
      { title: "Unanswered Buyer Questions", description: "Prospects repeatedly ask the same scope and pricing questions before booking." },
      { title: "Wasted Research", description: "Great insights sit inside slide decks instead of becoming public proof." },
      { title: "No Performance Filter", description: "Everything keeps getting produced regardless of whether it moves enquiries." },
    ],
  },
  "email-whatsapp-marketing": {
    achieving: ["Faster Follow-Up", "Higher Repeat Orders", "Permission-First Trust", "Owned Audience"],
    statement:
      "Winning an enquiry or first order is expensive; letting warm leads go cold is even costlier. Our Email & WhatsApp Marketing service builds respectful, permission-based follow-up journeys that turn interested visitors into booked clients and repeat buyers.",
    slides: [
      { image: "/work/ember-roast.webp", alt: "Ember Roast repeat coffee subscription retention showcase", label: "Ember Roast", href: "/work/ember-roast" },
      { image: "/blog/quarterly-content-roadmap.jpg", alt: "Content cadence and direct follow-up planning", label: "Content Roadmap", href: "/blog/quarterly-content-roadmap-nepal" },
      { image: "/blog/landing-page-checklist.jpg", alt: "Enquiry follow-up workflow setup", label: "Enquiry Flow", href: "/blog/landing-page-enquiry-checklist" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: [
      { title: "Opt-In & List Hygiene Design", description: "Build clear consent capture across web forms, checkouts and studio enquiries." },
      { title: "WhatsApp Greeting & Qualification", description: "Structure concise opening replies that route buyers to the right scope without robotic spam." },
      { title: "Welcome & Post-Enquiry Flows", description: "Send helpful next steps, case examples and scheduling links right after someone reaches out." },
      { title: "Seasonal & Launch Campaigns", description: "Time product drops, restock alerts and festive offers for opted-in subscribers." },
      { title: "Plain-Text & Editorial Templates", description: "Design lightweight, mobile-readable emails that load fast and feel personal." },
      { title: "Reply & Opt-Out Monitoring", description: "Track replies, clicks and unsubscribes so every send protects long-term audience trust." },
    ],
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { arrow: true, title: "Owned Channel Resilience", excerpt: "Builds direct reach with past buyers and warm leads independent of ad algorithms." },
      { stat: "< 5m", title: "Structured First Response", excerpt: "Clear WhatsApp and email auto-context keeps warm enquiries engaged while details are fresh." },
      { stat: "100%", title: "Opt-In Compliant Flows", excerpt: "Zero cold-blasting—every sequence respects explicit consent and easy opt-out." },
      { arrow: true, title: "Stronger Repeat Consideration", excerpt: "Timely product stories and useful updates bring past customers back naturally." },
    ],
    challengesSubtitle: "If you’re facing any of these challenges, we can customize our Email & WhatsApp Marketing service to help.",
    challenges: [
      { title: "Cold Lead Drop-Off", description: "Enquiries wait hours for a reply or receive a vague one-liner that stalls the conversation." },
      { title: "One-And-Done Buyers", description: "Customers purchase once and never hear from you again until a generic festival blast." },
      { title: "Spammy Broadcasts", description: "Frequent unformatted WhatsApp forwards push subscribers to mute or block your number." },
      { title: "Over-Designed Emails", description: "Image-heavy newsletters land in promotions tabs or break on mobile dark mode." },
      { title: "Unsegmented Lists", description: "Sending B2B service updates and retail promos to the exact same unorganized list." },
      { title: "No Reply Tracking", description: "Teams don’t know which messages actually sparked bookings or reorders." },
    ],
  },
  "analytics-conversion-optimization": {
    achieving: ["Verified Attribution", "Cleaner Lead Quality", "Higher Form Completion", "Prioritized Testing"],
    statement:
      "Dashboards full of page views rarely tell you what to fix next Monday. Our Analytics & Conversion Optimization service reconciles GA4, Meta and real inbox or store records—then turns drop-off evidence into prioritized landing-page experiments.",
    slides: [
      { image: "/blog/marketing-dashboard-metrics.jpg", alt: "Stepped geometric blocks representing verified outcome metrics", label: "Dashboard Guide", href: "/blog/small-business-marketing-dashboard" },
      { image: "/blog/landing-page-checklist.jpg", alt: "Landing page conversion review workspace", label: "Landing-Page Checklist", href: "/blog/landing-page-enquiry-checklist" },
      { image: "/blog/digital-marketing-audit.jpg", alt: "Audit stopwatch and checklist cards", label: "60-Min Audit", href: "/blog/digital-marketing-audit-checklist" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: [
      { title: "Measurement Plan & Event Spec", description: "Define exact business outcomes—qualified forms, bookings, WhatsApp starts and checkouts." },
      { title: "GA4, Pixel & Tag Implementation", description: "Clean up duplicate tags, consent-respecting tracking and server/browser event parity." },
      { title: "CRM & Inbox Reconciliation", description: "Compare ad-platform claims against actual qualified leads and confirmed sales records." },
      { title: "Funnel & Drop-Off Diagnostics", description: "Audit mobile scroll depth, form field friction and post-click message mismatches." },
      { title: "Prioritized CRO Experiments", description: "Ship focused headline, proof and CTA layout tests with clear before/after evaluation." },
      { title: "Decision-Ready Monthly Reporting", description: "Replace bloated spreadsheets with a one-page view of outcomes and next actions." },
    ],
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { stat: "1", title: "Source of Verified Truth", excerpt: "Reconciles browser events with real inbox, booking and sales logs before making budget calls." },
      { arrow: true, title: "Less Wasted Ad Spend", excerpt: "Fixing post-click friction lifts conversion rates on traffic you are already paying for." },
      { stat: "0", title: "Vanity Metric Clutter", excerpt: "Separates primary sales and qualified leads from surface impression noise." },
      { stat: "14d", title: "Test & Verify Cadence", excerpt: "Each landing-page or form change ships with an owner, baseline and review date." },
    ],
    challengesSubtitle: "If you’re facing any of these challenges, we can customize our Analytics & Conversion Optimization service to help.",
    challenges: [
      { title: "Conflicting Numbers", description: "Meta claims 40 conversions while your inbox only received 11 real enquiries." },
      { title: "Untracked WhatsApp Clicks", description: "Half your buyers message directly on WhatsApp with zero visibility into which campaign worked." },
      { title: "High Bounce Rates", description: "Paid visitors land on slow pages and leave before ever scrolling to your offer." },
      { title: "Bloated Reports", description: "Monthly PDFs show dozens of charts without answering what to change next." },
      { title: "Form Abandonment", description: "Long or poorly labelled mobile forms deter qualified buyers mid-enquiry." },
      { title: "Guesswork Redesigns", description: "Teams overhaul entire pages based on opinions rather than drop-off evidence." },
    ],
  },
};

export function getServiceProgramProfile(service: StudioService): ServiceProgramProfile {
  const known = programProfiles[service.slug as keyof typeof programProfiles];
  if (known) return known;
  return {
    achieving: service.details.slice(0, 4),
    statement: service.intro,
    slides: [
      { image: "/work/studio-concepts-poster.webp", alt: service.name, label: service.name, href: "/work" },
      { image: "/work/ember-roast.webp", alt: "Fullframe concept work", label: "Explore Work", href: "/work" },
    ],
    featuresSubtitle: "Discover what’s included in this customizable engagement.",
    features: service.details.map((item) => ({ title: item, description: service.outcome })),
    impactTitle: "Impact This Service Has Delivered",
    impact: [
      { arrow: true, title: "Tailored Scope", excerpt: service.outcome },
      { stat: "100%", title: "Clear Measurement", excerpt: service.measure },
    ],
    challengesSubtitle: `If you’re facing any of these challenges, we can customize our ${service.name} service to help.`,
    challenges: [{ title: "Who it’s for", description: service.audience }],
  };
}
