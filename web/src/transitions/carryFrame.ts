import gsap from 'gsap';
import { motionDuration } from '../services/motionTokens';

let selected:
  { image: HTMLImageElement; time: number; position?: { x: number; y: number } } | undefined;
let lastSource = '';
const visible = (image: HTMLImageElement) => {
  const box = image.getBoundingClientRect();
  return box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight;
};
export function prepareCarry(element: Element | null) {
  const image = element instanceof HTMLImageElement ? element : element?.querySelector('img');
  if (image instanceof HTMLImageElement && !image.src.includes('albertos-logo') && visible(image)) {
    selected = { image, time: performance.now() };
    lastSource = image.currentSrc || image.src;
  }
}
export function takeCarriedImage() {
  const image = selected && performance.now() - selected.time < 3000 ? selected.image : undefined;
  const position = selected?.position;
  selected = undefined;
  if (!image?.isConnected) return;
  // Hash traversal can restore the destination scroll before hashchange captures the old page.
  if (position) window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' });
  const box = image.getBoundingClientRect();
  return box.bottom > 0 && box.top < innerHeight && box.width > 0 ? image : undefined;
}
export function incomingImage(host: Element, source?: string) {
  const images = [
    ...host.querySelectorAll<HTMLImageElement>(
      '.venue-auth-image img, .create-photo-strip [aria-pressed="true"] img, .hero-photo img, .venue-hero-image img, .venue-lightbox-image img, .venue-slide img, .celebration img',
    ),
  ];
  const matching = source
    ? images.filter((image) => image.currentSrc === source || image.src === source)
    : [];
  return matching.find(visible) ?? matching[0] ?? images.find(visible) ?? images[0] ?? null;
}

/** Track the visitor's chosen photograph before route loading changes the DOM. */
export function installCarryFrame() {
  const historyCarry = () => {
    if (!lastSource) return;
    const image = incomingImage(document.documentElement, lastSource);
    if (image && (image.currentSrc === lastSource || image.src === lastSource)) {
      prepareCarry(image);
      if (selected?.image === image) selected.position = { x: scrollX, y: scrollY };
    }
  };
  const choose = (event: Event) => {
    const target = event.target as Element;
    if (target.closest('.venue-auth')) {
      selected = undefined;
      return;
    }
    const control = target.closest('a, button');
    if (!control) return;
    prepareCarry(
      control.querySelector('img')
        ? control
        : control.closest('.venue-slide, .event-row, .celebration, .venue-lightbox'),
    );
  };
  const preload = (event: Event) => {
    const target = (event.target as Element).closest('a, button');
    if (!target) return;
    const href = target.getAttribute('href') ?? '';
    if (
      /signup|signin|create|studio|overview/.test(href) ||
      /Plan this occasion/.test(target.textContent ?? '')
    ) {
      void import('../App');
      const source = target.querySelector('img') ?? target.closest('article')?.querySelector('img');
      const image = new Image();
      image.src = source?.currentSrc || './images/wedding-1440.webp';
      void image.decode().catch(() => undefined);
    }
  };
  document.addEventListener('click', choose, true);
  window.addEventListener('popstate', historyCarry);
  document.addEventListener('pointerover', preload, { passive: true });
  document.addEventListener('focusin', preload);
  document.addEventListener('touchstart', preload, { passive: true });
  return () => {
    document.removeEventListener('click', choose, true);
    window.removeEventListener('popstate', historyCarry);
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
    position: 'fixed',
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    objectFit: 'cover',
    objectPosition: getComputedStyle(image).objectPosition,
    zIndex: '1200',
    pointerEvents: 'none',
  });
  document.body.append(clone);
  let tween: gsap.core.Tween | undefined;
  let finishMove: (() => void) | undefined;
  return {
    move(target: HTMLImageElement) {
      const progress = { value: 0 };
      gsap.set(clone, { transformOrigin: 'top left' });
      const place = () => {
        // The destination can still be settling from its own photograph entrance.
        // Track its live frame so both images meet without a final edge jump.
        const next = target.getBoundingClientRect();
        const amount = progress.value;
        gsap.set(clone, {
          x: (next.left - box.left) * amount,
          y: (next.top - box.top) * amount,
          scaleX: 1 + (next.width / box.width - 1) * amount,
          scaleY: 1 + (next.height / box.height - 1) * amount,
        });
      };
      return new Promise<void>((resolve) => {
        finishMove = resolve;
        tween = gsap.to(progress, {
          value: 1,
          duration: motionDuration.place / 1000,
          ease: 'power3.out',
          onUpdate: place,
          onComplete: () => {
            place();
            clone.remove();
            finishMove = undefined;
            resolve();
          },
        });
      });
    },
    stop() {
      tween?.kill();
      clone.remove();
      finishMove?.();
      finishMove = undefined;
    },
  };
}
