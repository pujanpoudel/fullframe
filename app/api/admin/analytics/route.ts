import { analyticsConfiguration, readAnalyticsReport } from "@/lib/cms/analytics-report";
import { isAdmin } from "@/lib/cms/auth";

const headers = { "Cache-Control": "private, no-store" };

export async function GET(request: Request) {
  if (!await isAdmin()) return Response.json({ error: "Sign in required." }, { status: 401, headers });

  const days = new URL(request.url).searchParams.get("days") ?? "28";
  if (days !== "7" && days !== "28" && days !== "90") {
    return Response.json({ error: "Choose 7, 28, or 90 days." }, { status: 400, headers });
  }
  const config = analyticsConfiguration();
  if (!config) return Response.json({ configured: false }, { headers });

  try {
    const report = await readAnalyticsReport(days === "7" ? 7 : days === "90" ? 90 : 28, config);
    return Response.json({ configured: true, report }, { headers });
  } catch {
    return Response.json({ error: "Google Analytics could not load. Check the property ID, service account access, and Data API settings." },
      { status: 502, headers });
  }
}
