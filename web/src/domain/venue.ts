import type { EventRecord } from './types';
export const venueCategory = (venue: string) =>
  venue === 'External venue' ? 'External venue' : 'Business hall';
export const venueName = (e: Pick<EventRecord, 'venue' | 'externalVenue'>) =>
  e.venue === 'External venue' ? e.externalVenue?.trim() || 'External venue' : e.venue;
