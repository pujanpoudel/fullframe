export type Currency = "NPR" | "USD";
export type Billing = "monthly" | "project";
type Prices = Record<Currency, number> | null;
export type Scope = { prices: Prices; audience: string; includes: string[] };
export type Tier = { id: string; name: string; featured?: boolean } & Record<Billing, Scope>;

export const packages: Tier[] = [
  {
    id: "launch", name: "Launch",
    monthly: {
      prices: { NPR: 30000, USD: 230 }, audience: "For small teams building a consistent presence.",
      includes: ["4 reels a month (15–45s, edited and captioned)", "10 edited photos", "4 designed posts and 8 stories", "1 half-day shoot (4 hours)", "Instagram and Facebook upkeep", "2 revision rounds per piece", "1-page monthly recap"],
    },
    project: {
      prices: { NPR: 15000, USD: 115 }, audience: "For new businesses preparing to go live.",
      includes: ["Short brief and shot list", "2-hour shoot, 1 location", "2 reels", "10 edited photos", "2 revision rounds", "Delivery in 7 working days"],
    },
  },
  {
    id: "growth", name: "Growth", featured: true,
    monthly: {
      prices: { NPR: 50000, USD: 385 }, audience: "For brands ready to attract and convert more customers.",
      includes: ["Content strategy and calendar", "8 reels a month (15–45s, edited and captioned)", "20 edited photos", "8 designed posts and 16 stories", "1 full-day shoot (8 hours)", "3 channels managed", "Meta campaign management (ad spend billed separately)", "2 revision rounds per piece", "Monthly report and review call"],
    },
    project: {
      prices: { NPR: 25000, USD: 190 }, audience: "For teams launching a campaign or product.",
      includes: ["Campaign concept and shot list", "Half-day shoot, up to 2 locations", "4 reels", "20 edited photos", "4 Meta ad creatives in 3 ratios", "2 revision rounds", "Delivery in 10 working days"],
    },
  },
  {
    id: "full-frame", name: "Full Frame",
    monthly: {
      prices: null, audience: "For teams looking for an ongoing partner across channels.",
      includes: ["Quarterly strategy", "Full-service video production", "Multi-channel social management", "Meta campaign management", "Website development and iteration", "SEO and content", "Integrated analytics"],
    },
    project: {
      prices: null, audience: "For teams planning a coordinated brand or digital launch.",
      includes: ["Brand and channel strategy", "Visual identity system", "Campaign photo and video", "Website design and development", "Search and analytics setup", "Launch rollout plan"],
    },
  },
];

export type WeddingOption = { id: string; name: string; price: number; detail: string };
export type WeddingCoverage = { id: string; name: string; share: number; includes: string };

/** Indicative wedding pricing in NPR. USD is converted with `usdRate`. */
export const weddings = {
  usdRate: 130,
  events: [
    { id: "haldi", name: "Haldi", price: 20000, detail: "Up to 4 hours" },
    { id: "mehendi", name: "Mehendi", price: 20000, detail: "Up to 4 hours" },
    { id: "wedding", name: "Wedding day", price: 50000, detail: "Getting ready to vidaai" },
    { id: "reception", name: "Reception", price: 35000, detail: "Up to 5 hours" },
    { id: "pre-wedding", name: "Pre-wedding shoot", price: 30000, detail: "Half day, 1–2 locations" },
  ] satisfies WeddingOption[],
  coverage: [
    { id: "both", name: "Photo + video", share: 1, includes: "Edited photo gallery, highlight film (3–5 min) and a full-length edit" },
    { id: "photo", name: "Photo only", share: 0.6, includes: "Edited photo gallery for every event" },
    { id: "video", name: "Video only", share: 0.6, includes: "Highlight film (3–5 min) and a full-length edit" },
  ] satisfies WeddingCoverage[],
  extras: [
    { id: "decoration", name: "Decoration and venue details", price: 8000, detail: "Décor, mandap and stage before guests arrive" },
    { id: "drone", name: "Drone coverage", price: 10000, detail: "Where the venue allows it" },
    { id: "teaser", name: "Teaser reel in 72 hours", price: 10000, detail: "60s vertical cut to share early" },
    { id: "album", name: "Printed album", price: 15000, detail: "30 pages, hard cover" },
  ] satisfies WeddingOption[],
  defaults: ["wedding", "reception"],
};
