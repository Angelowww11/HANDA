import type { AppState, EventRecord, Placement } from './types';
const positions: Placement[] = Array.from({ length: 8 }, (_, i) => ({
  id: `table-${i}`,
  itemId: 'round-set',
  x: 3.0 + (i % 4) * 4.65,
  y: 5.0 + Math.floor(i / 4) * 4.25,
  rotation: 0,
  tableNumber: i + 1,
}));
export function createEvent(overrides: Partial<EventRecord> = {}): EventRecord {
  return {
    id: crypto.randomUUID(),
    name: 'A new celebration',
    inquiryDate: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }),
    type: 'Wedding',
    date: '2026-12-12',
    guests: 100,
    budget: 65000,
    venue: 'Alberto’s Main Hall',
    width: 22,
    height: 15,
    motif: 'Champagne & ivory',
    notes: 'Warm candlelight, ivory florals, and an open central aisle.',
    briefConfirmed: false,
    placements: [],
    designVersion: 1,
    amendments: [],
    payments: [],
    activity: [],
    ...overrides,
  };
}
export function initialState(): AppState {
  const first = createEvent({
    id: 'maya-luis',
    inquiryDate: '2026-11-14',
    name: 'Maya & Luis',
    briefConfirmed: true,
    placements: [
      ...structuredClone(positions),
      { id: 'arch-1', itemId: 'arch', x: 11, y: 1.5, rotation: 0 },
    ],
    activity: [
      { text: 'Event brief confirmed', at: '2026-11-16T08:00:00Z' },
      { text: 'Wedding celebration created', at: '2026-11-14T08:00:00Z' },
    ],
  });
  return {
    schema: 1,
    measuredCatalog: true,
    role: 'customer',
    selectedId: first.id,
    events: [
      first,
      createEvent({
        id: 'gabrielle',
        inquiryDate: '2026-11-12',
        name: 'Gabrielle’s 18th',
        type: 'Debut',
        date: '2027-02-06',
        guests: 150,
        budget: 80000,
        motif: 'Rose & champagne',
        venue: 'External venue',
        briefConfirmed: false,
      }),
      createEvent({
        id: 'cruz-family',
        inquiryDate: '2026-11-11',
        name: 'Cruz family reunion',
        type: 'Family gathering',
        date: '2027-03-21',
        guests: 80,
        budget: 50000,
        motif: 'Sage & ivory',
      }),
    ],
  };
}
// Fixed fictional ledger. No real client or financial information is included.
export const completedEvents = Array.from({ length: 18 }, (_, i) => ({
  id: `sample-${i + 1}`,
  name: ['Santos celebration', 'Reyes reception', 'Dela Cruz gathering'][i % 3] + ` ${i + 1}`,
  date: `2026-${String(8 + Math.floor(i / 5)).padStart(2, '0')}-${String(3 + (i % 5) * 5).padStart(2, '0')}`,
  type: ['Wedding', 'Debut', 'Corporate'][i % 3],
  sales: 42000 + (i % 5) * 6500,
  cost: i === 16 ? null : 24000 + (i % 4) * 3200,
  basket:
    i % 3 === 0
      ? ['round-set', 'arch', 'cake']
      : i % 3 === 1
        ? ['round-set', 'arch']
        : ['long-set', 'buffet'],
  reason: [
    'Customer preference',
    'Customer preference',
    'Unclear inclusion',
    'Material substitution',
    'Quotation correction',
    'Customer preference',
  ][i % 6],
}));
