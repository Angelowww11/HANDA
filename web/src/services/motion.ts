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

let sequence = 0;
let stopActive: (() => void) | undefined;

/** The actual panel fades into its paper background before React replaces its contents. */
export async function slideChange(change: () => void, options: SlideOptions = {}) {
  const ticket = ++sequence;
  stopActive?.();
  await options.ready?.catch(() => undefined);
  if (ticket !== sequence) return;
  const selector = options.target ?? '#main-content';
  const before = document.querySelector<HTMLElement>(selector);
  const commit = () => {
    flushSync(change);
    options.afterUpdate?.();
  };
  if (!before || motionReduced() || !before.animate) {
    commit();
    return;
  }
  const root = document.documentElement;
  const direction = options.direction ?? 'forward';
  const kind = options.kind ?? 'panel';
  const effect = options.effect ?? 'gallery';
  const timing = motionTiming[kind];
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const wasInert = before.inert;
  let animation: Animation | undefined;
  let crop: Animation | undefined;
  let after: HTMLElement | null = null;
  let committed = false;
  let finished = false;
  before.inert = true;
  root.dataset.slideDirection = direction;
  root.dataset.slideKind = kind;
  root.dataset.slideEffect = effect;
  root.dataset.slideState = 'running';
  if (selector === '#site-stage') root.dataset.siteHandover = '';
  const finish = () => {
    if (finished) return;
    finished = true;
    preference.removeEventListener('change', reduce);
    before.inert = wasInert;
    delete before.dataset.motionPhase;
    if (after) delete after.dataset.motionPhase;
    animation?.cancel();
    crop?.cancel();
    delete root.dataset.slideState;
    delete root.dataset.slideDirection;
    delete root.dataset.slideEffect;
    delete root.dataset.slideKind;
    delete root.dataset.siteHandover;
    stopActive = undefined;
    document.dispatchEvent(new CustomEvent('handa:motion-settled'));
  };
  function reduce() {
    if (!preference.matches) return;
    finish();
    if (!committed) commit();
  }
  stopActive = finish;
  preference.addEventListener('change', reduce);
  try {
    before.dataset.motionPhase = 'out';
    animation = before.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: timing.cover,
      easing: 'ease-in',
      fill: 'both',
    });
    await animation.finished.catch(() => undefined);
    if (finished) return;
    before.inert = wasInert;
    committed = true;
    commit();
    delete before.dataset.motionPhase;
    animation.cancel();
    after = document.querySelector<HTMLElement>(selector);
    if (!after) {
      finish();
      return;
    }
    after.dataset.motionPhase = 'in';
    document.dispatchEvent(new CustomEvent('handa:motion-enter', { detail: { target: selector } }));
    animation = after.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: timing.reveal,
      easing: motionEase.out,
      fill: 'both',
    });
    // Reveal only the image crop. Headings, editing controls and canvas geometry stay fixed.
    const image =
      kind === 'page' &&
      after.querySelector<HTMLElement>(
        '.hero-photo img, .create-photo-strip .event-photo img, .event-row .event-photo img',
      );
    if (image) {
      const start =
        effect === 'invitation'
          ? 'inset(0 0 10% 0)'
          : direction === 'back'
            ? 'inset(0 0 0 12%)'
            : 'inset(0 12% 0 0)';
      crop = image.animate([{ clipPath: start }, { clipPath: 'inset(0)' }], {
        duration: timing.reveal,
        easing: motionEase.drawer,
      });
    }
    void animation.finished.then(finish, finish);
  } catch (error) {
    finish();
    throw error;
  }
}
