import { flushSync } from 'react-dom';
import { motionReduced } from './motionPreference';
import { motionEase, motionDuration } from './motionTokens';

export type MotionEffect = 'gallery' | 'invitation' | 'unfold' | 'folio' | 'dissolve' | 'swap';
export type SlideOptions = {
  target?: string;
  direction?: 'forward' | 'back';
  kind?: 'page' | 'panel';
  effect?: MotionEffect;
  ready?: Promise<unknown>;
  afterUpdate?: () => void;
};

let sequence = 0;
let stopActive: (() => void) | undefined;

/** Change the content on its existing surface. Newer navigation takes priority. */
export async function slideChange(change: () => void, options: SlideOptions = {}) {
  const ticket = ++sequence;
  stopActive?.();
  await options.ready?.catch(() => undefined);
  if (ticket !== sequence) return;
  const selector = options.target ?? '#main-content';
  const before = document.querySelector<HTMLElement>(selector);
  let committed = false;
  const commit = () => {
    if (committed || ticket !== sequence) return;
    committed = true;
    flushSync(change);
    options.afterUpdate?.();
  };
  if (!before || !before.animate) return commit();

  const root = document.documentElement;
  const reduced = motionReduced();
  const kind = options.kind ?? 'panel';
  const duration = reduced ? motionDuration.reduced : kind === 'page' ? 500 : 300;
  const animations: Animation[] = [];
  const marked = new Set<HTMLElement>([before]);
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let finished = false;
  root.dataset.slideState = 'running';
  root.dataset.slideKind = kind;
  root.dataset.slideEffect = options.effect ?? 'dissolve';
  root.dataset.slideDirection = options.direction ?? 'forward';
  root.dataset.slideSequence = String(ticket);
  const finish = () => {
    if (finished) return;
    finished = true;
    preference.removeEventListener('change', reduce);
    animations.forEach(animation => animation.cancel());
    marked.forEach(element => delete element.dataset.motionPhase);
    if (root.dataset.slideSequence !== String(ticket)) return;
    for (const key of ['slideState', 'slideKind', 'slideEffect', 'slideDirection', 'slideSequence'])
      delete root.dataset[key];
    stopActive = undefined;
    document.dispatchEvent(new CustomEvent('handa:motion-settled'));
  };
  function reduce() {
    if (!preference.matches) return;
    commit();
    finish();
  }
  stopActive = finish;
  preference.addEventListener('change', reduce);
  const animate = (element: Element, frames: Keyframe[], time: number) => {
    const animation = element.animate(frames, {duration: time, easing: motionEase.out, fill: 'both'});
    animations.push(animation);
    return animation.finished.catch(() => undefined);
  };
  try {
    document.dispatchEvent(new CustomEvent('handa:motion-will-capture'));
    before.dataset.motionPhase = 'out';
    // Keep the previous surface visible throughout preparation and interruption.
    await animate(before, [{opacity: 1}, {opacity: 0.35}], duration * 0.375);
    if (finished || ticket !== sequence) return;
    commit();
    const after = document.querySelector<HTMLElement>(selector);
    if (!after) return;
    marked.add(after);
    after.dataset.motionPhase = 'in';
    document.dispatchEvent(new CustomEvent('handa:motion-enter', {detail: {target: selector}}));
    animations.forEach(animation => animation.cancel());
    await animate(after, [{opacity: 0.35}, {opacity: 1}], duration * 0.625);
  } finally {
    finish();
  }
}
