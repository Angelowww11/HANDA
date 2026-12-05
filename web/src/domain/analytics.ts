import { completedEvents } from './seed';
export function summarizeEvents(rows: typeof completedEvents) {
  const sales = rows.reduce((s, r) => s + r.sales, 0);
  const known = rows.filter((r) => r.cost !== null);
  const knownSales = known.reduce((s, r) => s + r.sales, 0);
  const costs = known.reduce((s, r) => s + r.cost!, 0);
  const margin = knownSales ? (knownSales - costs) / knownSales : null;
  const months = Array.from(new Set(rows.map((r) => r.date.slice(0, 7))))
    .sort()
    .map((m) => ({
      month: new Date(m + '-01T12:00:00').toLocaleDateString('en', { month: 'short' }),
      sales: rows.filter((r) => r.date.startsWith(m)).reduce((s, r) => s + r.sales, 0),
      events: rows.filter((r) => r.date.startsWith(m)).length,
    }));
  const reasons = Array.from(new Set(rows.map((r) => r.reason)))
    .map((reason) => ({ reason, count: rows.filter((r) => r.reason === reason).length }))
    .sort((a, b) => b.count - a.count);
  const baskets = new Map<string, number>();
  rows.forEach((r) => {
    const ids = [...new Set(r.basket)].sort();
    ids.forEach((a, i) =>
      ids.slice(i + 1).forEach((b) => {
        const key = [a, b].join('|');
        baskets.set(key, (baskets.get(key) || 0) + 1);
      }),
    );
  });
  const pairs = Array.from(baskets, ([key, count]) => ({
    items: key.split('|'),
    count,
    support: rows.length ? count / rows.length : 0,
  })).sort((a, b) => b.count - a.count);
  return {
    sales,
    margin,
    costs,
    known: known.length,
    knownSales,
    count: rows.length,
    average: rows.length ? sales / rows.length : 0,
    months,
    reasons,
    pairs,
  };
}
