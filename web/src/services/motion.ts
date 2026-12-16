import { flushSync } from 'react-dom';
import { motionReduced } from './motionPreference';
import { motionEase } from './motionTokens';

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
const full = 'inset(0% 0% 0% 0%)';

// A staggered contact sheet replaces the old bottom-to-top rectangle. All
// three columns belong to one mask, so no duplicate text can overlap.
function contactSheet(first: number, middle: number, last: number, back: boolean) {
  const heights = back ? [last, middle, first] : [first, middle, last];
  return `polygon(0% 0%, 100% 0%, 100% ${heights[2]}%, 66.667% ${heights[2]}%, 66.667% ${heights[1]}%, 33.333% ${heights[1]}%, 33.333% ${heights[0]}%, 0% ${heights[0]}%)`;
}

function sceneFrames(effect: MotionEffect, back: boolean): Keyframe[] {
  if (effect === 'invitation')
    return [
      { clipPath: contactSheet(0, 0, 0, back) },
      { clipPath: contactSheet(100, 76, 44, back), offset: 0.58 },
      { clipPath: contactSheet(100, 100, 100, back), offset: 0.98 },
      { clipPath: full },
    ];
  return [{ clipPath: aperture(effect, back) }, { clipPath: full }];
}

/** Each chapter opens from its own edge. The captured text never translates. */
function aperture(effect: MotionEffect, back: boolean) {
  switch (effect) {
    case 'invitation':
      return back ? 'inset(0% 0% 100% 0%)' : 'inset(100% 0% 0% 0%)';
    case 'unfold':
      return 'inset(0% 50% 0% 50%)';
    case 'folio':
      return back ? 'inset(100% 0% 0% 0%)' : 'inset(0% 0% 100% 0%)';
    default:
      return back ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)';
  }
}

function paperColor(element: HTMLElement) {
  let node: HTMLElement | null = element;
  while (node) {
    const color = getComputedStyle(node).backgroundColor;
    if (color !== 'rgba(0, 0, 0, 0)' && color !== 'transparent') return color;
    node = node.parentElement;
  }
  return '#f4f3ed';
}

/** Browser snapshots carry route reveals; small editing panels change in place. */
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
  if (!before || motionReduced() || !before.animate) {
    commit();
    return;
  }

  const root = document.documentElement;
  const direction = options.direction ?? 'forward';
  const kind = options.kind ?? 'panel';
  const effect = options.effect ?? 'gallery';
  const back = direction === 'back';
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const animations: Animation[] = [];
  const originals = new Map<HTMLElement, { background: string; name: string; clip: string }>();
  let after: HTMLElement | null = null;
  let snapshot: ViewTransition | undefined;
  let finished = false;
  root.dataset.slideDirection = direction;
  root.dataset.slideKind = kind;
  root.dataset.slideEffect = effect;
  root.dataset.slideState = 'running';
  root.dataset.slideSequence = String(ticket);
  if (selector === '#site-stage') root.dataset.siteHandover = '';

  const mark = (element: HTMLElement, name = 'handa-scene') => {
    if (!originals.has(element))
      originals.set(element, {
        background: element.style.backgroundColor,
        name: element.style.viewTransitionName,
        clip: element.style.clipPath,
      });
    if (name === 'handa-scene') element.style.backgroundColor = paperColor(element);
    element.style.viewTransitionName = name;
  };
  // A separate photographic exposure can travel while the captured page text
  // stays still. Public-to-auth pages retain their original shared photo crop.
  const markPhotograph = (element: HTMLElement) => {
    if (selector !== '.hero' && selector !== '#main-content') return;
    const photo = element.matches('.hero')
      ? element.querySelector<HTMLElement>('.hero-photo')
      : element.querySelector<HTMLElement>('.hero-photo, .create-photo-strip');
    if (photo) {
      mark(photo, 'handa-photograph');
      const copy = element.querySelector<HTMLElement>('.hero-content');
      if (copy) {
        const frame = photo.getBoundingClientRect();
        const text = copy.getBoundingClientRect();
        // The desktop photograph extends underneath the dark invitation copy.
        // Preserve that occlusion when the photograph gets its own layer.
        if (text.right > frame.left && text.top < frame.bottom && text.bottom > frame.top)
          photo.style.clipPath = `inset(0 0 0 ${Math.max(0, text.right - frame.left)}px)`;
      }
    }
    const copy = element.querySelector<HTMLElement>('.hero-content');
    const stamp = element.querySelector<HTMLElement>('.hero-date-stamp');
    const controls = element.querySelector<HTMLElement>('.hero-event-switcher');
    if (copy) mark(copy, 'handa-invitation-copy');
    if (stamp) mark(stamp, 'handa-date');
    if (controls) mark(controls, 'handa-controls');
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    preference.removeEventListener('change', reduce);
    animations.forEach((animation) => animation.cancel());
    delete before.dataset.motionPhase;
    if (after) delete after.dataset.motionPhase;
    originals.forEach((value, element) => {
      element.style.backgroundColor = value.background;
      element.style.viewTransitionName = value.name;
      element.style.clipPath = value.clip;
    });
    if (root.dataset.slideSequence !== String(ticket)) return;
    delete root.dataset.slideState;
    delete root.dataset.slideDirection;
    delete root.dataset.slideEffect;
    delete root.dataset.slideKind;
    delete root.dataset.slideSequence;
    delete root.dataset.siteHandover;
    stopActive = undefined;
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
  const animate = (
    element: Element,
    frames: Keyframe[],
    duration: number,
    pseudoElement?: string,
  ) => {
    const animation = element.animate(frames, {
      duration,
      easing: motionEase.drawer,
      fill: 'both',
      ...(pseudoElement ? { pseudoElement } : {}),
    });
    animations.push(animation);
    return animation;
  };
  const enter = () => {
    after = document.querySelector<HTMLElement>(selector);
    if (after) after.dataset.motionPhase = 'in';
    document.dispatchEvent(new CustomEvent('handa:motion-enter', { detail: { target: selector } }));
  };

  // Snapshots preserve the outgoing photograph without cloning React controls
  // or changing the geometry of the live floor canvas.
  if (document.startViewTransition && (kind === 'page' || selector === '.hero')) {
    document.dispatchEvent(new CustomEvent('handa:motion-will-capture'));
    mark(before);
    markPhotograph(before);
    before.dataset.motionPhase = 'out';
    snapshot = document.startViewTransition(async () => {
      if (finished || ticket !== sequence) return;
      // Read the incoming event's own paper colour after React changes its theme.
      originals.forEach((value, element) => {
        element.style.backgroundColor = value.background;
      });
      commit();
      enter();
      if (after) {
        // The page reveal carries the auth heading. A second delayed heading
        // entrance would leave an empty area inside the incoming snapshot.
        after
          .querySelectorAll('.venue-auth-panel h1 .venue-line > span, .venue-auth-caption')
          .forEach((element) => element.getAnimations().forEach((animation) => animation.finish()));
        mark(after);
        markPhotograph(after);
        // Capture the new exposure after its primary photograph decodes. The
        // previous scene remains visible during this bounded preparation.
        const image = after.querySelector<HTMLImageElement>(
          '.hero-photo img, .venue-auth-image img, .create-photo-strip img',
        );
        if (image && !image.complete) {
          let timeout: ReturnType<typeof setTimeout> | undefined;
          await Promise.race([
            image.decode().catch(() => undefined),
            new Promise<void>((resolve) => {
              timeout = setTimeout(resolve, 1600);
            }),
          ]);
          clearTimeout(timeout);
        }
      }
    });
    try {
      await snapshot.ready;
      if (finished || ticket !== sequence) return;
      const duration = selector === '.hero' ? 680 : effect === 'dissolve' ? 520 : 700;
      const dissolve = effect === 'dissolve';
      animate(
        root,
        dissolve
          ? [{ opacity: 1 }, { opacity: 0, offset: 0.35 }, { opacity: 0 }]
          : [{ opacity: 1 }, { opacity: 1 }],
        duration,
        '::view-transition-old(handa-scene)',
      );
      animate(
        root,
        dissolve
          ? [{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }]
          : sceneFrames(effect, back),
        duration,
        '::view-transition-new(handa-scene)',
      );
      if (
        [...originals.keys()].some(
          (element) => element.style.viewTransitionName === 'handa-photograph',
        )
      ) {
        // The outgoing photograph remains behind the new exposure until its
        // aperture covers it. This is a camera move, never a live canvas move.
        animate(
          root,
          [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 1, transform: `translateX(${back ? 4 : -4}%) scale(1.055)`, offset: 0.72 },
            { opacity: 0, transform: `translateX(${back ? 4 : -4}%) scale(1.055)` },
          ],
          860,
          '::view-transition-old(handa-photograph)',
        );
        animate(
          root,
          [
            {
              clipPath: back ? 'inset(0% 0% 0% 100%)' : 'inset(0% 100% 0% 0%)',
              transform: `translateX(${back ? -9 : 9}%) scale(1.14)`,
            },
            {
              clipPath: full,
              transform: `translateX(${back ? -1.5 : 1.5}%) scale(1.035)`,
              offset: 0.7,
            },
            { clipPath: full, transform: 'translateX(0%) scale(1)' },
          ],
          920,
          '::view-transition-new(handa-photograph)',
        );
      }
      for (const name of ['handa-invitation-copy', 'handa-date', 'handa-controls']) {
        if (![...originals.keys()].some((element) => element.style.viewTransitionName === name))
          continue;
        // Copy changes as one printed face. The image exposure can continue
        // behind it without cutting two event names through the same line.
        animate(
          root,
          [{ opacity: 1 }, { opacity: 0, offset: 0.25 }, { opacity: 0 }],
          700,
          `::view-transition-old(${name})`,
        );
        animate(
          root,
          [
            { opacity: 0 },
            { opacity: 0, offset: 0.25 },
            { opacity: 1, offset: 0.65 },
            { opacity: 1 },
          ],
          700,
          `::view-transition-new(${name})`,
        );
      }
      void snapshot.finished.then(finish, finish);
      return;
    } catch {
      // A hidden tab can skip capture. The navigation still commits.
      commit();
      finish();
      return;
    }
  }

  // A small editing panel gets a short, separate handoff. Only the mask moves.
  try {
    before.dataset.motionPhase = 'out';
    const exit = animate(before, [{ opacity: 1 }, { opacity: 0 }], kind === 'page' ? 140 : 95);
    await exit.finished.catch(() => undefined);
    if (finished || ticket !== sequence) return;
    commit();
    delete before.dataset.motionPhase;
    exit.cancel();
    enter();
    if (!after) return finish();
    const arrival = animate(
      after,
      effect === 'dissolve'
        ? [{ opacity: 0 }, { opacity: 1 }]
        : kind === 'page'
          ? sceneFrames(effect, back)
          : [
              { opacity: 0, clipPath: aperture(effect, back) },
              { opacity: 1, clipPath: full },
            ],
      kind === 'page' ? 460 : 290,
    );
    void arrival.finished.then(finish, finish);
  } catch (error) {
    finish();
    throw error;
  }
}
