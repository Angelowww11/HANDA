import { memo, useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { ExperienceImages } from './ExperienceImages';

function MovingWord({ word, side }: { word: string; side: 'one' | 'two' }) {
  return (
    <span className={`venue-experience-word venue-experience-word--${side}`} aria-label={word}>
      <span className="experience-word-ink" aria-hidden="true">
        {[...word].map((letter, i) => (
          <span className="experience-letter-window" key={i}>
            <span>{letter}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

/** Image cycling stays local; it does not render the full website again. */
export const ExperienceScene = memo(function ExperienceScene({ reduced }: { reduced: boolean }) {
  const root = useRef<HTMLElement>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const [idle, setIdle] = useState(0);
  useEffect(() => {
    if (reduced || !root.current) return;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    observer.observe(root.current);
    const timer = window.setInterval(() => {
      if (visible && !document.hidden && selected === null) setIdle((value) => (value + 1) % 3);
    }, 4800);
    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [reduced, selected]);
  return (
    <section
      ref={root}
      className="venue-experience"
      data-section="experience"
      aria-label="Explore your event experience"
    >
      <div className="venue-experience-stage">
        <ExperienceImages active={selected ?? idle} reduced={reduced} />
        <h2 className="experience-signature">
          <MovingWord word="Your" side="one" /> <MovingWord word="way." side="two" />
        </h2>
        <div className="venue-experience-list">
          {['CELEBRATION', 'SETTING', 'STORY'].map((word, i) => (
            <a
              href={i === 0 ? '#occasions' : i === 1 ? '#studio' : '#create'}
              key={word}
              className={(selected ?? idle) === i ? 'is-current' : ''}
              onMouseEnter={() => setSelected(i)}
              onMouseLeave={() => setSelected(null)}
              onFocus={() => setSelected(i)}
              onBlur={() => setSelected(null)}
            >
              <span>{word}</span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          ))}
        </div>
        <a className="venue-pill venue-pill--light venue-experience-action" href="#create">
          Begin your event
          <ArrowUpRight size={16} />
        </a>
      </div>
    </section>
  );
});
