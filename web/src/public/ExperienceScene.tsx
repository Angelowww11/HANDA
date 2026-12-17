import { memo, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ExperienceImages } from './ExperienceImages';
import { useExperienceMotion } from './useExperienceMotion';
import './experience-refinement.css';

function MovingWord({ word, side }: { word: string; side: 'one' | 'two' }) {
  return (
    <span className={`venue-experience-word venue-experience-word--${side}`}>
      <span className="sr-only">{word}</span>
      <span className="experience-word-ink" aria-hidden="true">
        <span className="experience-word-pose">
          {[...word].map((letter, i) => (
            <span className="experience-letter-window" key={i}>
              <span>{letter}</span>
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}

/** Image cycling stays local; it does not render the full website again. */
export const ExperienceScene = memo(function ExperienceScene({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useExperienceMotion(root, reduced, active);
  useEffect(() => {
    const element = root.current;
    if (reduced || hovered || focused || !element) return;
    let timer: number | undefined;
    let resizeFrame = 0;
    // Resize and observer notifications share one deadline. Rechecking a
    // visible scene must not continually restart its next selection.
    const visible = () => {
      if (document.hidden || !element.isConnected) return false;
      const box = element.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight;
    };
    const schedule = () => {
      if (!visible()) {
        window.clearTimeout(timer);
        timer = undefined;
      } else if (timer === undefined) {
        timer = window.setTimeout(() => {
          timer = undefined;
          if (visible()) setActive((value) => (value + 1) % 3);
          schedule();
        }, 4800);
      }
    };
    const observer = new IntersectionObserver(schedule);
    const resize = () => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(schedule);
    };
    observer.observe(element);
    document.addEventListener('visibilitychange', schedule);
    window.addEventListener('resize', resize);
    schedule();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', schedule);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(resizeFrame);
      window.clearTimeout(timer);
    };
  }, [reduced, hovered, focused]);
  return (
    <section
      ref={root}
      className="venue-experience"
      data-section="experience"
      data-interacting={hovered || focused ? '' : undefined}
      aria-label="Explore your event experience"
    >
      <div className="venue-experience-stage">
        <ExperienceImages active={active} reduced={reduced} />
        <div className="experience-scene-note" aria-hidden="true">
          <span className="experience-note-index">{String(active + 1).padStart(2, '0')} / 03</span>
          <span className="experience-note-window">
            <span key={active} className="experience-note-copy">
              {
                [
                  'Together, from the first moment.',
                  'A setting shaped around you.',
                  'A story worth gathering for.',
                ][active]
              }
            </span>
          </span>
        </div>
        <MovingWord word="YOUR" side="one" />
        <div
          className="venue-experience-list"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setFocused(true)}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
          }}
        >
          {['CELEBRATION', 'SETTING', 'STORY'].map((word, i) => (
            <a
              href={
                i === 0 ? '#occasions' : i === 1 ? '#signup?next=studio' : '#signup?next=create'
              }
              key={word}
              className={active === i ? 'is-current' : ''}
              aria-label={word}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
            >
              <span className="experience-row-window" aria-hidden="true">
                <span className="experience-row-ink">
                  <span className="experience-label">
                    <span className="experience-label-track">
                      <span>
                        {Array.from(word, (letter, index) => (
                          <span className="experience-caption-char" key={index}>
                            <span className="experience-caption-ink">{letter}</span>
                          </span>
                        ))}
                      </span>
                    </span>
                  </span>
                </span>
              </span>
            </a>
          ))}
        </div>
        <MovingWord word="WAY" side="two" />
        <a
          className="venue-pill venue-pill--light venue-experience-action"
          href="#signup?next=create"
        >
          Begin your event
          <ArrowUpRight size={16} />
        </a>
      </div>
    </section>
  );
});
