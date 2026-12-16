/** Defaults apply to new tables. Missing legacy counts retain the catalog maximum. */
export const tableLimits = {
  'round-set': { default: 8, maximum: 10 },
  'long-set': { default: 6, maximum: 8 },
} as const;
export function tableLimit(id: string) {
  return tableLimits[id as keyof typeof tableLimits];
}
