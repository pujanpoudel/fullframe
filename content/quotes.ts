import { weddings as weddingPrices } from "./packages";

/** Start a project page pricing, in NPR. Change prices here. */

/** A line the visitor can adjust. */
export type QuoteOption =
  /** `perReel` caps the count at the plan's reels plus any additional reels. */
  | { kind: "count"; id: string; name: string; detail?: string; price: number; unit: string; max: number; from?: boolean; perReel?: boolean }
  /** `atCost` adds a line without a price: it is billed at what it costs us. */
  /** `scaled` prices follow the factor of the picked choice, such as wedding coverage. */
  | { kind: "toggle"; id: string; name: string; detail?: string; price: number; from?: boolean; atCost?: boolean; includedIn?: string[]; scaled?: boolean; on?: boolean; required?: boolean }
  /** A fee charged as a share of a monthly spend the visitor enters. */
  | { kind: "spend"; id: string; name: string; detail?: string; rate: number; suggested: number };

/** A single-choice line, such as shoot length or commitment. */
export type QuoteChoice = {
  id: string; name: string;
  /** Shows a two-option choice as one switch row: off is the first option, on the second. */
  toggle?: { label: string; detail?: string };
  options: { id: string; name: string; detail?: string; price?: number; discount?: number; factor?: number; note?: string }[];
};

export type QuoteBase = { id: string; name: string; price: number; tagline: string; includes: string[]; featured?: boolean; reels?: number };

export type QuoteBuilder = {
  id: string; name: string; tagline: string; cadence: "month" | "project" | "event";
  /** What the visitor tells us next to their name, such as business name or date. */
  about?: string;
  /** Bases the visitor picks between; a builder with one base shows no picker. */
  bases: QuoteBase[];
  choices: QuoteChoice[];
  options: QuoteOption[];
  excludes?: string[];
  note: string;
  /** Option groups shown under their own label, keyed by option id prefix. */
  groups?: { prefix: string; name: string }[];
};

export const retainer: QuoteBuilder = {
  id: "retainer", name: "Monthly retainer", cadence: "month",
  tagline: "Content made, edited and posted for you every month.",
  bases: [
    {
      id: "essential", name: "Essential", price: 35000, reels: 4,
      tagline: "A steady, consistent presence.",
      includes: [
        "4 reels a month",
        "Up to 7 edited images",
        "5 revisions in total",
        "2 full or 3 half shoot days",
        "Posting to Facebook, Instagram and TikTok",
      ],
    },
    {
      id: "growth", name: "Growth", price: 70000, featured: true, reels: 8,
      tagline: "Double the output, planned ahead.",
      includes: [
        "8 reels a month",
        "Up to 15 edited images",
        "10 revisions in total",
        "3 full or 5 half shoot days",
        "Posting to Facebook, Instagram and TikTok",
        "Monthly content calendar",
      ],
    },
  ],
  choices: [
    {
      id: "term", name: "Commitment",
      toggle: { label: "Commit to 6 months for 5% off", detail: "Half a month’s fee in advance to start" },
      options: [
        { id: "1", name: "Month to month", note: "Billed monthly in advance." },
        { id: "6", name: "6 months", detail: "5% off", discount: 0.05, note: "6-month commitment: half a month’s fee in advance to start." },
      ],
    },
  ],
  options: [
    { kind: "count", id: "reels", name: "Additional reels", price: 8000, unit: "reel", max: 12 },
    { kind: "count", id: "drone", name: "Drone shots", detail: "Aerial footage added to a reel", price: 10000, unit: "reel", max: 20, perReel: true },
    { kind: "spend", id: "ads", name: "Meta ads", detail: "We run your ads for 15% on top of your monthly ad spend", rate: 0.15, suggested: 50000 },
    { kind: "toggle", id: "models", name: "Models", detail: "Casting on request, fees billed at cost", price: 0, atCost: true },
  ],
  excludes: ["Ad spend", "Paid locations and props"],
  note: "Unused shoot days don’t roll over.",
};

export const production: QuoteBuilder = {
  id: "production", name: "Brand shoot", cadence: "project",
  tagline: "A one-time campaign, product or brand shoot.",
  bases: [{
    id: "production", name: "Brand shoot", price: 50000,
    tagline: "Concept to final cut.",
    includes: [
      "Creative brief and shot list",
      "1 full shoot day at 1 location",
      "Videographer and photographer",
      "2 reels or 1 brand film (up to 60s)",
      "15 edited images",
      "2 revision rounds",
      "Delivery in 10 working days",
    ],
  }],
  choices: [
    {
      id: "deliverable", name: "Main film",
      options: [
        { id: "reels", name: "2 reels" },
        { id: "film", name: "Brand film up to 60s" },
        { id: "long", name: "Brand film up to 3 min", price: 20000 },
      ],
    },
  ],
  options: [
    { kind: "count", id: "days", name: "Extra shoot days", detail: "Full days, same crew", price: 25000, unit: "day", max: 5 },
    { kind: "count", id: "locations", name: "Extra locations", detail: "Same day, travel within the valley", price: 5000, unit: "location", max: 4 },
    { kind: "count", id: "reels", name: "Additional reels", price: 8000, unit: "reel", max: 10 },
    { kind: "count", id: "images", name: "Additional images", detail: "Packs of 10 edited images", price: 6000, unit: "pack", max: 5 },
    { kind: "count", id: "revisions", name: "Extra revision rounds", price: 3000, unit: "round", max: 5 },
    { kind: "toggle", id: "drone", name: "Drone", detail: "Where permitted", price: 10000 },
    { kind: "toggle", id: "models", name: "Models", detail: "Casting on request, fees billed at cost", price: 0, atCost: true },
  ],
  excludes: ["Models and talent fees", "Paid locations and permits", "Props and wardrobe"],
  note: "50% advance to book the shoot date. Travel outside Kathmandu Valley billed at cost.",
};

export const events: QuoteBuilder = {
  id: "events", name: "Events", cadence: "event",
  tagline: "Launches, conferences, parties and private events.",
  bases: [{
    id: "event", name: "Event coverage", price: 25000,
    tagline: "One camera, start to finish.",
    includes: [
      "1 cameraman / videographer",
      "Up to 4 hours of coverage",
      "Highlight reel (60–90s)",
      "Raw footage handover",
      "Delivery in 7 working days",
    ],
  }],
  choices: [],
  options: [
    { kind: "toggle", id: "drone", name: "Drone", detail: "Aerial coverage where permitted", price: 10000 },
    { kind: "toggle", id: "management", name: "Event management", detail: "Planning, vendors and run of show", price: 40000, from: true },
  ],
  note: "Event management is a starting price; we confirm it after a site visit.",
};

/** Weddings: a price per event, scaled by coverage. There is no base fee. */
export const weddingQuote: QuoteBuilder = {
  id: "weddings", name: "Wedding", cadence: "project", about: "Wedding date and venue",
  tagline: "Choose the events you want covered.",
  bases: [{ id: "wedding", name: "Wedding", price: 0, tagline: "", includes: [] }],
  choices: [{
    id: "coverage", name: "Coverage",
    options: weddingPrices.coverage.map(item => ({ id: item.id, name: item.name, factor: item.share, note: item.includes })),
  }],
  options: [
    ...weddingPrices.events.map(item => ({
      kind: "toggle" as const, id: `event-${item.id}`, name: item.name, detail: item.detail, price: item.price, scaled: true,
      on: weddingPrices.defaults.includes(item.id),
      // Every wedding booking includes the wedding day itself; the other events are optional.
      required: item.id === "wedding",
    })),
    ...weddingPrices.extras.map(item => ({ kind: "toggle" as const, id: `extra-${item.id}`, name: item.name, detail: item.detail, price: item.price })),
  ],
  groups: [{ prefix: "event-", name: "Events" }, { prefix: "extra-", name: "Extras" }],
  note: "1 revision round on films. Delivery in 4–6 weeks. 30% advance to hold the date; travel outside Kathmandu Valley at cost.",
};

