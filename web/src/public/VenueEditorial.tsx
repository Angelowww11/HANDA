import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  businessHistory,
  formatDurationPart,
  formatOpeningDate,
  operatingClock,
} from './businessHistory';
import './venue-editorial.css';
import './business-clock.css';

const RollingDigit = memo(function RollingDigit({ char }: { char: string }) {
  const previous = useRef(char);
  const old = previous.current;
  const changed = old !== char;
  useLayoutEffect(() => {
    previous.current = char;
  }, [char]);
  return (
    <span className="register-cell">
      <span className="register-stack" key={char} data-roll={changed ? 'tick' : 'entrance'}>
        <i>{changed ? (Number(old) + 9) % 10 : (Number(char) + 8) % 10}</i>
        <i>{changed ? old : (Number(char) + 9) % 10}</i>
        <i>{char}</i>
      </span>
    </span>
  );
});

const RollingNumber = memo(function RollingNumber({ value }: { value: number }) {
  const field = formatDurationPart(value);
  return (
    <b className="venue-register" aria-hidden="true">
      {Array.from(field).map((char, i) => (
        <RollingDigit char={char} key={field.length - i} />
      ))}
    </b>
  );
});

export function BusinessHistoryCounter() {
  const [now, setNow] = useState(() => new Date());
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let visible = false;
    const tick = () => {
      clearTimeout(timer);
      const time = new Date();
      setNow(time);
      if (visible && !document.hidden) {
        timer = setTimeout(tick, 1000 - (time.getTime() % 1000) + 12);
      }
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        host.current?.toggleAttribute('data-visible', visible);
        tick();
      },
      { threshold: 0.1 },
    );
    if (host.current) observer.observe(host.current);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
      observer.disconnect();
    };
  }, []);
  const duration = businessHistory.foundedOn
    ? operatingClock(businessHistory.foundedOn, now)
    : null;
  const values = duration ?? [businessHistory.confirmedYears];
  const units = ['years', 'months', 'days', 'hours', 'minutes', 'seconds'];
  const describe = (values: number[]) =>
    values.map((n, i) => `${n} ${units[i].slice(0, -1)}${n === 1 ? '' : 's'}`).join(', ');
  const summary = duration
    ? describe(duration.slice(0, 3)) + ' of business operation.'
    : `${businessHistory.confirmedYears} years of business operation. The exact opening date is being confirmed.`;
  return (
    <div
      className="venue-countdown venue-business-history"
      ref={host}
      data-precision={duration ? 'second' : 'year'}
    >
      <div className="venue-history-caption">
        <div>
          <span className="venue-kicker">OUR STORY, STILL UNFOLDING</span>
          <h3>
            Years of making <em>memories.</em>
          </h3>
        </div>
        <div className="venue-history-origin">
          <p>
            {duration && businessHistory.foundedOn
              ? `Celebrating together since ${formatOpeningDate(businessHistory.foundedOn)}.`
              : 'Fifteen years of celebrations. And counting.'}
          </p>
          {businessHistory.provisional && (
            <small>Provisional opening date · midnight, Manila time.</small>
          )}
          {!duration && <small>The exact opening date is being confirmed.</small>}
        </div>
      </div>
      <div
        className="venue-countdown-values venue-clock-register"
        role="timer"
        aria-live="off"
        aria-label={duration ? `${describe(duration)} of business operation.` : summary}
      >
        {values.map((value, i) => (
          <div
            key={units[i]}
            data-clock-unit={units[i]}
            data-calendar-unit={i < 3 ? '' : undefined}
            aria-hidden="true"
          >
            <RollingNumber value={value} />
            <small>
              {units[i]} {duration ? '' : 'of celebrations'}
            </small>
          </div>
        ))}
      </div>
      <span role="status" className="editorial-sr">
        {summary}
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
          const local = elapsed - i * 110;
          const letter =
            name[i] === '’' || local < 0 || local > 950
              ? name[i]
              : alternates[i][Math.floor(local / 160) % alternates[i].length];
          if (slot.textContent !== letter) slot.textContent = letter;
        });
        if (elapsed > 1900) stop();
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
