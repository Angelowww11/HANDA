import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import './editorial-scenes.css';

/** Called inside the website's GSAP context. Every reveal reverses outside its scene. */
export function setupEditorialMotion(host: HTMLElement) {
  const splits: SplitText[] = [];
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
        { yPercent: 125, rotationX: -65, rotationZ: -12, scale: 0.7 },
        {
          yPercent: 0,
          rotationX: 0,
          rotationZ: 0,
          scale: 1,
          duration: 1.5,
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
    query('.invitation-line > span').forEach((line, i) => {
      splits.push(
        SplitText.create(line, {
          type: 'words,chars',
          charsClass: 'venue-heading-char',
          onSplit(self) {
            return gsap.fromTo(
              self.chars,
              { yPercent: 135, x: i % 2 ? 24 : -24, rotationX: -85, opacity: 0 },
              {
                yPercent: 0,
                x: 0,
                rotationX: 0,
                opacity: 1,
                duration: 1.5,
                ease: 'power4.out',
                stagger: { amount: 0.48, from: i % 2 ? 'end' : 'start', ease: 'power2.out' },
                scrollTrigger: replay(statement.querySelector('.invitation-lines')!),
              },
            );
          },
        }),
      );
    });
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
      footer.querySelectorAll('.signature-slot > i, .signature-slot > b'),
      { yPercent: 125, rotationX: -90, opacity: 0 },
      {
        yPercent: 0,
        rotationX: 0,
        opacity: 1,
        duration: 1.6,
        ease: 'power4.out',
        stagger: (index) => (1 - (1 - Math.floor(index / 2) / 8) ** 2) * 0.56,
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
  return () => splits.forEach((split) => split.revert());
}
