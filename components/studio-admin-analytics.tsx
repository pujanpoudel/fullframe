"use client";

import { useEffect, useState } from "react";
import type { AnalyticsRange, AnalyticsReport } from "@/lib/cms/analytics-report";

const number = new Intl.NumberFormat();
const formatDate = (date: string) => `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}`;
type Result =
  | { configured: false }
  | { configured: true; report: AnalyticsReport }
  | { error: string };

function RankedTable({ title, label, metric, rows }: {
  title: string;
  label: string;
  metric: string;
  rows: AnalyticsReport["sources"];
}) {
  if (!rows.length) return null;
  return <table className="admin-analytics-pages">
    <caption>{title}</caption>
    <thead><tr><th scope="col">{label}</th><th scope="col">{metric}</th></tr></thead>
    <tbody>{rows.map(row => <tr key={row.label}>
      <th scope="row">{row.label}</th><td>{number.format(row.count)}</td>
    </tr>)}</tbody>
  </table>;
}

export function StudioAdminAnalytics() {
  const [days, setDays] = useState<AnalyticsRange>(28);
  const [result, setResult] = useState<Result | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/admin/analytics?days=${days}`, { signal: controller.signal })
      .then(async response => {
        const data: Result = await response.json();
        if (!controller.signal.aborted) setResult(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setResult({ error: "Could not load the report. Try again." });
      });
    return () => controller.abort();
  }, [days, retry]);

  const report = result && "report" in result ? result.report : null;
  const largestDay = Math.max(1, ...(report?.daily.map(day => day.views) ?? []));
  const empty = report && !report.activeUsers && !report.sessions && !report.views;

  return <section className="admin-analytics" aria-labelledby="admin-analytics-title">
    <div className="admin-analytics-heading">
      <h2 id="admin-analytics-title">Google Analytics</h2>
      {(!result || "error" in result || result.configured) && <label className="admin-field">
        <span>Reporting period</span>
        <select value={days} onChange={event => {
          setResult(null);
          setDays(Number(event.target.value) as AnalyticsRange);
        }}>
          <option value={7}>Last 7 days</option>
          <option value={28}>Last 28 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </label>}
    </div>

    {!result && <p role="status">Loading Google Analytics…</p>}
    {result && "configured" in result && !result.configured && <p>
      Connect a GA4 property to see traffic here. Set the property ID and service account credentials on the server.
    </p>}
    {result && "error" in result && <div className="admin-analytics-error">
      <p role="status">{result.error}</p>
      <button type="button" className="studio-pill" onClick={() => {
        setResult(null);
        setRetry(value => value + 1);
      }}>Retry</button>
    </div>}

    {report && <>
      <dl className="admin-analytics-metrics">
        <div><dt>Active users</dt><dd>{number.format(report.activeUsers)}</dd></div>
        <div><dt>Sessions</dt><dd>{number.format(report.sessions)}</dd></div>
        <div><dt>Page views</dt><dd>{number.format(report.views)}</dd></div>
        <div><dt>Tracked enquiries</dt><dd>{number.format(report.enquiries)}</dd></div>
      </dl>
      {empty && <p>No traffic was recorded for this period.</p>}
      {!empty && report.daily.length > 0 && <div className="admin-analytics-chart">
        <h3>Daily page views</h3>
        <ol aria-label="Daily page views">
          {report.daily.map(({ date, views }) => {
            const label = `${formatDate(date)} · ${number.format(views)} views`;
            return <li key={date} title={label}>
              <span className="sr-only">{label}</span>
              <span aria-hidden="true" style={{ height: `${views / largestDay * 100}%` }} />
            </li>;
          })}
        </ol>
        <div aria-hidden="true">
          <span>{formatDate(report.daily[0].date)}</span>
          <span>{formatDate(report.daily[report.daily.length - 1].date)}</span>
        </div>
      </div>}
      <RankedTable title="Top pages" label="Page" metric="Views"
        rows={report.pages.map(({ path, views }) => ({ label: path, count: views }))} />
      <div className="admin-analytics-breakdowns">
        <RankedTable title="Top traffic sources" label="Source / medium" metric="Sessions" rows={report.sources} />
        <RankedTable title="Top landing pages" label="Landing page" metric="Sessions" rows={report.landingPages} />
        <RankedTable title="Enquiries by traffic source" label="Source / medium" metric="Enquiries" rows={report.enquirySources} />
        <RankedTable title="Enquiries by landing page" label="Landing page" metric="Enquiries" rows={report.enquiryLandingPages} />
      </div>
      <p className="admin-analytics-note">
        Enquiries count previously tracked website form submissions. WhatsApp conversations and calls happen outside the site.
        Reports run through yesterday. Last fetched <time dateTime={report.updatedAt}>{new Date(report.updatedAt).toLocaleString()}</time>.
      </p>
    </>}
  </section>;
}
