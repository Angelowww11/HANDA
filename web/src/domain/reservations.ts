import { venueName } from './venue';
import type { EventRecord } from './types';
export function currentReservation(event: EventRecord) {
  const r = event.reservation;
  return r &&
    r.date === event.date &&
    r.venue === venueName(event) &&
    r.branch === (event.branch ?? 'Main branch')
    ? r
    : undefined;
}
export function reservationConflict(event: EventRecord, others: EventRecord[]) {
  return others.some((other) => {
    const r = currentReservation(other);
    return (
      other.id !== event.id &&
      r &&
      r.status !== 'Released' &&
      r.date === event.date &&
      r.venue.trim().toLowerCase() === venueName(event).trim().toLowerCase()
    );
  });
}
