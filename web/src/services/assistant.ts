import { catalog, materialGuides, itemById } from '../domain/catalog';
import type { EventRecord, Guidance } from '../domain/types';

const aliases: Record<string, string[]> = {
  drapes: ['curtain'],
  curtains: ['curtain'],
  stages: ['stage'],
  chairs: ['chair'],
  tables: ['table'],
  linens: ['linen'],
  tablecloths: ['linen'],
  florals: ['floral'],
  flowers: ['floral'],
  pink: ['blush'],
  green: ['sage'],
  entablado: ['stage'],
  upuan: ['chair'],
  mesa: ['table'],
  tela: ['fabric'],
  kurtina: ['curtain'],
  bulaklak: ['floral'],
};
const stop = new Set([
  'a',
  'an',
  'i',
  'for',
  'we',
  'want',
  'need',
  'my',
  'of',
  'to',
  'with',
  'the',
  'our',
  'please',
  'and',
  'some',
  'have',
  'show',
  'me',
  'event',
  'what',
  'do',
  'can',
  'you',
  'should',
  'would',
  'like',
  'is',
  'are',
  'options',
  'about',
  'how',
  'many',
]);
function terms(s: string) {
  return [
    ...new Set(
      (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [])
        .filter((t) => !stop.has(t))
        .flatMap((t) => [t, ...(aliases[t] ?? [])]),
    ),
  ];
}
function score(query: string[], fields: string[]) {
  const words = new Set(terms(fields.join(' ')));
  return query.filter((q) => words.has(q)).length;
}
export function retrieveRequest(prompt: string, guidance: Guidance[] = []) {
  const query = terms(prompt);
  const guides = materialGuides.filter((g) => score(query, g.tags) > 0);
  const approved = guidance.filter(
    (g) =>
      Boolean(g.publishedAt) &&
      (!g.state || g.state === 'Published') &&
      score(query, [g.title, ...g.items.map((id) => itemById(id).name)]) > 0,
  );
  const items = catalog
    .map((i) => ({
      item: i,
      score: 3 * score(query, [i.name]) + 2 * score(query, i.tags) + score(query, [i.description]),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map((r) => r.item);
  return { items, guides, approved };
}
export function explainRequest(prompt: string, event: EventRecord, guidance: Guidance[] = []) {
  const result = retrieveRequest(prompt, guidance);
  const first = result.items[0];
  return {
    ...result,
    text: first
      ? 'The closest catalog match is ' +
        first.name.toLowerCase() +
        '. ' +
        first.description +
        (first.seats > 1
          ? ' One set seats ' +
            first.seats +
            ' people. Your brief lists ' +
            event.guests +
            ' guests.'
          : '')
      : 'No approved catalog item matches this request. Add the details to your brief for owner review.',
  };
}
