import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useMotionPreference } from '../services/motionPreference';
import './process-steps.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);
const stages = [
  ['YOUR OCCASION', 'Choose your occasion, date, guest count, and optional starting package.'],
  ['YOUR STYLE', 'Choose a theme and the colours you want to bring into the room.'],
  ['YOUR VENUE', 'Tell us how you would like to use the venue.'],
  ['YOUR INSPIRATION', 'Share the ideas and references that capture your celebration.'],
  ['YOUR CONTACT', 'Add the contact details for your event.'],
  ['YOUR REVIEW', 'Review the details together before you submit your event brief.'],
] as const;

export function ProcessSteps({ ready }: { ready: boolean }) {
  const root = useRef<HTMLElement>(null);
  const reduced = useMotionPreference();
  useGSAP(
    () => {
      const host = root.current;
      if (!host || !ready) return;
      const columns = host.querySelector<HTMLElement>('.venue-detail-columns')!;
      const cards = [...columns.querySelectorAll<HTMLElement>('.process-stage')];
      const svg = columns.querySelector<SVGSVGElement>('.process-path')!;
      const paths = [...svg.querySelectorAll('path')];
      let lengths: number[] = [];
      const bodies = cards.map((card) => card.querySelector<HTMLElement>('.process-body')!);
      const numbers = cards.map((card) => card.querySelector<HTMLElement>('.process-number-ink')!);
      let length = 1;
      let thresholds: number[] = [];
      let pathStops: number[] = [];
      let progress = 0;
      const draw = () => {
        // Give each chapter equal scroll time, irrespective of the bridge's length.
        // The interpolation stays tied to scroll, so reversal has no timed catch-up.
        const stops = [0, ...pathStops, 1];
        const times = [0, ...thresholds, 1];
        let segment = 0;
        while (segment < times.length - 2 && progress > times[segment + 1]) segment++;
        const local = gsap.utils.clamp(
          0,
          1,
          (progress - times[segment]) / Math.max(0.001, times[segment + 1] - times[segment]),
        );
        const eased = local * local * (3 - 2 * local);
        const ink = stops[segment] + (stops[segment + 1] - stops[segment]) * eased;
        // SVG restarts its dash pattern at every move command. Separate paths
        // let the lower row stay completely unpainted until the upper row ends.
        let travelled = 0;
        paths.forEach((path, index) => {
          const distance = gsap.utils.clamp(0, lengths[index], length * ink - travelled);
          path.style.strokeDashoffset = String(lengths[index] - distance);
          path.style.opacity = distance > 0 ? '1' : '0';
          path.dataset.drawProgress = String(lengths[index] ? distance / lengths[index] : 0);
          travelled += lengths[index];
        });
        host.dataset.processProgress = progress.toFixed(3);
        thresholds.forEach((threshold, index) => {
          const reveal = reduced ? 1 : gsap.utils.clamp(0, 1, (progress - threshold) / 0.15);
          const settled = 1 - Math.pow(1 - reveal, 3);
          gsap.set(bodies[index], { opacity: settled, y: 22 * (1 - settled) });
          gsap.set(numbers[index], { opacity: reveal, y: 0, yPercent: 105 * (1 - reveal) });
          cards[index].dataset.reached = String(reveal === 1);
        });
      };
      const measure = () => {
        const box = columns.getBoundingClientRect();
        svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
        const centres = cards.map((card) => {
          const b = card.querySelector('.process-number-wrap')!.getBoundingClientRect();
          return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2 };
        });
        const mobile = matchMedia('(max-width:767px)').matches;
        if (mobile) {
          // A narrow, nearly straight thread sits beside the chapters.
          paths[0].setAttribute(
            'd',
            `M12 0 C5 ${box.height * 0.26} 19 ${box.height * 0.7} 12 ${box.height}`,
          );
          paths[1].setAttribute('d', '');
        } else {
          // Two open strokes continue the numbered reading order. The row break
          // needs no frame-shaped return around the copy.
          const first = centres[0].y;
          const second = centres[3].y;
          const width = box.width;
          const curve = (y: number, sway: number) =>
            `M0 ${y + 12} C${width * 0.28} ${y - sway} ${width * 0.66} ${y + sway} ${width} ${y - 4}`;
          paths[0].setAttribute('d', curve(first, 18));
          paths[1].setAttribute('d', curve(second, -14));
        }
        lengths = paths.map((path) => path.getTotalLength());
        length = lengths.reduce((sum, part) => sum + part, 0);
        paths.forEach((path, index) => {
          path.style.strokeDasharray = `${lengths[index]} ${lengths[index]}`;
        });
        // Sampling only during layout measurement keeps the reveal aligned with
        // the actual curves. Scroll updates only write the cached dash position.
        let travelled = 0;
        const samples = paths.flatMap((path, part) => {
          const start = travelled;
          travelled += lengths[part];
          if (!lengths[part]) return [];
          return Array.from({ length: 181 }, (_, index) => {
            const at = (index / 180) * lengths[part];
            const point = path.getPointAtLength(at);
            return { at: start + at, x: point.x, y: point.y };
          });
        });
        pathStops = centres.map((point, index) => {
          const nearest = samples.reduce((best, sample) =>
            Math.hypot(sample.x - (mobile ? 12 : point.x), sample.y - point.y) <
            Math.hypot(best.x - (mobile ? 12 : point.x), best.y - point.y)
              ? sample
              : best,
          );
          const position = nearest.at / length;
          cards[index].dataset.pathPosition = position.toFixed(4);
          return gsap.utils.clamp(0, 1, position);
        });
        thresholds = centres.map((_, index) => index * 0.145);
        if (reduced) progress = 1;
        draw();
      };
      measure();
      host.setAttribute('data-process-ready', '');
      ScrollTrigger.addEventListener('refreshInit', measure);
      const media = gsap.matchMedia();
      media.add({ desktop: '(min-width:1100px) and (min-height:850px)', all: 'all' }, (context) => {
        const pinned = !reduced && !!context.conditions?.desktop;
        host.classList.toggle('has-process-pin', pinned);
        measure();
        const trigger = reduced
          ? null
          : ScrollTrigger.create({
              id: 'planning-steps',
              trigger: host,
              start: pinned ? 'top top' : 'top 72%',
              end: pinned ? '+=220%' : 'bottom 68%',
              pin: pinned,
              scrub: true,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                progress = self.progress;
                draw();
              },
              onRefresh: (self) => {
                progress = self.progress;
                draw();
              },
            });
        return () => {
          trigger?.kill();
          host.classList.remove('has-process-pin');
        };
      });
      return () => {
        media.revert();
        host.classList.remove('has-process-pin');
        ScrollTrigger.removeEventListener('refreshInit', measure);
        host.removeAttribute('data-process-ready');
        delete host.dataset.processProgress;
        paths.forEach((path) => {
          path.removeAttribute('style');
          delete path.dataset.drawProgress;
        });
      };
    },
    { scope: root, dependencies: [ready, reduced], revertOnUpdate: true },
  );

  return (
    <section
      ref={root}
      className="venue-details setting-process"
      aria-labelledby="venue-details-title"
    >
      <div className="venue-section-top">
        <span className="venue-kicker" id="venue-details-title">
          A LITTLE MORE POSSIBILITY
        </span>
        <p>
          Your celebration begins with a clear plan.
          <br />
          Shape the details at your own pace.
        </p>
      </div>
      <i className="process-top-rule" aria-hidden="true" />
      <div className="venue-detail-columns">
        <svg className="process-path" fill="none" aria-hidden="true" preserveAspectRatio="none">
          <path data-process-row="first" />
          <path data-process-row="second" />
        </svg>
        {stages.map(([title, copy], index) => (
          <div className="process-stage" key={title}>
            <div className="process-number-wrap">
              <span className="venue-large-number">
                <span className="process-number-ink">{String(index + 1).padStart(2, '0')}</span>
              </span>
            </div>
            <div className="process-body">
              <h3>
                <span className="process-title-ink">{title}</span>
              </h3>
              <p>{copy}</p>
              <a
                className="process-start"
                href="#signup?next=create"
                aria-label={`Start here: ${title.toLowerCase()}`}
                onClick={() => {
                  try {
                    sessionStorage.setItem('handa.brief-step-intent', String(index));
                  } catch {
                    /* The brief still opens. */
                  }
                }}
              >
                Start here <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
