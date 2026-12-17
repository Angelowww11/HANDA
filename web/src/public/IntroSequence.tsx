import { useLayoutEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { motionEase } from '../services/motionTokens';
import './intro-type.css';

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
    const animations: Animation[] = [];
    let alive = true;
    let assetsReady = false;
    let preludeReady = false;
    let finishing = false;
    let skipped = false;
    let photoFrame = 0;
    let hold: ReturnType<typeof setTimeout>;
    let skipRelease: ReturnType<typeof setTimeout>;
    const photo = host.querySelector<HTMLElement>('.venue-intro-photo')!;
    const animate = (
      element: Element,
      keyframes: Keyframe[],
      options: KeyframeAnimationOptions,
    ) => {
      const animation = element.animate(keyframes, { fill: 'both', ...options });
      animations.push(animation);
      return animation;
    };
    const alignPhotograph = () => {
      const hero = document.querySelector<HTMLElement>('.venue-hero');
      const heroImage = hero?.querySelector<HTMLImageElement>('.venue-hero-image img');
      const image = photo.querySelector('img');
      const introVeil = photo.querySelector<HTMLElement>('.venue-intro-photo-veil');
      const heroVeil = hero?.querySelector<HTMLElement>('.venue-hero-veil');
      if (!hero || !heroImage || !image) return;
      const { width, height } = hero.getBoundingClientRect();
      photo.style.width = `${width}px`;
      photo.style.height = `${height}px`;
      image.style.objectPosition = getComputedStyle(heroImage).objectPosition;
      image.style.filter = getComputedStyle(heroImage).filter;
      if (introVeil && heroVeil) {
        const veil = getComputedStyle(heroVeil);
        introVeil.style.backgroundColor = veil.backgroundColor;
        introVeil.style.opacity = veil.opacity;
      }
    };
    const matchHeroFrame = () => {
      if (!alive) return;
      const heroFrame = document.querySelector<HTMLElement>('.venue-hero-image');
      const image = photo.querySelector('img');
      if (heroFrame && image) image.style.transform = getComputedStyle(heroFrame).transform;
      photoFrame = requestAnimationFrame(matchHeroFrame);
    };
    alignPhotograph();
    window.addEventListener('resize', alignPhotograph);

    // One continuous ink stroke returns before the invitation opens.
    const thread = host.querySelector('.venue-intro-thread')!;
    const ink = thread.querySelector('.intro-thread-ink')!;
    const threadDraw = animate(ink, [{ strokeDashoffset: '1' }, { strokeDashoffset: '0' }], {
      duration: 2400,
      easing: motionEase.move,
    });
    const exposure = animate(photo, [{ opacity: 0 }, { opacity: 0.3 }], {
      duration: 2100,
      easing: motionEase.move,
    });
    const text = host.querySelector<HTMLElement>('.venue-intro-center p')!;
    text.style.opacity = '1';
    text.querySelectorAll('.intro-letter').forEach((letter, index) => {
      animate(
        letter,
        [
          {
            transform: `translateY(${index % 3 === 0 ? -115 : 115}%) rotate(${index % 2 ? 9 : -9}deg)`,
            opacity: 0,
          },
          { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
        ],
        {
          duration: 1300,
          delay: 80 + Math.sqrt(index) * 68,
          easing: motionEase.out,
        },
      );
    });
    const caption = host.querySelector('.venue-intro-center > span')!;
    animate(
      caption,
      [
        { opacity: 0, transform: 'translateY(14px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 800, delay: 620, easing: motionEase.out },
    );
    animate(host.querySelector('.venue-intro-bottom > span')!, [{ opacity: 0 }, { opacity: 1 }], {
      duration: 760,
      delay: 380,
      easing: motionEase.out,
    });
    const progress = animate(
      rail.current,
      [{ transform: getComputedStyle(rail.current).transform }, { transform: 'scaleX(.88)' }],
      { duration: 2300, easing: 'cubic-bezier(.22,.44,.28,1)' },
    );
    // Part the doors as the rail fills, then hold a narrow view of the photograph.
    // The full opening still waits for both the prelude and decoded assets.
    const doors = [...host.querySelectorAll<HTMLElement>('.venue-intro-door')];
    host.dataset.doorState = 'parting';
    const doorPeeks = doors.map((door, index) =>
      animate(
        door,
        [{ transform: 'translateX(0)' }, { transform: `translateX(${index ? 3.8 : -3.8}%)` }],
        { duration: 2300, easing: 'cubic-bezier(.3,.05,.25,1)' },
      ),
    );
    void Promise.all(doorPeeks.map((animation) => animation.finished)).then(
      () => {
        if (alive && host.dataset.phase !== 'handover') host.dataset.doorState = 'held';
      },
      () => {},
    );
    const reveal = () => {
      if (!alive) return;
      host.dataset.phase = 'handover';
      host.dataset.doorState = 'opening';
      onReveal();
      // Both photographs use the hero's live camera during the door handover.
      matchHeroFrame();
      const duration = skipped ? 200 : 1700;
      doors.forEach((door, index) => {
        const from = getComputedStyle(door).transform;
        doorPeeks[index].cancel();
        animate(
          door,
          [{ transform: from }, { transform: `translateX(${index ? 102 : -102}%)` }],
          { duration: duration * 0.92, easing: 'cubic-bezier(.45,0,.2,1)' },
        );
      });
      animate(thread, [{ opacity: 0.7 }, { opacity: 0 }], {
        duration: duration * 0.48,
        easing: motionEase.out,
      });
      const currentExposure = getComputedStyle(photo).opacity;
      exposure.cancel();
      // The live hero appears through the gap while the matching photograph
      // and its dark backing dissolve. Its title remains visible during entry.
      animate(photo, [{ opacity: currentExposure }, { opacity: 0 }], {
        duration: duration * 0.8,
        easing: 'ease-in-out',
      });
      animate(host.querySelector('.venue-intro-underlay')!, [{ opacity: 1 }, { opacity: 0 }], {
        duration: duration * 0.7,
        easing: motionEase.out,
      });
      [
        host.querySelector('.venue-intro-center')!,
        host.querySelector('.venue-intro-bottom')!,
      ].forEach((element) =>
        animate(element, [{ opacity: 1 }, { opacity: 0 }], {
          duration: duration * 0.38,
          easing: motionEase.out,
        }),
      );
      const exit = animate(
        host,
        [
          { opacity: 1, offset: 0 },
          { opacity: 1, offset: 0.84, easing: motionEase.move },
          { opacity: 0, offset: 1 },
        ],
        { duration, easing: 'linear' },
      );
      void exit.finished.then(
        () => {
          if (alive) onComplete();
        },
        () => {},
      );
    };
    const finish = () => {
      if (!alive || finishing || !assetsReady || (!preludeReady && !skipped)) return;
      finishing = true;
      const from = getComputedStyle(rail.current!).transform;
      progress.cancel();
      const completion = animate(rail.current!, [{ transform: from }, { transform: 'scaleX(1)' }], {
        duration: skipped ? 100 : 420,
        easing: motionEase.move,
      });
      if (skipped) {
        const stroke = getComputedStyle(ink).strokeDashoffset;
        threadDraw.cancel();
        animate(ink, [{ strokeDashoffset: stroke }, { strokeDashoffset: '0' }], {
          duration: 100,
          easing: motionEase.out,
        });
      }
      void completion.finished.then(
        () => {
          if (alive) hold = setTimeout(reveal, skipped ? 0 : 170);
        },
        () => {},
      );
    };
    void progress.finished.then(
      () => {
        preludeReady = true;
        finish();
      },
      () => {},
    );
    skip.current = () => {
      skipped = true;
      assetsReady = true;
      animations.forEach((animation) => {
        if (animation.playState === 'running') animation.playbackRate = 4;
      });
      finish();
      // A skipped intro must release even when background-tab animation promises stall.
      clearTimeout(skipRelease);
      skipRelease = setTimeout(() => {
        if (!alive) return;
        onReveal();
        onComplete();
      }, 550);
    };
    const assetDeadline = setTimeout(() => {
      if (!alive || assetsReady) return;
      assetsReady = true;
      host.dataset.assetsReady = 'fallback';
      finish();
    }, 3500);
    void Promise.all([
      document.fonts.ready,
      ...[
        photo.querySelector<HTMLImageElement>('img'),
        document.querySelector<HTMLImageElement>('.venue-hero-image img'),
      ].map((image) => image?.decode().catch(() => undefined)),
    ]).then(() => {
      if (!alive) return;
      clearTimeout(assetDeadline);
      assetsReady = true;
      host.dataset.assetsReady = 'true';
      finish();
    });
    return () => {
      alive = false;
      clearTimeout(hold);
      clearTimeout(skipRelease);
      clearTimeout(assetDeadline);
      cancelAnimationFrame(photoFrame);
      window.removeEventListener('resize', alignPhotograph);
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
      <div className="venue-intro-underlay" aria-hidden="true" />
      <div className="venue-intro-photo">
        <img
          src="./images/wedding-1440.webp"
          srcSet="./images/wedding-768.webp 768w, ./images/wedding-1440.webp 1440w"
          sizes="100vw"
          alt=""
          fetchPriority="high"
        />
        <div className="venue-intro-photo-veil" aria-hidden="true" />
      </div>
      <div className="venue-intro-door venue-intro-door--left" aria-hidden="true" />
      <div className="venue-intro-door venue-intro-door--right" aria-hidden="true" />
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
        <path
          className="intro-thread-light"
          pathLength="1"
          d="M-40 600 C140 400 300 730 570 630 C880 510 1070 590 950 340 C850 130 360 240 420 420 C470 580 1130 740 1250 520"
        />
      </svg>
      <div className="venue-intro-center">
        <img src="./images/albertos-logo.webp" alt="Alberto’s Banquet Hall" />
        <p>
          <span>
            <span aria-label="Fifteen years.">
              {Array.from('Fifteen years.').map((letter, index) => (
                <span className="intro-letter" aria-hidden="true" key={index}>
                  {letter === ' ' ? '\u00a0' : letter}
                </span>
              ))}
            </span>
          </span>
          <span>
            <em aria-label="Countless memories.">
              {Array.from('Countless memories.').map((letter, index) => (
                <span className="intro-letter" aria-hidden="true" key={index}>
                  {letter === ' ' ? '\u00a0' : letter}
                </span>
              ))}
            </em>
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
