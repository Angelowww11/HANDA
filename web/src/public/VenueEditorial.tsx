import { useEffect, useRef, useState } from 'react';
import './venue-editorial.css';

const DATE_KEY = 'handa.countdown.date';
const pad = (n: number) => String(n).padStart(2, '0');
const localDate = (d: Date) => [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');

function remaining(start: Date, target: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(target)) return null;
  const [year, month, day] = target.split('-').map(Number);
  const end = Date.UTC(year, month - 1, day);
  const base = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  if (
    end < base ||
    !Number.isFinite(end) ||
    month < 1 ||
    month > 12 ||
    new Date(end).getUTCDate() !== day
  )
    return null;
  const anniversary = (months: number) =>
    Date.UTC(
      start.getFullYear(),
      start.getMonth() + months,
      Math.min(
        start.getDate(),
        new Date(Date.UTC(start.getFullYear(), start.getMonth() + months + 1, 0)).getUTCDate(),
      ),
    );
  let months = (year - start.getFullYear()) * 12 + month - start.getMonth() - 1;
  if (anniversary(months) > end) months--;
  return [Math.floor(months / 12), months % 12, Math.round((end - anniversary(months)) / 86400000)];
}

function RollingNumber({ value }: { value: number | null }) {
  const field = value === null ? '––' : pad(value);
  return (
    <b className="venue-register" aria-hidden="true">
      {Array.from(field).map((char, i) => {
        const n = Number(char);
        return (
          <span className="register-cell" key={field.length - i}>
            <span className="register-stack" key={char}>
              <i>{isNaN(n) ? char : (n + 8) % 10}</i>
              <i>{isNaN(n) ? char : (n + 9) % 10}</i>
              <i>{char}</i>
            </span>
          </span>
        );
      })}
    </b>
  );
}

export function EventCountdown() {
  const [today, setToday] = useState(() => new Date());
  const [date, setDate] = useState(() => {
    try {
      return localStorage.getItem(DATE_KEY) || '';
    } catch {
      return '';
    }
  });
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const now = new Date();
      setToday(now);
      clearTimeout(timer);
      timer = setTimeout(
        tick,
        new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() -
          now.getTime() +
          50,
      );
    };
    tick();
    window.addEventListener('focus', tick);
    const observer = new IntersectionObserver(([entry]) =>
      host.current?.toggleAttribute('data-visible', entry.isIntersecting),
    );
    if (host.current) observer.observe(host.current);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', tick);
      observer.disconnect();
    };
  }, []);
  const values = remaining(today, date);
  return (
    <div className="venue-countdown" ref={host}>
      <label>
        <span className="venue-kicker">COUNTDOWN TO YOUR CELEBRATION</span>
        <span>Choose your event date</span>
        <input
          aria-label="Your celebration date"
          type="date"
          min={localDate(today)}
          value={date}
          onChange={(e) => {
            const selected = e.currentTarget.value;
            setDate(selected);
            try {
              localStorage.setItem(DATE_KEY, selected);
            } catch {
              /* Keep this visit's selection. */
            }
          }}
        />
      </label>
      <div className="venue-countdown-values" aria-hidden="true">
        {['years', 'months', 'days'].map((unit, i) => (
          <div key={unit}>
            <RollingNumber value={values?.[i] ?? null} />
            <small>{unit}</small>
          </div>
        ))}
      </div>
      <span role="status" className={date && !values ? 'countdown-error' : 'editorial-sr'}>
        {values
          ? values
              .map((v, i) => v + ' ' + ['year', 'month', 'day'][i] + (v === 1 ? '' : 's'))
              .join(', ') + ' until your event.'
          : date
            ? 'Choose today or a future date.'
            : 'Choose a date to see your countdown.'}
      </span>
    </div>
  );
}

const name = 'ALBERTO’S';
// Each alternate fits inside its final letter's existing space.
const alternates = ['VA', 'IL', 'PB', 'FE', 'PR', 'IT', 'CO', '’', 'IS'];
export function FooterWordmark() {
  const host = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const node = host.current;
    if (!node) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const slots = Array.from(node.querySelectorAll<HTMLElement>('[data-letter]'));
    let raf = 0,
      inView = false;
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      slots.forEach((slot, i) => {
        slot.textContent = name[i];
      });
      node.removeAttribute('data-decoding');
    };
    const play = () => {
      if (raf || !inView || reduced.matches || document.hidden) return;
      node.setAttribute('data-decoding', '');
      const start = performance.now();
      const step = (time: number) => {
        const elapsed = time - start;
        slots.forEach((slot, i) => {
          const local = elapsed - i * 40;
          const letter =
            name[i] === '’' || local < 0 || local > 240
              ? name[i]
              : alternates[i][Math.floor(local / 75) % alternates[i].length];
          if (slot.textContent !== letter) slot.textContent = letter;
        });
        if (elapsed > 600) stop();
        else raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView) play();
        else stop();
      },
      { threshold: 0.2 },
    );
    observer.observe(node);
    node.addEventListener('pointerenter', play);
    node.addEventListener('focus', play);
    reduced.addEventListener('change', stop);
    document.addEventListener('visibilitychange', stop);
    return () => {
      observer.disconnect();
      stop();
      node.removeEventListener('pointerenter', play);
      node.removeEventListener('focus', play);
      reduced.removeEventListener('change', stop);
      document.removeEventListener('visibilitychange', stop);
    };
  }, []);
  return (
    <a
      ref={host}
      href="#home"
      className="venue-footer-wordmark venue-signature"
      aria-label="Alberto’s — back to top"
    >
      <span className="signature-overlay" aria-hidden="true">
        {Array.from(name, (c, i) => (
          <span className="signature-slot" key={i}>
            <i>{c}</i>
            <b data-letter>{c}</b>
          </span>
        ))}
      </span>
    </a>
  );
}
