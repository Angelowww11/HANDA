import { Check } from 'lucide-react';
import { agreementReady, layoutIssues, quoteCurrent, seatCount, verifiedPayments } from '../domain/engine';
import type { EventRecord, View } from '../domain/types';

export function planningStages(event: EventRecord) {
  const signed = !!event.agreement?.ownerSigned && !!event.agreement?.customerSigned;
  const accepted = agreementReady(event);
  // The saved room is ready for pricing as soon as it meets the quotation prerequisites.
  const readyToQuote =
    event.briefConfirmed &&
    event.placements.length > 0 &&
    seatCount(event.placements) >= event.guests &&
    !layoutIssues(event.placements, event.width, event.height, event.zones).length;
  const total = signed
    ? event.agreement!.quote.total
    : accepted
      ? event.quote!.total
      : 0;
  return [
    { label: 'Design', view: 'studio', done: readyToQuote || quoteCurrent(event) },
    { label: 'Quote', view: 'quotes', done: accepted },
    { label: 'Agreement', view: 'agreements', done: signed },
    { label: 'Payment', view: 'payments', done: total > 0 && verifiedPayments(event) >= total },
  ] as const;
}

export function EventJourney({
  event,
  view,
  onNavigate,
}: {
  event: EventRecord;
  view: View;
  onNavigate: (view: View) => void;
}) {
  const stages = planningStages(event);
  return (
    <nav className="event-journey" aria-label="Event planning progress">
      {stages.map((stage, index) => (
        <button
          key={stage.view}
          aria-current={view === stage.view ? 'step' : undefined}
          className={stage.done ? 'is-done' : ''}
          onClick={() => onNavigate(stage.view)}
        >
          <span>{stage.done ? <Check size={13} aria-label="Complete" /> : index + 1}</span>
          {stage.label}
        </button>
      ))}
    </nav>
  );
}
