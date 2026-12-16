import { gsap } from 'gsap';
import './editorial-scenes.css';

/** Called inside the website's GSAP context. Every reveal reverses outside its scene. */
export function setupEditorialMotion(host: HTMLElement) {
  const query = <T extends Element = HTMLElement>(selector: string) => [
    ...host.querySelectorAll<T>(selector),
  ];
  const replay = (trigger: Element, start = 'top 91%') => ({
    trigger,
    start,
    end: 'bottom top',
    toggleActions: 'play reverse play reverse',
  });

  query('.venue-detail-columns > div').forEach((card, i) => {
    const timeline = gsap.timeline({
      defaults: { ease: 'power3.out' },
      scrollTrigger: replay(card),
    });
    const offset = [0, 0.09, 0.145][i % 3];
    timeline
      .fromTo(card, { '--line-progress': 0 }, { '--line-progress': 1, duration: 1.2 }, 0)
      .fromTo(
        card.querySelector('.process-number-ink'),
        { yPercent: 108 },
        {
          yPercent: 0,
          duration: 1.25,
          ease: 'expo.out',
        },
        offset,
      )
      .fromTo(
        card.querySelector('.process-title-ink'),
        { yPercent: 108 },
        {
          yPercent: 0,
          duration: 0.85,
        },
        0.12 + offset,
      )
      .fromTo(
        card.querySelector('p'),
        { opacity: 0.35 },
        {
          opacity: 1,
          duration: 0.9,
        },
        offset,
      );
  });

  const statement = host.querySelector('.venue-statement');
  if (statement) {
    gsap.fromTo(
      statement.querySelectorAll('.invitation-line > span'),
      { yPercent: 108 },
      {
        yPercent: 0,
        duration: 1.25,
        ease: 'expo.out',
        stagger: { amount: 0.24, ease: 'power2.out' },
        scrollTrigger: replay(statement.querySelector('.invitation-lines')!),
      },
    );
  }

  query('.venue-faq details').forEach((row, i) => {
    gsap
      .timeline({ defaults: { ease: 'power3.out' }, scrollTrigger: replay(row, 'top 94%') })
      .fromTo(row, { '--question-rule': 0 }, { '--question-rule': 1, duration: 1 }, 0)
      .fromTo(
        row.querySelector('summary'),
        { clipPath: 'inset(0 100% 0 0)' },
        {
          clipPath: 'inset(0 0% 0 0)',
          duration: 0.85,
        },
        [0, 0.06, 0.1, 0.13][i] ?? 0,
      );
  });

  const contactHead = host.querySelector('.venue-contact-head');
  if (contactHead)
    gsap.fromTo(
      contactHead,
      { '--contact-rule': 0 },
      {
        '--contact-rule': 1,
        duration: 1.5,
        ease: 'power3.inOut',
        scrollTrigger: replay(contactHead),
      },
    );

  query('.venue-contact-intro, .venue-contact dl > div').forEach((part) => {
    gsap.fromTo(
      part,
      { clipPath: 'inset(0 0 100% 0)' },
      {
        clipPath: 'inset(0 0 0% 0)',
        duration: 1.05,
        ease: 'power3.out',
        scrollTrigger: replay(part),
      },
    );
  });
  // Inputs never translate or hide. The writing lines draw around each live control.
  query('.venue-enquiry label').forEach((label) => {
    gsap.fromTo(
      label,
      { '--field-rule': 0 },
      {
        '--field-rule': 1,
        duration: 1.2,
        ease: 'power3.out',
        scrollTrigger: replay(label, 'top 96%'),
      },
    );
  });

  const footer = host.querySelector('.venue-footer');
  if (footer) {
    gsap.fromTo(
      footer.querySelectorAll('.signature-slot'),
      { yPercent: 110 },
      {
        yPercent: 0,
        duration: 1.35,
        ease: 'expo.out',
        stagger: { amount: 0.24, ease: 'power2.out' },
        scrollTrigger: replay(footer.querySelector('.venue-signature')!, 'top 96%'),
      },
    );
    gsap.fromTo(
      footer,
      { '--footer-rule': 0 },
      {
        '--footer-rule': 1,
        duration: 1.5,
        ease: 'power3.inOut',
        scrollTrigger: replay(footer, 'top 95%'),
      },
    );
  }
}
