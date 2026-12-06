import { useState } from 'react';
import { Check, Plus, Receipt, ArrowRight } from 'lucide-react';
import { currentReservation, reservationConflict } from '../domain/reservations';
import { venueName } from '../domain/venue';
import { Badge, Empty, PageHeading } from './ui';
import { money, dateLabel, verifiedPayments, agreementReady } from '../domain/engine';
import type { EventRecord, Payment, Role } from '../domain/types';
export function Payments({
  event,
  events,
  role,
  onUpdate,
  notify,
  onAgreement,
}: {
  event: EventRecord;
  events: EventRecord[];
  role: Role;
  onUpdate: (e: EventRecord, m: string) => void;
  notify: (m: string) => void;
  onAgreement: () => void;
}) {
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [type, setType] = useState<Payment['type']>('Reservation fee');
  const reservation = currentReservation(event),
    conflict = reservationConflict(event, events);
  const [reservationNote, setReservationNote] = useState(event.reservation?.note ?? '');
  const signed = event.agreement?.ownerSigned && event.agreement.customerSigned;
  const eligible = !!signed || !!agreementReady(event);
  const total = signed ? event.agreement!.quote.total : eligible ? event.quote!.total : 0;
  const paid = verifiedPayments(event);
  const pending = event.payments.filter((p) => !p.verified).reduce((s, p) => s + p.amount, 0);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!eligible) return notify('Accept the current quotation before recording a payment.');
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || value > total - paid)
      return notify('Enter an amount greater than zero and within the outstanding balance.');
    if (event.payments.some((p) => p.reference.toLowerCase() === reference.trim().toLowerCase()))
      return notify('That reference is already recorded. Use a unique reference.');
    onUpdate(
      {
        ...event,
        payments: [
          {
            id: crypto.randomUUID(),
            amount: value,
            reference: reference.trim(),
            type,
            verified: false,
            date: new Date().toISOString().slice(0, 10),
          },
          ...event.payments,
        ],
      },
      'Sample payment recorded. Owner verification is pending.',
    );
    setAmount('');
    setReference('');
  }
  return (
    <>
      <PageHeading
        eyebrow="PAYMENTS & RECORDS"
        title="Every payment, in view."
        description={`A separate record of the payments for ${event.name}.`}
        action={<Badge tone="neutral">Recordkeeping demo</Badge>}
      />
      <details className="surface delivery-editor">
        <summary>
          Sample reservation <span>{reservation?.status ?? 'No current hold'}</span>
        </summary>
        <p>
          {dateLabel(event.date)} · {venueName(event)} · {event.branch ?? 'Main branch'}
        </p>
        <p>
          {reservation?.note ??
            'The owner records a date hold separately from the agreement and receipts.'}
        </p>
        {role === 'owner' && (
          <>
            <label>
              Availability check or reason
              <input
                value={reservationNote}
                onChange={(e) => setReservationNote(e.target.value)}
                placeholder="Record the sample venue and crew check."
              />
            </label>
            {conflict && <p role="alert">Another event holds this date at the same venue.</p>}
            <div className="plan-actions">
              {(['Held', 'Confirmed', 'Released'] as const).map((status) => (
                <button
                  key={status}
                  className="button secondary small"
                  disabled={
                    !reservationNote.trim() ||
                    status === reservation?.status ||
                    (status === 'Released' ? !reservation : conflict || !eligible)
                  }
                  onClick={() =>
                    onUpdate(
                      {
                        ...event,
                        reservation: {
                          date: event.date,
                          venue: venueName(event),
                          branch: event.branch ?? 'Main branch',
                          note: reservationNote.trim(),
                          status,
                          at: new Date().toISOString(),
                        },
                      },
                      'Sample reservation ' + status.toLowerCase() + '.',
                    )
                  }
                >
                  {status === 'Held'
                    ? 'Hold date'
                    : status === 'Confirmed'
                      ? 'Confirm reservation'
                      : 'Release date'}
                </button>
              ))}
            </div>
          </>
        )}
      </details>
      {!eligible && !event.payments.length ? (
        <Empty
          chapter="04"
          chapterTitle="Payment"
          title="Confirm the details first."
          description="Approve and accept a quotation to record a sample deposit. You can record it before the agreement is signed."
          action={
            <button className="button primary" onClick={onAgreement}>
              Open quotation
              <ArrowRight size={16} />
            </button>
          }
        />
      ) : (
        <>
          <div className="metric-grid payment-metrics">
            <div>
              <span>Agreed amount</span>
              <strong>{money(total)}</strong>
              <small>
                {signed
                  ? 'Agreement V' + event.agreement!.version
                  : eligible
                    ? 'Accepted quotation V' + event.quote!.version
                    : 'Awaiting a current accepted amount'}
              </small>
            </div>
            <div>
              <span>Verified payments</span>
              <strong>{money(paid)}</strong>
              <small>{event.payments.filter((p) => p.verified).length} verified entries</small>
            </div>
            <div>
              <span>Outstanding balance</span>
              <strong>{money(Math.max(0, total - paid))}</strong>
              <small>
                {eligible && paid > total
                  ? money(paid - total) + ' credit for owner review'
                  : money(pending) + ' awaiting verification'}
              </small>
            </div>
          </div>
          <div className="document-layout">
            <section className="surface ledger">
              <div className="section-heading">
                <h2>Payment history</h2>
                <Receipt size={21} />
              </div>
              {!event.payments.length ? (
                <p className="quiet-empty">
                  No payments recorded yet. Add a sample entry to try the verification flow.
                </p>
              ) : (
                event.payments.map((p) => (
                  <div className="payment-entry" key={p.id}>
                    <div>
                      <strong>{p.type}</strong>
                      <small>
                        {dateLabel(p.date)} · Ref. {p.reference}
                      </small>
                    </div>
                    <div>
                      <strong>{money(p.amount)}</strong>
                      <Badge tone={p.verified ? 'green' : 'gold'}>
                        {p.verified ? 'Verified' : 'Pending'}
                      </Badge>
                    </div>
                    {role === 'owner' && eligible && !p.verified && (
                      <button
                        className="button secondary small"
                        onClick={() => {
                          if (p.amount > total - verifiedPayments(event))
                            return notify(
                              'This entry exceeds the remaining balance. Leave it unverified.',
                            );
                          onUpdate(
                            {
                              ...event,
                              payments: event.payments.map((x) =>
                                x.id === p.id ? { ...x, verified: true } : x,
                              ),
                            },
                            'Sample payment verified by the owner.',
                          );
                        }}
                      >
                        Verify
                        <Check size={14} />
                      </button>
                    )}
                  </div>
                ))
              )}
            </section>
            <aside className="review-panel">
              <h2>Record a payment</h2>
              <p>Use a sample amount and reference to try the workflow.</p>
              <form onSubmit={submit}>
                <label>
                  Payment type
                  <select value={type} onChange={(e) => setType(e.target.value as Payment['type'])}>
                    <option>Reservation fee</option>
                    <option>Installment</option>
                    <option>Balance</option>
                  </select>
                </label>
                <label>
                  Amount (₱)
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    max={Math.max(0, total - paid)}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="5,000"
                    required
                  />
                </label>
                <label>
                  Sample reference
                  <input
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    minLength={3}
                    maxLength={80}
                    placeholder="DEMO-001"
                    required
                  />
                </label>
                <button className="button primary full" disabled={!eligible || paid >= total}>
                  <Plus size={16} />
                  Record sample payment
                </button>
              </form>
              <p className="form-note">
                Entries are stored in this browser. No payment provider, real receipt, or bank
                verification is connected.
              </p>
            </aside>
          </div>
        </>
      )}
    </>
  );
}
