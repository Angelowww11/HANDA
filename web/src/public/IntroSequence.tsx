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
    const reveal = (quick = false) => {
      if (exiting) return;
      exiting = true;
      cancelAnimationFrame(frame);
      onReveal();
      exit = root.current?.animate(
        [{ clipPath: 'inset(0% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 100% 0%)' }],
        { duration: quick ? 500 : 900, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' },
      );
      void exit?.finished.then(
        () => {
          if (alive) onComplete();
        },
        () => undefined,
      );
    };
    skip.current = () => reveal(true);
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 1900);
      root.current?.style.setProperty('--intro-progress', String(progress));
      if (number.current)
        number.current.textContent = String(Math.round(progress * 100)).padStart(2, '0');
      if (progress < 1) frame = requestAnimationFrame(tick);
      else reveal();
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
