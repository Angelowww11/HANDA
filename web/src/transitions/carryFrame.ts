import gsap from 'gsap';
import { motionDuration } from '../services/motionTokens';

let selected: { image: HTMLImageElement; time: number } | undefined;
export function prepareCarry(element: Element | null) {
  const image = element instanceof HTMLImageElement ? element : element?.querySelector('img');
  if (image instanceof HTMLImageElement) selected = { image, time: performance.now() };
}
export function takeCarriedImage() {
  const image = selected && performance.now() - selected.time < 3000 ? selected.image : undefined;
  selected = undefined;
  if (!image?.isConnected) return;
  const box = image.getBoundingClientRect();
  return box.bottom > 0 && box.top < innerHeight && box.width > 0 ? image : undefined;
}
export function incomingImage(host: Element) {
  return host.querySelector<HTMLImageElement>(
    '.venue-auth-image img, .create-photo-strip [aria-pressed="true"] img, .room-arrival-photo img, .hero-photo img, .venue-hero-image img, .venue-lightbox-image img',
  );
}

/** Track the visitor's chosen photograph before route loading changes the DOM. */
export function installCarryFrame() {
  const choose = (event: Event) => {
    const target = event.target as Element;
    const control = target.closest('a, button');
    if (!control) return;
    prepareCarry(control.querySelector('img') ? control : control.closest('.venue-slide, .event-row, .celebration, .venue-auth, .venue-lightbox'));
  };
  const preload = (event: Event) => {
    const target = (event.target as Element).closest('a, button');
    if (!target) return;
    const href = target.getAttribute('href') ?? '';
    if (/signup|signin|create|studio|overview/.test(href) || /Plan this occasion/.test(target.textContent ?? '')) {
      void import('../App');
      const source = target.querySelector('img') ?? target.closest('article')?.querySelector('img');
      const image = new Image();
      image.src = source?.currentSrc || './images/wedding-1440.webp';
      void image.decode().catch(() => undefined);
    }
  };
  document.addEventListener('click', choose, true);
  document.addEventListener('pointerover', preload, { passive: true });
  document.addEventListener('focusin', preload);
  document.addEventListener('touchstart', preload, { passive: true });
  return () => {
    document.removeEventListener('click', choose, true);
    document.removeEventListener('pointerover', preload);
    document.removeEventListener('focusin', preload);
    document.removeEventListener('touchstart', preload);
  };
}

/** Keep the photograph visible in browsers without shared-element snapshots. */
export function fallbackCarry(image: HTMLImageElement) {
  const box = image.getBoundingClientRect();
  const clone = image.cloneNode() as HTMLImageElement;
  clone.className = 'carried-photograph';
  clone.removeAttribute('srcset');
  clone.src = image.currentSrc;
  clone.alt = '';
  clone.setAttribute('aria-hidden', 'true');
  Object.assign(clone.style, {
    position: 'fixed', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`,
    height: `${box.height}px`, objectFit: 'cover', objectPosition: getComputedStyle(image).objectPosition,
    zIndex: '1200', pointerEvents: 'none',
  });
  document.body.append(clone);
  let tween: gsap.core.Tween | undefined;
  return {
    move(target: HTMLImageElement) {
      const next = target.getBoundingClientRect();
      tween = gsap.to(clone, {
        x: next.left - box.left, y: next.top - box.top,
        scaleX: next.width / box.width, scaleY: next.height / box.height,
        transformOrigin: 'top left', duration: motionDuration.place / 1000, ease: 'power3.out',
        onComplete: () => clone.remove(),
      });
    },
    stop() { tween?.kill(); clone.remove(); },
  };
}
