import { useEffect, useRef, useState } from 'react';
import { briefApi, BriefApiError, type CloudBrief } from '../services/briefApi';
import { currentSession } from '../services/auth';
import { fromEventBrief } from '../domain/brief';
import { dateLabel, seatCount } from '../domain/engine';
import { downloadPhoto } from '../services/cloudPhotos';
import { MiniPlan } from './MiniPlan';
import './staff-page.css';
type Summary = {
  id: string;
  reference: string;
  status: string;
  name: string;
  occasion: string;
  date: string;
  guestCount: number;
};
const accessFailure = (error: unknown) =>
  (error instanceof BriefApiError && [401, 403].includes(error.status)) ||
  ['auth/user-disabled', 'auth/user-token-expired', 'auth/invalid-user-token'].includes(
    String((error as { code?: string })?.code ?? ''),
  );
export default function StaffPage() {
  const [allowed, setAllowed] = useState(false),
    [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('Checking staff access…');
  const [records, setRecords] = useState<Summary[]>([]),
    [cursor, setCursor] = useState<string | null>(null);
  const [selected, setSelected] = useState<CloudBrief | null>(null),
    [filter, setFilter] = useState('All');
  const [pictures, setPictures] = useState<{ url: string; name: string }[]>([]);
  const [verification, setVerification] = useState('');
  const requestId = useRef(0),
    heading = useRef<HTMLHeadingElement>(null);
  function clearReview() {
    requestId.current++;
    setAllowed(false);
    setRecords([]);
    setSelected(null);
    setCursor(null);
    setPictures([]);
    setBusy(false);
  }
  useEffect(() => {
    document.title = 'Staff review · HANDA';
    heading.current?.focus();
    void load();
    return () => {
      requestId.current++;
    };
  }, []);
  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    setPictures([]);
    if (selected)
      void (async () => {
        const images: { url: string; name: string }[] = [];
        for (const id of selected.brief.inspiration.photos) {
          const photo = await downloadPhoto(selected.brief.id, id);
          if (!active) return;
          const url = URL.createObjectURL(photo.blob);
          urls.push(url);
          images.push({ url, name: photo.name });
        }
        if (active) setPictures(images);
      })().catch((error: unknown) => {
        if (active) {
          if (accessFailure(error)) clearReview();
          setMessage('Some inspiration pictures cannot open. Reopen the brief to try again.');
        }
      });
    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selected?.brief.id]);
  async function load(next?: string) {
    const serial = ++requestId.current;
    const viewer = currentSession();
    setBusy(true);
    setMessage('Opening the private review list…');
    try {
      if (viewer?.mode !== 'firebase')
        throw new BriefApiError(401, 'Sign in with a staff account to open this page.');
      const { readyFirebase } = await import('../services/firebaseClient');
      const auth = await readyFirebase();
      if (auth.currentUser?.uid !== viewer.uid)
        throw new BriefApiError(401, 'Sign in again to review submitted briefs.');
      await auth.currentUser?.reload();
      await auth.currentUser?.getIdToken(true);
      const session = await briefApi<{ staff: boolean }>({ op: 'session' });
      if (!session.staff)
        throw new BriefApiError(
          403,
          'This account does not have staff access. Verify the approved staff email, then check access again.',
        );
      const result = await briefApi<{ briefs: Summary[]; cursor: string | null }>({
        op: 'briefs.list',
        ...(next ? { cursor: next } : {}),
      });
      if (serial !== requestId.current) return;
      setAllowed(true);
      setRecords((previous) => [
        ...new Map(
          (next ? [...previous, ...result.briefs] : result.briefs).map((record) => [
            record.id,
            record,
          ]),
        ).values(),
      ]);
      if (!next)
        setSelected((previous) => {
          const current = result.briefs.find((record) => record.id === previous?.brief.id);
          return previous && current
            ? { ...previous, status: current.status as CloudBrief['status'] }
            : previous;
        });
      setCursor(result.cursor);
      setMessage(result.briefs.length ? '' : 'No submitted briefs are waiting for review.');
    } catch (error) {
      if (serial !== requestId.current) return;
      if (accessFailure(error)) clearReview();
      setMessage(
        error instanceof Error ? error.message : 'The private review list cannot open. Try again.',
      );
    } finally {
      if (serial === requestId.current) setBusy(false);
    }
  }
  async function open(id: string) {
    const serial = ++requestId.current;
    setBusy(true);
    setMessage('Opening the submitted brief…');
    try {
      const result = await briefApi<CloudBrief>({ op: 'brief.get', id });
      if (serial !== requestId.current) return;
      setSelected(result);
      setMessage('');
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.staff-detail h2')?.focus());
    } catch (error) {
      if (serial === requestId.current) {
        if (accessFailure(error)) clearReview();
        setMessage(error instanceof Error ? error.message : 'This brief cannot open. Try again.');
        setBusy(false);
      }
    } finally {
      if (serial === requestId.current) setBusy(false);
    }
  }
  async function changeStatus(status: string) {
    if (!selected) return;
    const serial = ++requestId.current;
    setBusy(true);
    try {
      await briefApi({ op: 'brief.status', id: selected.brief.id, status });
      if (serial !== requestId.current) return;
      setSelected({ ...selected, status: status as CloudBrief['status'] });
      setRecords((previous) =>
        previous.map((record) =>
          record.id === selected.brief.id ? { ...record, status } : record,
        ),
      );
      setMessage(`Status saved: ${status}.`);
    } catch (error) {
      if (serial !== requestId.current) return;
      if (accessFailure(error)) clearReview();
      setMessage(error instanceof Error ? error.message : 'The status cannot save. Try again.');
      setBusy(false);
    } finally {
      if (serial === requestId.current) setBusy(false);
    }
  }
  const event = selected ? fromEventBrief(selected.brief, selected) : null;
  return (
    <main className="staff-page">
      <header>
        <a href="#home">
          <img src="./images/albertos-logo.webp" alt="Alberto’s Banquet Hall" />
        </a>
        <div>
          <span className="eyebrow">HANDA · PRIVATE WORKSPACE</span>
          <h1 ref={heading} tabIndex={-1}>
            Staff review
          </h1>
        </div>
        <a href="#events" className="text-button">
          My events
        </a>
      </header>
      <p className="staff-message" role="status">
        {message}
      </p>
      <div className="staff-controls">
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={() => void load()}
        >
          {allowed ? 'Refresh submitted briefs' : 'Check staff access'}
        </button>
        {!allowed && (
          <a href="#signin?next=staff" className="button primary">
            Sign in with a staff account
          </a>
        )}
        {!allowed && currentSession()?.mode === 'firebase' && (
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const { verifyFirebaseEmail } = await import('../services/firebaseClient');
                await verifyFirebaseEmail();
                setVerification(
                  'Verification email sent. Open its link, then check staff access again.',
                );
              } catch {
                setVerification('The verification email cannot send. Wait a minute and try again.');
              } finally {
                setBusy(false);
              }
            }}
          >
            Send email verification
          </button>
        )}
        {allowed && (
          <label>
            Filter by status
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              {['All', 'New', 'Contacted', 'Confirmed'].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
        )}
      </div>
      {verification && <p role="status">{verification}</p>}
      {allowed && (
        <div className="staff-layout">
          <section className="staff-list" aria-label="Submitted briefs">
            {records
              .filter((record) => filter === 'All' || record.status === filter)
              .map((record) => (
                <button
                  type="button"
                  key={record.id}
                  disabled={busy}
                  aria-pressed={selected?.brief.id === record.id}
                  onClick={() => void open(record.id)}
                >
                  <span>
                    {record.status} · {record.reference}
                  </span>
                  <strong>{record.name}</strong>
                  <span>
                    {dateLabel(record.date)} · {record.guestCount} guests · {record.occasion}
                  </span>
                </button>
              ))}
            {cursor && (
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => void load(cursor)}
              >
                Load more briefs
              </button>
            )}
          </section>
          {event && selected ? (
            <article className="staff-detail" aria-label="Read-only event brief">
              <span className="eyebrow">{selected.reference}</span>
              <h2 tabIndex={-1}>{event.name}</h2>
              <label>
                Review status
                <select
                  aria-label="Review status"
                  disabled={busy}
                  value={selected.status}
                  onChange={(e) => void changeStatus(e.target.value)}
                >
                  <option>New</option>
                  <option>Contacted</option>
                  <option>Confirmed</option>
                </select>
              </label>
              <p>
                Confirmed records a staff review decision. It does not create an agreement or verify
                a payment.
              </p>
              <MiniPlan event={event} />
              <p>
                {seatCount(event.placements)} seats · {event.guests} guests
              </p>
              <p>
                {event.placements
                  .filter((p) => p.tableNumber !== undefined)
                  .map((p) => `Table ${p.tableNumber}: ${p.chairCount ?? 'catalog'} chairs`)
                  .join(' · ') || 'No floor items submitted.'}
              </p>
              <dl>
                {Object.entries({
                  Occasion: event.type,
                  Date: dateLabel(event.date),
                  Guests: event.guests,
                  Package: event.packageName,
                  Theme: event.motif,
                  Venue: event.externalVenue || event.venue,
                  'Venue use': event.venueUse,
                  Setup: event.designRequest,
                  Notes: event.notes,
                  'Contact name': event.contactName,
                  Email: event.contactEmail,
                  Phone: event.contactPhone,
                  'Preferred contact': event.preferredContact,
                  Inspiration: event.referenceNotes,
                }).map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value || 'Not provided'}</dd>
                  </div>
                ))}
              </dl>
              <div className="receipt-colours">
                {event.palette?.map((colour) => (
                  <i key={colour} style={{ backgroundColor: colour }} />
                ))}
              </div>
              <div className="staff-inspiration">
                {event.inspirationLinks?.map((link) => (
                  <a key={link} href={link} target="_blank" rel="noreferrer">
                    {link}
                  </a>
                ))}
                {pictures.map((picture) => (
                  <figure key={picture.url}>
                    <a href={picture.url} target="_blank" rel="noreferrer">
                      <img src={picture.url} alt={`Reference: ${picture.name}`} />
                    </a>
                    <figcaption>{picture.name}</figcaption>
                  </figure>
                ))}
              </div>
            </article>
          ) : (
            <p className="staff-detail">
              Select a submitted brief to review its details and floor plan.
            </p>
          )}
        </div>
      )}
    </main>
  );
}
