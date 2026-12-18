import { useRef, useState, useLayoutEffect, useEffect, type CSSProperties } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { EventPhoto } from '../components/EventPhoto';
import './moodboard-constellation.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);
const photographs = [
  {
    type: 'Wedding',
    title: 'Weddings',
    note: 'An evening for your forever.',
    description:
      'An aisle, your favourite people, and a room that feels like you. Imagine your ceremony and reception in one beautifully considered setting.',
  },
  {
    type: 'Debut',
    title: 'Debuts',
    note: 'Your next chapter.',
    description:
      'From the first entrance to the final dance. Bring your colours, your personality, and your biggest ideas to your eighteenth.',
  },
  {
    type: 'Birthday',
    title: 'Celebrations',
    note: 'Every reason to celebrate.',
    description:
      'Birthdays, anniversaries, and family milestones. Make space for the people who turn an occasion into a memory.',
  },
  {
    type: 'Corporate',
    title: 'Gatherings',
    note: 'Bring everyone together.',
    description:
      'A fresh setting for your next company gathering. Plan the seating, the programme, and the moments between.',
  },
  {
    type: 'Family gathering',
    title: 'Together at the table',
    note: 'A place for your people.',
    description:
      'A relaxed gathering with the people who know you best. Explore warm wood, soft linen, and flowers that make the room feel personal.',
  },
  {
    type: 'Wedding',
    title: 'The little details',
    note: 'Make the setting yours.',
    description:
      'Candlelight, flowers, and the finishing touches. Keep your favourite ideas together as you imagine your celebration.',
    detail: true,
  },
  {
    type: 'Debut',
    title: 'A grand entrance',
    note: 'Set the scene.',
    description:
      'A backdrop for the first entrance and the photographs you will keep. Shape the room around your own colours and story.',
    detail: true,
  },
  {
    type: 'Birthday',
    title: 'A softer palette',
    note: 'Find your colours.',
    description:
      'Muted greens, warm ivory, and a little celebration. Save the colours that feel right for your occasion.',
    detail: true,
  },
];
type Flight = { image: HTMLImageElement; from: DOMRect; ratio: number; to?: DOMRect };
const frame = (image: HTMLImageElement): Flight => ({
  image: image.cloneNode() as HTMLImageElement,
  from: image.getBoundingClientRect(),
  ratio:
    (image.naturalWidth || Number(image.getAttribute('width')) || 1440) /
    (image.naturalHeight || Number(image.getAttribute('height')) || 810),
});

// Move only the horizontal strip. scrollIntoView can also move the open dialog
// and invalidate the photograph coordinates during the exchange.
function revealThumbnail(viewer: HTMLDialogElement, index: number) {
  const strip = viewer.querySelector<HTMLElement>('.constellation-viewer-nav');
  const button = strip?.querySelector<HTMLButtonElement>(`[data-photo-index="${index}"]`);
  if (!strip || !button) return;
  const bounds = strip.getBoundingClientRect();
  const card = button.getBoundingClientRect();
  if (card.left < bounds.left) strip.scrollLeft += card.left - bounds.left;
  else if (card.right > bounds.right) strip.scrollLeft += card.right - bounds.right;
}

export function MoodboardGallery({
  reduced,
  ready,
  onPlan,
}: {
  reduced: boolean;
  ready: boolean;
  onPlan: (type: string) => void;
}) {
  const root = useRef<HTMLElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const pending = useRef<Flight | null>(null);
  const departing = useRef<Flight | null>(null);
  const cleanup = useRef<() => void>(() => {});
  const origin = useRef<HTMLButtonElement | null>(null);
  const closing = useRef(false);
  const touchStart = useRef<number | null>(null);
  const pointerPause = useRef(0);
  useGSAP(
    () => {
      const host = root.current;
      if (!host || !ready || reduced) return;
      const cards = [...host.querySelectorAll<HTMLElement>('.constellation-card')];
      const centre = host.querySelector('.constellation-centre');
      const stage = host.querySelector<HTMLElement>('.constellation-stage');
      // Scroll adds a reversible turn to the quiet idle orbit. The photographs
      // counter-rotate in CSS, so their printed faces always stay upright.
      gsap.fromTo(
        stage,
        { '--orbit-scroll': '-38deg' },
        {
          '--orbit-scroll': '118deg',
          ease: 'none',
          scrollTrigger: {
            trigger: host,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        },
      );
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: host,
          start: 'top 82%',
          end: 'top 8%',
          scrub: 0.35,
          invalidateOnRefresh: true,
        },
      });
      cards.forEach((card, i) => {
        const picture = card.querySelector('.constellation-picture');
        timeline.fromTo(
          picture,
          {
            x: 0,
            y: 64,
            scale: 0.76,
            rotation: 0,
            opacity: 0,
          },
          { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 1.3, ease: 'power3.out' },
          i * 0.035,
        );
        timeline.fromTo(
          card.querySelector('.constellation-label'),
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.35 },
          0.75 + i * 0.035,
        );
      });
      timeline.fromTo(
        centre,
        { opacity: 0, y: 30, scale: 1 },
        { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: 'power2.out' },
        0.65,
      );
    },
    { scope: root, dependencies: [reduced, ready], revertOnUpdate: true },
  );

  useEffect(() => {
    const host = root.current;
    if (!host || !ready || reduced) return;
    let visible = false;
    const sync = () => host.toggleAttribute('data-orbit-active', visible && !document.hidden);
    const observer = new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      sync();
    });
    observer.observe(host);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      host.removeAttribute('data-orbit-active');
      clearTimeout(pointerPause.current);
      host.querySelector('.constellation-stage')?.removeAttribute('data-orbit-interacting');
    };
  }, [ready, reduced]);

  const open = (index: number, button: HTMLButtonElement) => {
    cleanup.current();
    closing.current = false;
    origin.current = button;
    const image = button.querySelector('img');
    pending.current = image ? frame(image) : null;
    setSelected(index);
  };
  const choose = (index: number) => {
    if (index === selected || closing.current) return;
    cleanup.current();
    const host = dialog.current;
    if (host) revealThumbnail(host, index);
    const old = host?.querySelector<HTMLImageElement>('.venue-lightbox-image img');
    const thumb = host?.querySelector<HTMLImageElement>(`[data-photo-index="${index}"] img`);
    if (document.activeElement?.hasAttribute('data-photo-index'))
      thumb?.closest('button')?.focus({ preventScroll: true });
    const oldThumb = host?.querySelector<HTMLImageElement>(`[data-photo-index="${selected}"] img`);
    if (old && oldThumb)
      departing.current = { ...frame(old), to: oldThumb.getBoundingClientRect() };
    pending.current = thumb ? frame(thumb) : null;
    setSelected(index);
  };
  const close = () => {
    if (closing.current || selected === null) return;
    closing.current = true;
    cleanup.current();
    const host = dialog.current;
    if (!host) return;
    const done = () => {
      host.close();
      setSelected(null);
      closing.current = false;
      origin.current?.focus({ preventScroll: true });
    };
    if (reduced) {
      done();
      return;
    }
    const animation = host.animate(
      [
        { opacity: 1, transform: 'translateY(0)' },
        { opacity: 0, transform: 'translateY(12px)' },
      ],
      { duration: 220, easing: 'ease-in', fill: 'both' },
    );
    void animation.finished.then(() => {
      done();
      animation.cancel();
    });
  };
  useLayoutEffect(() => {
    if (selected === null) return;
    const host = dialog.current!;
    if (!host.open) {
      host.showModal();
      host.scrollTop = 0;
      revealThumbnail(host, selected);
    }
    const resize = () => revealThumbnail(host, selected);
    window.addEventListener('resize', resize);
    const target = host.querySelector<HTMLImageElement>('.venue-lightbox-image img')!;
    const targetFrame = target.getBoundingClientRect();
    const flights: HTMLElement[] = [];
    const animations: Animation[] = [];
    const tweens: gsap.core.Tween[] = [];
    let alive = true;
    const move = (photo: Flight, to: DOMRect) => {
      const clone = photo.image;
      const wrapper = document.createElement('div');
      wrapper.className = 'constellation-flight';
      wrapper.setAttribute('aria-hidden', 'true');
      const from = photo.from;
      Object.assign(wrapper.style, {
        position: 'fixed',
        left: `${from.left}px`,
        top: `${from.top}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
        overflow: 'hidden',
        zIndex: '8',
        pointerEvents: 'none',
        transformOrigin: 'top left',
      });
      clone.removeAttribute('srcset');
      clone.alt = '';
      // Counter-scale the photograph inside its moving crop. Its proportions stay exact.
      const ratio = photo.ratio;
      const rawWidth = Math.max(from.width, from.height * ratio);
      const rawHeight = rawWidth / ratio;
      Object.assign(clone.style, {
        position: 'absolute',
        left: '50%',
        top: '50%',
        width: `${rawWidth}px`,
        height: `${rawHeight}px`,
        maxWidth: 'none',
        objectFit: 'cover',
        margin: '0',
        transformOrigin: 'center',
      });
      wrapper.append(clone);
      host.append(wrapper);
      flights.push(wrapper);
      const progress = { value: 0 };
      const place = () => {
        const t = progress.value,
          width = from.width + (to.width - from.width) * t,
          height = from.height + (to.height - from.height) * t;
        const sx = width / from.width,
          sy = height / from.height,
          cover = Math.max(width / rawWidth, height / rawHeight);
        wrapper.style.transform = `translate(${(to.left - from.left) * t}px,${(to.top - from.top) * t}px) scale(${sx},${sy})`;
        clone.style.transform = `translate(-50%,-50%) scale(${cover / sx},${cover / sy})`;
      };
      place();
      return new Promise<void>((resolve) => {
        tweens.push(
          gsap.to(progress, {
            value: 1,
            duration: 0.76,
            ease: 'power3.out',
            onUpdate: place,
            onComplete: resolve,
            onInterrupt: resolve,
          }),
        );
      });
    };
    const incoming = pending.current,
      outgoing = departing.current;
    pending.current = null;
    departing.current = null;
    if (!reduced && incoming) {
      target.style.visibility = 'hidden';
      const jobs = [move(incoming, targetFrame)];
      if (outgoing?.to) jobs.push(move(outgoing, outgoing.to));
      void Promise.all(jobs).then(() => {
        if (!alive) return;
        target.style.visibility = '';
        flights.forEach((el) => el.remove());
      });
      const text = host.querySelector('.venue-lightbox-copy')!;
      animations.push(
        text.animate(
          [
            { transform: 'translateY(24px)', clipPath: 'inset(0 0 100% 0)' },
            { transform: 'translateY(0)', clipPath: 'inset(0)' },
          ],
          { duration: 480, delay: 90, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' },
        ),
      );
    }
    cleanup.current = () => {
      alive = false;
      window.removeEventListener('resize', resize);
      tweens.forEach((t) => t.kill());
      animations.forEach((a) => a.cancel());
      flights.forEach((el) => el.remove());
      target.style.visibility = '';
    };
    return () => cleanup.current();
  }, [selected, reduced]);
  const isOpen = selected !== null;
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);
  const active = selected === null ? null : photographs[selected];
  return (
    <section
      ref={root}
      className="venue-photo-journal photo-constellation"
      data-section="gallery"
      aria-labelledby="venue-journal-title"
    >
      <div className="constellation-panel">
        <div className="constellation-topline">
          <span className="venue-kicker">THE MOODBOARD</span>
          {reduced ? (
            <span>Ideas for your occasion</span>
          ) : (
            <button
              type="button"
              className="constellation-pause"
              onClick={() => setPaused((value) => !value)}
            >
              {paused ? 'Resume' : 'Pause'} auto-rotation
            </button>
          )}
        </div>
        <div className="constellation-orbit-space">
          <div
            className="constellation-stage"
            data-orbit-paused={paused || undefined}
            onPointerMove={(event) => {
              if (reduced) return;
              const stage = event.currentTarget;
              stage.setAttribute('data-orbit-interacting', '');
              clearTimeout(pointerPause.current);
              pointerPause.current = window.setTimeout(
                () => stage.removeAttribute('data-orbit-interacting'),
                1200,
              );
            }}
          >
            <div className="constellation-squares" aria-hidden="true">
              {[
                { angle: -150, tone: 3, size: 2.4 },
                { angle: -78, tone: 0, size: 1.4 },
                { angle: -8, tone: 1, size: 3.1 },
                { angle: 56, tone: 2, size: 1.8 },
                { angle: 128, tone: 0, size: 2.7 },
                { angle: 196, tone: 1, size: 1.5 },
              ].map(({ angle, tone, size }) => (
                <i
                  key={angle}
                  className={`orbit-square orbit-square-${tone}`}
                  style={
                    {
                      '--orbit-angle': `${angle}deg`,
                      '--square-size': `${size}cqw`,
                    } as CSSProperties
                  }
                />
              ))}
            </div>
            <div className="constellation-centre">
              <span className="venue-kicker">YOUR PEOPLE. YOUR PLACE.</span>
              <h2 id="venue-journal-title">
                What will your
                <br />
                <em>celebration</em> look like?
              </h2>
              <p>Explore a setting. Find a little inspiration.</p>
              <span className="constellation-hint">SELECT A PHOTOGRAPH TO EXPLORE</span>
            </div>
            {photographs.map((photo, i) => (
              <button
                type="button"
                key={photo.title}
                className={`constellation-card constellation-card-${i}${photo.detail ? ' is-detail' : ''}`}
                style={
                  {
                    '--orbit-angle': `${-112.5 + i * 45}deg`,
                    '--photo-size': `${[28, 17, 24, 20, 27, 16, 23, 19][i]}cqw`,
                  } as CSSProperties
                }
                onClick={(e) => open(i, e.currentTarget)}
                aria-label={`View ${photo.title.toLowerCase()} inspiration`}
              >
                <span className="constellation-picture">
                  <EventPhoto type={photo.type} />
                </span>
                <span className="constellation-label">
                  <span>{photo.title}</span>
                  <ArrowUpRight size={13} />
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="constellation-bottom">
          <span>Eight perspectives. Endless possibilities.</span>
          <span>Illustrative settings · actual venue photographs coming soon</span>
        </div>
      </div>
      <dialog
        ref={dialog}
        className="venue-lightbox constellation-viewer"
        aria-labelledby="venue-lightbox-title"
        data-lenis-prevent
        onTouchStart={(e) => {
          touchStart.current = (e.target as HTMLElement).closest('.constellation-viewer-nav')
            ? null
            : (e.touches[0]?.clientX ?? null);
        }}
        onTouchEnd={(e) => {
          const end = e.changedTouches[0]?.clientX;
          if (
            selected !== null &&
            touchStart.current !== null &&
            end !== undefined &&
            Math.abs(end - touchStart.current) > 45
          )
            choose((selected + (end < touchStart.current ? 1 : 7)) % 8);
          touchStart.current = null;
        }}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        onKeyDown={(e) => {
          if (selected === null) return;
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            choose((selected + 1) % photographs.length);
          }
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            choose((selected + photographs.length - 1) % photographs.length);
          }
        }}
      >
        {active && (
          <>
            <div className="constellation-viewer-top">
              <span className="venue-kicker">ALBERTO’S · THE MOODBOARD</span>
              <button
                className="venue-lightbox-close"
                onClick={close}
                aria-label="Close inspiration"
              >
                <span>Close</span>
                <X size={18} />
              </button>
            </div>
            <div className="constellation-viewer-stage">
              <div className={`venue-lightbox-image${active.detail ? ' is-detail' : ''}`}>
                <EventPhoto type={active.type} priority />
              </div>
              <div className="venue-lightbox-copy">
                <span className="venue-kicker">
                  ILLUSTRATIVE INSPIRATION · {String(selected! + 1).padStart(2, '0')} / 08
                </span>
                <h2 id="venue-lightbox-title" aria-live="polite" aria-atomic="true">
                  {active.title}
                </h2>
                <p className="constellation-photo-note">{active.note}</p>
                <p>{active.description}</p>
                <div className="venue-lightbox-actions">
                  <button className="venue-pill" onClick={() => onPlan(active.type)}>
                    Plan this occasion
                    <ArrowUpRight size={15} />
                  </button>
                  <button
                    onClick={() => choose((selected! + 7) % 8)}
                    aria-label="Previous inspiration"
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <button onClick={() => choose((selected! + 1) % 8)} aria-label="Next inspiration">
                    <ArrowRight size={18} />
                  </button>
                </div>
              </div>
            </div>
            <div
              className="constellation-viewer-nav"
              role="group"
              aria-label="Choose an inspiration photograph"
            >
              {photographs.map((photo, i) => (
                <button
                  type="button"
                  key={photo.title}
                  data-photo-index={i}
                  aria-label={`View ${photo.title.toLowerCase()}`}
                  aria-pressed={i === selected}
                  onClick={() => choose(i)}
                >
                  <EventPhoto type={photo.type} />
                  <span>{photo.title}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
