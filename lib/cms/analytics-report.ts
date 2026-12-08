import { JWT } from "google-auth-library";
import { successfulEnquiryEvent } from "@/lib/analytics";

const metrics = ["activeUsers", "sessions", "screenPageViews"] as const;
const scope = "https://www.googleapis.com/auth/analytics.readonly";
const cacheDuration = 5 * 60 * 1000;

export type AnalyticsRange = 7 | 28 | 90;
export type AnalyticsReport = {
  activeUsers: number;
  sessions: number;
  views: number;
  enquiries: number;
  daily: { date: string; views: number }[];
  pages: { path: string; views: number }[];
  sources: RankedRow[];
  landingPages: RankedRow[];
  enquirySources: RankedRow[];
  enquiryLandingPages: RankedRow[];
  updatedAt: string;
};

type RankedRow = { label: string; count: number };
type Row = {
  dimensionValues?: { value: string }[];
  metricValues?: { value: string }[];
};
type GoogleReport = { rows?: Row[]; metadata?: { timeZone?: string } };

export function analyticsConfiguration() {
  const property = process.env.GA4_PROPERTY_ID?.trim();
  const email = process.env.GA4_CLIENT_EMAIL?.trim();
  const key = process.env.GA4_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  return property && /^\d+$/.test(property) && email && key ? { property, email, key } : null;
}

const cache = new Map<AnalyticsRange, { expires: number; result: Promise<AnalyticsReport> }>();

export function readAnalyticsReport(range: AnalyticsRange, config: NonNullable<ReturnType<typeof analyticsConfiguration>>) {
  const cached = cache.get(range);
  if (cached && cached.expires > Date.now()) return cached.result;

  const result = fetchReport(range, config);
  cache.set(range, { expires: Date.now() + cacheDuration, result });
  void result.catch(() => {
    if (cache.get(range)?.result === result) cache.delete(range);
  });
  return result;
}

async function fetchReport(range: AnalyticsRange, { property, email, key }: NonNullable<ReturnType<typeof analyticsConfiguration>>): Promise<AnalyticsReport> {
  const dateRanges = [{ startDate: `${range}daysAgo`, endDate: "yesterday" }];
  const views = [{ name: "screenPageViews" }];
  const auth = new JWT({ email, key, scopes: [scope] });
  const rank = (dimension: string, metric: string) => ({
    dateRanges, dimensions: [{ name: dimension }], metrics: [{ name: metric }], limit: "5",
    orderBys: [{ metric: { metricName: metric }, desc: true }, { dimension: { dimensionName: dimension } }],
  });
  const dimensionFilter = {
    filter: { fieldName: "eventName", stringFilter: { matchType: "EXACT", value: successfulEnquiryEvent, caseSensitive: true } },
  };
  async function batch(requests: object[]) {
    const { data } = await auth.request<{ reports?: GoogleReport[] }>({
      url: `https://analyticsdata.googleapis.com/v1beta/properties/${property}:batchRunReports`,
      method: "POST",
      timeout: 12_000,
      data: { requests },
    });
    if (data.reports?.length !== requests.length) throw new Error("Incomplete Google Analytics response.");
    return data.reports;
  }
  const [[total, daily, top, sources, landingPages], [enquiries, enquirySources, enquiryLandingPages]] = await Promise.all([
    batch([
      { dateRanges, metrics: metrics.map(name => ({ name })) },
      { dateRanges, metrics: views, dimensions: [{ name: "date" }],
        orderBys: [{ dimension: { dimensionName: "date" } }] },
      rank("pagePath", "screenPageViews"),
      rank("sessionSourceMedium", "sessions"),
      rank("landingPage", "sessions"),
    ]),
    batch([
      { dateRanges, metrics: [{ name: "eventCount" }], dimensionFilter },
      { ...rank("sessionSourceMedium", "eventCount"), dimensionFilter },
      { ...rank("landingPage", "eventCount"), dimensionFilter },
    ]),
  ]);
  const count = (row: Row | undefined, index = 0) => Number(row?.metricValues?.[index]?.value ?? 0) || 0;
  const ranked = (report: GoogleReport): RankedRow[] => (report.rows ?? []).map(row => ({
    label: row.dimensionValues?.[0]?.value || "(not set)",
    count: count(row),
  }));
  const dailyViews = new Map(daily.rows?.map(row => [row.dimensionValues?.[0]?.value, count(row)]));
  const now = new Date();
  const today = new Intl.DateTimeFormat("en-CA", {
    year: "numeric", month: "2-digit", day: "2-digit", timeZone: daily.metadata?.timeZone ?? "UTC",
  }).format(now);
  const todayUTC = new Date(`${today}T00:00:00Z`).getTime();
  return {
    activeUsers: count(total.rows?.[0]),
    sessions: count(total.rows?.[0], 1),
    views: count(total.rows?.[0], 2),
    enquiries: count(enquiries.rows?.[0]),
    daily: Array.from({ length: range }, (_, index) => {
      const date = new Date(todayUTC - (range - index) * 86_400_000).toISOString().slice(0, 10).replaceAll("-", "");
      return { date, views: dailyViews.get(date) ?? 0 };
    }),
    pages: ranked(top).map(({ label, count }) => ({ path: label, views: count })),
    sources: ranked(sources),
    landingPages: ranked(landingPages),
    enquirySources: ranked(enquirySources),
    enquiryLandingPages: ranked(enquiryLandingPages),
    updatedAt: now.toISOString(),
  };
}
