import { useEffect, useRef, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, useGSAP);

/** Measured from the selected reference: 0.6s scrub, 1.15 viewports per image wipe. */
export function useVenueMotion(
  root: RefObject<HTMLDivElement | null>,
  reduced: boolean,
  ready = true,
) {
  const galleryTrigger = useRef<ScrollTrigger | null>(null);
  useEffect(() => {
    const header = root.current?.querySelector('.venue-header');
    const hero = root.current?.querySelector<HTMLElement>('.venue-hero');
    let threshold = (hero?.offsetHeight ?? innerHeight) - 90;
    let frame = 0;
    const update = () => {
      frame = 0;
      header?.toggleAttribute('data-solid', scrollY > threshold);
    };
    const scroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = () => {
      threshold = (hero?.offsetHeight ?? innerHeight) - 90;
      update();
    };
    update();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(frame);
    };
  }, [root]);
  useGSAP(
    () => {
      const host = root.current;
      if (!host) return;
      const hero = host.querySelector('.venue-hero');
      if (reduced || !ready) return;
      const mm = gsap.matchMedia();
      gsap.from('.venue-hero .venue-line > span', {
        yPercent: 110,
        duration: 1.3,
        stagger: 0.09,
        ease: 'expo.out',
      });
      gsap.from('.venue-hero .venue-kicker, .venue-hero-foot', {
        opacity: 0,
        duration: 1,
        delay: 0.3,
      });
      gsap.fromTo(
        '.venue-hero-image',
        { scale: 1.08 },
        { scale: 1, duration: 2, ease: 'power2.out' },
      );
      gsap.to('.venue-hero-parallax', {
        yPercent: 22,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 },
      });
      gsap.utils.toArray<HTMLElement>('[data-venue-reveal]', host).forEach((element) => {
        const image = element.matches('figure, button');
        gsap.from(element, {
          opacity: 0,
          clipPath: image ? 'inset(0% 0% 100% 0%)' : 'inset(0% 100% 0% 0%)',
          rotate: image ? -2 : 0,
          duration: image ? 1.25 : 1,
          ease: 'power3.out',
          scrollTrigger: { trigger: element, start: 'top 91%', once: true },
        });
      });
      const counter = host.querySelector<HTMLElement>('[data-years-count]');
      const years = { value: 0 };
      if (counter) {
        counter.textContent = '0';
        gsap.to(years, {
          value: 15,
          duration: 2.3,
          ease: 'power2.out',
          onUpdate: () => {
            counter.textContent = String(Math.floor(years.value));
          },
          onComplete: () => {
            counter.textContent = '15';
            counter.dataset.counted = 'true';
          },
          scrollTrigger: { trigger: '.venue-years', start: 'top 85%', once: true },
        });
      }
      gsap.fromTo(
        '.thread-draw',
        { strokeDasharray: 1, strokeDashoffset: 1 },
        {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: '.venue-heritage',
            start: 'top 85%',
            end: 'bottom 35%',
            scrub: 0.8,
          },
        },
      );
      gsap.from('.venue-memory-card', {
        y: 75,
        rotation: (i) => (i ? 8 : -8),
        opacity: 0,
        stagger: 0.15,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: { trigger: '.venue-memory-card', start: 'top 93%', once: true },
      });
      gsap.to('.venue-memory-card--one', {
        y: -25,
        rotate: 2,
        ease: 'none',
        scrollTrigger: {
          trigger: '.venue-heritage',
          start: 'top center',
          end: 'bottom top',
          scrub: 1,
        },
      });
      gsap.to('.venue-memory-card--two', {
        y: -55,
        rotate: -3,
        ease: 'none',
        scrollTrigger: {
          trigger: '.venue-heritage',
          start: 'top center',
          end: 'bottom top',
          scrub: 1,
        },
      });
      [
        ['.venue-manifesto', '#f3f2ef', '#e6e5de'],
        ['.venue-heritage', '#e6e5de', '#d8ddd2'],
        ['.venue-gallery-intro', '#d8ddd2', '#eeece5'],
        ['.venue-details', '#eeece5', '#dce2d7'],
        ['.venue-photo-journal', '#e5e5df', '#e5ddd3'],
        ['.venue-faq', '#e5ddd3', '#eeece5'],
      ].forEach(([selector, from, to]) => {
        gsap.fromTo(
          selector,
          { backgroundColor: from },
          {
            backgroundColor: to,
            ease: 'none',
            scrollTrigger: { trigger: selector, start: 'top 85%', end: 'bottom 30%', scrub: 0.8 },
          },
        );
      });
      gsap.utils.toArray<HTMLElement>('.venue-detail-columns > div').forEach((element) => {
        gsap.to(element, {
          '--line-progress': 1,
          duration: 1.3,
          ease: 'power2.inOut',
          scrollTrigger: { trigger: element, start: 'top 88%', once: true },
        });
      });
      gsap.utils.toArray<HTMLElement>('[data-venue-words]', host).forEach((element) => {
        gsap.fromTo(
          element.querySelectorAll('span'),
          { opacity: 0.2 },
          {
            opacity: 1,
            ease: 'none',
            stagger: 0.06,
            scrollTrigger: { trigger: element, start: 'top 82%', end: 'bottom 48%', scrub: true },
          },
        );
      });
      mm.add('(min-width: 901px)', () => {
        const trigger = {
          trigger: '.venue-manifesto-title',
          start: 'top bottom',
          end: 'bottom top',
          scrub: true,
        };
        gsap.fromTo(
          '.venue-manifesto-title .row-one',
          { xPercent: 3 },
          { xPercent: -4, ease: 'none', scrollTrigger: { ...trigger } },
        );
        gsap.fromTo(
          '.venue-manifesto-title .row-two',
          { xPercent: -3 },
          { xPercent: 4, ease: 'none', scrollTrigger: { ...trigger } },
        );
      });
      const stage = host.querySelector<HTMLElement>('.venue-gallery-stage')!;
      const slides = [...stage.querySelectorAll<HTMLElement>('.venue-slide')];
      const count = stage.querySelector('.venue-gallery-count');
      const bar = stage.querySelector<HTMLElement>('.venue-gallery-bar > i');
      stage.classList.add('is-pinned');
      slides.forEach((slide, index) => {
        gsap.set(slide, { zIndex: index, clipPath: index ? 'inset(100% 0% 0% 0%)' : 'inset(0%)' });
        slide.inert = index !== 0;
      });
      const timeline = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: stage,
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
          start: 'top top',
          end: () => `+=${window.innerHeight * (slides.length - 1) * 1.15}`,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const index = Math.min(
              slides.length - 1,
              Math.round(self.progress * (slides.length - 1)),
            );
            if (count) count.textContent = String(index + 1).padStart(2, '0');
            if (bar) bar.style.transform = `scaleX(${(index + 1) / slides.length})`;
            slides.forEach((slide, i) => {
              slide.inert = i !== index;
            });
          },
        },
      });
      galleryTrigger.current = timeline.scrollTrigger!;
      slides.forEach((slide, index) => {
        if (!index) return;
        const previous = slides[index - 1],
          position = index - 1;
        timeline
          .fromTo(
            slide,
            { clipPath: 'inset(100% 0% 0% 0%)' },
            { clipPath: 'inset(0% 0% 0% 0%)', duration: 1, ease: 'power2.inOut' },
            position,
          )
          .fromTo(
            slide.querySelector('.venue-slide-media'),
            { scale: 1.25 },
            { scale: 1, duration: 1, ease: 'power2.out' },
            position,
          )
          .to(
            previous.querySelector('.venue-slide-media'),
            { yPercent: -14, duration: 1 },
            position,
          )
          .to(
            previous.querySelector('.venue-slide-copy'),
            { opacity: 0, y: -50, duration: 0.45, ease: 'power1.in' },
            position,
          )
          .fromTo(
            slide.querySelector('.venue-line > span'),
            { yPercent: 110 },
            { yPercent: 0, duration: 0.5, ease: 'power3.out' },
            position + 0.5,
          )
          .fromTo(
            slide.querySelectorAll('.venue-kicker,.venue-slide-meta'),
            { opacity: 0 },
            { opacity: 1, duration: 0.4 },
            position + 0.6,
          );
      });
      timeline.to({}, { duration: 0.25 });
      const experience = gsap.timeline({
        scrollTrigger: {
          trigger: '.venue-experience-stage',
          pin: true,
          start: 'top top',
          end: () => `+=${window.innerHeight * 1.8}`,
          scrub: 0.6,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });
      experience
        .fromTo(
          '.venue-experience-word--one',
          { xPercent: () => (innerWidth >= 768 ? 60 : -30), opacity: 0.6 },
          { xPercent: 0, opacity: 0.6, duration: 0.8, ease: 'power2.out' },
          0,
        )
        .fromTo(
          '.venue-experience-word--two',
          { xPercent: () => (innerWidth >= 768 ? -60 : 30), opacity: 0.6 },
          { xPercent: 0, opacity: 0.6, duration: 0.8, ease: 'power2.out' },
          0,
        );
      experience
        .fromTo(
          '.venue-experience-list',
          { clipPath: 'inset(0 50% 0 50%)', opacity: 0 },
          { clipPath: 'inset(0)', opacity: 1, duration: 0.8, ease: 'power2.out' },
          0.18,
        )
        .fromTo(
          '.venue-experience-list > a',
          { opacity: 0 },
          { opacity: 1, duration: 0.5, stagger: 0.1, ease: 'power2.out' },
          0.18,
        )
        .from(
          '.venue-experience-action',
          { opacity: 0, clipPath: 'inset(0 100% 0 0)', duration: 0.4 },
          0.75,
        )
        .to({}, { duration: 0.5 });
      gsap.fromTo(
        '.venue-statement-photo',
        { yPercent: -12 },
        {
          yPercent: 12,
          ease: 'none',
          scrollTrigger: {
            trigger: '.venue-statement',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.6,
          },
        },
      );
      let alive = true;
      void document.fonts.ready.then(() => {
        if (alive) ScrollTrigger.refresh();
      });
      const refresh = () => ScrollTrigger.refresh();
      window.addEventListener('load', refresh, { once: true });
      const ambient = new IntersectionObserver((entries) =>
        entries.forEach(({ target, isIntersecting }) => {
          target.toggleAttribute('data-in-view', isIntersecting);
        }),
      );
      host
        .querySelectorAll('.venue-heritage, .venue-experience, .venue-hero')
        .forEach((element) => ambient.observe(element));
      return () => {
        alive = false;
        window.removeEventListener('load', refresh);
        mm.revert();
        ambient.disconnect();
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
  return (index: number) => {
    const trigger = galleryTrigger.current;
    if (trigger)
      window.scrollTo({
        top: trigger.start + (trigger.end - trigger.start) * Math.min(1, (index + 0.08) / 3),
        behavior: 'smooth',
      });
    else
      root.current
        ?.querySelectorAll('.venue-slide')
        [index]?.scrollIntoView({ behavior: 'instant' });
  };
}
