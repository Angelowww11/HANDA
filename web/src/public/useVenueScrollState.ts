import { useEffect, type RefObject } from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

type Section = { element: HTMLElement; start: number; height: number };

/** Cache geometry between layout changes. Scroll frames only write small local surfaces. */
export function useVenueScrollState(
  root: RefObject<HTMLDivElement | null>,
  scrollTo: (top: number, immediate?: boolean) => void,
  navigationStamp: RefObject<number>,
) {
  useEffect(() => {
    const host = root.current;
    if (!host) return;
    const header = host.querySelector<HTMLElement>('.venue-header');
    const progress = host.querySelector<HTMLElement>('.venue-reading-progress');
    let frame = 0,
      resizeTimer = 0,
      measuredWidth = innerWidth;
    let sections: Section[] = [],
      images: { start: number; end: number }[] = [];
    let documentRange = 1,
      heroEnd = innerHeight,
      lastTheme = '',
      lastFill = '';
    let anchor: { element: HTMLElement; progress: number } | undefined;
    const paper = ['#f3f2ef', '#e6e5de', '#d8ddd2', '#eeece5', '#dce2d7', '#e5ddd3', '#eeece5'];
    const update = () => {
      frame = 0;
      const y = scrollY;
      const solid = y > heroEnd - 90;
      if (header?.hasAttribute('data-solid') !== solid)
        header?.toggleAttribute('data-solid', solid);
      if (progress)
        progress.style.transform = `scaleX(${Math.min(1, Math.max(0, y / documentRange))})`;
      const image = images.some((area) => y + 38 >= area.start && y + 38 < area.end);
      const theme = image ? 'image' : 'paper';
      if (header && theme !== lastTheme) {
        header.dataset.theme = theme;
        lastTheme = theme;
      }
      const index = sections.findIndex((section) => section.start + section.height > y + 85);
      const section = sections[Math.max(0, index)];
      const fill = image ? '#252b27' : paper[Math.min(paper.length - 1, Math.max(0, index))];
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
      sections = [...host.querySelectorAll<HTMLElement>('main > section')].map((element) => {
        const rect = element.getBoundingClientRect();
        return { element, start: y + rect.top, height: rect.height };
      });
      images = [
        ...host.querySelectorAll<HTMLElement>(
          '.venue-hero,.venue-gallery-stage,.venue-experience,.venue-statement,.venue-contact,.venue-footer',
        ),
      ].map((element) => {
        const measured = element.parentElement?.classList.contains('pin-spacer')
          ? element.parentElement
          : element;
        const rect = measured.getBoundingClientRect();
        return { start: y + rect.top, end: y + rect.bottom };
      });
      heroEnd = sections[0]?.height ?? innerHeight;
      documentRange = Math.max(1, document.documentElement.scrollHeight - innerHeight);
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
    const userScroll = () => {
      navigationStamp.current = -Infinity;
    };
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('wheel', userScroll, { passive: true });
    window.addEventListener('touchmove', userScroll, { passive: true });
    window.addEventListener('resize', resize);
    ScrollTrigger.addEventListener('refresh', measure);
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', resize);
      window.removeEventListener('wheel', userScroll);
      window.removeEventListener('touchmove', userScroll);
      ScrollTrigger.removeEventListener('refresh', measure);
      clearTimeout(resizeTimer);
      cancelAnimationFrame(frame);
    };
  }, [root, scrollTo, navigationStamp]);
}
