import { useEffect, useRef } from 'react';
import { dateLabel } from '../domain/engine';
import type { EventRecord } from '../domain/types';
import { MiniPlan } from './MiniPlan';
export function BriefReceipt({ event }: { event: EventRecord }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    document.title = 'Your event brief · Alberto’s';
  }, []);
  return (
    <section className="brief-receipt" aria-label="Submitted event brief">
      <svg className="submission-check" viewBox="0 0 60 60" aria-hidden="true">
        <circle cx="30" cy="30" r="28" />
        <path d="m17 30 9 9 18-19" />
      </svg>
      <span className="eyebrow">YOUR CELEBRATION STARTS HERE</span>
      <h1 ref={heading} tabIndex={-1}>
        Your brief is with us.
      </h1>
      <p>
        The venue team can now review your request. The team will confirm the date, availability,
        and details with you.
      </p>
      <article className="receipt-card">
        <span>{event.type}</span>
        <h2>{event.name}</h2>
        <p>
          {dateLabel(event.date)} · {event.guests} guests
        </p>
        <div className="receipt-colours">
          {event.palette?.map((colour) => (
            <i key={colour} style={{ backgroundColor: colour }} />
          ))}
        </div>
        <p>{event.motif}</p>
        <MiniPlan event={event} />
        <p className="receipt-reference">
          Reference <strong>{event.submissionReference}</strong>
        </p>
      </article>
      <a className="button primary" href="#home">
        Back to home
      </a>
      <a className="text-button" href="#events">
        My saved briefs
      </a>
    </section>
  );
}
