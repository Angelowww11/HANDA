import { useState } from 'react';
import { Check, Download, FileCheck2, Plus, ArrowRight, History } from 'lucide-react';
import { Closeout } from './Closeout';
import { Badge, Empty, PageHeading } from './ui';
import {
  agreementReady,
  applyAmendment,
  dateLabel,
  money,
  proposeAddition,
  proposeRemoval,
  needsException,
  DEMO_DATE,
} from '../domain/engine';
import { catalog, itemById } from '../domain/catalog';
import { downloadQuote } from '../services/pdf';
import type { Agreement, EventRecord, Role } from '../domain/types';

export function Agreements({
  event,
  role,
  onUpdate,
  notify,
  onNavigate,
}: {
  event: EventRecord;
  role: Role;
  onUpdate: (e: EventRecord, m: string) => void;
  notify: (m: string) => void;
  onNavigate: (v: 'quotes' | 'payments') => void;
}) {
  const [consent, setConsent] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [itemId, setItemId] = useState('cake');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');
  const [reviewedReason, setReviewedReason] = useState('Customer preference');
  const [action, setAction] = useState<'Add' | 'Remove'>('Add'),
    [requestedOn, setRequestedOn] = useState(DEMO_DATE),
    [exception, setException] = useState('');
  const agreement = event.agreement;
  const signed = !!agreement?.ownerSigned && !!agreement?.customerSigned;
  const alreadySigned = role === 'owner' ? agreement?.ownerSigned : agreement?.customerSigned;
  function sign() {
    if (!consent || !agreement || !agreementReady(event)) return;
    const updated: Agreement = {
      ...agreement,
      [role === 'owner' ? 'ownerSigned' : 'customerSigned']: true,
    };
    if (updated.ownerSigned && updated.customerSigned) updated.signedAt = new Date().toISOString();
    onUpdate(
      {
        ...event,
        agreement: updated,
        baseline:
          updated.ownerSigned && updated.customerSigned ? structuredClone(updated) : event.baseline,
      },
      `${role === 'owner' ? 'Owner' : 'Customer'} confirmed agreement version ${updated.version}.`,
    );
    setConsent(false);
  }
  function request(e: React.FormEvent) {
    e.preventDefault();
    if (
      !agreement ||
      event.closeout ||
      !signed ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > 50 ||
      reason.trim().length < 5
    )
      return;
    let placements;
    try {
      placements =
        action === 'Remove'
          ? proposeRemoval(event, itemId, quantity)
          : proposeAddition(event, itemId, quantity);
    } catch (error) {
      notify((error as Error).message);
      return;
    }
    const item = itemById(itemId);
    const changedPlacements =
      action === 'Add'
        ? placements.filter((p) => !event.placements.some((q) => q.id === p.id))
        : event.placements.filter((p) => !placements.some((q) => q.id === p.id));
    onUpdate(
      {
        ...event,
        amendments: [
          {
            id: crypto.randomUUID(),
            baseVersion: agreement.version,
            itemId,
            quantity,
            placements,
            reason: reason.trim(),
            initiator: role,
            reviewedReason: '',
            status: 'pending',
            action,
            requestedOn,
            changedPlacements,
            delta: (action === 'Remove' ? -1 : 1) * item.price * quantity,
            createdAt: new Date().toISOString(),
          },
          ...event.amendments,
        ],
      },
      'Change request submitted for owner review.',
    );
    setReason('');
    setRequestOpen(false);
  }
  return (
    <>
      <PageHeading
        eyebrow="A SHARED UNDERSTANDING"
        title="On the same page."
        description={`Keep the agreed details of ${event.name} together.`}
        action={
          agreement ? (
            <button
              className="button secondary"
              onClick={() =>
                downloadQuote(
                  event,
                  agreement.quote,
                  `Sample agreement V${agreement.version}`,
                ).catch(() => notify('Unable to create PDF. Please try again.'))
              }
            >
              <Download size={16} />
              Download agreement
            </button>
          ) : undefined
        }
      />
      {!agreement ? (
        <Empty
          chapter="03"
          chapterTitle="Agreement"
          title="Good plans begin with agreement."
          description="Once the owner approves your quotation and you accept the same version, prepare your sample agreement here."
          action={
            <div className="button-row">
              <button className="button secondary" onClick={() => onNavigate('quotes')}>
                Review quotation
              </button>
              <button
                className="button primary"
                disabled={!agreementReady(event)}
                onClick={() =>
                  onUpdate(
                    {
                      ...event,
                      agreement: {
                        version: 1,
                        quote: structuredClone(event.quote!),
                        design: {
                          version: event.designVersion,
                          width: event.width,
                          height: event.height,
                          zones: structuredClone(event.zones),
                          placements: structuredClone(event.placements),
                        },
                        ownerSigned: false,
                        customerSigned: false,
                      },
                    },
                    'Sample agreement prepared from the accepted quotation.',
                  )
                }
              >
                Prepare agreement
                <ArrowRight size={16} />
              </button>
            </div>
          }
        />
      ) : (
        <>
          <div className="document-layout">
            <section className="agreement-paper">
              <div className="section-heading">
                <span className="eyebrow">ALBERTO’S BANQUET HALL</span>
                <Badge tone={signed ? 'green' : 'gold'}>
                  {signed ? 'Both parties confirmed' : 'Awaiting confirmation'}
                </Badge>
              </div>
              <h2>Event service agreement</h2>
              <p className="muted">
                Sample only · Version {agreement.version} · Quotation V{agreement.quote.version}
              </p>
              <div className="agreement-summary">
                <div>
                  <small>THE OCCASION</small>
                  <h3>{event.name}</h3>
                  <p>
                    {event.type} · {dateLabel(event.date)}
                  </p>
                </div>
                <div>
                  <small>THE SETTING</small>
                  <h3>{agreement.quote.brief?.venue ?? event.venue}</h3>
                  <p>
                    {event.guests} guests · {event.motif}
                  </p>
                </div>
              </div>
              <div className="agreement-lines">
                {agreement.quote.lines.map((l) => (
                  <div key={l.itemId}>
                    <span>
                      {l.quantity} × {l.label}
                    </span>
                    <strong>{money(l.quantity * l.unitPrice)}</strong>
                  </div>
                ))}
                <div className="agreement-total">
                  <span>Agreed total</span>
                  <strong>{money(agreement.quote.total)}</strong>
                </div>
              </div>
              <div className="terms">
                <h3>Our shared commitments</h3>
                <p>
                  The listed quantities, inclusions, and approved design define the agreed scope.
                  Unlisted catering, cakes, and third-party services are excluded.
                </p>
                <p>
                  Changes after confirmation require an owner-reviewed price difference and customer
                  acceptance. Your original agreement remains available.
                </p>
                <p>
                  Signing is separate from payment verification and date availability. This
                  prototype does not reserve a real date, collect a payment, or create a legally
                  binding signature.
                </p>
              </div>
              <div className="signature-row">
                {(['owner', 'customer'] as const).map((r) => (
                  <div key={r}>
                    <span
                      className={
                        agreement[r === 'owner' ? 'ownerSigned' : 'customerSigned']
                          ? 'signature confirmed'
                          : 'signature'
                      }
                    >
                      {agreement[r === 'owner' ? 'ownerSigned' : 'customerSigned']
                        ? 'Confirmed in demo'
                        : 'Awaiting confirmation'}
                    </span>
                    <small>
                      {r === 'owner' ? 'Alberto’s representative' : 'Customer'} · sample
                      confirmation
                    </small>
                  </div>
                ))}
              </div>
            </section>
            <aside className="review-panel">
              <FileCheck2 size={26} strokeWidth={1.4} />
              <h2>{signed ? 'Your details, confirmed.' : 'A final look together.'}</h2>
              <p>
                {signed
                  ? 'You can now record a sample payment or request an addition.'
                  : 'Read the inclusions and sample terms before confirming this version.'}
              </p>
              {!signed && !alreadySigned && (
                <>
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                    />
                    <span>
                      I have reviewed this exact version and agree to the listed scope for this
                      demo.
                    </span>
                  </label>
                  <button
                    className="button primary full"
                    disabled={!consent || !agreementReady(event)}
                    onClick={sign}
                  >
                    Confirm as {role}
                    <Check size={16} />
                  </button>
                </>
              )}
              {!signed && alreadySigned && (
                <div className="notice">
                  Your confirmation is saved. Switch to the other workspace to complete the sample
                  agreement.
                </div>
              )}
              {signed && (
                <button className="button primary full" onClick={() => onNavigate('payments')}>
                  View payment record
                  <ArrowRight size={16} />
                </button>
              )}
              <p className="form-note">
                Demo confirmations have no legal effect. Production signing will need verified
                identities and an audit trail.
              </p>
              {event.baseline && (
                <button
                  className="text-button"
                  onClick={() =>
                    downloadQuote(event, event.baseline!.quote, 'Original agreement V1').catch(() =>
                      notify('Unable to create PDF.'),
                    )
                  }
                >
                  <History size={16} /> Download original V1
                </button>
              )}
            </aside>
          </div>
          {signed && role === 'owner' && (
            <Closeout key={event.id + '-' + agreement.version} event={event} onUpdate={onUpdate} />
          )}
          {signed && (
            <section className="amendments">
              <div className="section-heading">
                <div>
                  <span className="eyebrow">WHEN PLANS EVOLVE</span>
                  <h2>Changes, kept in the open.</h2>
                </div>
                <button
                  className="button secondary"
                  disabled={!!event.closeout}
                  onClick={() => setRequestOpen(!requestOpen)}
                >
                  <Plus size={16} />
                  {requestOpen ? 'Close request' : 'Request a change'}
                </button>
              </div>
              {requestOpen && (
                <form className="change-form surface" onSubmit={request}>
                  <div className="form-grid">
                    <label>
                      Change type
                      <select
                        value={action}
                        onChange={(e) => setAction(e.target.value as 'Add' | 'Remove')}
                      >
                        <option value="Add">Add items</option>
                        <option value="Remove">Remove items and credit</option>
                      </select>
                    </label>
                    <label>
                      Sample request date
                      <input
                        required
                        type="date"
                        value={requestedOn}
                        max={event.date}
                        onChange={(e) => setRequestedOn(e.target.value)}
                      />
                    </label>
                    <label>
                      Catalog item
                      <select value={itemId} onChange={(e) => setItemId(e.target.value)}>
                        {catalog.map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.name} · {money(i.price)}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Quantity to change
                      <input
                        type="number"
                        min="1"
                        max="50"
                        value={quantity}
                        onChange={(e) => setQuantity(Number(e.target.value))}
                        required
                      />
                    </label>
                    <label className="span-two">
                      Reason for the change
                      <textarea
                        value={reason}
                        minLength={5}
                        required
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Tell us what has changed…"
                        rows={2}
                      />
                    </label>
                  </div>
                  <div className="form-footer">
                    <p>
                      Estimated price change{' '}
                      <strong>
                        {money(
                          (action === 'Remove' ? -1 : 1) * itemById(itemId).price * (quantity || 0),
                        )}
                      </strong>
                      <br />
                      <small>
                        The sample cutoff is three days before the event. Later requests require an
                        owner exception. Accepted charges or credits adjust the outstanding balance.
                      </small>
                    </p>
                    <button className="button primary">
                      Submit request
                      <ArrowRight size={16} />
                    </button>
                  </div>
                </form>
              )}
              {event.amendments.length === 0 ? (
                <p className="quiet-empty">
                  No changes requested. Your original agreement is up to date.
                </p>
              ) : (
                <div className="change-list">
                  {event.amendments.map((a) => (
                    <article className="change-item" key={a.id}>
                      <div className="change-title">
                        <h3>
                          {a.quantity} × {itemById(a.itemId).name}
                        </h3>
                        <Badge
                          tone={
                            a.status === 'accepted'
                              ? 'green'
                              : a.status === 'declined'
                                ? 'rose'
                                : 'gold'
                          }
                        >
                          {a.status}
                        </Badge>
                        <strong>
                          {a.delta > 0 ? '+' : ''}
                          {money(a.delta)}
                        </strong>
                      </div>
                      <p>
                        {a.action ?? 'Add'} · {a.reason}
                      </p>
                      <p>
                        Unit price {money(Math.abs(a.delta) / a.quantity)} · Payment terms: apply
                        the accepted change to the outstanding balance.{' '}
                        {a.requestedOn &&
                          needsException(event.date, a.requestedOn) &&
                          'Late request. '}
                        {a.exception}
                      </p>
                      <p className="form-note">
                        {a.action === 'Remove' ? 'Removed placements (m)' : 'Added placements (m)'}{' '}
                        ·{' '}
                        {(
                          a.changedPlacements ??
                          a.placements.filter(
                            (p) => !event.baseline?.design.placements.some((b) => b.id === p.id),
                          )
                        )
                          .map((p) => `${itemById(p.itemId).name} at ${p.x}, ${p.y}`)
                          .join('; ')}
                        . Room boundary and overlap checks passed. Owner must verify circulation and
                        availability.
                      </p>
                      <small>
                        Requested by {a.initiator} · Based on agreement V{a.baseVersion}
                        {a.reviewedReason && ` · Reviewed cause: ${a.reviewedReason}`}
                      </small>
                      {a.baseVersion !== agreement.version &&
                      ['pending', 'approved'].includes(a.status) ? (
                        <p className="warning-text">
                          A newer agreement is active. Submit a fresh request against version{' '}
                          {agreement.version}.
                        </p>
                      ) : a.status === 'pending' && role === 'owner' ? (
                        <div className="change-actions">
                          {a.requestedOn && needsException(event.date, a.requestedOn) && (
                            <label>
                              Owner exception and staffing check
                              <textarea
                                required
                                value={exception}
                                onChange={(e) => setException(e.target.value)}
                                placeholder="Record how stock, staff and placement were checked."
                              />
                            </label>
                          )}
                          <label>
                            Reviewed cause
                            <select
                              value={reviewedReason}
                              onChange={(e) => setReviewedReason(e.target.value)}
                            >
                              <option>Customer preference</option>
                              <option>Unclear inclusion</option>
                              <option>Material substitution</option>
                              <option>Quotation correction</option>
                            </select>
                          </label>
                          <button
                            className="button primary"
                            disabled={
                              !!event.closeout ||
                              Boolean(
                                a.requestedOn &&
                                needsException(event.date, a.requestedOn) &&
                                exception.trim().length < 5,
                              )
                            }
                            onClick={() =>
                              onUpdate(
                                {
                                  ...event,
                                  amendments: event.amendments.map((x) =>
                                    x.id === a.id
                                      ? {
                                          ...x,
                                          status: 'approved',
                                          reviewedReason,
                                          exception:
                                            a.requestedOn &&
                                            needsException(event.date, a.requestedOn)
                                              ? exception.trim()
                                              : undefined,
                                        }
                                      : x,
                                  ),
                                },
                                'Addition approved. Waiting for customer acceptance.',
                              )
                            }
                          >
                            Approve change
                          </button>
                          <button
                            className="button secondary"
                            onClick={() =>
                              onUpdate(
                                {
                                  ...event,
                                  amendments: event.amendments.map((x) =>
                                    x.id === a.id
                                      ? { ...x, status: 'declined', reviewedReason }
                                      : x,
                                  ),
                                },
                                'Change request declined.',
                              )
                            }
                          >
                            Decline
                          </button>
                        </div>
                      ) : a.status === 'approved' && role === 'customer' ? (
                        <div className="change-actions">
                          <p>
                            New agreed total:{' '}
                            <strong>{money(agreement.quote.total + a.delta)}</strong>
                          </p>
                          <button
                            className="button primary"
                            onClick={() => {
                              try {
                                onUpdate(
                                  applyAmendment(event, a.id),
                                  'Change accepted. A new agreement version is active.',
                                );
                              } catch (e) {
                                notify((e as Error).message);
                              }
                            }}
                          >
                            Accept change & updated total
                            <Check size={16} />
                          </button>
                        </div>
                      ) : a.status === 'approved' ? (
                        <p className="form-note">
                          Waiting for the customer to accept the updated total.
                        </p>
                      ) : null}
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
