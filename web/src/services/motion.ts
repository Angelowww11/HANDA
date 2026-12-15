import { flushSync } from 'react-dom';
import { motionReduced } from './motionPreference';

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
    curtain.setAttribute('aria-hidden', 'true');
    const line = document.createElement('span');
    line.className = 'motion-curtain-line';
    curtain.append(line);
    if (kind === 'page') {
      const mark = document.createElement('span');
      mark.className = 'motion-curtain-mark';
      mark.textContent = 'ALBERTO’S';
      curtain.append(mark);
    }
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
    };
    place(before);
    document.body.append(curtain);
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
    let animation: Animation;
    const clean = () => {
      release();
      curtain.remove();
      if (root.dataset.slideSequence !== String(ticket)) return;
      delete root.dataset.slideDirection;
      delete root.dataset.slideKind;
      delete root.dataset.slideEffect;
      delete root.dataset.slideState;
      delete root.dataset.slideSequence;
      stopActive = undefined;
    };
    stopActive = () => {
      cancelled = true;
      animation?.cancel();
      clean();
    };
    const [start, covered, end] = masks[effect];
    animation = curtain.animate([{ clipPath: start }, { clipPath: covered }], {
      duration: kind === 'page' ? 260 : 170,
      easing: 'cubic-bezier(.65,0,.35,1)',
      fill: 'forwards',
    });
    await animation.finished.catch(() => undefined);
    if (cancelled || ticket !== sequence) return;
    curtain.style.clipPath = covered;
    animation.cancel();
    release();
    update();
    const after = document.querySelector<HTMLElement>(selector);
    if (after) place(after);
    curtain.dataset.phase = 'reveal';
    animation = curtain.animate([{ clipPath: covered }, { clipPath: end }], {
      duration: kind === 'page' ? 520 : 340,
      easing: 'cubic-bezier(.22,1,.36,1)',
      fill: 'forwards',
    });
    // Release the update queue. A new request can cancel the reveal immediately.
    void animation.finished.then(clean, clean);
  });
  pendingUpdate = task.catch(() => undefined);
  return task;
}
