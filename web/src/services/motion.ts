import { flushSync } from 'react-dom';
import { motionReduced } from './motionPreference';
import { motionEase, motionTiming } from './motionTokens';

export type MotionEffect = 'gallery' | 'invitation' | 'unfold' | 'folio' | 'dissolve' | 'swap';
type SlideOptions = {
  target?: string;
  direction?: 'forward' | 'back';
  kind?: 'page' | 'panel';
  effect?: MotionEffect;
  ready?: Promise<unknown>;
  afterUpdate?: () => void;
};

let pendingUpdate = Promise.resolve();
let sequence = 0;
let stopActive: (() => void) | undefined;
const full = 'inset(0% 0% 0% 0%)';

/** A solid curtain separates the two views. The live text and canvas never move. */
export function slideChange(change: () => void, options: SlideOptions = {}) {
  const ticket = ++sequence;
  stopActive?.();
  const task = pendingUpdate.then(async () => {
    await options.ready?.catch(() => undefined);
    if (ticket !== sequence) return;
    const selector = options.target ?? '#main-content';
    const before = document.querySelector<HTMLElement>(selector);
    const update = () => {
      flushSync(change);
      options.afterUpdate?.();
    };
    if (!before || motionReduced()) {
      update();
      return;
    }
    const root = document.documentElement;
    const previousInert = before.inert;
    before.inert = true;
    before.dataset.motionOwner = String(ticket);
    const release = () => {
      if (before.dataset.motionOwner !== String(ticket)) return;
      before.inert = previousInert;
      delete before.dataset.motionOwner;
    };
    const direction = options.direction ?? 'forward';
    const kind = options.kind ?? 'panel';
    const timing = motionTiming[kind];
    const requestedEffect = options.effect ?? (kind === 'page' ? 'gallery' : 'folio');
    const effect =
      requestedEffect === 'swap'
        ? selector.includes('studio')
          ? 'unfold'
          : selector.includes('analytics')
            ? 'folio'
            : selector.includes('product')
              ? 'invitation'
              : 'gallery'
        : requestedEffect;
    root.dataset.slideDirection = direction;
    root.dataset.slideKind = kind;
    root.dataset.slideEffect = effect;
    root.dataset.slideState = 'running';
    root.dataset.slideSequence = String(ticket);
    const curtain = document.createElement('div');
    curtain.className = `motion-curtain motion-curtain--${kind}`;
    curtain.dataset.effect = effect;
    curtain.dataset.target = selector;
    curtain.dataset.coverDuration = String(timing.cover);
    curtain.dataset.revealDuration = String(timing.reveal);
    curtain.dataset.direction = direction;
    curtain.setAttribute('aria-hidden', 'true');
    const decorations: Animation[] = [];
    if (kind === 'page') {
      const invitation = document.createElement('div');
      invitation.className = 'motion-curtain-invitation';
      const picture = document.createElement('div');
      picture.className = 'motion-curtain-picture';
      const photograph = document.createElement('img');
      photograph.className = 'motion-curtain-photograph';
      photograph.src =
        before.querySelector<HTMLImageElement>(
          '.hero-photo img, .celebration .event-photo img, .event-photo img',
        )?.currentSrc || './images/wedding-1440.webp';
      photograph.alt = '';
      picture.append(photograph);
      invitation.append(picture);
      const mark = document.createElement('div');
      mark.className = 'motion-curtain-mark';
      const brand = document.createElement('span');
      brand.textContent = 'ALBERTO’S';
      const caption = document.createElement('small');
      caption.textContent = 'MAKE ROOM FOR YOUR MOMENT';
      mark.append(brand, caption);
      invitation.append(mark);
      curtain.append(invitation);
    }
    const underlay = document.createElement('div');
    underlay.className = 'motion-curtain-underlay';
    underlay.dataset.effect = effect;
    underlay.setAttribute('aria-hidden', 'true');
    const thread = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    thread.classList.add('motion-curtain-thread');
    thread.setAttribute('viewBox', '0 0 1200 800');
    thread.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    const ribbon = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    ribbon.setAttribute(
      'd',
      'M-120 540C100 80 360 20 520 290S870 740 1040 480 950 90 800 220 1060 580 1360 160',
    );
    ribbon.setAttribute('pathLength', '1');
    thread.append(ribbon);
    curtain.append(thread);
    const place = (element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      const isSite = selector === '#site-stage';
      const left = isSite ? 0 : Math.max(0, rect.left);
      const top = isSite ? 0 : Math.max(0, rect.top);
      Object.assign(curtain.style, {
        left: `${left}px`,
        top: `${top}px`,
        width: `${isSite ? innerWidth : Math.max(0, Math.min(innerWidth, rect.right) - left)}px`,
        height: `${isSite || kind === 'page' ? innerHeight - top : Math.max(0, Math.min(innerHeight, rect.bottom) - top)}px`,
      });
      underlay.style.cssText = curtain.style.cssText;
    };
    place(before);
    document.body.append(underlay, curtain);
    const back = direction === 'back';
    const masks: Record<Exclude<MotionEffect, 'swap'>, [string, string, string]> = {
      gallery: [
        back ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)',
        full,
        back ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)',
      ],
      invitation: [
        back ? 'inset(0% 0% 100% 0%)' : 'inset(100% 0% 0% 0%)',
        full,
        back ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)',
      ],
      unfold: ['inset(0% 50% 0% 50%)', full, 'inset(50% 0% 50% 0%)'],
      folio: [
        back
          ? 'polygon(100% 0%,100% 0%,100% 100%,100% 100%)'
          : 'polygon(0% 0%,0% 0%,-30% 100%,-30% 100%)',
        'polygon(0% 0%,100% 0%,100% 100%,0% 100%)',
        back
          ? 'polygon(0% 0%,0% 0%,-30% 100%,-30% 100%)'
          : 'polygon(130% 0%,130% 0%,100% 100%,100% 100%)',
      ],
      dissolve: ['circle(0% at 85% 15%)', 'circle(150% at 85% 15%)', 'circle(0% at 15% 85%)'],
    };
    let cancelled = false;
    let committed = false;
    let animation: Animation;
    let echo: Animation | undefined;
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const clean = () => {
      release();
      preference.removeEventListener('change', reduceDuringChange);
      decorations.forEach((decoration) => decoration.cancel());
      curtain.remove();
      echo?.cancel();
      underlay.remove();
      if (root.dataset.slideSequence !== String(ticket)) return;
      delete root.dataset.slideDirection;
      delete root.dataset.slideKind;
      delete root.dataset.slideEffect;
      delete root.dataset.slideState;
      delete root.dataset.slideSequence;
      stopActive = undefined;
      document.dispatchEvent(new CustomEvent('handa:motion-settled'));
    };
    const reduceDuringChange = () => {
      if (!preference.matches || ticket !== sequence) return;
      cancelled = true;
      animation?.cancel();
      try {
        if (!committed) {
          release();
          committed = true;
          update();
        }
      } finally {
        clean();
      }
    };
    preference.addEventListener('change', reduceDuringChange);
    stopActive = () => {
      cancelled = true;
      animation?.cancel();
      clean();
    };
    const [start, covered, end] = masks[effect];
    decorations.push(
      ribbon.animate(
        [{ strokeDashoffset: direction === 'back' ? -1 : 1 }, { strokeDashoffset: 0 }],
        { duration: timing.cover + timing.reveal, easing: 'linear', fill: 'both' },
      ),
    );
    echo = underlay.animate([{ clipPath: start }, { clipPath: covered }], {
      duration: timing.cover,
      easing: motionEase.move,
      fill: 'forwards',
    });
    animation = curtain.animate([{ clipPath: start }, { clipPath: covered }], {
      duration: timing.cover,
      delay: timing.coverLead,
      easing: motionEase.move,
      // Cover the delayed first frame as well. Do not expose an unmasked rectangle.
      fill: 'both',
    });
    await animation.finished.catch(() => undefined);
    if (cancelled || ticket !== sequence) return;
    curtain.style.clipPath = covered;
    animation.cancel();
    release();
    committed = true;
    try {
      update();
    } catch (error) {
      clean();
      throw error;
    }
    const after = document.querySelector<HTMLElement>(selector);
    if (after) place(after);
    curtain.dataset.phase = 'reveal';
    document.dispatchEvent(new CustomEvent('handa:motion-enter', { detail: { target: selector } }));
    animation = curtain.animate([{ clipPath: covered }, { clipPath: end }], {
      duration: timing.reveal,
      easing: motionEase.out,
      fill: 'forwards',
    });
    echo?.cancel();
    echo = underlay.animate([{ clipPath: covered }, { clipPath: end }], {
      duration: timing.reveal,
      delay: timing.revealTrail,
      easing: motionEase.out,
      fill: 'both',
    });
    // Release the update queue. A new request can cancel the reveal immediately.
    void echo.finished.then(clean, clean);
  });
  pendingUpdate = task.catch(() => undefined);
  return task;
}
