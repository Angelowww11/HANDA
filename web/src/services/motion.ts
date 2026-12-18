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
    : (options.duration ?? (kind === 'page' ? 300 : 220));
  const animations: Animation[] = [];
  const marked = new Set<HTMLElement>([before]);
  const names = new Map<HTMLElement, string>();
  const headingTimes = new Map<HTMLElement, string>();
  const photograph = !reduced && kind === 'page' ? takeCarriedImage() : undefined;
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
    // Only the public handoff captures the entire viewport.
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
    const sign = options.direction === 'back' ? -1 : 1;
    const rows = '.celebration, .product-card';
    // Measure existing cards first. Reorders should move the actual survivors.
    const positions = new Map<Element, DOMRect>();
    if (!reduced && (selector === '.events-results' || selector === '.product-grid')) {
      before.querySelectorAll(rows).forEach((el) => positions.set(el, el.getBoundingClientRect()));
    }
    if (finished || ticket !== sequence) return;
    commit();
    // Resolve a lazy route against its real content, never the suspense placeholder.
    if (kind === 'page' && !reduced) {
      const start = performance.now();
      while (
        document.querySelector('.site-loading') &&
        performance.now() - start < 700 &&
        !finished
      ) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      }
      if (finished || ticket !== sequence) return;
    }
    const after = document.querySelector<HTMLElement>(selector);
    if (!after) return;
    marked.add(after);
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
    if (reduced || !duration) return;
    // Keep the navigation, canvas, fixed panels and the form summary stationary.
    // Only the information that changed moves. No full-page layer or opacity dip.
    const jobs: Promise<unknown>[] = [];
    if (landing) jobs.push(landing);
    const groups: Record<string, string> = {
      '.events-results': rows,
      '.product-grid': rows,
      '.wizard-fields': ':scope > [data-step]:not([hidden]) > :not(.create-section-head)',
      '.studio-panels': ':scope > .brief-layout > *, :scope > .design-board-v2 > *',
      '.analytics-panels': ':scope > *',
      '.catalog-content': ':scope > *',
      '.hero': '.hero-content h2, .hero-details, .hero-date-stamp',
    };
    const query =
      groups[selector] ??
      (kind === 'page'
        ? '.create-intro-copy, .create-photo-strip button, .events-results .celebration, .next-steps, .hero-content, .document-layout > *, .payment-metrics > *, .empty--chapter, .venue-auth-panel > :not(.venue-auth-logo), .owner-start, .studio-heading h1, .site-loading > *'
        : ':scope > *');
    const items = Array.from(after.querySelectorAll<HTMLElement>(query))
      .slice(0, 18)
      .map((node) => ({ node, rect: node.getBoundingClientRect(), prior: positions.get(node) }))
      .filter(({ rect }) => rect.width && rect.bottom > 0 && rect.top < innerHeight);
    items.forEach(({ node, rect, prior }, i) => {
      if (node.matches('dialog') || node.querySelector('.room-canvas')) return;
      const horizontal =
        selector === '.wizard-fields' || selector === '.analytics-panels' || selector === '.hero';
      const x = prior ? prior.left - rect.left : horizontal ? sign * 26 : 0;
      const y = prior ? prior.top - rect.top : horizontal ? 0 : sign * 18;
      if (!x && !y) return;
      const delay = prior ? 0 : Math.min(i, 3) * 22;
      const start = x + 'px ' + y + 'px';
      jobs.push(
        animate(
          node,
          [
            { translate: start },
            { translate: start, offset: Math.min(1, delay / Math.max(duration, 1)) },
            { translate: '0px 0px' },
          ],
          duration,
        ),
      );
    });
    // A route with only a heading still needs its CSS animation to finish.
    if (kind === 'page' || selector === '.wizard-fields') {
      const heading = after.querySelector(
        '.page-heading, [data-step]:not([hidden]) .create-section-head',
      );
      if (heading)
        jobs.push(...heading.getAnimations().map((run) => run.finished.catch(() => undefined)));
    }
    if (!jobs.length && kind === 'page') {
      const title = after.querySelector('h1, h2, [role="status"]');
      if (title)
        jobs.push(animate(title, [{ translate: '0 16px' }, { translate: '0 0' }], duration));
    }
    await Promise.all(jobs);
  } finally {
    finish();
  }
}
