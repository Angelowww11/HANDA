export type Basket = { id: string; items: string[]; fixed?: boolean };
export type Rule = {
  from: string[];
  to: string[];
  sources: string[];
  count: number;
  base: number;
  population: number;
  support: number;
  confidence: number;
  lift: number;
};
export function apriori(input: Basket[], minSupport = 0.2, minConfidence = 0.6, minCount = 3) {
  const unique = new Map(input.map((row) => [row.id, row]));
  const eligible = [...unique.values()]
    .filter((r) => !r.fixed)
    .map((r) => ({ id: r.id, items: new Set(r.items) }));
  const population = eligible.length,
    threshold = Math.max(1, minCount, Math.ceil(minSupport * population));
  const key = (items: string[]) => JSON.stringify(items);
  const frequencies = new Map<string, string[]>(),
    rules: Rule[] = [];
  let candidates = [...new Set(eligible.flatMap((r) => [...r.items]))].sort().map((i) => [i]);
  while (candidates.length) {
    const frequent: string[][] = [];
    for (const items of candidates) {
      const sources = eligible.filter((r) => items.every((i) => r.items.has(i))).map((r) => r.id);
      if (sources.length < threshold) continue;
      frequencies.set(key(items), sources);
      frequent.push(items);
      if (items.length < 2) continue;
      // Every nonempty proper subset can serve as the left side of a rule.
      let subsets: string[][] = [[]];
      for (const item of items) subsets = [...subsets, ...subsets.map((s) => [...s, item])];
      for (const from of subsets.slice(1, -1)) {
        const to = items.filter((i) => !from.includes(i));
        const base = frequencies.get(key(from))!.length,
          target = frequencies.get(key(to))!.length;
        const confidence = sources.length / base;
        if (confidence >= minConfidence)
          rules.push({
            from,
            to,
            sources,
            count: sources.length,
            base,
            population,
            support: sources.length / population,
            confidence,
            lift: confidence / (target / population),
          });
      }
    }
    const next = new Map<string, string[]>();
    for (let i = 0; i < frequent.length; i++)
      for (let j = i + 1; j < frequent.length; j++) {
        const a = frequent[i],
          b = frequent[j];
        if (!a.slice(0, -1).every((v, n) => v === b[n])) continue;
        const joined = [...a, b[b.length - 1]];
        if (joined.every((_, n) => frequencies.has(key(joined.filter((_, k) => k !== n)))))
          next.set(key(joined), joined);
      }
    candidates = [...next.values()];
  }
  return {
    population,
    excluded: unique.size - population,
    threshold,
    rules: rules.sort(
      (a, b) => b.count - a.count || b.confidence - a.confidence || b.lift - a.lift,
    ),
  };
}
