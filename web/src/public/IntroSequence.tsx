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
  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    let alive = true;
    let exit: Animation | undefined;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 1900);
      root.current?.style.setProperty('--intro-progress', String(progress));
      if (number.current)
        number.current.textContent = String(Math.round(progress * 100)).padStart(2, '0');
      if (progress < 1) frame = requestAnimationFrame(tick);
      else {
        onReveal();
        exit = root.current?.animate(
          [{ clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)' }],
          {
            duration: 650,
            easing: 'cubic-bezier(.65,0,.35,1)',
            fill: 'forwards',
          },
        );
        void exit?.finished.then(
          () => {
            if (alive) onComplete();
          },
          () => undefined,
        );
      }
    };
    frame = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      exit?.cancel();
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
        <img src="./images/wedding-hero.png" alt="" />
      </div>
      <div className="venue-intro-center">
        <img src="./images/albertos-logo.png" alt="Alberto’s Banquet Hall" />
        <p>
          Fifteen years.
          <br />
          <em>Countless memories.</em>
        </p>
        <span>MAKE ROOM FOR YOUR MOMENT</span>
      </div>
      <div className="venue-intro-bottom">
        <span>ALBERTO’S · THE NEXT CHAPTER</span>
        <span ref={number} aria-hidden="true">
          00
        </span>
        <button onClick={onComplete} autoFocus>
          Skip introduction <ArrowRight size={16} />
        </button>
        <div className="venue-intro-rail">
          <i />
        </div>
      </div>
    </div>
  );
}
