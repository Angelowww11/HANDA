export type PackageTemplate = {
  name: 'Custom' | 'Celebration' | 'Signature' | 'Venue styling';
  lead: string;
  summary: string;
  items: readonly string[];
  request: string;
};

// These are sample starting briefs. The owner must confirm stock, fit, and prices.
export const packageTemplates: readonly PackageTemplate[] = [
  {
    name: 'Custom',
    lead: 'Your own plan',
    summary: 'Choose every part of the setup with the design studio.',
    items: [],
    request: '',
  },
  {
    name: 'Celebration',
    lead: 'For the gathering',
    summary: 'A dining setup with a cake moment and a simple backdrop.',
    items: ['round-set', 'cake', 'screen'],
    request:
      'Start with the Celebration sample package: dining sets sized to the guest count, a cake display table, and a fabric backdrop. Review the room and the final items with me.',
  },
  {
    name: 'Signature',
    lead: 'For the grand moment',
    summary: 'A fuller room design with dining, florals, curtains, and a stage.',
    items: ['round-set', 'arch', 'drape', 'stage'],
    request:
      'Start with the Signature sample package: dining sets sized to the guest count, a floral backdrop, gathered curtains, and a modular stage. Review the room and the final items with me.',
  },
  {
    name: 'Venue styling',
    lead: 'For the setting',
    summary: 'Backdrops and soft fabric details for an existing venue setup.',
    items: ['arch', 'drape', 'screen'],
    request:
      'Start with the Venue styling sample package: a floral backdrop, gathered curtains, and a fabric backdrop. Review the room and the final items with me.',
  },
];

export function packageTemplate(name?: string) {
  return packageTemplates.find((item) => item.name === name) ?? packageTemplates[0];
}
