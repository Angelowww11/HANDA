import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import './editorial-scenes.css';
import { slowScrub } from './slowScrub';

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

  const history = host.querySelector('.venue-business-history');
  if (history)
    slowScrub(
      gsap.fromTo(
        history,
        { '--history-rule': 0 },
        {
          '--history-rule': 1,
          ease: 'none',
          scrollTrigger: { trigger: history, start: 'top 96%', end: 'top 14%', scrub: 0.2 },
        },
      ),
    );

  const statement = host.querySelector('.venue-statement');
  if (statement) {
    query('.invitation-line > span').forEach((line, i) => {
      splits.push(
        SplitText.create(line, {
          type: 'words,chars',
          charsClass: 'invitation-print-char',
          aria: 'none',
          onSplit(self) {
            return gsap
              .timeline({
                scrollTrigger: { trigger: statement, start: 'top 82%', end: 'top 4%', scrub: 0.18 },
              })
              .fromTo(
                self.chars,
                {
                  color: 'transparent',
                  webkitTextStrokeWidth: '.65px',
                  webkitTextStrokeColor: '#f4f0e8',
                  clipPath: 'ellipse(0% 0% at 50% 70%)',
                },
                {
                  clipPath: 'ellipse(115% 115% at 50% 50%)',
                  duration: 0.7,
                  ease: 'sine.inOut',
                  stagger: { amount: 0.3, from: i === 1 ? 'end' : 'start' },
                },
                0,
              )
              .to(
                self.chars,
                {
                  color: '#f4f0e8',
                  webkitTextStrokeWidth: '0px',
                  duration: 0.7,
                  ease: 'sine.inOut',
                  stagger: { amount: 0.3, from: i === 1 ? 'end' : 'start' },
                },
                0.55,
              );
          },
        }),
      );
    });
  }

  query('.venue-faq details').forEach((row, i) => {
    gsap
      .timeline({ defaults: { ease: 'power3.out' }, scrollTrigger: replay(row, 'top 94%') })
      .fromTo(
        row,
        { '--question-rule': 0 },
        { '--question-rule': 1, duration: 0.7, ease: 'sine.inOut' },
        0,
      )
      .fromTo(
        row.querySelector('summary'),
        { clipPath: 'ellipse(0% 0% at 0% 50%)' },
        {
          clipPath: 'ellipse(150% 110% at 0% 50%)',
          duration: 0.65,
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
        ease: 'none',
        scrollTrigger: { trigger: contactHead, start: 'top 95%', end: 'top 10%', scrub: 0.18 },
      },
    );

  query('.venue-contact-intro, .venue-contact dl > div').forEach((part) => {
    gsap.fromTo(
      part,
      { clipPath: 'ellipse(0% 0% at 8% 50%)' },
      {
        clipPath: 'ellipse(160% 120% at 8% 50%)',
        duration: 0.655,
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
        duration: 0.65,
        ease: 'sine.inOut',
        scrollTrigger: replay(label, 'top 96%'),
      },
    );
  });

  const footer = host.querySelector('.venue-footer');
  if (footer) {
    gsap.fromTo(
      footer.querySelectorAll('.signature-slot > i, .signature-slot > b'),
      { yPercent: 0, clipPath: 'ellipse(0% 0% at 50% 70%)', opacity: 1 },
      {
        yPercent: 0,
        clipPath: 'ellipse(110% 110% at 50% 50%)',
        opacity: 1,
        duration: 0.85,
        ease: 'power4.out',
        stagger: (index) => (1 - (1 - Math.floor(index / 2) / 8) ** 2) * 0.7,
        scrollTrigger: replay(footer.querySelector('.venue-signature')!, 'top 96%'),
      },
    );
    gsap.fromTo(
      footer,
      { '--footer-rule': 0 },
      {
        '--footer-rule': 1,
        duration: 0.85,
        ease: 'sine.inOut',
        scrollTrigger: replay(footer, 'top 95%'),
      },
    );
  }
  return () => splits.forEach((split) => split.revert());
}
