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
  const rail = useRef<HTMLElement>(null);
  const skip = useRef<() => void>(() => {});
  useLayoutEffect(() => {
    const host = root.current;
    if (!host) return;
    let holdTimer: ReturnType<typeof setTimeout>;
    let alive = true;
    let exiting = false;
    let assetsReady = false;
    let skipRequested = false;
    let finishing = false;
    let preludeComplete = false;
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

    // The loader uses one photograph. A second masked panel would introduce a moving seam.
    const photo = host.querySelector('.venue-intro-photo');
    const exposure = animate(photo, [{ opacity: 0 }, { opacity: 0.36 }], {
      duration: 2300,
      easing: 'ease-in-out',
    });
    animate(
      host.querySelector('.venue-intro-center p'),
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 1100, easing: invitationEase },
    );
    const progress = animate(
      rail.current,
      [{ transform: 'scaleX(var(--boot-progress, 0))' }, { transform: 'scaleX(.86)' }],
      {
        duration: 2650,
        easing: 'cubic-bezier(.24,.44,.38,1)',
      },
    );

    const reveal = (quick = false) => {
      if (exiting) return;
      exiting = true;
      clearTimeout(holdTimer);
      const duration = quick ? 900 : 1350;
      host.dataset.phase = 'handover';
      onReveal();
      const currentExposure = photo ? getComputedStyle(photo).opacity : '0.36';
      exposure?.cancel();
      animate(photo, [{ opacity: currentExposure }, { opacity: 1 }], {
        duration: duration * 0.85,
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
    const finishRail = () => {
      if (!alive || finishing || !assetsReady || (!preludeComplete && !skipRequested)) return;
      finishing = true;
      const bar = rail.current!;
      const from = getComputedStyle(bar).transform;
      progress?.cancel();
      const finish = animate(bar, [{ transform: from }, { transform: 'scaleX(1)' }], {
        duration: skipRequested ? 220 : 460,
        easing: invitationEase,
      });
      void finish?.finished.then(
        () => {
          if (alive) holdTimer = setTimeout(() => reveal(skipRequested), 130);
        },
        () => undefined,
      );
    };
    void progress?.finished.then(
      () => {
        preludeComplete = true;
        finishRail();
      },
      () => undefined,
    );
    skip.current = () => {
      skipRequested = true;
      finishRail();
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
      finishRail();
    });
    return () => {
      alive = false;
      window.removeEventListener('resize', alignPhotograph);
      clearTimeout(holdTimer);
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
