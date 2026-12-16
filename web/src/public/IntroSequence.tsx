import { useLayoutEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { motionTokens } from '../services/motionTokens';
import './intro-type.css';

gsap.registerPlugin(Flip);
function photoFrame(width: number, height: number, arch: boolean) {
  const cx = width / 2,
    cy = height * 0.55,
    r = Math.min(120, width * 0.28);
  if (arch) {
    const left = width * (width < 768 ? 0.03 : 0.04),
      right = width - left,
      top = width < 768 ? 76 : 82;
    const y = (progress: number) => top + (height - top) * progress;
    return `M${cx} ${top}C${cx + width * 0.26} ${top} ${right} ${y(0.12)} ${right} ${y(0.5)}C${right} ${y(0.65)} ${right} ${y(0.8)} ${right} ${height}C${right} ${height} ${right} ${height} ${cx} ${height}C${cx} ${height} ${left} ${height} ${left} ${height}C${left} ${height} ${left} ${y(0.8)} ${left} ${y(0.5)}C${left} ${y(0.12)} ${cx - width * 0.26} ${top} ${cx} ${top}Z`;
  }
  let path = `M${cx} ${cy - r}`;
  const step = Math.PI / 3,
    k = (4 / 3) * Math.tan(step / 4);
  for (let index = 0; index < 6; index++) {
    const a = -Math.PI / 2 + index * step,
      b = a + step;
    path += `C${cx + r * (Math.cos(a) - k * Math.sin(a))} ${cy + r * (Math.sin(a) + k * Math.cos(a))} ${cx + r * (Math.cos(b) + k * Math.sin(b))} ${cy + r * (Math.sin(b) - k * Math.cos(b))} ${cx + r * Math.cos(b)} ${cy + r * Math.sin(b)}`;
  }
  return path + 'Z';
}

export function IntroSequence({
  onComplete,
  onReveal,
}: {
  onComplete: () => void;
  onReveal: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLElement>(null);
  const skip = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const host = root.current;
    if (!host || !rail.current) return;
    let alive = true,
      minimum = false,
      assetsReady = false,
      finishing = false,
      loaded = 0;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const later: gsap.core.Animation[] = [];
    const context = gsap.context(() => {
      const photo = host.querySelector<HTMLElement>('.venue-intro-photo')!;
      const logo = host.querySelector<HTMLElement>('.venue-intro-center>img')!;
      const circle = host.querySelector('.intro-plate-circle')!;
      const chairs = [...host.querySelectorAll<SVGPathElement>('.intro-chair path')];
      const seen = new Set<number>();
      const update = (value: number) => {
        if (!alive || finishing) return;
        host.dataset.loadProgress = String(Math.round(value * 100));
        rail.current?.parentElement?.setAttribute('aria-valuenow', String(Math.round(value * 100)));
        later.push(
          gsap.to(rail.current, {
            scaleX: value,
            duration: 0.18,
            ease: 'power2.out',
            overwrite: true,
          }),
        );
        later.push(
          gsap.to(circle, {
            strokeDashoffset: 1 - value,
            duration: 0.18,
            ease: 'power2.out',
            overwrite: true,
          }),
        );
        chairs.forEach((chair, index) => {
          if (index < Math.floor(value * 8) && !seen.has(index)) {
            seen.add(index);
            later.push(
              gsap.fromTo(
                chair,
                { y: -16, scale: 1.03, opacity: 0 },
                { y: 0, scale: 1, opacity: 1, ...motionTokens.place },
              ),
            );
          }
        });
      };
      const reveal = (fast = false) => {
        if (!alive) return;
        host.dataset.phase = 'handover';
        host.style.backgroundColor = 'transparent';
        const hero = document.querySelector<HTMLElement>('.venue-hero');
        const bounds = hero?.getBoundingClientRect();
        const width = bounds?.width ?? innerWidth,
          height = bounds?.height ?? innerHeight;
        photo.style.width = `${width}px`;
        photo.style.height = `${height}px`;
        gsap.set(photo, { opacity: 1, clipPath: `path('${photoFrame(width, height, false)}')` });
        onReveal();
        const duration = fast ? 0.15 : 0.65;
        const timeline = gsap.timeline({
          onComplete: () => {
            if (alive) onComplete();
          },
        });
        later.push(timeline);
        timeline
          .to(
            photo,
            {
              clipPath: `path('${photoFrame(width, height, true)}')`,
              duration: duration * 0.8,
              ease: 'power3.inOut',
            },
            0,
          )
          .to(
            '.venue-intro-thread,.intro-plate,.venue-intro-center p,.venue-intro-center>span,.venue-intro-bottom',
            { opacity: 0, duration: duration * 0.45 },
            0,
          )
          .to('.venue-intro-leaf', { opacity: 0, duration: duration * 0.31 }, duration * 0.69)
          .to(photo, { opacity: 0, duration: duration * 0.2 }, duration * 0.8);
        const target = document.querySelector<HTMLElement>('.venue-brand img');
        if (target && !fast) {
          const flight = Flip.fit(logo, target, { duration: 0.6, scale: true, ease: 'power3.out' });
          if (flight instanceof gsap.core.Animation) later.push(flight);
        } else timeline.to(logo, { opacity: 0, duration: 0.15 }, 0);
      };
      const finish = (force = false, fast = false) => {
        if (!alive || finishing || (!force && (!minimum || !assetsReady))) return;
        update(1);
        finishing = true;
        host.dataset.assetsReady = String(assetsReady);
        if (fast) reveal(true);
        else timers.push(setTimeout(() => reveal(), 80));
      };
      skip.current = () => finish(true, true);
      gsap.fromTo(
        '.intro-thread-ink',
        { strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 1, ease: 'power3.out' },
      );
      gsap.fromTo(
        '.intro-letter',
        { y:0,yPercent: 105, opacity: 0 },
        { y:0,yPercent: 0, opacity: 1, duration: 0.6, stagger: 0.008, ease: 'power3.out', delay: 0.1 },
      );
      gsap.to('.venue-intro-center>span,.venue-intro-bottom>span', {
        opacity: 1,
        duration: 0.5,
        delay: 0.3,
      });
      timers.push(
        setTimeout(() => {
          minimum = true;
          finish();
        }, 800),
      );
      timers.push(setTimeout(() => finish(true), 1700));
      // This deadline also releases the page if a browser interrupts an animation.
      timers.push(
        setTimeout(() => {
          if (alive) onComplete();
        }, 4000),
      );
      const assets = [
        document.fonts.ready,
        ...[
          photo.querySelector<HTMLImageElement>('img'),
          logo as HTMLImageElement,
          document.querySelector<HTMLImageElement>('.venue-hero-image img'),
        ].map((image) => image?.decode().catch(() => undefined) ?? Promise.resolve()),
      ];
      assets.forEach(
        (asset) =>
          void Promise.resolve(asset)
            .catch(() => undefined)
            .then(() => {
              if (!alive) return;
              loaded++;
              update(loaded / assets.length);
              if (loaded === assets.length) {
                assetsReady = true;
                finish();
              }
            }),
      );
    }, host);
    return () => {
      alive = false;
      timers.forEach(clearTimeout);
      later.forEach((animation) => animation.kill());
      context.revert();
    };
  }, [onComplete, onReveal]);
  return (
    <div
      className="venue-intro"
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Alberto’s"
    >
      <div className="venue-intro-photo">
        <img
          src="./images/wedding-1440.webp"
          srcSet="./images/wedding-768.webp 768w, ./images/wedding-1440.webp 1440w"
          sizes="100vw"
          alt=""
          fetchPriority="high"
          width={1440}
          height={810}
        />
      </div>
      <div className="venue-intro-leaf venue-intro-leaf--left" aria-hidden="true" />
      <div className="venue-intro-leaf venue-intro-leaf--right" aria-hidden="true" />
      <svg
        className="venue-intro-thread"
        viewBox="0 0 1200 900"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <path
          className="intro-thread-ink"
          pathLength="1"
          d="M-40 600 C140 400 300 730 570 630 C880 510 1070 590 950 340 C850 130 360 240 420 420 C470 580 1130 740 1250 520"
        />
      </svg>
      <svg className="intro-plate" viewBox="0 0 300 300" fill="none" aria-hidden="true">
        <circle className="intro-plate-circle" cx="150" cy="150" r="110" pathLength="1" />
        {Array.from({ length: 8 }, (_, index) => (
          <g className="intro-chair" key={index} transform={`rotate(${index * 45} 150 150)`}>
            <path d="M140 24V18Q150 12 160 18V24M140 24H160V32H140Z" />
          </g>
        ))}
      </svg>
      <div className="venue-intro-center">
        <img src="./images/albertos-logo.webp" alt="Alberto’s Banquet Hall" width={76} height={76} />
        <p>
          {['Fifteen years.', 'Countless memories.'].map((line, index) => (
            <span key={line}>
              <span aria-label={line} className={index ? 'intro-italic' : ''}>
                {Array.from(line).map((letter, i) => (
                  <span className="intro-letter" aria-hidden="true" key={i}>
                    {letter === ' ' ? '\u00a0' : letter}
                  </span>
                ))}
              </span>
            </span>
          ))}
        </p>
        <span>MAKE ROOM FOR YOUR MOMENT</span>
      </div>
      <div className="venue-intro-bottom">
        <span>ALBERTO’S · THE NEXT CHAPTER</span>
        <button onClick={() => skip.current()} autoFocus>
          Skip introduction <ArrowRight size={16} />
        </button>
        <div
          className="venue-intro-rail"
          role="progressbar"
          aria-label="Loading venue assets"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={0}
        >
          <i ref={rail} />
        </div>
      </div>
    </div>
  );
}
