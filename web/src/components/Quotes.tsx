import { Check, Download, FileText, ArrowRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { Badge, Empty, PageHeading } from './ui';
import { agreementReady, dateLabel, makeQuote, money, quoteCurrent } from '../domain/engine';
import { downloadQuote } from '../services/pdf';
import type { EventRecord, Role } from '../domain/types';
export function Quotes({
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
  onNavigate: (view: 'studio' | 'agreements') => void;
}) {
  const q = event.quote;
  const signed = event.agreement?.customerSigned && event.agreement.ownerSigned;
  function generate() {
    try {
      onUpdate(
        { ...event, quote: makeQuote(event), agreement: undefined },
        'A fresh quotation is ready for owner review.',
      );
    } catch (e) {
      notify((e as Error).message);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="CLEAR SCOPE. NO SURPRISES."
        title="Every detail, accounted for."
        description={`Your itemized quotation for ${event.name}.`}
        action={
          q ? (
            <button
              className="button secondary"
              onClick={() =>
                downloadQuote(event, q).catch(() =>
                  notify('PDF could not be generated. Please try again.'),
                )
              }
            >
              <Download size={16} />
              Download PDF
            </button>
          ) : undefined
        }
      />
      {!q ? (
        <Empty
          title="Your quotation starts with your design."
          description="Confirm the event brief and save a valid layout with enough seats. We’ll turn your selections into an itemized sample quotation."
          action={
            <div className="button-row">
              <button className="button secondary" onClick={() => onNavigate('studio')}>
                Open design studio
              </button>
              <button className="button primary" onClick={generate}>
                Generate quotation
                <ArrowRight size={16} />
              </button>
            </div>
          }
        />
      ) : (
        <div className="document-layout">
          <section className="quote-paper">
            <div className="paper-header">
              <div>
                <img src="./images/albertos-logo.png" alt="Alberto’s Banquet Hall" />
                <span>
                  ALBERTO’S
                  <br />
                  <small>Banquet Hall & Catering Services</small>
                </span>
              </div>
              <div>
                <Badge tone="neutral">SAMPLE QUOTATION</Badge>
                <p>
                  HND-{event.id.slice(0, 6).toUpperCase()} · V{q.version}
                </p>
              </div>
            </div>
            <h2>A celebration made for you.</h2>
            <div className="paper-meta">
              <div>
                <span>PREPARED FOR</span>
                <strong>{event.name}</strong>
              </div>
              <div>
                <span>OCCASION</span>
                <strong>
                  {event.type} · {event.guests} guests
                </strong>
              </div>
              <div>
                <span>EVENT DATE</span>
                <strong>{dateLabel(event.date)}</strong>
              </div>
            </div>
            <div
              className="quote-table-wrapper"
              role="region"
              aria-label="Quotation items. Scroll horizontally for all amounts on small screens."
              tabIndex={0}
            >
              <table className="quote-table">
                <thead>
                  <tr>
                    <th>Selected items & services</th>
                    <th>Qty</th>
                    <th>Rate</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {q.lines.map((l) => (
                    <tr key={l.itemId}>
                      <td>{l.label}</td>
                      <td>{l.quantity}</td>
                      <td>{money(l.unitPrice)}</td>
                      <td>{money(l.quantity * l.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="paper-total">
              <span>Total quotation</span>
              <strong>{money(q.total)}</strong>
            </div>
            <div className="paper-notes">
              <h4>A few things to know</h4>
              <p>
                Includes only the items listed above. Dining sets include their stated chairs. Food,
                cakes, external suppliers, and additional services are excluded unless explicitly
                listed.
              </p>
              <p>
                Sample rates and terms are for prototype evaluation. This document is not a real
                offer or reservation.
              </p>
            </div>
          </section>
          <aside className="review-panel">
            <FileText size={25} strokeWidth={1.4} />
            <h2>Ready for review.</h2>
            <p>The same design, the same items, the same agreement.</p>
            <div className="review-status">
              <span>
                <ShieldCheck size={17} />
                Design version {q.designVersion}
              </span>
              <Badge tone={quoteCurrent(event) ? 'green' : 'rose'}>
                {quoteCurrent(event) ? 'Items match' : 'Needs refresh'}
              </Badge>
            </div>
            <div className="review-step">
              <span className={q.ownerApproved ? 'done' : ''}>
                {q.ownerApproved ? <Check size={14} /> : 1}
              </span>
              <div>
                <strong>Owner approves the offer</strong>
                <small>
                  {q.ownerApproved
                    ? 'Sample rates and scope approved'
                    : 'Review prices, inclusions, and feasibility'}
                </small>
              </div>
            </div>
            <div className="review-step">
              <span className={q.customerAccepted ? 'done' : ''}>
                {q.customerAccepted ? <Check size={14} /> : 2}
              </span>
              <div>
                <strong>Customer accepts this version</strong>
                <small>
                  {q.customerAccepted
                    ? 'Accepted for agreement preparation'
                    : 'Review every selected item and quantity'}
                </small>
              </div>
            </div>
            {role === 'owner' && !q.ownerApproved ? (
              <button
                className="button primary full"
                disabled={!quoteCurrent(event)}
                onClick={() =>
                  onUpdate(
                    { ...event, quote: { ...q, ownerApproved: true } },
                    'Owner approved the exact quotation version.',
                  )
                }
              >
                Approve quotation
                <Check size={16} />
              </button>
            ) : role === 'customer' && !q.customerAccepted ? (
              <button
                className="button primary full"
                disabled={!q.ownerApproved || !quoteCurrent(event)}
                onClick={() =>
                  onUpdate(
                    { ...event, quote: { ...q, customerAccepted: true } },
                    'Quotation accepted. Your agreement can now be prepared.',
                  )
                }
              >
                Accept quotation
                <Check size={16} />
              </button>
            ) : null}
            {role === 'customer' && !q.ownerApproved && (
              <p className="form-note">
                Waiting for owner review. Use “Owner workspace” to try the approval flow.
              </p>
            )}
            {agreementReady(event) && (
              <button className="button dark full" onClick={() => onNavigate('agreements')}>
                Continue to agreement
                <ArrowRight size={16} />
              </button>
            )}
            {!signed && (
              <button className="button secondary full" onClick={generate}>
                <RefreshCw size={15} />
                Create a fresh version
              </button>
            )}
            <p className="form-note">
              New versions require fresh approval. Signing and payment verification are separate
              steps.
            </p>
          </aside>
        </div>
      )}
    </>
  );
}
