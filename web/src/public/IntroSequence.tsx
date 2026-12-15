import { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';

export function IntroSequence({
  onComplete,
  onReveal,
}: {
  onComplete: () => void;
  onReveal: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const number = useRef<HTMLSpanElement>(null);
  const skip = useRef<() => void>(() => {});
  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    let alive = true;
    let exit: Animation | undefined;
    let exiting = false;
    let assetsReady = false;
    let skipRequested = false;
    const animations: Animation[] = [];
    const alignPhotograph = () => {
      const hero = document.querySelector<HTMLElement>('.venue-hero');
      const heroImage = hero?.querySelector<HTMLImageElement>('.venue-hero-image img');
      const layer = root.current?.querySelector<HTMLElement>('.venue-intro-photo');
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
    const reveal = (quick = false) => {
      if (exiting) return;
      exiting = true;
      cancelAnimationFrame(frame);
      root.current?.setAttribute('data-phase', 'handover');
      onReveal();
      const duration = quick ? 680 : 1100;
      const animate = (
        element: Element | null | undefined,
        frames: Keyframe[],
        options: KeyframeAnimationOptions,
      ) => {
        if (element) animations.push(element.animate(frames, options));
      };
      animate(
        root.current?.querySelector('.venue-intro-photo'),
        [{ opacity: 0.24 }, { opacity: 1 }],
        { duration: duration * 0.82, fill: 'forwards', easing: 'cubic-bezier(.25,.1,.25,1)' },
      );
      animate(
        root.current?.querySelector('.venue-intro-center'),
        [
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(-12px)' },
        ],
        { duration: duration * 0.38, fill: 'forwards', easing: 'ease-in' },
      );
      animate(
        root.current?.querySelector('.venue-intro-bottom'),
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: duration * 0.4, fill: 'forwards' },
      );
      exit = root.current?.animate(
        [
          { opacity: 1, offset: 0 },
          { opacity: 1, offset: 0.28 },
          { opacity: 0, offset: 1 },
        ],
        { duration, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' },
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
      root.current?.querySelector<HTMLImageElement>('.venue-intro-photo img'),
      document.querySelector<HTMLImageElement>('.venue-hero-image img'),
    ];
    void Promise.all([
      document.fonts.ready,
      ...photographs.map((photo) => photo?.decode().catch(() => undefined)),
    ]).then(() => {
      if (!alive) return;
      assetsReady = true;
      root.current?.setAttribute('data-assets-ready', 'true');
      if (skipRequested) reveal(true);
    });
    const tick = (now: number) => {
      const progress = Math.min(assetsReady ? 1 : 0.92, (now - start) / 1600);
      root.current?.style.setProperty('--intro-progress', String(progress));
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
      exit?.cancel();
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
          <i />
        </div>
      </div>
    </div>
  );
}
