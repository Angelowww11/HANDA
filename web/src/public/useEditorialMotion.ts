import { gsap } from 'gsap';

export function setupEditorialMotion(host: HTMLElement) {
  for (const [selector, child] of [
    ['.venue-statement', '.invitation-line > span'],
    ['.venue-faq', 'summary'],
    ['.venue-contact', '.venue-contact-intro, dl, form > .venue-kicker'],
  ]) {
    const section = host.querySelector(selector);
    const content = section?.querySelectorAll(child);
    if (!section || !content?.length) continue;
    const masked = selector === '.venue-statement';
    gsap.fromTo(content, masked ? { yPercent: 108 } : { opacity: 0.6, y: 6 }, {
      ...(masked ? { yPercent: 0 } : { opacity: 1, y: 0 }),
      duration: masked ? 0.9 : 0.55,
      stagger: masked ? 0.09 : 0.045,
      ease: 'power3.out',
      scrollTrigger: {
        trigger: masked ? section.querySelector('.invitation-lines') : content[0],
        start: 'top 93%',
        endTrigger: section,
        end: 'bottom top',
        toggleActions: 'play reset play reset',
      },
    });
  }
}
