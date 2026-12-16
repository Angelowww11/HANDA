import gsap from 'gsap';
import './experience-motion.css';

/** The native sticky stage stays in flow. Its section defines the scroll distance. */
export function setupOccasionMotion(host: HTMLElement) {
  const section = host.querySelector<HTMLElement>('.venue-occasions')!;
  const intro = section.querySelector<HTMLElement>('.venue-gallery-intro')!;
  const stage = section.querySelector<HTMLElement>('.venue-gallery-stage')!;
  const slides = Array.from(stage.querySelectorAll<HTMLElement>('.venue-slide'));
  const buttons = Array.from(stage.querySelectorAll('button[aria-label^="Show"]'));
  const count = stage.querySelector('.venue-gallery-count')!;
  const bar = stage.querySelector<HTMLElement>('.venue-gallery-bar > i')!;
  const planButtons = slides.map((slide) => slide.querySelector<HTMLButtonElement>('.venue-pill')!);
  const stops = slides.length - 1;
  const hold = 0.07;
  const travel = 1 - 2 * hold;

  // Keep the total height equal to the original stack of full-height photographs.
  section.style.setProperty('--occasion-travel', 100 * stops + 'svh');
  section.classList.add('has-occasion-motion');
  stage.classList.add('is-pinned');

  let active = -1;
  let firstVisible = -1;
  let lastVisible = -1;
  const position = { value: 0 };
  const syncControls = () => {
    const next = Math.round(position.value);
    bar.style.transform = 'scaleX(' + (1 + position.value) / slides.length + ')';
    const first = Math.floor(position.value + hold);
    const last = Math.ceil(position.value - hold);
    if (firstVisible !== first || lastVisible !== last) {
      firstVisible = first;
      lastVisible = last;
      slides.forEach((slide, index) => {
        slide.inert = index < first || index > last;
      });
    }
    if (next === active) return;
    active = next;
    count.textContent = String(next + 1).padStart(2, '0');
    buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(index === next)));
    // Allow pointer clicks on both exposed photographs during a handoff.
    // Keep one planning button in the keyboard sequence.
    planButtons.forEach((button, index) => {
      button.tabIndex = index === next ? 0 : -1;
    });
  };
  syncControls();
  const gallery = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: intro,
      start: 'bottom top',
      endTrigger: section,
      end: 'bottom bottom',
      scrub: true,
      invalidateOnRefresh: true,
    },
  });
  gallery.to(position, { value: stops, duration: stops, onUpdate: syncControls }, 0);

  slides.forEach((slide, index) => {
    gsap.set(slide, { zIndex: index });
    if (index === 0) return;
    const start = index - 1 + hold;
    const duration = travel;
    const ease = 'sine.inOut';

    // Blend the incoming scene over the complete outgoing scene. Copy never travels.
    gallery.fromTo(slide, { opacity: 0 }, { opacity: 1, duration, ease }, start);
    // Finish the outgoing caption before revealing the incoming caption.
    // The photograph blend continues underneath; text never overlaps or travels.
    gallery.to(
      slides[index - 1].querySelector('.venue-slide-copy'),
      { opacity: 0, duration: duration * 0.45, ease: 'sine.inOut' },
      start,
    );
    gallery.fromTo(
      slide.querySelector('.venue-slide-copy'),
      { opacity: 0 },
      { opacity: 1, duration: duration * 0.55, ease: 'sine.inOut' },
      start + duration * 0.45,
    );
    gallery.fromTo(
      slide.querySelector('.venue-slide-media'),
      { xPercent: 3, scale: 1.06 },
      { xPercent: 0, scale: 1, duration, ease },
      start,
    );
    gallery.to(
      slides[index - 1].querySelector('.venue-slide-media'),
      { scale: 1.025, duration, ease },
      start,
    );
  });
  return {
    trigger: gallery.scrollTrigger!,
    cleanup() {
      stage.classList.remove('is-pinned');
      section.classList.remove('has-occasion-motion');
      section.style.removeProperty('--occasion-travel');
      slides.forEach((slide) => {
        slide.inert = false;
      });
      buttons.forEach((button) => button.removeAttribute('aria-pressed'));
      planButtons.forEach((button) => button.removeAttribute('tabindex'));
      count.textContent = '01';
      bar.style.removeProperty('transform');
    },
  };
}
