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
import './crafted-motion.css';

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
  const sectionRequest = useRef(0);
  const scrollTo = useCallback((top: number, immediate = false) => {
    navigationStamp.current = performance.now();
    if (smooth.current) smooth.current.scrollTo(top, { immediate, duration: 1, force: true });
    else
      window.scrollTo({
        top,
        behavior:
          immediate || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
      });
  }, []);
  const scrollSection = useCallback(
    (section: string, immediate = false) => {
      const ticket = ++sectionRequest.current;
      const place = () => {
        if (ticket !== sectionRequest.current) return;
        const target = root.current?.querySelector<HTMLElement>(`[data-section="${section}"]`);
        if (!target) return;
        smooth.current?.resize();
        scrollTo(
          section === 'home' ? 0 : scrollY + target.getBoundingClientRect().top,
          immediate || reduced,
        );
      };
      if (immediate)
        requestAnimationFrame(() => {
          if (ticket !== sectionRequest.current || !root.current) return;
          ScrollTrigger.refresh();
          requestAnimationFrame(place);
        });
      else place();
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
          document.body.style.overflow === 'hidden' ||
          !!node.closest('dialog, .venue-mobile-nav, .venue-journal-viewport'),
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

      // Use one zoom clock for the two aligned photographs during the loader crossfade.
      const heroPhotographs: Element[] = [
        ...host.querySelectorAll('.venue-hero-image'),
        ...document.querySelectorAll('.venue-intro-photo img'),
      ];
      const entrance = gsap.timeline({ defaults: { ease: 'expo.out' } });
      entrance
        .fromTo(
          '.venue-hero .venue-line > span',
          {
            yPercent: 0,
            color: 'transparent',
            webkitTextStrokeColor: '#f3eee3',
            webkitTextStrokeWidth: '0.8px',
            opacity: 0,
            y: 14,
          },
          {
            opacity: 1,
            y: 0,
            duration: 1.35,
            stagger: { amount: 0.11, ease: 'power2.out' },
          },
          0.05,
        )
        .to(
          '.venue-hero .venue-line > span',
          { color: '#f3eee3', webkitTextStrokeWidth: '0px', duration: 1.3, stagger: 0.11 },
          0.48,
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
              aria: 'auto',
              mask: 'lines',
              linesClass: 'venue-heading-line',
              charsClass: 'venue-heading-char',
              autoSplit: true,
              onSplit(self) {
                const ink = getComputedStyle(heading).color;
                const timing = heading.id === 'venue-contact-title' ? 1.35 : 1;
                return gsap
                  .timeline({
                    scrollTrigger: {
                      trigger: heading,
                      start: 'top 92%',
                      toggleActions: 'play reverse play reverse',
                    },
                  })
                  .fromTo(
                    self.chars,
                    {
                      yPercent: 0,
                      color: 'transparent',
                      webkitTextStrokeColor: ink,
                      webkitTextStrokeWidth: '0.65px',
                      y: 10,
                      opacity: 0,
                    },
                    {
                      y: 0,
                      opacity: 1,
                      duration: 0.7 * timing,
                      ease: 'power2.inOut',
                      stagger: { amount: 0.22, ease: 'sine.out' },
                    },
                    0,
                  )
                  .to(
                    self.chars,
                    {
                      color: ink,
                      webkitTextStrokeWidth: '0px',
                      duration: 0.65 * timing,
                      ease: 'sine.inOut',
                      stagger: { amount: 0.22, ease: 'sine.out' },
                    },
                    0.25 * timing,
                  );
              },
            }),
          );
        });
      // The outlined copies share the ink's baseline, as in the Manila reference.
      // Each entire row travels; the letters only own their entrance.
      host.querySelectorAll<HTMLElement>('.venue-kinetic-row').forEach((row, rowIndex) => {
        const track = row.querySelector('.manifesto-type-track');
        gsap.fromTo(
          track,
          { x: () => innerWidth * (rowIndex === 1 ? 0.075 : -0.075) },
          {
            x: () => innerWidth * (rowIndex === 1 ? -0.11 : 0.11),
            ease: 'none',
            scrollTrigger: {
              trigger: '.venue-kinetic-title',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          },
        );
      });
      gsap.utils.toArray<HTMLElement>('[data-venue-reveal]:not(h2)', host).forEach((element) => {
        if (element.closest('.venue-journal-grid')) return;
        const photo = element.matches('figure, button');
        if (photo && element.querySelector('.event-photo')) {
          const frame = element.querySelector<HTMLElement>('.event-photo')!;
          frame.classList.add('venue-photo-horizontal');
          pointerCleanup.push(() => frame.classList.remove('venue-photo-horizontal'));
          const reverse = element.classList.contains('venue-detail');
          gsap
            .timeline({
              scrollTrigger: {
                trigger: element,
                start: 'top 94%',
                end: 'top 48%',
                scrub: 0.15,
                invalidateOnRefresh: true,
              },
            })
            .fromTo(
              frame,
              { xPercent: reverse ? 5 : -5, opacity: 0 },
              { xPercent: 0, opacity: 1, duration: 1, ease: 'power2.out' },
              0,
            )
            .fromTo(
              frame.querySelector('img'),
              { xPercent: reverse ? -2 : 2, scale: 1.07 },
              { xPercent: 0, scale: 1, duration: 1, ease: 'none' },
              0,
            );
          return;
        }
        if (element.closest('.venue-manifesto-copy, .venue-manifesto-followup')) return;
        gsap.fromTo(
          element,
          { opacity: 0, y: 10 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: 'sine.inOut',
            scrollTrigger: {
              trigger: element,
              start: 'top 93%',
              toggleActions: 'play reverse play reverse',
            },
          },
        );
      });

      // The two editorial rows follow the same horizontal scroll gesture.
      host
        .querySelectorAll<HTMLElement>('[data-venue-words], .venue-manifesto-followup > p')
        .forEach((copy) => {
          const reverse = !!copy.closest('.venue-manifesto-followup');
          gsap.fromTo(
            copy,
            {
              x: reverse ? 24 : -24,
              opacity: 0,
            },
            {
              x: 0,
              opacity: 1,
              ease: 'sine.inOut',
              scrollTrigger: { trigger: copy, start: 'top 94%', end: 'top 66%', scrub: 0.18 },
            },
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
      const thread = host.querySelector<SVGSVGElement>('.celebration-thread');
      if (thread) {
        const path = thread.querySelector<SVGPathElement>('.thread-draw')!;
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: '.venue-heritage',
            start: 'top 90%',
            end: 'bottom 75%',
            scrub: true,
          },
        });
        gsap.set(path, { strokeDasharray: 1, strokeDashoffset: 1 });
        timeline.to(path, { strokeDashoffset: 0, autoRound: false, duration: 1, ease: 'none' }, 0);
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

      gsap.utils
        .toArray<HTMLElement>('.venue-journal-grid > button', host)
        .forEach((card, index) => {
          const frame = card.querySelector<HTMLElement>('.venue-journal-frame')!;
          const photo = card.querySelector<HTMLElement>('.event-photo')!;
          const image = card.querySelector('img');
          // The flat card owns hit testing. Only its nested image answers the pointer.
          gsap.fromTo(
            frame,
            {
              x: () => (innerWidth < 768 ? 0.08 : 0.22) * innerWidth * (1.5 - index),
              y: 70 + index * 14,
              scale: innerWidth < 768 ? 0.94 : 0.82,
              rotation: (index - 1.5) * 5,
              opacity: 0,
            },
            {
              x: 0,
              y: 0,
              scale: 1,
              rotation: 0,
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: '.venue-photo-journal',
                start: 'top 90%',
                end: 'top 22%',
                scrub: 0.22,
                invalidateOnRefresh: true,
              },
            },
          );
          gsap.fromTo(
            card.querySelector('.venue-journal-label'),
            { opacity: 0 },
            {
              opacity: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: '.venue-photo-journal',
                start: 'top 74%',
                end: 'top 38%',
                scrub: 0.18,
              },
            },
          );
          gsap.fromTo(
            image,
            { scale: 1.13 },
            {
              scale: 1.04,
              ease: 'none',
              scrollTrigger: {
                trigger: '.venue-photo-journal',
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.25,
              },
            },
          );
          if (contextSafe && matchMedia('(hover:hover) and (pointer:fine)').matches) {
            const xTo = gsap.quickTo(photo, 'x', { duration: 0.32, ease: 'power3.out' });
            const yTo = gsap.quickTo(photo, 'y', { duration: 0.32, ease: 'power3.out' });
            let hitBox: DOMRect | undefined;
            const reset = () => {
              hitBox = undefined;
            };
            const enter = () => {
              hitBox = card.getBoundingClientRect();
            };
            const move = contextSafe((event: PointerEvent) => {
              if (event.buttons) {
                reset();
                return;
              }
              const box = hitBox ?? (hitBox = card.getBoundingClientRect());
              xTo(gsap.utils.clamp(-8, 8, (event.clientX - box.left - box.width / 2) * 0.025));
              yTo(gsap.utils.clamp(-8, 8, (event.clientY - box.top - box.height / 2) * 0.025));
            });
            const leave = contextSafe(() => {
              reset();
              xTo(0);
              yTo(0);
            });
            card.addEventListener('pointerenter', enter);
            window.addEventListener('scroll', reset, { passive: true });
            window.addEventListener('resize', reset);
            card.addEventListener('pointermove', move);
            card.addEventListener('pointerleave', leave);
            pointerCleanup.push(() => {
              card.removeEventListener('pointerenter', enter);
              window.removeEventListener('scroll', reset);
              window.removeEventListener('resize', reset);
              card.removeEventListener('pointermove', move);
              card.removeEventListener('pointerleave', leave);
            });
          }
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
        });
      });
      host
        .querySelectorAll('.venue-heritage, .venue-experience, .venue-hero')
        .forEach((el) => ambient.observe(el));
      const visibility = () => {
        host.toggleAttribute('data-page-hidden', document.hidden);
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
