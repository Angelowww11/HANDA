type Position = { x: number; y: number };
const positions = new Map<string, Position>();
let current = '';
let index = 0;
let back = false;
let restoration: Position | undefined;
let restoredAt = 0;

export const navigationDirection = () => back ? 'back' as const : 'forward' as const;
export function restoredPosition() {
  return performance.now() - restoredAt < 2500 ? restoration : undefined;
}
export function restorePagePosition() {
  const position = restoredPosition();
  if (position) window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' });
}

/** Preserve each route's position without changing the application's hash routes. */
export function installRouteHistory() {
  const originalPush = history.pushState.bind(history);
  const originalRestoration = history.scrollRestoration;
  current = location.href;
  index = Number(history.state?.handaIndex ?? 0);
  history.scrollRestoration = 'manual';
  history.replaceState({ ...history.state, handaIndex: index }, '');
  const save = () => positions.set(current, { x: scrollX, y: scrollY });
  const push: History['pushState'] = (state, unused, url) => {
    save();
    originalPush({ ...state, handaIndex: ++index }, unused, url);
    current = location.href;
    restoration = undefined;
    back = false;
  };
  history.pushState = push;
  const pop = (event: PopStateEvent) => {
    save();
    if (typeof event.state?.handaIndex === 'number') {
      back = event.state.handaIndex < index;
      index = event.state.handaIndex;
      restoration = positions.get(location.href);
      restoredAt = performance.now();
    } else {
      history.replaceState({ ...event.state, handaIndex: ++index }, '');
      restoration = undefined;
      back = false;
    }
    current = location.href;
  };
  window.addEventListener('scroll', save, { passive: true });
  window.addEventListener('popstate', pop);
  return () => {
    window.removeEventListener('scroll', save);
    window.removeEventListener('popstate', pop);
    history.pushState = originalPush;
    history.scrollRestoration = originalRestoration;
  };
}
