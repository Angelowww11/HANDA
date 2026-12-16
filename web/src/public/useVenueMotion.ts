import { useCallback, useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { useGSAP } from '@gsap/react';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { useVenueScrollState } from './useVenueScrollState';
import { motionTokens } from '../services/motionTokens';
import './public-motion-v2.css';
import './crafted-motion.css';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, useGSAP);
ScrollTrigger.config({ ignoreMobileResize: true });

/** Draw, rise, and settle share one owner for each moving surface. */
export function useVenueMotion(
  root: RefObject<HTMLDivElement | null>,
  reduced: boolean,
  ready = true,
) {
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
    const query = matchMedia('(hover:hover) and (pointer:fine) and (min-width:901px)');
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
          !!node.closest('dialog,.venue-mobile-nav,.venue-journal-viewport'),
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
    () => {
      const host = root.current;
      if (!host || reduced || !ready) return;
      const splits: SplitText[] = [];
      const entrance = gsap.timeline();
      entrance
        .fromTo(
          '.venue-hero .venue-line > span',
          { yPercent: 105 },
          { yPercent: 0, ...motionTokens.reveal, stagger: 0.08 },
          0,
        )
        .fromTo(
          [
            ...host.querySelectorAll('.venue-hero-image img'),
            ...document.querySelectorAll('.venue-intro-photo img'),
          ],
          { scale: 1.08 },
          { scale: 1, duration: 1.5, ease: 'power3.out' },
          0,
        )
        .fromTo(
          '.venue-hero .venue-kicker,.venue-hero-foot',
          { y: -16, opacity: 0 },
          { y: 0, opacity: 1, ...motionTokens.place, stagger: 0.08 },
          0.45,
        );
      entrance.fromTo(
        '.hero-plan',
        { y: -16, opacity: 0 },
        { y: 0, opacity: 1, ...motionTokens.place },
        0.95,
      );
      gsap.to('.venue-hero-parallax', {
        clipPath: 'inset(0px 0% 0% 0% round 0% 0% 0% 0%)',
        ease: 'none',
        scrollTrigger: { trigger: '.venue-hero', start: 'top top', end: 'bottom top', scrub: true },
      });
      gsap.to('.venue-hero-image', {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: { trigger: '.venue-hero', start: 'top top', end: 'bottom top', scrub: true },
      });

      host
        .querySelectorAll<HTMLElement>(
          'h2[data-venue-reveal],#venue-journal-title,#venue-contact-title,.invitation-line > span',
        )
        .forEach((heading) => {
          splits.push(
            SplitText.create(heading, {
              type: 'lines',
              mask: 'lines',
              autoSplit: true,
              aria: heading.tagName === 'SPAN' ? 'none' : 'auto',
              linesClass: 'venue-heading-line',
              onSplit(self) {
                return gsap.fromTo(
                  self.lines,
                  { yPercent: 105 },
                  {
                    yPercent: 0,
                    ...motionTokens.reveal,
                    stagger: 0.08,
                    scrollTrigger: { trigger: heading, start: 'top 90%', once: true },
                  },
                );
              },
            }),
          );
        });
      host.querySelectorAll<HTMLElement>('[data-venue-reveal]:not(h2)').forEach((element) => {
        if (element.closest('.venue-journal-grid')) return;
        const photo = element.querySelector('.event-photo');
        if (photo)
          gsap.fromTo(
            photo,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            {
              clipPath: 'inset(0%)',
              ...motionTokens.reveal,
              scrollTrigger: { trigger: element, start: 'top 90%', once: true },
            },
          );
        else
          gsap.fromTo(
            element,
            { y: -16, scale: 1.03, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              ...motionTokens.place,
              scrollTrigger: { trigger: element, start: 'top 92%', once: true },
            },
          );
      });
      gsap.fromTo(
        '.venue-manifesto-title',
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          ...motionTokens.reveal,
          scrollTrigger: { trigger: '.venue-manifesto-title', start: 'top 90%', once: true },
        },
      );
      const counter = host.querySelector<HTMLElement>('[data-years-count]');
      if (counter) {
        const years = { value: 0 };
        gsap.to(years, {
          value: 15,
          ...motionTokens.reveal,
          scrollTrigger: { trigger: counter, start: 'top 90%', once: true },
          onUpdate: () => (counter.textContent = String(Math.floor(years.value))),
          onComplete: () => (counter.textContent = '15'),
        });
      }
      const thread = host.querySelector('.thread-draw');
      if (thread)
        gsap.fromTo(
          thread,
          { strokeDasharray: 1, strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            autoRound: false,
            ease: 'none',
            scrollTrigger: {
              trigger: '.venue-heritage',
              start: 'top 90%',
              end: 'bottom 75%',
              scrub: true,
            },
          },
        );
      gsap.fromTo(
        '.venue-memory-card',
        { y: -16, scale: 1.03, opacity: 0 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          ...motionTokens.place,
          stagger: 0.12,
          scrollTrigger: { trigger: '.venue-heritage-grid', start: 'top 85%', once: true },
        },
      );
      gsap.fromTo(
        '.venue-slide',
        { clipPath: 'inset(100% 0% 0% 0%)' },
        {
          clipPath: 'inset(0%)',
          ...motionTokens.reveal,
          stagger: 0.12,
          scrollTrigger: { trigger: '.venue-gallery-stage', start: 'top 88%', once: true },
        },
      );
      const table = host.querySelector('.closing-table');
      if (table)
        gsap.fromTo(
          table.querySelectorAll('[data-table-part]'),
          { y: -16, scale: 1.03, opacity: 0 },
          {
            y: 0,
            scale: 1,
            opacity: 1,
            ...motionTokens.place,
            stagger: 0.12,
            scrollTrigger: { trigger: table, start: 'top 90%', once: true },
          },
        );
      host
        .querySelectorAll<HTMLElement>('.venue-faq details,.venue-contact dl > div,.venue-footer')
        .forEach((element) => {
          gsap.fromTo(
            element,
            { y: 16, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              ...motionTokens.place,
              scrollTrigger: { trigger: element, start: 'top 95%', once: true },
            },
          );
        });
      host.querySelectorAll<SVGPathElement>('[data-draw-rule]').forEach((path) => {
        gsap.fromTo(
          path,
          { drawSVG: '0%' },
          {
            drawSVG: '100%',
            ...motionTokens.reveal,
            scrollTrigger: { trigger: path, start: 'top 95%', once: true },
          },
        );
      });
      const ambient = new IntersectionObserver((entries) =>
        entries.forEach((entry) =>
          entry.target.toggleAttribute('data-in-view', entry.isIntersecting),
        ),
      );
      host.querySelectorAll('.venue-hero').forEach((node) => ambient.observe(node));
      const visibility = () => host.toggleAttribute('data-page-hidden', document.hidden);
      document.addEventListener('visibilitychange', visibility);
      visibility();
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
      const settle = () => {
        entrance.progress(1);
      };
      document.addEventListener('handa:motion-will-capture', settle);
      return () => {
        alive = false;
        ambient.disconnect();
        splits.forEach((split) => split.revert());
        document.removeEventListener('visibilitychange', visibility);
        window.removeEventListener('load', refresh);
        document.removeEventListener('handa:motion-will-capture', settle);
      };
    },
    { scope: root, dependencies: [reduced, ready], revertOnUpdate: true },
  );

  const jumpGallery = (index: number) =>
    root.current
      ?.querySelectorAll('.venue-slide')
      [index]?.scrollIntoView({ block: 'center', behavior: reduced ? 'instant' : 'smooth' });
  return { jumpGallery, scrollSection };
}
