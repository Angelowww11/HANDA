import type { Placement } from './types';

export type SampleIdea = {
  title: string;
  description: string;
  request: string;
  items: string[];
  finish: Placement['finish'];
};

// These are catalog examples, not recommendations based on customer history.
export const sampleIdeas: SampleIdea[] = [
  {
    title: 'Golden hour reception',
    description: 'Warm dining tables and soft fabric for an intimate celebration.',
    request: 'Round dining tables with champagne fabric and soft curtains',
    items: ['round-set', 'drape'],
    finish: 'Champagne',
  },
  {
    title: 'Garden ceremony',
    description: 'A floral focal point with fresh green linen.',
    request: 'Floral backdrop and round tables with sage linen',
    items: ['round-set', 'arch'],
    finish: 'Sage',
  },
  {
    title: 'Evening gathering',
    description: 'Long banquet tables with a deeper blue finish.',
    request: 'Long tables and fabric backdrop with midnight blue linen',
    items: ['long-set', 'screen'],
    finish: 'Midnight',
  },
];
