import { flushSync } from 'react-dom';

type SlideOptions = {
  target?: string;
  direction?: 'forward' | 'back';
  kind?: 'page' | 'panel';
  effect?: 'gallery' | 'invitation' | 'unfold' | 'folio' | 'dissolve' | 'swap';
  ready?: Promise<unknown>;
  afterUpdate?: () => void;
};

let pendingUpdate = Promise.resolve();
let sequence = 0;
let stopActive: (() => void) | undefined;

/** Capture both views without remounting the planner or changing its measured size. */
export function slideChange(change: () => void, options: SlideOptions = {}) {
  const ticket = ++sequence;
  stopActive?.();
  const update = () => {
    flushSync(change);
    options.afterUpdate?.();
  };
  const task = pendingUpdate.then(async () => {
    await options.ready?.catch(() => undefined);
    const selector = options.target ?? '#main-content';
    const before = document.querySelector<HTMLElement>(selector);
    if (ticket !== sequence) return;
    let manualReduced = false;
    try {
      manualReduced = localStorage.getItem('handa.reduce-motion') === 'true';
    } catch {
      /* System preference remains available. */
    }
    if (!before || manualReduced || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update();
      return;
    }

    stopActive?.();
    const root = document.documentElement;
    const direction = options.direction ?? 'forward';
    const kind = options.kind ?? 'panel';
    const effect = options.effect ?? (kind === 'page' ? 'gallery' : 'folio');
    root.dataset.slideDirection = direction;
    root.dataset.slideKind = kind;
    root.dataset.slideEffect = effect;
    root.dataset.slideState = 'running';
    root.dataset.slideSequence = String(ticket);
    const clean = () => {
      if (root.dataset.slideSequence !== String(ticket)) return;
      delete root.dataset.slideDirection;
      delete root.dataset.slideKind;
      delete root.dataset.slideEffect;
      delete root.dataset.slideState;
      delete root.dataset.slideSequence;
      stopActive = undefined;
    };

    // Text-heavy panels change in sequence. Two live snapshots would overlap.
    if (document.startViewTransition && effect !== 'swap') {
      const previousName = before.style.viewTransitionName;
      before.style.viewTransitionName = 'handa-surface';
      before.dataset.slideOwner = String(ticket);
      let after: HTMLElement | null = null;
      let afterName = '';
      let applied = false;
      const restore = () => {
        if (before.dataset.slideOwner === String(ticket)) {
          before.style.viewTransitionName = previousName;
          delete before.dataset.slideOwner;
        }
        if (after && after !== before && after.dataset.slideOwner === String(ticket)) {
          after.style.viewTransitionName = afterName;
          delete after.dataset.slideOwner;
        }
      };
      const transition = document.startViewTransition(async () => {
        applied = true;
        update();
        // View transitions pause animation frames during the update. A task lets lazy
        // screens commit without waiting on a frame that cannot run until capture ends.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        after = document.querySelector<HTMLElement>(selector);
        if (after && after !== before) {
          afterName = after.style.viewTransitionName;
          after.style.viewTransitionName = 'handa-surface';
          after.dataset.slideOwner = String(ticket);
        }
      });
      stopActive = () => {
        transition.skipTransition();
        restore();
        clean();
      };
      // A hidden tab or interrupted transition can reject ready. The update still runs.
      void transition.ready.catch(() => undefined);
      void transition.finished.then(
        () => {
          restore();
          clean();
        },
        () => {
          restore();
          clean();
        },
      );
      await transition.updateCallbackDone.catch(() => {
        if (!applied) update();
      });
      return;
    }

    // Older browsers get the same spatial intent with a short exit and entrance.
    const sign = direction === 'forward' ? 1 : -1;
    const exit: Keyframe[] =
      effect === 'swap'
        ? [{ opacity: 1 }, { opacity: 0 }]
        : effect === 'invitation'
          ? [{ opacity: 1 }, { opacity: 0 }]
          : effect === 'unfold' || effect === 'dissolve'
            ? [{ opacity: 1 }, { opacity: 0 }]
            : effect === 'folio'
              ? [
                  { opacity: 1, transform: 'translateY(0)' },
                  { opacity: 0, transform: 'translateY(-28px)' },
                ]
              : [
                  { opacity: 1, transform: 'translateX(0)' },
                  { opacity: 0, transform: `translateX(${-sign * 48}px)` },
                ];
    const enter: Keyframe[] =
      effect === 'swap'
        ? [{ opacity: 0 }, { opacity: 1 }]
        : effect === 'invitation'
          ? [
              { opacity: 0, clipPath: 'inset(100% 0 0 0)' },
              { opacity: 1, clipPath: 'inset(0)' },
            ]
          : effect === 'unfold'
            ? [
                { opacity: 0, clipPath: 'inset(0 50% 0 50%)' },
                { opacity: 1, clipPath: 'inset(0)' },
              ]
            : effect === 'dissolve'
              ? [{ opacity: 0 }, { opacity: 1 }]
              : effect === 'folio'
                ? [
                    { opacity: 0, transform: 'translateY(54px)' },
                    { opacity: 1, transform: 'translateY(0)' },
                  ]
                : [
                    { opacity: 0, transform: `translateX(${sign * 72}px)` },
                    { opacity: 1, transform: 'translateX(0)' },
                  ];
    let cancelled = false;
    let animation = before.animate(exit, {
      duration: effect === 'swap' ? 125 : 170,
      easing: 'cubic-bezier(.4,0,1,1)',
      fill: 'forwards',
    });
    stopActive = () => {
      cancelled = true;
      animation.cancel();
      clean();
    };
    await animation.finished.catch(() => undefined);
    animation.cancel();
    if (cancelled || ticket !== sequence) {
      clean();
      return;
    }
    update();
    const after = document.querySelector<HTMLElement>(selector);
    if (cancelled || ticket !== sequence || !after) {
      clean();
      return;
    }
    animation = after.animate(enter, {
      duration: effect === 'swap' ? 230 : 360,
      easing: 'cubic-bezier(.16,1,.3,1)',
    });
    void animation.finished.then(clean, clean);
  });
  pendingUpdate = task.catch(() => undefined);
  return task;
}
