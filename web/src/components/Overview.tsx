import { useState } from 'react';
import {
  Plus,
  ArrowRight,
  CalendarDays,
  Users,
  ChevronLeft,
  ChevronRight,
  Check,
  ArrowUpRight,
} from 'lucide-react';
import { Badge, PageHeading } from './ui';
import { BriefPhotograph } from './BriefPhotograph';
import { EventPhoto } from './EventPhoto';
import { slideChange } from '../services/motion';
import { dateLabel, statusLabel, seatCount } from '../domain/engine';
import { planningStages } from './EventJourney';
import { occasionStyle } from '../domain/occasion';
import type { EventRecord, View } from '../domain/types';
type Props = {
  events: EventRecord[];
  event: EventRecord;
  onNavigate: (v: View, id?: string) => void;
  onCreate: () => void;
  realAccount: boolean;
};
export function eventFinalized(event: EventRecord, realAccount: boolean) {
  return realAccount
    ? Boolean(event.submissionReference)
    : Boolean(event.agreement?.customerSigned && event.agreement.ownerSigned);
}

export function eventStatus(event: EventRecord, realAccount: boolean) {
  if (realAccount) return event.submissionReference ? 'Submitted' : 'Draft';
  return statusLabel(event);
}

export function eventDestination(event: EventRecord, realAccount: boolean) {
  return realAccount && !event.submissionReference ? 'create' : 'studio';
}

export function Overview({
  events,
  event: selectedEvent,
  onNavigate,
  onCreate,
  realAccount,
}: Props) {
  const [featuredId, setFeaturedId] = useState(selectedEvent.id);
  const event = events.find((item) => item.id === featuredId) ?? selectedEvent;
  const featuredIndex = events.findIndex((item) => item.id === event.id);
  const changeFeatured = (direction: number) => {
    void slideChange(
      () => setFeaturedId(events[(featuredIndex + direction + events.length) % events.length].id),
      { target: '.hero', effect: 'gallery', direction: direction < 0 ? 'back' : 'forward' },
    );
  };
  const openEvent = (target: EventRecord) =>
    onNavigate(eventDestination(target, realAccount), target.id);
  const eventName = event.name.trim() || 'Untitled event';
  return (
    <>
      <PageHeading
        eyebrow="ALBERTO’S BANQUET HALL · YOUR OCCASIONS"
        title="Beautiful events start here."
        action={
          <button className="button primary" onClick={onCreate}>
            <Plus size={18} /> Create an event
          </button>
        }
      />
      <div className="overview-grid">
        <div className="hero" style={occasionStyle(event)}>
          <BriefPhotograph type={event.type} featured />
          <div className="hero-content" key={'copy-' + event.id}>
            <span className="hero-kicker">{eventStatus(event, realAccount)}</span>
            <h2>
              {eventName}
              <br />
              <em>{event.type}</em>
            </h2>
            <div className="hero-details">
              <span>
                <CalendarDays size={16} />
                {dateLabel(event.date)}
              </span>
              <span>
                <Users size={16} />
                {event.guests} guests
              </span>
            </div>
            <button className="button primary" onClick={() => openEvent(event)}>
              {realAccount
                ? event.submissionReference
                  ? 'View layout'
                  : 'Resume brief'
                : 'Continue planning'}{' '}
              <ArrowRight size={17} />
            </button>
          </div>
          {event.date && (
            <div className="hero-date-stamp" aria-label={`Event date: ${dateLabel(event.date)}`}>
              <small>SAVE THE DATE</small>
              <strong>{event.date.slice(8, 10)}</strong>
              <span>
                {new Date(event.date + 'T12:00:00Z').toLocaleDateString('en-PH', {
                  month: 'short',
                  year: 'numeric',
                  timeZone: 'UTC',
                })}
              </span>
            </div>
          )}
          <div className="occasion-stripe" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <span className="image-caption">Illustrative venue imagery</span>
          {events.length > 1 && (
            <div className="hero-event-switcher" aria-label="Browse your celebrations">
              <button aria-label="Previous celebration" onClick={() => changeFeatured(-1)}>
                <ChevronLeft size={17} />
              </button>
              <span aria-live="polite">
                {String(featuredIndex + 1).padStart(2, '0')} /{' '}
                {String(events.length).padStart(2, '0')}
              </span>
              <button aria-label="Next celebration" onClick={() => changeFeatured(1)}>
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </div>
        <NextAction event={event} onNavigate={onNavigate} realAccount={realAccount} />
        <div className="celebration-summary">
          <div className="section-heading">
            <h2>Your celebrations</h2>
            <button className="text-button" onClick={() => onNavigate('events')}>
              View all events <ArrowUpRight size={16} />
            </button>
          </div>
          <div className="event-table">
            <div className="event-table-head">
              <span>EVENT</span>
              <span>DATE & GUESTS</span>
              <span>PROGRESS</span>
              <span />
            </div>
            {events.slice(0, 4).map((e, i) => (
              <button
                className="event-row"
                key={e.id}
                style={occasionStyle(e)}
                onClick={() => openEvent(e)}
              >
                <div className="event-name">
                  <div className={`event-thumb thumb-${i % 3}`}>
                    <EventPhoto type={e.type} />
                  </div>
                  <div>
                    <strong>{e.name.trim() || 'Untitled event'}</strong>
                    <small>
                      {e.type}{' '}
                      <i className="event-palette-dots" aria-hidden="true">
                        <b />
                        <b />
                        <b />
                      </i>
                    </small>
                  </div>
                </div>
                <div className="event-date">
                  {dateLabel(e.date)}
                  <small>{e.guests} guests</small>
                </div>
                <div>
                  <Badge tone={eventFinalized(e, realAccount) ? 'green' : 'gold'}>
                    {eventStatus(e, realAccount)}
                  </Badge>
                </div>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </div>
        <EventCalendar key={event.id} event={event} events={events} openEvent={openEvent} />
      </div>
    </>
  );
}

function NextAction({
  event,
  onNavigate,
  realAccount,
}: Pick<Props, 'event' | 'onNavigate' | 'realAccount'>) {
  const seats = seatCount(event.placements);
  if (realAccount) {
    return (
      <aside className="planning-note" aria-live="polite">
        <span className="eyebrow">
          {event.submissionReference ? 'Submitted brief' : 'Private draft'}
        </span>
        <h2>{event.submissionReference || 'Finish your brief'}</h2>
        <p>
          {event.submissionReference
            ? 'Keep this reference for the venue team. Open the event brief in the studio to see your receipt.'
            : 'Resume your brief to review your details and room layout. The venue team can see your brief only after you submit it.'}
        </p>
        <p>
          {seats} seats in the layout · {event.guests} guests
        </p>
      </aside>
    );
  }
  const labels = {
    studio: 'Plan the room',
    quotes: event.quote ? 'Review the quotation' : 'Get a quotation',
    agreements: 'Confirm the agreement',
    payments: 'Check payments',
  };
  const stages = planningStages(event);
  const steps = [
    { label: 'Confirm the event brief', done: event.briefConfirmed, view: 'studio' },
    ...stages.map((stage) => ({ ...stage, label: labels[stage.view] })),
  ] as const;
  const next = steps.find((step) => !step.done);
  const completed = steps.filter((step) => step.done).length;
  return (
    <aside className="next-steps" aria-label="Planning checklist">
      <div aria-live="polite">
        <span className="eyebrow">
          {completed} of {steps.length} steps complete
        </span>
        <h2>Your event plan</h2>
        <p>
          {seats} seats in the layout · {event.guests} guests
        </p>
        <div className="wizard-track">
          <span style={{ transform: `scaleX(${completed / steps.length})` }} />
        </div>
      </div>
      {steps.map((step, index) => (
        <button
          className={`step ${step.done ? 'complete' : ''}`}
          key={step.label}
          aria-current={next === step ? 'step' : undefined}
          onClick={() => onNavigate(step.view, event.id)}
        >
          <span className="step-number">
            {step.done ? <Check size={13} aria-label="Complete" /> : index + 1}
          </span>
          <span>{step.label}</span>
          {next === step && <small>Next</small>}
          <ChevronRight size={15} />
        </button>
      ))}
    </aside>
  );
}

function EventCalendar({
  event,
  events,
  openEvent,
}: Pick<Props, 'events' | 'event'> & { openEvent: (event: EventRecord) => void }) {
  const [month, setMonth] = useState(() => {
    const initialDate = event.date ? new Date(event.date + 'T12:00:00') : new Date();
    return new Date(initialDate.getFullYear(), initialDate.getMonth(), 1);
  });
  const [day, setDay] = useState(() =>
    event.date ? Number(event.date.slice(-2)) : new Date().getDate(),
  );
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const start = month.getDay();
  const matching = events.filter(
    (e) =>
      e.date ===
      `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  );
  return (
    <aside className="event-calendar" aria-label="Event calendar">
      <div className="calendar-heading">
        <button
          className="icon-button"
          aria-label="Previous month"
          onClick={() => {
            setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1));
            setDay(1);
          }}
        >
          <ChevronLeft size={18} />
        </button>
        <h3 aria-live="polite">
          {month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}
        </h3>
        <button
          className="icon-button"
          aria-label="Next month"
          onClick={() => {
            setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1));
            setDay(1);
          }}
        >
          <ChevronRight size={18} />
        </button>
      </div>
      <div className="calendar-grid">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <span className="day-name" key={i}>
            {d}
          </span>
        ))}
        {Array.from({ length: start }, (_, i) => (
          <span key={`blank${i}`} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const n = i + 1;
          const hasEvent = events.some(
            (e) =>
              e.date ===
              `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(n).padStart(2, '0')}`,
          );
          return (
            <button
              key={n}
              className={`${n === day ? 'selected' : ''} ${hasEvent ? 'has-event' : ''}`}
              aria-label={`${month.toLocaleDateString('en', { month: 'long' })} ${n}${hasEvent ? ', event scheduled' : ''}`}
              aria-pressed={n === day}
              onClick={() => setDay(n)}
            >
              {n}
            </button>
          );
        })}
      </div>
      <div className="calendar-note" aria-live="polite">
        {matching.length
          ? matching.map((e) => (
              <button className="text-button" key={e.id} onClick={() => openEvent(e)}>
                {e.name.trim() || 'Untitled event'}
                <ArrowRight size={14} />
              </button>
            ))
          : 'No celebrations on this date.'}
      </div>
    </aside>
  );
}
