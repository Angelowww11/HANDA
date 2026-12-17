import { flushSync } from 'react-dom';
import { motionReduced } from './motionPreference';
import { motionEase, motionDuration } from './motionTokens';
import { fallbackCarry, incomingImage, takeCarriedImage } from '../transitions/carryFrame';
import { restorePagePosition } from './routeHistory';
import { pageWave } from '../transitions/pageWave';

export type MotionEffect = 'gallery' | 'invitation' | 'unfold' | 'folio' | 'dissolve' | 'swap';
export type SlideOptions = {
  target?: string;
  direction?: 'forward' | 'back';
  kind?: 'page' | 'panel';
  effect?: MotionEffect;
  ready?: Promise<unknown>;
  afterUpdate?: () => void;
  destinationImage?: () => HTMLImageElement | null;
  duration?: number;
  spatial?: boolean;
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
    if ((options.kind ?? 'panel') === 'page') restorePagePosition();
  };
  if (!before || !before.animate) return commit();

  const root = document.documentElement;
  const reduced = motionReduced();
  const kind = options.kind ?? 'panel';
  const duration = reduced
    ? motionDuration.reduced
    : (options.duration ?? (kind === 'page' ? 360 : 400));
  const animations: Animation[] = [];
  const marked = new Set<HTMLElement>([before]);
  const names = new Map<HTMLElement, string>();
  const headingTimes = new Map<HTMLElement, string>();
  const photograph =
    !reduced && (kind === 'page' || selector === '.hero')
      ? (takeCarriedImage() ?? (selector === '.hero' ? incomingImage(before) : undefined))
      : undefined;
  let snapshot: ViewTransition | undefined;
  let carried: ReturnType<typeof fallbackCarry> | undefined;
  let wave: ReturnType<typeof pageWave> | undefined;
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
    animations.forEach((animation) => animation.cancel());
    carried?.stop();
    wave?.stop();
    names.forEach((name, element) => (element.style.viewTransitionName = name));
    headingTimes.forEach((time, element) => {
      if (time) element.style.setProperty('--motion-heading-duration', time);
      else element.style.removeProperty('--motion-heading-duration');
    });
    marked.forEach((element) => delete element.dataset.motionPhase);
    if (root.dataset.slideSequence !== String(ticket)) return;
    for (const key of ['slideState', 'slideKind', 'slideEffect', 'slideDirection', 'slideSequence'])
      delete root.dataset[key];
    stopActive = undefined;
    if (kind === 'page' && committed) {
      const heading = document.querySelector<HTMLElement>(`${selector} h1, ${selector} h2`);
      heading?.setAttribute('tabindex', '-1');
      heading?.focus({ preventScroll: true });
      restorePagePosition();
    }
    document.dispatchEvent(new CustomEvent('handa:motion-settled'));
  };
  function reduce() {
    if (!preference.matches) return;
    snapshot?.skipTransition();
    commit();
    finish();
  }
  stopActive = () => {
    snapshot?.skipTransition();
    finish();
  };
  preference.addEventListener('change', reduce);
  const animate = (element: Element, frames: Keyframe[], time: number, pseudoElement?: string) => {
    const animation = element.animate(frames, {
      duration: time,
      easing: motionEase.out,
      fill: 'both',
      ...(pseudoElement ? { pseudoElement } : {}),
    });
    animations.push(animation);
    return animation.finished.catch(() => undefined);
  };
  try {
    document.dispatchEvent(new CustomEvent('handa:motion-will-capture'));
    const name = (element: HTMLElement, value: string) => {
      if (!names.has(element)) names.set(element, element.style.viewTransitionName);
      element.style.viewTransitionName = value;
    };
    const navigation = () => {
      for (const [query, value] of [
        ['.venue-header', 'public-header'],
        ['.sidebar', 'workspace-navigation'],
        ['.topbar', 'workspace-header'],
      ] as const) {
        const element = document.querySelector<HTMLElement>(query);
        if (element) name(element, value);
      }
    };
    // Native snapshots carry photographs. Other routes fade their measured live surface.
    // WebKit can crash when a tall full-page snapshot is replaced by a canvas workspace.
    if (!reduced && photograph && document.startViewTransition) {
      name(root, 'handa-scene');
      navigation();
      if (photograph) name(photograph, 'carried');
      snapshot = document.startViewTransition(() => {
        if (finished || ticket !== sequence) return;
        if (photograph) photograph.style.viewTransitionName = names.get(photograph) ?? '';
        commit();
        const after = document.querySelector<HTMLElement>(selector);
        if (!after) return;
        marked.add(after);
        after.dataset.motionPhase = 'in';
        navigation();
        const nextImage = photograph
          ? (options.destinationImage?.() ?? incomingImage(after, photograph?.currentSrc))
          : undefined;
        if (nextImage) name(nextImage, 'carried');
        document.dispatchEvent(
          new CustomEvent('handa:motion-enter', { detail: { target: selector } }),
        );
      });
      try {
        await snapshot.ready;
        if (finished || ticket !== sequence) return;
        const sign = options.direction === 'back' ? -1 : 1;
        const time = photograph ? motionDuration.travel : duration;
        await Promise.all([
          animate(
            root,
            [
              { opacity: 1, transform: 'translateY(0)' },
              { opacity: 0, transform: `translateY(${-12 * sign}px)` },
            ],
            time * 0.6,
            '::view-transition-old(handa-scene)',
          ),
          animate(
            root,
            [
              { opacity: 0, transform: `translateY(${24 * sign}px)` },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            time,
            '::view-transition-new(handa-scene)',
          ),
        ]);
        await snapshot.finished.catch(() => undefined);
      } catch {
        snapshot.skipTransition();
        commit();
      }
      return;
    }
    const composedPanel = selector === '.wizard-fields' || selector === '.studio-panels';
    if (!reduced && !photograph && (kind === 'page' || composedPanel)) {
      wave = pageWave(
        options.effect ?? 'dissolve',
        options.direction === 'back',
        composedPanel ? before : undefined,
      );
      await wave.cover();
      if (finished || ticket !== sequence) return;
      commit();
      const after = document.querySelector<HTMLElement>(selector);
      if (after) {
        marked.add(after);
        headingTimes.set(after, after.style.getPropertyValue('--motion-heading-duration'));
        after.style.setProperty('--motion-heading-duration', composedPanel ? '150ms' : '250ms');
        after.dataset.motionPhase = 'in';
      }
      document.dispatchEvent(
        new CustomEvent('handa:motion-enter', { detail: { target: selector } }),
      );
      await wave.uncover();
      return;
    }
    if (photograph) carried = fallbackCarry(photograph);
    const effect = options.effect ?? 'dissolve';
    const vectors = {
      invitation: [0, 12],
      gallery: [12, 0],
      unfold: [0, 10],
      folio: [-10, 0],
      dissolve: [0, 6],
      swap: [0, 4],
    } as const;
    const [dx, dy] = vectors[effect];
    const sign = options.direction === 'back' ? -1 : 1;
    // Fixed controls must keep the viewport as their containing block, including during lazy loading.
    const canTravel = (surface: HTMLElement) =>
      !reduced &&
      !surface.querySelector('.room-canvas') &&
      !(
        kind === 'page' &&
        (surface.closest('.app-shell') || surface.querySelector('.app-shell, .site-loading'))
      );
    const canMove = canTravel(before);
    before.dataset.motionPhase = 'out';
    await animate(
      before,
      [
        { opacity: 1, transform: canMove ? 'translate(0,0)' : 'none' },
        {
          opacity: 0,
          transform: canMove ? `translate(${-dx * sign * 0.5}px,${-dy * sign * 0.5}px)` : 'none',
        },
      ],
      duration * 0.3,
    );
    if (finished || ticket !== sequence) return;
    commit();
    const after = document.querySelector<HTMLElement>(selector);
    if (!after) return;
    marked.add(after);
    // Measure the destination on its resting surface, after the outgoing transform ends.
    animations.forEach((animation) => animation.cancel());
    const nextImage = carried
      ? (options.destinationImage?.() ?? incomingImage(after, photograph?.currentSrc))
      : undefined;
    const landing = nextImage ? carried?.move(nextImage) : undefined;
    headingTimes.set(after, after.style.getPropertyValue('--motion-heading-duration'));
    // Leave two frames for the stylesheet entrance before the phase marker is removed.
    after.style.setProperty(
      '--motion-heading-duration',
      `${Math.max(0, Math.min(250, duration * 0.7 - 32))}ms`,
    );
    after.dataset.motionPhase = 'in';
    document.dispatchEvent(new CustomEvent('handa:motion-enter', { detail: { target: selector } }));
    const moveIncoming = canTravel(after);
    await Promise.all([
      animate(
        after,
        [
          {
            opacity: 0,
            transform: moveIncoming ? `translate(${dx * sign}px,${dy * sign}px)` : 'none',
          },
          { opacity: 1, transform: moveIncoming ? 'translate(0,0)' : 'none' },
        ],
        duration * 0.7,
      ),
      landing,
    ]);
  } finally {
    finish();
  }
}
