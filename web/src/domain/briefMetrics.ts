import type { EventBrief } from './brief.js';
import { catalogTopics } from './catalogTopics.js';
import { placementSeats } from './catalog.js';
import { packageTemplate } from './packages.js';
export function briefMetrics(brief: EventBrief) {
  const request =
    brief.designRequest === packageTemplate(brief.package).request ? '' : brief.designRequest;
  return {
    customer: brief.contact.name,
    branch: brief.branch || 'Unassigned',
    venue: brief.externalVenue || brief.venue,
    package: brief.package,
    budget: brief.budget,
    theme: brief.theme,
    seats: brief.layout.items.reduce((n, p) => n + placementSeats(p), 0),
    items: [...new Set(brief.layout.items.map((p) => p.itemId))],
    topics: catalogTopics(
      [request, brief.inspiration.notes, brief.inspiration.tags, brief.venueUse, brief.notes].join(
        ' ',
      ),
    ),
    references: brief.inspiration.photos.length,
  };
}
export type Submission = {
  id: string;
  reference: string;
  status: string;
  name: string;
  occasion: string;
  date: string;
  guestCount: number;
  metrics?: ReturnType<typeof briefMetrics>;
};
export function summarizeBriefs(records: Submission[]) {
  const rows = [...new Map(records.map((r) => [r.id, r])).values()];
  const covered = rows.filter((r) => r.metrics);
  const budgets = covered.map((r) => r.metrics!.budget).sort((a, b) => a - b);
  const n = budgets.length;
  const median = n ? (budgets[Math.floor(n / 2)] + budgets[Math.floor((n - 1) / 2)]) / 2 : null;
  const counts = (read: (r: Submission) => string[]) => {
    const totals = new Map<string, number>();
    for (const row of rows)
      for (const value of new Set(read(row))) totals.set(value, (totals.get(value) || 0) + 1);
    return [...totals].sort(([a, m], [b, n]) => n - m || a.localeCompare(b));
  };
  return {
    rows,
    covered: covered.length,
    median,
    guests: rows.reduce((sum, r) => sum + r.guestCount, 0),
    short: covered.filter((r) => r.metrics!.items.length && r.metrics!.seats < r.guestCount).length,
    missing: covered.filter((r) => !r.metrics!.items.length).length,
    references: covered.filter((r) => r.metrics!.references > 0).length,
    status: counts((r) => [r.status]),
    months: counts((r) => [r.date.slice(0, 7)]).sort(([a], [b]) => a.localeCompare(b)),
    packages: counts((r) => (r.metrics ? [r.metrics.package] : [])),
    types: counts((r) => [r.occasion]),
    items: counts((r) => r.metrics?.items ?? []),
    topics: counts((r) => r.metrics?.topics ?? []),
  };
}
