import { useEffect, useRef, useState } from 'react';
import {
  businessDate,
  businessHistory,
  formatDurationPart,
  formatOpeningDate,
  nextBusinessMidnight,
  operatingDuration,
} from './businessHistory';
import './venue-editorial.css';

function RollingNumber({ value }: { value: number }) {
  const field = formatDurationPart(value);
  return (
    <b className="venue-register" aria-hidden="true">
      {Array.from(field).map((char, i) => {
        const n = Number(char);
        return (
          <span className="register-cell" key={field.length - i}>
            <span className="register-stack" key={char}>
              <i>{(n + 8) % 10}</i>
              <i>{(n + 9) % 10}</i>
              <i>{char}</i>
            </span>
          </span>
        );
      })}
    </b>
  );
}

export function BusinessHistoryCounter() {
  const [today, setToday] = useState(businessDate);
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      setToday(businessDate());
      clearTimeout(timer);
      timer = setTimeout(tick, nextBusinessMidnight());
    };
    tick();
    window.addEventListener('focus', tick);
    const observer = new IntersectionObserver(
      ([entry]) => host.current?.toggleAttribute('data-visible', entry.isIntersecting),
      { threshold: 0.2 },
    );
    if (host.current) observer.observe(host.current);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', tick);
      observer.disconnect();
    };
  }, []);
  const duration = businessHistory.foundedOn
    ? operatingDuration(businessHistory.foundedOn, today)
    : null;
  const values = duration ?? [businessHistory.confirmedYears];
  const units = ['years', 'months', 'days'];
  return (
    <div
      className="venue-countdown venue-business-history"
      ref={host}
      data-precision={duration ? 'day' : 'year'}
    >
      <div className="venue-history-caption">
        <span className="venue-kicker">OUR STORY, STILL UNFOLDING</span>
        <span>Years of making memories.</span>
        <p>
          {duration && businessHistory.foundedOn
            ? `Celebrating together since ${formatOpeningDate(businessHistory.foundedOn)}.`
            : 'Fifteen years of celebrations. And counting.'}
        </p>
        {businessHistory.provisional && <small>Provisional opening date.</small>}
        {!duration && <small>The exact opening date is being confirmed.</small>}
      </div>
      <div className="venue-countdown-values" aria-hidden="true">
        {values.map((value, i) => (
          <div key={units[i]}>
            <RollingNumber value={value} />
            <small>
              {units[i]} {duration ? '' : 'of celebrations'}
            </small>
          </div>
        ))}
      </div>
      <span role="status" className="editorial-sr">
        {duration
          ? duration
              .map((n, i) => `${n} ${units[i].slice(0, -1)}${n === 1 ? '' : 's'}`)
              .join(', ') + ' of business operation.'
          : `${businessHistory.confirmedYears} years of business operation. The exact opening date is being confirmed.`}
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
