import { useCallback, useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useVenueScrollState } from './useVenueScrollState';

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

      // Each heading line has its own mask. Adjacent lines cannot cross.
      host
        .querySelectorAll<HTMLElement>(
          'h2[data-venue-reveal], #venue-journal-title, #venue-contact-title',
        )
        .forEach((heading) => {
          splitHeadings.push(
            SplitText.create(heading, {
              type: 'lines',
              mask: 'lines',
              linesClass: 'venue-heading-line',
              autoSplit: true,
              onSplit(self) {
                return gsap.fromTo(
                  self.lines,
                  { yPercent: 105, rotate: 1 },
                  {
                    yPercent: 0,
                    rotate: 0,
                    duration: 1.15,
                    stagger: { amount: 0.16, ease: 'power2.out' },
                    ease: 'expo.out',
                    scrollTrigger: { trigger: heading, start: 'top 92%', once: true },
                  },
                );
              },
            }),
          );
        });
      gsap.fromTo(
        '.venue-title-window > *',
        { yPercent: 110 },
        {
          yPercent: 0,
          duration: 1.25,
          stagger: { amount: 0.14, ease: 'power2.out' },
          ease: 'expo.out',
          scrollTrigger: { trigger: '.venue-manifesto-title', start: 'top 92%', once: true },
        },
      );
      gsap.utils.toArray<HTMLElement>('[data-venue-reveal]:not(h2)', host).forEach((element) => {
        if (element.closest('.venue-journal-grid')) return;
        const photo = element.matches('figure, button');
        gsap.fromTo(element, photo ? { clipPath: 'inset(8% 0% 92% 0%)' } : { opacity: 0 }, {
          ...(photo ? { clipPath: 'inset(0%)' } : { opacity: 1 }),
          duration: photo ? 1.3 : 0.65,
          ease,
          scrollTrigger: { trigger: element, start: 'top 93%', once: true },
        });
        if (photo)
          gsap.fromTo(
            element.querySelector('img'),
            { scale: 1.13 },
            {
              scale: 1,
              duration: 1.7,
              ease,
              scrollTrigger: { trigger: element, start: 'top 93%', once: true },
            },
          );
      });
      gsap.utils.toArray<HTMLElement>('[data-venue-words]', host).forEach((element) => {
        gsap.fromTo(
          element.querySelectorAll('span'),
          { opacity: 0.24 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.06,
            scrollTrigger: { trigger: element, start: 'top 85%', end: 'bottom 58%', scrub: 0.35 },
          },
        );
      });
      mm.add('(min-width: 901px)', () => {
        ['.row-one', '.row-two'].forEach((selector, i) =>
          gsap.fromTo(
            `.venue-manifesto-title ${selector}`,
            { xPercent: i ? -1.5 : 1.5 },
            {
              xPercent: i ? 1.5 : -1.5,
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
          scrollTrigger: { trigger: '.venue-years', start: 'top 90%', once: true },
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
            once: true,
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
          scrollTrigger: { trigger: '.venue-heritage', start: 'top 70%', once: true },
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
            scrollTrigger: { trigger: card, start: 'top 96%', once: true },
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
      gsap.utils.toArray<HTMLElement>('.venue-detail-columns > div', host).forEach((element) => {
        gsap.to(element, {
          '--line-progress': 1,
          duration: 1.1,
          ease: 'power2.inOut',
          scrollTrigger: { trigger: element, start: 'top 90%', once: true },
        });
      });

      const stage = host.querySelector<HTMLElement>('.venue-gallery-stage')!;
      const slides = [...stage.querySelectorAll<HTMLElement>('.venue-slide')];
      const count = stage.querySelector('.venue-gallery-count');
      const bar = stage.querySelector<HTMLElement>('.venue-gallery-bar > i');
      stage.classList.add('is-pinned');
      slides.forEach((slide, i) => {
        gsap.set(slide, { zIndex: i, clipPath: i ? 'inset(100% 0% 0% 0%)' : 'inset(0%)' });
        slide.inert = i !== 0;
      });
      const gallery = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: stage,
          pin: true,
          scrub: 0.65,
          anticipatePin: 1,
          start: 'top top',
          end: () => `+=${innerHeight * (slides.length - 1) * 1.05}`,
          invalidateOnRefresh: true,
          refreshPriority: 1,
          onUpdate: (self) => {
            const index = Math.min(slides.length - 1, Math.floor(self.progress * 3.3 + 0.05));
            if (count) count.textContent = String(index + 1).padStart(2, '0');
            if (bar) bar.style.transform = `scaleX(${(index + 1) / slides.length})`;
            slides.forEach((slide, i) => {
              slide.inert = i !== index;
            });
          },
        },
      });
      galleryTrigger.current = gallery.scrollTrigger!;
      slides.forEach((slide, i) => {
        if (!i) return;
        const position = i - 1;
        gallery
          .fromTo(
            slide,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' },
            position,
          )
          .fromTo(
            slide.querySelector('.venue-slide-media'),
            { scale: 1.14 },
            { scale: 1, duration: 1.15, ease },
            position,
          )
          .to(
            slides[i - 1].querySelector('.venue-slide-media'),
            { yPercent: -8, duration: 1 },
            position,
          )
          .to(
            slides[i - 1].querySelector('.venue-slide-copy'),
            { opacity: 0, duration: 0.25 },
            position,
          )
          .fromTo(
            slide.querySelector('.venue-line > span'),
            { yPercent: 105 },
            { yPercent: 0, duration: 0.55, ease: 'expo.out' },
            position + 0.42,
          )
          .fromTo(
            slide.querySelectorAll('.venue-kicker,.venue-slide-meta'),
            { opacity: 0 },
            { opacity: 1, duration: 0.35 },
            position + 0.6,
          );
      });
      gallery.to({}, { duration: 0.3 });

      // A timed entrance completes without requiring another scroll gesture.
      gsap
        .timeline({
          defaults: { ease: 'expo.out' },
          scrollTrigger: {
            trigger: '.venue-experience-stage',
            start: 'top 70%',
            once: true,
          },
        })
        .fromTo(
          '.experience-letter-window > span',
          { yPercent: 110, opacity: 0 },
          { yPercent: 0, opacity: 1, duration: 1.1, stagger: { amount: 0.28, ease: 'power2.out' } },
          0,
        )
        .fromTo(
          '.venue-experience-list > a',
          { opacity: 0, '--link-reveal': 0 },
          {
            opacity: 1,
            '--link-reveal': 1,
            duration: 0.75,
            stagger: { amount: 0.12, ease: 'power2.out' },
          },
          0.12,
        )
        .fromTo('.venue-experience-action', { opacity: 0 }, { opacity: 1, duration: 0.65 }, 0.55);
      ['one', 'two'].forEach((side, i) => {
        const target = `.venue-experience-word--${side} .experience-word-ink`;
        gsap
          .timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
              trigger: '.venue-experience-stage',
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.65,
            },
          })
          .fromTo(target, { xPercent: i ? 22 : -22 }, { xPercent: 0, duration: 1 })
          .to(target, { xPercent: i ? -16 : 16, duration: 1 });
      });

      gsap.utils.toArray<HTMLElement>('.venue-journal-grid > button', host).forEach((card, i) => {
        const frame = card.querySelector('.venue-journal-frame');
        const photo = card.querySelector<HTMLElement>('.event-photo');
        gsap.fromTo(
          frame,
          { y: 32, scale: 0.97, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            duration: 0.95,
            delay: [0, 0.07, 0.115, 0.145][i] ?? 0,
            ease: 'expo.out',
            scrollTrigger: { trigger: card, start: 'top 94%', once: true },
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
      void document.fonts.ready.then(refresh);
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
        stage.classList.remove('is-pinned');
        slides.forEach((slide) => {
          slide.inert = false;
        });
      };
    },
    { scope: root, dependencies: [reduced, ready], revertOnUpdate: true },
  );

  const jumpGallery = (index: number) => {
    const trigger = galleryTrigger.current;
    if (trigger)
      scrollTo(trigger.start + (trigger.end - trigger.start) * Math.min(1, (index + 0.07) / 3));
    else
      root.current
        ?.querySelectorAll('.venue-slide')
        [index]?.scrollIntoView({ behavior: 'instant' });
  };
  return { jumpGallery, scrollSection };
}
