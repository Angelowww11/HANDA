const themes: Record<string, RegExp> = {
  'round-set': /\b(round tables?|round dining|bilog na mesa)\b/i,
  'long-set': /\b(banquet tables?|long tables?|mahabang mesa)\b/i,
  chair: /\b(chairs?|upuan|chiavari)\b/i,
  arch: /\b(arches?|arch|floral|flowers?|bulaklak)\b/i,
  cake: /\b(cake|desserts?)\b/i,
  buffet: /\b(buffet|service table)\b/i,
  stage: /\b(stage|entablado)\b/i,
  lectern: /\b(podium|lectern|speeches)\b/i,
  drape: /\b(curtains?|drapes?|kurtina)\b/i,
  screen: /\b(screen|fabric backdrop)\b/i,
};
export function catalogTopics(text: string) {
  return Object.keys(themes).filter((id) => themes[id].test(text));
}
