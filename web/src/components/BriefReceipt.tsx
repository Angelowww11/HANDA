import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { useMotionPreference } from '../services/motionPreference';
import { downloadInvitation } from '../services/invitationImage';
import { dateLabel } from '../domain/engine';
import type { EventRecord } from '../domain/types';
import { MiniPlan } from './MiniPlan';
import './invitation-receipt.css';
export function BriefReceipt({ event }: { event: EventRecord }) {
  const root = useRef<HTMLElement>(null),
    reduced = useMotionPreference();
  const [downloading, setDownloading] = useState(false),
    [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    document.title = 'Your event brief · Alberto’s';
  }, []);
  useGSAP(
    () => {
      const host = root.current;
      if (!host) return;
      const key = `handa.invitation.${event.submissionReference}`;
      let seen = false;
      try {
        seen = sessionStorage.getItem(key) === 'seen';
      } catch {
        /* The receipt remains usable. */
      }
      const complete = () => {
        host.dataset.invitationState = 'complete';
        try {
          sessionStorage.setItem(key, 'seen');
        } catch {
          /* The receipt remains usable. */
        }
      };
      if (seen) {
        complete();
        return;
      }
      if (reduced) {
        gsap.from(host, { opacity: 0, duration: 0.15, onComplete: complete });
        return;
      }
      host.dataset.invitationState = 'folding';
      const timeline = gsap.timeline({ onComplete: complete });
      timeline.from(
        host.querySelector('.invitation-card'),
        { y: -20, rotationX: -35, scale: 1.03, opacity: 0, duration: 0.5, ease: 'power3.out' },
        0,
      );
      timeline.from(
        host.querySelector('.invitation-left-fold'),
        { rotationY: -75, opacity: 0, duration: 0.5, ease: 'power3.out' },
        0.25,
      );
      timeline.from(
        host.querySelector('.invitation-right-fold'),
        { rotationY: 75, opacity: 0, duration: 0.5, ease: 'power3.out' },
        0.25,
      );
      timeline.to(
        host.querySelector('.invitation-card'),
        { y: 24, scale: 0.94, duration: 0.4, ease: 'power3.out' },
        0.65,
      );
      timeline.from(
        host.querySelector('.invitation-envelope-flap'),
        { rotationX: -165, duration: 0.5, ease: 'power3.inOut' },
        0.85,
      );
      timeline.from(
        host.querySelector('.invitation-wax-seal'),
        { scale: 1.25, opacity: 0, duration: 0.5, ease: 'power3.out' },
        1.25,
      );
      timeline.from(
        host.querySelector('.receipt-reference'),
        { y: 8, opacity: 0, duration: 0.3, ease: 'power2.out' },
        1.65,
      );
    },
    { scope: root, dependencies: [event.submissionReference, reduced], revertOnUpdate: true },
  );
  return (
    <section
      ref={root}
      className="brief-receipt"
      aria-label="Submitted event brief"
      data-invitation-state="complete"
    >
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
      <div className="invitation-stage">
        <div className="invitation-envelope-back" aria-hidden="true" />
        <article className="receipt-card invitation-card">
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
        </article>
        <div className="invitation-left-fold" aria-hidden="true" />
        <div className="invitation-right-fold" aria-hidden="true" />
        <div className="invitation-envelope-front" aria-hidden="true" />
        <div className="invitation-envelope-flap" aria-hidden="true" />
        <div className="invitation-wax-seal" aria-hidden="true">
          A
        </div>
      </div>
      <p className="receipt-reference" aria-live="polite">
        Reference <strong>{event.submissionReference}</strong>
      </p>
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className="button secondary"
        disabled={downloading}
        onClick={async () => {
          setDownloading(true);
          setError('');
          try {
            await downloadInvitation(event);
          } catch (error) {
            setError(
              error instanceof Error ? error.message : 'The invitation cannot download. Try again.',
            );
          } finally {
            setDownloading(false);
          }
        }}
      >
        {downloading ? 'Preparing the image…' : 'Download as image'}
      </button>
      <a className="button primary" href="#home">
        Back to home
      </a>
      <a className="text-button" href="#events">
        My saved briefs
      </a>
    </section>
  );
}
