import { Check } from 'lucide-react';
import { agreementReady, quoteCurrent, verifiedPayments } from '../domain/engine';
import type { EventRecord, View } from '../domain/types';

export function EventJourney({
  event,
  view,
  onNavigate,
}: {
  event: EventRecord;
  view: View;
  onNavigate: (view: View) => void;
}) {
  const signed = !!event.agreement?.ownerSigned && !!event.agreement?.customerSigned;
  const total = signed
    ? event.agreement!.quote.total
    : agreementReady(event)
      ? event.quote!.total
      : 0;
  const stages = [
    { label: 'Design', view: 'studio', done: quoteCurrent(event) },
    { label: 'Quote', view: 'quotes', done: agreementReady(event) },
    { label: 'Agreement', view: 'agreements', done: signed },
    { label: 'Payment', view: 'payments', done: total > 0 && verifiedPayments(event) >= total },
  ] as const;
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
