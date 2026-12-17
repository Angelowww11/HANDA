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
        const width = box.width;
        const stops: number[] = [];
        // Measure the actual arc at each chapter, rather than the nearest point
        // on a crossing curve. The return can pass behind the earlier copy
        // without accidentally revealing an earlier or later chapter.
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
            `M${width * 0.38} 0 C${first.x + 24} 4 ${first.x + 10} ${first.y - 22} ${first.x} ${first.y}`,
            0,
          );
          centres.slice(1).forEach((point, index) => {
            const previous = centres[index];
            const span = point.y - previous.y;
            // The same quiet thread weaves behind the mobile chapters. Its
            // control points stay inside the content width at every size.
            append(
              0,
              `C8 ${previous.y + span * 0.32} ${width * 0.94} ${point.y - span * 0.28} ${point.x} ${point.y}`,
              index + 1,
            );
          });
          const last = centres[5];
          append(
            0,
            `C12 ${last.y + 64} ${width * 0.54} ${box.height - 20} ${width * 0.7} ${box.height}`,
          );
        } else {
          const [one, two, three, four, five, six] = centres;
          const span = four.y - one.y;
          // Broad, tangent-linked curves replace the two ruled rows. The long
          // return bends through the gap and the copy, like the heritage thread.
          append(
            0,
            `M0 ${one.y + span * 0.38} C${width * 0.015} ${one.y + span * 0.22} ${one.x - 18} ${one.y + 22} ${one.x} ${one.y}`,
            0,
          );
          append(
            0,
            `C${one.x + width * 0.1} ${one.y - span * 0.3} ${two.x - width * 0.12} ${two.y + span * 0.7} ${two.x} ${two.y}`,
            1,
          );
          append(
            0,
            `C${two.x + width * 0.12} ${two.y - span * 0.5} ${three.x - width * 0.12} ${three.y + span * 0.28} ${three.x} ${three.y}`,
            2,
          );
          append(
            0,
            `C${width * 0.99} ${three.y - span * 0.3} ${width} ${four.y - span * 0.1} ${width * 0.78} ${four.y - span * 0.18} C${width * 0.51} ${four.y - span * 0.28} ${width * 0.2} ${one.y + span * 0.28} ${four.x} ${four.y}`,
            3,
          );
          append(1, `M${four.x} ${four.y}`);
          append(
            1,
            `C${four.x - 28} ${four.y + span * 0.35} ${five.x - width * 0.12} ${five.y + span * 0.65} ${five.x} ${five.y}`,
            4,
          );
          append(
            1,
            `C${five.x + width * 0.12} ${five.y - span * 0.65} ${six.x - width * 0.12} ${six.y + span * 0.28} ${six.x} ${six.y}`,
            5,
          );
          append(
            1,
            `C${six.x + width * 0.1} ${six.y - span * 0.24} ${width * 0.98} ${six.y + span * 0.3} ${width} ${six.y + span * 0.46}`,
          );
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
