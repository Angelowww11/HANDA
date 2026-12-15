import { useEffect, useRef, useState, type CSSProperties } from 'react';

const stages = [
  ['Occasion', 'Set your date, guest count and starting package.'],
  ['Style', 'Choose the colours and atmosphere of your celebration.'],
  ['Venue', 'Choose the banquet hall or enter an external venue.'],
  ['Inspiration', 'Collect photographs and details for your design.'],
  ['Contact', 'Add the contact information for your event.'],
  ['Review', 'Check your brief before opening your planning workspace.'],
];
export function PlanningStages() {
  return (
    <section className="venue-details venue-planning-index" aria-labelledby="venue-details-title">
      <header>
        <span className="venue-kicker">PLANNING YOUR EVENT</span>
        <h2 id="venue-details-title">
          From the first idea
          <br />
          <em>to your event brief.</em>
        </h2>
        <p>
          Shape the details at your own pace. Your brief opens the design studio, quotations,
          agreements and payment records.
        </p>
        <a className="venue-pill" href="#create">
          Start your brief <span aria-hidden="true">↗</span>
        </a>
      </header>
      <ol>
        {stages.map(([name, copy], i) => (
          <li key={name}>
            <span className="planning-index-number" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <div>
              <h3>{name}</h3>
              <p>{copy}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const isoLocal = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
function partsUntil(start: Date, date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const [year, month, day] = date.split('-').map(Number);
  const end = Date.UTC(year, month - 1, day);
  const base = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  if (end < base || !Number.isFinite(end)) return null;
  let months = (year - start.getFullYear()) * 12 + month - 1 - start.getMonth();
  const anniversary = (n: number) =>
    Date.UTC(
      start.getFullYear(),
      start.getMonth() + n,
      Math.min(
        start.getDate(),
        new Date(Date.UTC(start.getFullYear(), start.getMonth() + n + 1, 0)).getUTCDate(),
      ),
    );
  if (anniversary(months) > end) months--;
  return [Math.floor(months / 12), months % 12, Math.round((end - anniversary(months)) / 86400000)];
}
export function DateCountdown() {
  const [today, setToday] = useState(() => new Date());
  const [date, setDate] = useState(() => {
    try {
      return localStorage.getItem('handa.countdown.date') || '';
    } catch {
      return '';
    }
  });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      const now = new Date();
      setToday(now);
      clearTimeout(timer);
      timer = setTimeout(
        refresh,
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() -
          now.getTime() +
          100,
      );
    };
    refresh();
    window.addEventListener('focus', refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const targetDate = date || isoLocal(new Date(today.getFullYear() + 1, 0, 1));
  const parts = partsUntil(today, targetDate);
  return (
    <div className="celebration-countdown">
      <label>
        <span className="venue-kicker">
          {date ? 'COUNTDOWN TO YOUR EVENT' : 'COUNTDOWN TO NEW YEAR'}
        </span>
        <input
          aria-label="Your celebration date"
          type="date"
          min={isoLocal(today)}
          value={targetDate}
          onChange={(e) => {
            const value = e.target.value;
            setDate(value);
            try {
              localStorage.setItem('handa.countdown.date', value);
            } catch {
              /* The selection still works for this visit. */
            }
          }}
        />
      </label>
      <div className="countdown-digits" role="status" aria-live="polite">
        {['Years', 'Months', 'Days'].map((label, i) => (
          <span key={label}>
            <b key={parts?.[i] ?? '-'}>{parts ? String(parts[i]).padStart(2, '0') : '––'}</b>
            <small>{label}</small>
          </span>
        ))}
      </div>
      {date && !parts && <span role="status">Choose today or a future date.</span>}
    </div>
  );
}
export function FooterSignature() {
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const watch = new IntersectionObserver(
      ([entry]) => node.toggleAttribute('data-visible', entry.isIntersecting),
      { threshold: 0.1 },
    );
    watch.observe(node);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const accents: Animation[] = [];
    const settle = () => {
      accents.splice(0).forEach((animation) => animation.cancel());
    };
    const illuminate = () => {
      if (reduce.matches || !node.hasAttribute('data-visible')) return;
      settle();
      node.querySelectorAll('.signature-letter').forEach((letter, i) => {
        accents.push(
          letter.animate([{ color: 'inherit' }, { color: '#b4c2ad' }, { color: 'inherit' }], {
            duration: 520,
            delay: i * 35,
            easing: 'ease-in-out',
          }),
        );
      });
    };
    node.addEventListener('pointerenter', illuminate);
    node.addEventListener('focus', illuminate);
    reduce.addEventListener('change', settle);
    return () => {
      watch.disconnect();
      settle();
      node.removeEventListener('pointerenter', illuminate);
      node.removeEventListener('focus', illuminate);
      reduce.removeEventListener('change', settle);
    };
  }, []);
  return (
    <a
      ref={ref}
      href="#home"
      className="venue-footer-wordmark signature-lettering"
      aria-label="Alberto’s — back to top"
    >
      {Array.from('ALBERTO’S').map((c, i) => (
        <span
          aria-hidden="true"
          className="signature-letter"
          style={{ '--letter-delay': i * 48 + 'ms' } as CSSProperties}
          key={i}
        >
          <i>{c}</i>
        </span>
      ))}
    </a>
  );
}
