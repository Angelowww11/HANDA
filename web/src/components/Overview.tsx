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
import { EventPhoto } from './EventPhoto';
import { slideChange } from '../services/motion';
import { dateLabel, statusLabel, quoteCurrent } from '../domain/engine';
import { occasionStyle } from '../domain/occasion';
import type { EventRecord, View } from '../domain/types';
type Props = {
  events: EventRecord[];
  event: EventRecord;
  onNavigate: (v: View, id?: string) => void;
  onCreate: () => void;
};
export function Overview({ events, event: selectedEvent, onNavigate, onCreate }: Props) {
  const [featuredId, setFeaturedId] = useState(selectedEvent.id);
  const event = events.find((item) => item.id === featuredId) ?? selectedEvent;
  const featuredIndex = events.findIndex((item) => item.id === event.id);
  const changeFeatured = (direction: number) => {
    void slideChange(
      () => setFeaturedId(events[(featuredIndex + direction + events.length) % events.length].id),
      { target: '.hero', effect: 'gallery', direction: direction < 0 ? 'back' : 'forward' },
    );
  };
  const [month, setMonth] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });
  const [day, setDay] = useState(() => new Date().getDate());
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const start = month.getDay();
  const matching = events.filter(
    (e) =>
      e.date ===
      `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
  );
  const steps = [
    { label: 'Confirm your event brief', done: event.briefConfirmed, view: 'studio' },
    { label: 'Make the space your own', done: quoteCurrent(event), view: 'studio' },
    {
      label: 'Review your quotation',
      done: quoteCurrent(event) && !!event.quote?.customerAccepted,
      view: 'quotes',
    },
    {
      label: 'Confirm your agreement',
      done: !!event.agreement?.customerSigned && !!event.agreement?.ownerSigned,
      view: 'agreements',
    },
  ] as const;
  return (
    <>
      <PageHeading
        eyebrow="ALBERTO’S BANQUET HALL · YOUR OCCASIONS"
        title="Beautiful events start here."
        description="Plan, design, quote, and manage your event with Alberto’s Banquet Hall."
        action={
          <button className="button primary" onClick={onCreate}>
            <Plus size={18} /> Create an event
          </button>
        }
      />
      <div className="overview-grid">
        <div>
          <div className="hero" style={occasionStyle(event)}>
            <EventPhoto key={event.id} type={event.type} className="hero-photo" priority />
            <div className="hero-content" key={'copy-' + event.id}>
              <span className="hero-kicker">AN OCCASION TO REMEMBER</span>
              <h2>
                {event.name}
                <br />
                <em>{event.type === 'Wedding' ? 'Wedding' : event.type}</em>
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
              <button className="button primary" onClick={() => onNavigate('studio', event.id)}>
                Continue planning <ArrowRight size={17} />
              </button>
            </div>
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
                onClick={() => onNavigate('studio', e.id)}
              >
                <div className="event-name">
                  <div className={`event-thumb thumb-${i % 3}`}>
                    <EventPhoto type={e.type} />
                  </div>
                  <div>
                    <strong>{e.name}</strong>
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
                  <Badge tone={e.agreement?.customerSigned ? 'green' : 'gold'}>
                    {statusLabel(e)}
                  </Badge>
                </div>
                <ChevronRight size={17} />
              </button>
            ))}
          </div>
        </div>
        <aside className="overview-aside">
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
            <h3>{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</h3>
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
                  onClick={() => setDay(n)}
                >
                  {n}
                </button>
              );
            })}
          </div>
          <div className="calendar-note">
            {matching.length
              ? matching.map((e) => (
                  <button
                    className="text-button"
                    key={e.id}
                    onClick={() => onNavigate('studio', e.id)}
                  >
                    {e.name}
                    <ArrowRight size={14} />
                  </button>
                ))
              : 'No celebrations on this date.'}
          </div>
          <div className="next-steps">
            <div className="overview-progress">
              <span>
                {steps.filter((s) => s.done).length} of {steps.length} planning steps complete
              </span>
              <div className="wizard-track">
                <span
                  style={{
                    transform: `scaleX(${steps.filter((s) => s.done).length / steps.length})`,
                  }}
                />
              </div>
            </div>
            <span className="eyebrow">ONE STEP AT A TIME</span>
            <h2>Up next</h2>
            {steps.map((s, i) => (
              <button
                className={`step ${s.done ? 'complete' : ''}`}
                key={s.label}
                onClick={() => onNavigate(s.view, event.id)}
              >
                <span className="step-number">
                  {s.done ? <Check size={13} /> : String(i + 1).padStart(2, '0')}
                </span>
                <span>{s.label}</span>
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
          <div className="concierge-note">
            <span className="eyebrow">MADE FOR YOUR OCCASION</span>
            <h3>A little inspiration goes a long way.</h3>
            <p>Explore the catalog and build a space that feels like you.</p>
            <button className="text-button" onClick={() => onNavigate('studio')}>
              Visit the design studio <ArrowUpRight size={16} />
            </button>
          </div>
        </aside>
      </div>
    </>
  );
}
