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
import './scroll-anchor.css';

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

      // The live hero owns its camera. The loader only samples that camera.
      const heroPhotographs = host.querySelectorAll('.venue-hero-image');
      const entrance = gsap.timeline({ defaults: { ease: 'expo.out' } });
      entrance
        .fromTo(
          '.venue-hero .venue-line > span',
          {
            yPercent: 108,
            opacity: 0,
          },
          {
            opacity: 1,
            yPercent: 0,
            duration: 1.25,
            stagger: { amount: 0.16, ease: 'power2.out' },
          },
          0.28,
        )
        .fromTo(
          '.venue-hero .hero-plan',
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.85 },
          0.65,
        )
        .fromTo(
          '.venue-hero .venue-kicker, .venue-hero-foot',
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.9, stagger: 0.15 },
          0.4,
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
          'h2[data-venue-reveal], #venue-contact-title',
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
              { clipPath: reverse ? 'inset(0 0 0 85%)':'inset(0 85% 0 0)', yPercent: 6 },
              { clipPath:'inset(0 0% 0 0%)', yPercent:0, duration: 1, ease: 'power2.out' },
              0,
            )
            .fromTo(
              frame.querySelector('img'),
              { xPercent: reverse ? -5 : 5, scale: 1.16 },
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

      const statement = host.querySelector<HTMLElement>('.venue-statement');
      if (statement) {
        const lines = [...statement.querySelectorAll<HTMLElement>('.invitation-line > span')];
        statement.dataset.invitationState = 'waiting';
        const invitation = gsap.timeline({
          onStart: () => { statement.dataset.invitationState = 'entering'; },
          onComplete: () => { statement.dataset.invitationState = 'ready'; },
          onReverseComplete: () => { statement.dataset.invitationState = 'waiting'; },
          scrollTrigger: {
            trigger: statement.querySelector('.invitation-lines'),
            start: 'top 85%',
            end: 'bottom top',
            toggleActions: 'restart reverse restart reverse',
          },
        });
        invitation.fromTo(
          statement.querySelector('.venue-kicker'),
          { opacity: 0, y: 18 },
          { opacity: 1, y: 0, duration: 0.9, ease: 'power2.out' },
          0,
        );
        lines.forEach((line, index) => {
          invitation.fromTo(
            line,
            { yPercent: 108, opacity: 0 },
            {
              yPercent: 0,
              opacity: 1,
              duration: index === 2 ? 1.25 : 1,
              ease: 'power3.out',
            },
            0.18 + index * 0.3,
          );
        });
        // Text and camera use separate surfaces so their movements never fight.
        gsap.fromTo(
          statement.querySelector('.venue-statement-photo'),
          { yPercent: -5, scale: 1.12 },
          {
            yPercent: 5,
            scale: 1,
            ease: 'none',
            scrollTrigger: { trigger: statement, start: 'top bottom', end: 'bottom top', scrub: 0.4 },
          },
        );
      }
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
