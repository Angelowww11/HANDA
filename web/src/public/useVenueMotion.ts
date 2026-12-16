import { useCallback, useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useVenueScrollState } from './useVenueScrollState';
import { setupOccasionMotion } from './useOccasionMotion';
import { setupEditorialMotion } from './useEditorialMotion';
import './public-motion-v2.css';

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });
const ease = 'power3.out';

/** One owner per moving surface. Essential links never depend on further scrolling. */
export function useVenueMotion(
  root: RefObject<HTMLDivElement | null>,
  reduced: boolean,
  ready = true,
) {
  const galleryTrigger = useRef<ScrollTrigger | null>(null);
  const smooth = useRef<Lenis | null>(null);
  const navigationStamp = useRef(0);
  const scrollTo = useCallback((top: number, immediate = false) => {
    navigationStamp.current = performance.now();
    if (smooth.current)
      smooth.current.scrollTo(top, {
        immediate,
        duration: Math.min(1.55, 0.7 + Math.abs(scrollY - top) / 9000),
        force: true,
        lock: top === 0 && !immediate,
      });
    else window.scrollTo({ top, behavior: immediate ? 'instant' : 'smooth' });
  }, []);
  const scrollSection = useCallback(
    (section: string, immediate = false) => {
      const target = root.current?.querySelector<HTMLElement>(`[data-section="${section}"]`);
      if (target)
        scrollTo(
          section === 'home' ? 0 : scrollY + target.getBoundingClientRect().top,
          immediate || reduced,
        );
    },
    [root, reduced, scrollTo],
  );
  useVenueScrollState(root, scrollTo, navigationStamp);

  useEffect(() => {
    if (reduced || !ready) return;
    const query = matchMedia('(hover: hover) and (pointer: fine) and (min-width: 901px)');
    let remove = () => {};
    const setup = () => {
      remove();
      if (!query.matches) return;
      const lenis = new Lenis({
        lerp: 0.095,
        smoothWheel: true,
        syncTouch: false,
        prevent: (node) =>
          document.body.style.overflow === 'hidden' || !!node.closest('dialog, .venue-mobile-nav'),
      });
      smooth.current = lenis;
      const tick = (time: number) => lenis.raf(time * 1000);
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(tick);
      remove = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
        smooth.current = null;
      };
    };
    setup();
    query.addEventListener('change', setup);
    return () => {
      query.removeEventListener('change', setup);
      remove();
    };
  }, [ready, reduced]);

  useGSAP(
    (_context, contextSafe) => {
      const host = root.current;
      if (!host || reduced || !ready) return;
      const mm = gsap.matchMedia();
      const splitHeadings: SplitText[] = [];
      const pointerCleanup: (() => void)[] = [];
      const ambientMotion: { section: Element; animation: gsap.core.Animation }[] = [];
      const manifestoTitle = host.querySelector<HTMLElement>('.venue-manifesto-title');
      if (manifestoTitle) {
        const band = document.createElement('div');
        band.className = 'venue-type-band';
        band.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 2; i++) {
          const row = document.createElement('span');
          row.className = 'venue-type-echo';
          row.textContent = (
            i ? 'YOUR PEOPLE. YOUR PLACE. YOUR MOMENT. ' : 'YOUR MOMENT. YOUR PEOPLE. YOUR PLACE. '
          ).repeat(3);
          band.append(row);
          gsap.fromTo(
            row,
            { xPercent: i ? -30 : -3 },
            {
              xPercent: i ? -3 : -30,
              ease: 'none',
              scrollTrigger: {
                trigger: manifestoTitle,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 1,
              },
            },
          );
        }
        manifestoTitle.after(band);
        pointerCleanup.push(() => band.remove());
      }
      // Use one zoom clock for the two aligned photographs during the loader crossfade.
      const heroPhotographs: Element[] = [
        ...host.querySelectorAll('.venue-hero-image'),
        ...document.querySelectorAll('.venue-intro-photo img'),
      ];
      const entrance = gsap.timeline({ defaults: { ease: 'expo.out' } });
      entrance
        .fromTo(
          '.venue-hero .venue-line > span',
          { yPercent: 108 },
          { yPercent: 0, duration: 1.35, stagger: { amount: 0.11, ease: 'power2.out' } },
          0.05,
        )
        .fromTo(
          '.venue-hero .venue-kicker, .venue-hero-foot',
          { opacity: 0 },
          { opacity: 1, duration: 0.9, stagger: 0.15 },
          0.35,
        )
        .fromTo(
          heroPhotographs,
          { scale: 1.12 },
          { scale: 1, duration: 2.3, ease: 'power2.out' },
          0,
        );
      gsap.to('.venue-hero-parallax', {
        yPercent: 18,
        ease: 'none',
        scrollTrigger: { trigger: '.venue-hero', start: 'top top', end: 'bottom top', scrub: 0.7 },
      });

      // The letters settle like the printed type on an opening invitation.
      // A line mask keeps each word inside its own line throughout the turn.
      host
        .querySelectorAll<HTMLElement>(
          'h2[data-venue-reveal], #venue-journal-title, #venue-contact-title',
        )
        .forEach((heading) => {
          splitHeadings.push(
            SplitText.create(heading, {
              type: 'lines,words,chars',
              mask: 'lines',
              linesClass: 'venue-heading-line',
              charsClass: 'venue-heading-char',
              autoSplit: true,
              onSplit(self) {
                return gsap.fromTo(
                  self.chars,
                  { yPercent: 125, rotationX: -78, rotationZ: 7, opacity: 0 },
                  {
                    yPercent: 0,
                    rotationX: 0,
                    rotationZ: 0,
                    opacity: 1,
                    duration: 1.2,
                    stagger: { amount: 0.48, ease: 'power2.out' },
                    ease: 'power4.out',
                    scrollTrigger: {
                      trigger: heading,
                      start: 'top 92%',
                      toggleActions: 'play reverse play reverse',
                    },
                  },
                );
              },
            }),
          );
        });
      host.querySelectorAll<HTMLElement>('.venue-title-window > *').forEach((row, rowIndex) => {
        splitHeadings.push(
          SplitText.create(row, {
            type: 'words,chars',
            charsClass: 'venue-heading-char',
            autoSplit: true,
            onSplit(self) {
              return gsap
                .timeline({
                  scrollTrigger: {
                    trigger: '.venue-manifesto-title',
                    start: 'top 88%',
                    end: 'bottom top',
                    toggleActions: 'play reverse play reverse',
                  },
                })
                .fromTo(
                  self.chars,
                  {
                    yPercent: rowIndex ? -155 : 155,
                    x: rowIndex ? 42 : -42,
                    rotationX: rowIndex ? 90 : -90,
                    rotationZ: rowIndex ? -13 : 13,
                    scale: 0.72,
                    opacity: 0,
                  },
                  {
                    yPercent: 0,
                    x: 0,
                    rotationX: 0,
                    rotationZ: 0,
                    scale: 1,
                    opacity: 1,
                    duration: 1.5,
                    stagger: { amount: 0.62, from: rowIndex ? 'end' : 'start', ease: 'power2.out' },
                    ease: 'power4.out',
                  },
                  rowIndex * 0.12,
                );
            },
          }),
        );
      });
      gsap.utils.toArray<HTMLElement>('[data-venue-reveal]:not(h2)', host).forEach((element) => {
        if (element.closest('.venue-journal-grid')) return;
        const photo = element.matches('figure, button');
        if (photo && element.querySelector('.event-photo')) {
          const frame = element.querySelector<HTMLElement>('.event-photo')!;
          // Three solid paper leaves share one image surface. They reveal the
          // existing photograph rather than loading duplicate image layers.
          const shutters = Array.from({ length: 3 }, (_, index) => {
            const leaf = document.createElement('span');
            leaf.className = `venue-photo-shutter venue-photo-shutter--${index}`;
            leaf.setAttribute('aria-hidden', 'true');
            frame.append(leaf);
            return leaf;
          });
          pointerCleanup.push(() => shutters.forEach((leaf) => leaf.remove()));
          frame.classList.add('venue-photo-aperture');
          pointerCleanup.push(() => frame.classList.remove('venue-photo-aperture'));
          gsap
            .timeline({
              defaults: { ease: 'power3.out' },
              scrollTrigger: {
                trigger: frame,
                start: 'top 89%',
                end: 'bottom top',
                toggleActions: 'play reverse play reverse',
              },
            })
            .fromTo(
              shutters,
              { scaleY: 1 },
              {
                scaleY: 0,
                duration: 1.15,
                stagger: {
                  amount: 0.22,
                  from: element.matches('.venue-detail') ? 'end' : 'start',
                  ease: 'power2.out',
                },
              },
              0,
            )
            .fromTo(
              frame.querySelector('img'),
              {
                scale: 1.24,
                yPercent: element.matches('.venue-detail') ? -9 : 9,
              },
              { scale: 1, yPercent: 0, duration: 2.1, ease: 'power3.out' },
              0,
            );
          return;
        }
        if (element.matches('.venue-manifesto-followup > p:first-child')) return;
        gsap.fromTo(element, photo ? { clipPath: 'inset(8% 0% 92% 0%)' } : { opacity: 0 }, {
          ...(photo ? { clipPath: 'inset(0%)' } : { opacity: 1 }),
          duration: photo ? 1.3 : 0.65,
          ease,
          scrollTrigger: {
            trigger: element,
            start: 'top 93%',
            toggleActions: 'play reverse play reverse',
          },
        });
        if (photo)
          gsap.fromTo(
            element.querySelector('img'),
            { scale: 1.13 },
            {
              scale: 1,
              duration: 1.7,
              ease,
              scrollTrigger: {
                trigger: element,
                start: 'top 93%',
                toggleActions: 'play reverse play reverse',
              },
            },
          );
      });
      gsap.utils.toArray<HTMLElement>('[data-venue-words]', host).forEach((element) => {
        splitHeadings.push(
          SplitText.create(element, {
            type: 'lines,words,chars',
            mask: 'lines',
            charsClass: 'venue-story-char',
            autoSplit: true,
            onSplit(self) {
              return gsap.fromTo(
                self.chars,
                { yPercent: 105, rotationX: -65, opacity: 0.12 },
                {
                  yPercent: 0,
                  rotationX: 0,
                  opacity: 1,
                  duration: 1.1,
                  ease: 'power3.out',
                  stagger: { amount: 0.9, ease: 'power2.out' },
                  scrollTrigger: {
                    trigger: element,
                    start: 'top 88%',
                    end: 'bottom top',
                    toggleActions: 'play reverse play reverse',
                  },
                },
              );
            },
          }),
        );
      });
      const welcome = host.querySelector<HTMLElement>('.venue-manifesto-followup > p:first-child');
      if (welcome)
        splitHeadings.push(
          SplitText.create(welcome, {
            type: 'lines,words,chars',
            mask: 'lines',
            charsClass: 'venue-story-char',
            autoSplit: true,
            onSplit(self) {
              return gsap.fromTo(
                self.chars,
                { yPercent: 112, opacity: 0, rotationX: -65 },
                {
                  yPercent: 0,
                  opacity: 1,
                  rotationX: 0,
                  duration: 1.1,
                  ease: 'power3.out',
                  stagger: { amount: 0.85, ease: 'power1.out' },
                  scrollTrigger: {
                    trigger: welcome,
                    start: 'top 88%',
                    end: 'bottom top',
                    toggleActions: 'play reverse play reverse',
                  },
                },
              );
            },
          }),
        );
      mm.add('(min-width: 901px)', () => {
        ['.row-one', '.row-two'].forEach((selector, i) =>
          gsap.fromTo(
            `.venue-manifesto-title ${selector}`,
            { xPercent: i ? 9 : -9 },
            {
              xPercent: i ? -5 : 5,
              ease: 'none',
              scrollTrigger: {
                trigger: '.venue-manifesto-title',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.8,
              },
            },
          ),
        );
      });

      const counter = host.querySelector<HTMLElement>('[data-years-count]');
      if (counter) {
        const years = { value: 0 };
        counter.textContent = '0';
        gsap.to(years, {
          value: 15,
          duration: 2.1,
          ease: 'power2.out',
          onUpdate: () => {
            counter.textContent = String(Math.floor(years.value));
          },
          onComplete: () => {
            counter.textContent = '15';
            counter.dataset.counted = 'true';
          },
          scrollTrigger: {
            trigger: '.venue-years',
            start: 'top 90%',
            toggleActions: 'play reverse play reverse',
          },
        });
      }
      gsap.fromTo(
        '.thread-draw',
        { strokeDasharray: 1, strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          // A pathLength of one needs fractional dash values throughout the draw.
          autoRound: false,
          duration: 2.6,
          ease: 'power2.inOut',
          scrollTrigger: {
            trigger: '.venue-heritage',
            start: 'top 70%',
            toggleActions: 'play reverse play reverse',
          },
        },
      );
      gsap.fromTo(
        '.thread-traveller, .thread-echo',
        { opacity: 0 },
        {
          opacity: 0.65,
          duration: 0.8,
          delay: 1.8,
          scrollTrigger: {
            trigger: '.venue-heritage',
            start: 'top 70%',
            toggleActions: 'play reverse play reverse',
          },
        },
      );
      const thread = host.querySelector<SVGSVGElement>('.celebration-thread');
      const heritage = host.querySelector('.venue-heritage');
      if (thread && heritage) {
        // One morph controls every stroke so the ink stays on the same flowing ribbon.
        const flow = gsap.to(thread.querySelectorAll('path'), {
          attr: {
            d: 'M-40 205 C180 -20 1030 70 1070 285 C1135 520 405 475 430 260 C460 70 1100 390 875 640 C725 810 165 705 95 950',
          },
          duration: 7.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          paused: true,
        });
        ambientMotion.push({ section: heritage, animation: flow });
        gsap.fromTo(
          thread,
          { yPercent: 3 },
          {
            yPercent: -4,
            ease: 'none',
            scrollTrigger: {
              trigger: heritage,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 1.1,
            },
          },
        );
      }
      gsap.utils.toArray<HTMLElement>('.venue-memory-card', host).forEach((card, i) => {
        // This tween alone owns the card's position and angle.
        gsap.fromTo(
          card,
          { y: i ? 85 : 55, rotation: i ? 10 : -10 },
          {
            y: i ? -50 : -25,
            rotation: i ? -4 : 3,
            ease: 'none',
            scrollTrigger: { trigger: card, start: 'top bottom', end: 'bottom top', scrub: 0.85 },
          },
        );
        gsap.fromTo(
          card,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.7,
            scrollTrigger: {
              trigger: card,
              start: 'top 96%',
              toggleActions: 'play reverse play reverse',
            },
          },
        );
      });

      // A shared paper surface makes the colour continuous across section boundaries.
      const paperScenes: [string, string, string][] = [
        ['.venue-manifesto', '#f3f2ef', '#e6e5de'],
        ['.venue-heritage', '#e6e5de', '#d8ddd2'],
        ['.venue-gallery-intro', '#d8ddd2', '#eeece5'],
        ['.venue-details', '#eeece5', '#dce2d7'],
        ['.venue-photo-journal', '#dce2d7', '#e5ddd3'],
        ['.venue-faq', '#e5ddd3', '#eeece5'],
      ];
      paperScenes.forEach(([selector, from, to]) =>
        gsap.fromTo(
          '.venue-paper-surface',
          { backgroundColor: from },
          {
            backgroundColor: to,
            immediateRender: false,
            ease: 'none',
            scrollTrigger: { trigger: selector, start: 'top 80%', end: 'top 10%', scrub: 0.65 },
          },
        ),
      );
      pointerCleanup.push(setupEditorialMotion(host));
      const occasion = setupOccasionMotion(host);
      galleryTrigger.current = occasion.trigger;

      gsap.utils.toArray<HTMLElement>('.venue-journal-grid > button', host).forEach((card, i) => {
        const frame = card.querySelector('.venue-journal-frame');
        const photo = card.querySelector<HTMLElement>('.event-photo');
        gsap.fromTo(
          frame,
          { clipPath: 'inset(12% 0 12% 0)', opacity: 0.25 },
          {
            clipPath: 'inset(0%)',
            opacity: 1,
            duration: 0.95,
            delay: [0, 0.07, 0.115, 0.145][i] ?? 0,
            ease: 'expo.out',
            scrollTrigger: {
              trigger: card,
              start: 'top 94%',
              toggleActions: 'play reverse play reverse',
            },
          },
        );
        // Keep one entrance on the frame; the photograph only moves in response to the pointer.
        gsap.set(photo, { scale: 1.06 });
        if (!photo || !contextSafe || !matchMedia('(hover:hover) and (pointer:fine)').matches)
          return;
        const moveX = gsap.quickTo(photo, 'x', { duration: 0.45, ease: 'power3.out' });
        const moveY = gsap.quickTo(photo, 'y', { duration: 0.45, ease: 'power3.out' });
        let rect: DOMRect;
        const enter = () => {
          rect = card.getBoundingClientRect();
        };
        const move = contextSafe((event: PointerEvent) => {
          if (!rect) return;
          moveX((event.clientX - rect.left - rect.width / 2) * 0.035);
          moveY((event.clientY - rect.top - rect.height / 2) * 0.035);
        });
        const leave = contextSafe(() => {
          moveX(0);
          moveY(0);
        });
        card.addEventListener('pointerenter', enter);
        card.addEventListener('pointermove', move);
        card.addEventListener('pointerleave', leave);
        pointerCleanup.push(() => {
          card.removeEventListener('pointerenter', enter);
          card.removeEventListener('pointermove', move);
          card.removeEventListener('pointerleave', leave);
        });
      });
      gsap.fromTo(
        '.venue-statement-photo',
        { yPercent: -8 },
        {
          yPercent: 8,
          ease: 'none',
          scrollTrigger: {
            trigger: '.venue-statement',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.7,
          },
        },
      );
      const ambient = new IntersectionObserver((entries) => {
        entries.forEach(({ target, isIntersecting }) => {
          target.toggleAttribute('data-in-view', isIntersecting);
          ambientMotion.forEach(({ section, animation }) => {
            if (section === target) animation.paused(!isIntersecting || document.hidden);
          });
        });
      });
      host
        .querySelectorAll('.venue-heritage, .venue-experience, .venue-hero')
        .forEach((el) => ambient.observe(el));
      const visibility = () => {
        host.toggleAttribute('data-page-hidden', document.hidden);
        ambientMotion.forEach(({ section, animation }) =>
          animation.paused(document.hidden || !section.hasAttribute('data-in-view')),
        );
      };
      visibility();
      document.addEventListener('visibilitychange', visibility);
      let alive = true;
      const refresh = () => {
        if (alive) {
          smooth.current?.resize();
          ScrollTrigger.sort();
          ScrollTrigger.refresh();
        }
      };
      refresh();
      if (document.fonts.status !== 'loaded') void document.fonts.ready.then(refresh);
      if (document.readyState !== 'complete')
        window.addEventListener('load', refresh, { once: true });
      return () => {
        alive = false;
        window.removeEventListener('load', refresh);
        ambient.disconnect();
        document.removeEventListener('visibilitychange', visibility);
        pointerCleanup.forEach((remove) => remove());
        mm.revert();
        splitHeadings.forEach((split) => split.revert());
        if (counter) counter.textContent = '15';
        galleryTrigger.current = null;
        occasion.cleanup();
      };
    },
    { scope: root, dependencies: [reduced, ready], revertOnUpdate: true },
  );

  const jumpGallery = (index: number) => {
    const trigger = galleryTrigger.current;
    if (trigger)
      scrollTo(
        trigger.start +
          ((trigger.end - trigger.start) * index) /
            Math.max(1, (root.current?.querySelectorAll('.venue-slide').length ?? 1) - 1),
      );
    else
      root.current
        ?.querySelectorAll('.venue-slide')
        [index]?.scrollIntoView({ behavior: 'instant' });
  };
  return { jumpGallery, scrollSection };
}
