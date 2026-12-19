import { useRef } from 'react';
import { ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { useMotionPreference } from '../services/motionPreference';
import './process-steps.css';

gsap.registerPlugin(ScrollTrigger, useGSAP);
const stages = [
  [
    'Occasion',
    'Choose the date, guest count, budget and starting package for your event.',
    'Plan my occasion',
  ],
  ['Style', 'Choose your colours and tell us how you want the room to feel.', 'Choose my colours'],
  ['Venue', 'Arrange the tables and check the view from a guest’s seat.', 'Design my layout'],
  [
    'Inspiration',
    'Share a photograph or describe the details you want us to include.',
    'Add inspiration',
  ],
  [
    'Contact',
    'Tell us who to contact about your event and how to reach them.',
    'Add contact details',
  ],
  ['Review', 'Check the plan and the details before you send your brief.', 'Review my brief'],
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
      const spark = svg.querySelector<SVGCircleElement>('.process-spark')!;
      let lengths: number[] = [];
      let length = 1;
      let thresholds: number[] = [];
      let pathStops: number[] = [];
      let progress = 0;
      let pinned = false;
      const draw = () => {
        // Give each chapter equal scroll time, irrespective of each wave's length.
        // The interpolation stays tied to scroll, so reversal has no timed catch-up.
        const stops = [0, ...pathStops, 1];
        const finish = pinned ? 0.9 : 1;
        const times = [0, ...thresholds, finish];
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
        const drawing = !reduced && progress > 0 && progress < finish;
        spark.style.opacity = drawing ? '1' : '0';
        paths.forEach((path, index) => {
          const distance = gsap.utils.clamp(0, lengths[index], length * ink - travelled);
          path.style.strokeDashoffset = String(lengths[index] - distance);
          path.style.opacity = distance > 0 ? '1' : '0';
          path.dataset.drawProgress = String(lengths[index] ? distance / lengths[index] : 0);
          if (drawing && distance > 0 && distance < lengths[index]) {
            const tip = path.getPointAtLength(distance);
            spark.setAttribute('cx', String(tip.x));
            spark.setAttribute('cy', String(tip.y));
          }
          travelled += lengths[index];
        });
        host.dataset.processProgress = progress.toFixed(3);
        thresholds.forEach((threshold, index) => {
          const reveal = reduced ? 1 : gsap.utils.clamp(0, 1, (progress - threshold) / 0.15);
          const card = cards[index];
          const value = reveal.toFixed(4);
          if (card.style.getPropertyValue('--reveal') === value) return;
          card.style.setProperty('--reveal', value);
          card.dataset.reached = String(reveal === 1);
          card.toggleAttribute('data-action-visible', reveal > 0.5);
        });
      };
      const measure = () => {
        const box = columns.getBoundingClientRect();
        const viewport = document.documentElement.clientWidth;
        const left = -box.left - 32;
        const right = viewport - box.left + 32;
        // Use the viewport as the crop. The strokes continue past its edges,
        // rather than ending at the otherwise invisible content gutters.
        svg.style.left = `${-box.left}px`;
        svg.style.width = `${viewport}px`;
        svg.setAttribute('viewBox', `${-box.left} 0 ${viewport} ${box.height}`);
        const centres = cards.map((card) => {
          const b = card.querySelector('.process-number-wrap')!.getBoundingClientRect();
          return { x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2 };
        });
        const mobile = matchMedia('(max-width:767px)').matches;
        const stops: number[] = [];
        // Measure the actual arc at each chapter. The cumulative distance keeps
        // the lower stroke hidden until the upper stroke leaves the viewport.
        const append = (part: number, command: string, chapter?: number) => {
          const path = paths[part];
          path.setAttribute('d', `${path.getAttribute('d') || ''} ${command}`.trim());
          if (chapter !== undefined)
            stops[chapter] = paths
              .slice(0, part + 1)
              .reduce((sum, p) => sum + p.getTotalLength(), 0);
        };
        paths.forEach((path) => path.setAttribute('d', ''));
        if (mobile) {
          const first = centres[0];
          append(
            0,
            `M${left} 0 C${first.x - 28} 0 ${first.x + 10} ${first.y - 22} ${first.x} ${first.y}`,
            0,
          );
          centres.slice(1).forEach((point, index) => {
            const previous = centres[index];
            // Keep the curve in the left margin beside the copy and links.
            append(0, `C-4 ${previous.y + 62} -4 ${point.y - 62} ${point.x} ${point.y}`, index + 1);
          });
          const last = centres[5];
          const bottom = box.height;
          append(
            0,
            `C0 ${last.y + 50} 0 ${bottom - 80} 20 ${bottom - 45} S${right - 90} ${bottom} ${right} ${bottom}`,
          );
        } else {
          const pitch = (centres[2].x - centres[0].x) / 2;
          const amplitude = Math.min(52, centres[0].y - 10, Math.max(30, pitch * 0.14));
          const frequency = Math.PI / pitch;
          // The two rows share one phase, wavelength and amplitude. Cubic
          // Hermite segments meet at matching tangents, with no enclosed return.
          [0, 1].forEach((row) => {
            const chapters = centres.slice(row * 3, row * 3 + 3);
            const baseline = chapters[0].y;
            const wave = (x: number) =>
              baseline + amplitude * Math.sin((x - centres[0].x) * frequency);
            const slope = (x: number) =>
              amplitude * frequency * Math.cos((x - centres[0].x) * frequency);
            const knots = [left, right, ...chapters.map((point) => point.x)];
            for (let x = centres[0].x - pitch * 2; x < right; x += pitch / 2)
              if (x > left && !knots.some((knot) => Math.abs(knot - x) < 0.1)) knots.push(x);
            knots.sort((a, b) => a - b);
            append(row, `M${left} ${wave(left)}`);
            knots.slice(1).forEach((x, index) => {
              const previous = knots[index];
              const third = (x - previous) / 3;
              const chapter = chapters.findIndex((point) => Math.abs(point.x - x) < 0.1);
              append(
                row,
                `C${previous + third} ${wave(previous) + slope(previous) * third} ${x - third} ${wave(x) - slope(x) * third} ${x} ${wave(x)}`,
                chapter < 0 ? undefined : row * 3 + chapter,
              );
            });
          });
        }
        lengths = paths.map((path) => path.getTotalLength());
        length = lengths.reduce((sum, part) => sum + part, 0);
        paths.forEach((path, index) => {
          path.style.strokeDasharray = `${lengths[index]} ${lengths[index]}`;
        });
        pathStops = stops.map((distance, index) => {
          const position = distance / length;
          cards[index].dataset.pathPosition = position.toFixed(4);
          return gsap.utils.clamp(0, 1, position);
        });
        // Let the stroke enter from the screen edge before the first number appears.
        thresholds = centres.map((_, index) => 0.04 + index * (pinned ? 0.13 : 0.145));
        if (reduced) progress = 1;
        draw();
      };
      measure();
      host.setAttribute('data-process-ready', '');
      ScrollTrigger.addEventListener('refreshInit', measure);
      const media = gsap.matchMedia();
      const pinViewport =
        '(min-width: 1024px) and (min-height: 600px), (min-width: 768px) and (min-height: 850px)';
      media.add({ desktop: pinViewport, all: 'all' }, (context) => {
        pinned = !reduced && !!context.conditions?.desktop;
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
        svg.style.removeProperty('left');
        svg.style.removeProperty('width');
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
          YOUR EVENT BRIEF
        </span>
        <p>
          Plan your celebration in six steps.
          <br />
          Start with any step.
        </p>
      </div>
      <i className="process-top-rule" aria-hidden="true" />
      <div className="venue-detail-columns">
        <svg className="process-path" fill="none" aria-hidden="true" preserveAspectRatio="none">
          <defs>
            <linearGradient id="process-ink">
              <stop stopColor="#687955" />
              <stop offset=".42" stopColor="#a7783d" />
              <stop offset=".72" stopColor="#bd9856" />
              <stop offset="1" stopColor="#687955" />
            </linearGradient>
          </defs>
          <path data-process-row="first" />
          <path data-process-row="second" />
          <circle className="process-spark" r="4" />
        </svg>
        {stages.map(([title, copy, action], index) => (
          <div className="process-stage" key={title}>
            <div className="process-number-wrap">
              <span className="venue-large-number">
                <span className="process-number-ink">{String(index + 1).padStart(2, '0')}</span>
              </span>
            </div>
            <div className="process-body">
              <h3>
                <span className="process-title-ink">YOUR {title.toUpperCase()}</span>
              </h3>
              <p>{copy}</p>
              <a
                className="process-start"
                href="#signup?next=create"
                onClick={() => {
                  try {
                    sessionStorage.setItem('handa.brief-step-intent', String(index));
                  } catch {
                    /* The brief still opens. */
                  }
                }}
              >
                {action} <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
