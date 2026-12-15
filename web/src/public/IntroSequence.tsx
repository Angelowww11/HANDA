import { useLayoutEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { motionEase } from '../services/motionTokens';

const invitationEase = motionEase.out;
const openingEase = motionEase.move;

export function IntroSequence({
  onComplete,
  onReveal,
}: {
  onComplete: () => void;
  onReveal: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const number = useRef<HTMLSpanElement>(null);
  const rail = useRef<HTMLElement>(null);
  const thread = useRef<SVGPathElement>(null);
  const skip = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const host = root.current;
    if (!host) return;
    const start = performance.now();
    let frame = 0;
    let alive = true;
    let exiting = false;
    let assetsReady = false;
    let skipRequested = false;
    const animations: Animation[] = [];
    const animate = (
      element: Element | null,
      keyframes: Keyframe[],
      options: KeyframeAnimationOptions,
    ) => {
      if (!element) return undefined;
      const animation = element.animate(keyframes, { fill: 'forwards', ...options });
      animations.push(animation);
      return animation;
    };
    const alignPhotograph = () => {
      const hero = document.querySelector<HTMLElement>('.venue-hero');
      const heroImage = hero?.querySelector<HTMLImageElement>('.venue-hero-image img');
      const layer = host.querySelector<HTMLElement>('.venue-intro-photo');
      const image = layer?.querySelector('img');
      if (!hero || !heroImage || !layer || !image) return;
      const { width, height } = hero.getBoundingClientRect();
      const style = getComputedStyle(heroImage);
      layer.style.width = `${width}px`;
      layer.style.height = `${height}px`;
      image.style.objectPosition = style.objectPosition;
      image.style.filter = style.filter;
    };
    alignPhotograph();
    window.addEventListener('resize', alignPhotograph);

    // The invitation is one composition: still logo, one text entrance, opening photographic leaves.
    animate(
      host.querySelector('.venue-intro-center p'),
      [
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { delay: 100, duration: 1050, easing: invitationEase },
    );
    animate(host.querySelector('.venue-intro-center > span'), [{ opacity: 0 }, { opacity: 1 }], {
      delay: 180,
      duration: 850,
      easing: invitationEase,
    });
    const leaves = [...host.querySelectorAll<HTMLElement>('.venue-intro-leaf')];
    const prelude = leaves.map((leaf, index) =>
      animate(
        leaf,
        [{ transform: 'translateX(0)' }, { transform: `translateX(${index ? 5 : -5}%)` }],
        { duration: 2200, easing: invitationEase },
      ),
    );

    const reveal = (quick = false) => {
      if (exiting) return;
      exiting = true;
      cancelAnimationFrame(frame);
      const duration = quick ? 900 : 1350;
      host.dataset.phase = 'handover';
      onReveal();
      leaves.forEach((leaf, index) => {
        const from = getComputedStyle(leaf).transform;
        prelude[index]?.cancel();
        animate(leaf, [{ transform: from }, { transform: `translateX(${index ? 102 : -102}%)` }], {
          duration: duration * 0.88,
          easing: openingEase,
        });
      });
      animate(host.querySelector('.venue-intro-photo'), [{ opacity: 0.38 }, { opacity: 1 }], {
        duration: duration * 0.8,
        easing: invitationEase,
      });
      animate(host.querySelector('.venue-intro-center'), [{ opacity: 1 }, { opacity: 0 }], {
        duration: duration * 0.36,
        easing: invitationEase,
      });
      animate(host.querySelector('.venue-intro-bottom'), [{ opacity: 1 }, { opacity: 0 }], {
        duration: duration * 0.3,
        easing: invitationEase,
      });
      animate(host.querySelector('.venue-intro-thread'), [{ opacity: 0.5 }, { opacity: 0 }], {
        duration: duration * 0.4,
        easing: invitationEase,
      });
      const exit = animate(
        host,
        [
          { opacity: 1, offset: 0 },
          { opacity: 1, offset: 0.34, easing: openingEase },
          { opacity: 0, offset: 1 },
        ],
        // Keep the first third on the real clock; easing the whole timeline shortens that hold.
        { duration, easing: 'linear' },
      );
      void exit?.finished.then(
        () => {
          if (alive) onComplete();
        },
        () => undefined,
      );
    };
    skip.current = () => {
      skipRequested = true;
      if (assetsReady) reveal(true);
    };
    const photographs = [
      host.querySelector<HTMLImageElement>('.venue-intro-photo img'),
      document.querySelector<HTMLImageElement>('.venue-hero-image img'),
    ];
    void Promise.all([
      document.fonts.ready,
      ...photographs.map((photo) => photo?.decode().catch(() => undefined)),
    ]).then(() => {
      if (!alive) return;
      assetsReady = true;
      host.dataset.assetsReady = 'true';
      if (skipRequested) reveal(true);
    });
    const tick = (now: number) => {
      const progress = Math.min(assetsReady ? 1 : 0.92, (now - start) / 2200);
      if (rail.current) rail.current.style.transform = `scaleX(${progress})`;
      if (thread.current) thread.current.style.strokeDashoffset = String(1 - progress);
      if (number.current)
        number.current.textContent = String(Math.round(progress * 100)).padStart(2, '0');
      if (progress < 1 || !assetsReady) frame = requestAnimationFrame(tick);
      else reveal();
    };
    frame = requestAnimationFrame(tick);
    return () => {
      alive = false;
      window.removeEventListener('resize', alignPhotograph);
      cancelAnimationFrame(frame);
      animations.forEach((animation) => animation.cancel());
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
          ref={thread}
          pathLength="1"
          d="M-40 600 C140 400 300 730 570 630 C880 510 1070 590 950 340 C850 130 360 240 420 420 C470 580 1130 740 1250 520"
        />
      </svg>
      <div className="venue-intro-center">
        <img src="./images/albertos-logo.png" alt="Alberto’s Banquet Hall" />
        <p>
          <span>
            <span>Fifteen years.</span>
          </span>
          <span>
            <em>Countless memories.</em>
          </span>
        </p>
        <span>MAKE ROOM FOR YOUR MOMENT</span>
      </div>
      <div className="venue-intro-bottom">
        <span>ALBERTO’S · THE NEXT CHAPTER</span>
        <span ref={number} aria-hidden="true">
          00
        </span>
        <button onClick={() => skip.current()} autoFocus>
          Skip introduction <ArrowRight size={16} />
        </button>
        <div className="venue-intro-rail">
          <i ref={rail} />
        </div>
      </div>
    </div>
  );
}
