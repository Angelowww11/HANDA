import { flushSync } from 'react-dom';
import { motionReduced } from './motionPreference';
import { motionEase, motionDuration } from './motionTokens';
import { fallbackCarry, incomingImage, takeCarriedImage } from '../transitions/carryFrame';
import { restorePagePosition } from './routeHistory';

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
    : (options.duration ?? (kind === 'page' ? 500 : 300));
  const animations: Animation[] = [];
  const marked = new Set<HTMLElement>([before]);
  const names = new Map<HTMLElement, string>();
  const photograph =
    !reduced && (kind === 'page' || selector === '.hero')
      ? (takeCarriedImage() ?? (selector === '.hero' ? incomingImage(before) : undefined))
      : undefined;
  let snapshot: ViewTransition | undefined;
  let carried: ReturnType<typeof fallbackCarry> | undefined;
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
    names.forEach((name, element) => (element.style.viewTransitionName = name));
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
    if (photograph) carried = fallbackCarry(photograph);
    before.dataset.motionPhase = 'out';
    // Keep the previous surface visible throughout preparation and interruption.
    await animate(
      before,
      options.spatial && !reduced
        ? [
            { opacity: 1, transform: 'translateX(0)' },
            {
              opacity: 0.35,
              transform: `translateX(${options.direction === 'back' ? 24 : -24}px)`,
            },
          ]
        : [{ opacity: 1 }, { opacity: 0.35 }],
      duration * 0.375,
    );
    if (finished || ticket !== sequence) return;
    commit();
    const after = document.querySelector<HTMLElement>(selector);
    if (!after) return;
    marked.add(after);
    const nextImage = carried
      ? (options.destinationImage?.() ?? incomingImage(after, photograph?.currentSrc))
      : undefined;
    if (nextImage) carried?.move(nextImage);
    after.dataset.motionPhase = 'in';
    document.dispatchEvent(new CustomEvent('handa:motion-enter', { detail: { target: selector } }));
    animations.forEach((animation) => animation.cancel());
    await animate(
      after,
      options.spatial && !reduced
        ? [
            {
              opacity: 0.35,
              transform: `translateX(${options.direction === 'back' ? -24 : 24}px)`,
            },
            { opacity: 1, transform: 'translateX(0)' },
          ]
        : reduced || kind === 'panel'
          ? [{ opacity: 0.35 }, { opacity: 1 }]
          : [
              { opacity: 0.35, transform: 'translateY(24px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
      duration * 0.625,
    );
  } finally {
    finish();
  }
}
