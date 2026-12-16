import { useEffect, type RefObject } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

type Section = { element: HTMLElement; start: number; height: number };

/** Cache geometry between layout changes. Scroll frames update the header only when needed. */
export function useVenueScrollState(
  root: RefObject<HTMLDivElement | null>,
  scrollTo: (top: number, immediate?: boolean) => void,
  navigationStamp: RefObject<number>,
) {
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const header = host.querySelector<HTMLElement>('.venue-header');
    let frame = 0,
      resizeTimer = 0,
      measuredWidth = innerWidth;
    let sections: Section[] = [],
      images: { start: number; end: number }[] = [];
    let heroEnd = innerHeight,
      lastTheme = '',
      lastFill = '';
    let previousY = scrollY;
    let intent = 0;
    let anchor: { element: HTMLElement; progress: number } | undefined;
    const paper = ['#f3f2ef', '#e6e5de', '#d8ddd2', '#eeece5', '#dce2d7', '#e5ddd3', '#eeece5'];
    const update = () => {
      frame = 0;
      const y = scrollY;
      const solid = y > 80;
      if (header?.hasAttribute('data-solid') !== solid)
        header?.toggleAttribute('data-solid', solid);
      if (header && Math.abs(y - previousY) > 4) {
        const interacting =
          header.matches(':focus-within,:hover') ||
          header.classList.contains('menu-open') ||
          header.classList.contains('navigation-open') ||
          performance.now() - navigationStamp.current < 1500;
        header.toggleAttribute(
          'data-hidden',
          y > 160 && (intent ? intent > 0 : y > previousY) && !interacting,
        );
        previousY = y;
      }
      const image = images.some((area) => y + 38 >= area.start && y + 38 < area.end);
      const theme = y <= 80 ? 'image' : 'paper';
      if (header && theme !== lastTheme) {
        header.dataset.theme = theme;
        lastTheme = theme;
      }
      const index = sections.findIndex((section) => section.start + section.height > y + 85);
      const section = sections[Math.max(0, index)];
      const fill = '#dce2d9';
      if (header && fill !== lastFill) {
        header.style.setProperty('--header-fill', fill);
        lastFill = fill;
      }
      if (section && innerWidth === measuredWidth && !resizeTimer)
        anchor = {
          element: section.element,
          progress: Math.max(0, (y - section.start) / Math.max(1, section.height)),
        };
    };
    const measure = () => {
      const y = scrollY;
      sections = [
        ...host.querySelectorAll<HTMLElement>('main > section, main > .pin-spacer > section'),
      ].map((element) => {
        const rect = element.getBoundingClientRect();
        return { element, start: y + rect.top, height: rect.height };
      });
      images = [
        ...host.querySelectorAll<HTMLElement>(
          '.venue-hero,.venue-gallery-stage,.venue-experience,.venue-statement,.venue-contact,.venue-footer',
        ),
      ].map((element) => {
        const rect = element.getBoundingClientRect();
        if (element.matches('.venue-gallery-stage.is-pinned')) {
          const intro = element.previousElementSibling!;
          return {
            start: y + intro.getBoundingClientRect().bottom,
            end: y + element.parentElement!.getBoundingClientRect().bottom,
          };
        }
        return { start: y + rect.top, end: y + rect.bottom };
      });
      heroEnd = sections[0]?.height ?? innerHeight;
      update();
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const resize = () => {
      if (innerWidth === measuredWidth) {
        queue();
        return;
      }
      const saved = anchor,
        stamp = navigationStamp.current;
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = 0;
        measuredWidth = innerWidth;
        ScrollTrigger.refresh();
        measure();
        const requested = location.hash.replace(/^#/, '') || 'home';
        const destination =
          performance.now() - navigationStamp.current < 1800
            ? sections.find((section) => section.element.dataset.section === requested)
            : undefined;
        if (destination) scrollTo(destination.start, true);
        else if (saved?.element.isConnected && navigationStamp.current === stamp) {
          const section = sections.find((section) => section.element === saved.element);
          if (section) scrollTo(section.start + Math.min(1, saved.progress) * section.height, true);
        }
        update();
      }, 280);
    };
    measure();
    const userScroll = (event: Event) => {
      navigationStamp.current = -Infinity;
      if (event instanceof WheelEvent) {
        intent = Math.sign(event.deltaY);
        if (intent < 0) header?.removeAttribute('data-hidden');
      }
    };
    const resetIntent = () => {
      intent = 0;
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('wheel', userScroll, { passive: true });
    window.addEventListener('touchmove', userScroll, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', resetIntent, { passive: true });
    ScrollTrigger.addEventListener('refresh', measure);
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', resize);
      window.removeEventListener('wheel', userScroll);
      window.removeEventListener('touchmove', userScroll);
      window.removeEventListener('pointerdown', resetIntent);
      ScrollTrigger.removeEventListener('refresh', measure);
      clearTimeout(resizeTimer);
      cancelAnimationFrame(frame);
    };
  }, [root, scrollTo, navigationStamp]);
}
