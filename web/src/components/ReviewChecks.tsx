import { Check, AlertCircle } from 'lucide-react';
import type { EventRecord } from '../domain/types';
import { dateLabel, seatCount } from '../domain/engine';
import './review-checks.css';
const hints = [
  'Confirm the event brief in the studio.',
  'Move the highlighted items clear of walls, furniture and marked areas.',
  'Add seating or check the guest count.',
  'Remove an extra or agree on a revised budget.',
  'Reduce the quantity or choose a different item.',
  'Ask the owner to review the price and costs.',
];
export function ReviewChecks({
  event,
  checks,
  customer = false,
}: {
  event: EventRecord;
  checks: { pass: boolean; label: string }[];
  customer?: boolean;
}) {
  const count = checks.filter((c) => c.pass).length;
  const missing = checks.length - count;
  return (
    <section className="review-checks" aria-label="Feasibility checks">
      <div className="check-header">
        <span>Feasibility checks</span>
        <strong>
          {count} of {checks.length} passed
        </strong>
      </div>
      <div className="check-progress" aria-hidden="true">
        <i key={count} style={{ width: (100 * count) / checks.length + '%' }} />
      </div>
      <p aria-live="polite">
        {missing ? missing + ' to review' : 'Ready for owner review'} · {event.name || event.type} ·{' '}
        {event.date && dateLabel(event.date)}
      </p>
      <ul>
        {checks
          .map((c, i) => ({ ...c, i }))
          .sort((a, b) => Number(a.pass) - Number(b.pass))
          .map(({ i, label, pass }) => (
            <li className={pass ? 'met' : 'unmet'} key={label}>
              {pass ? (
                <Check size={17} aria-label="Passed" />
              ) : (
                <AlertCircle size={17} aria-label="Needs review" />
              )}
              <div>
                {customer && label.includes('margin') ? 'Owner pricing rule' : label}
                {!pass && (
                  <small>
                    {i === 2 ? 'The plan has ' + seatCount(event.placements) + ' seats. ' : ''}
                    {hints[i]}
                  </small>
                )}
              </div>
            </li>
          ))}
      </ul>
    </section>
  );
}
