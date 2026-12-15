import { useSyncExternalStore } from 'react';

const eventName = 'handa-motion-change';
let memoryChoice = false;
export function motionReduced() {
  let stored = memoryChoice;
  try {
    stored = localStorage.getItem('handa.reduce-motion') === 'true';
  } catch {
    /* Use memory. */
  }
  return stored || matchMedia('(prefers-reduced-motion: reduce)').matches;
}
export function setMotionReduced(reduced: boolean) {
  memoryChoice = reduced;
  try {
    localStorage.setItem('handa.reduce-motion', String(reduced));
  } catch {
    /* Use memory. */
  }
  window.dispatchEvent(new Event(eventName));
}
function subscribe(callback: () => void) {
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', callback);
  window.addEventListener(eventName, callback);
  window.addEventListener('storage', callback);
  return () => {
    media.removeEventListener('change', callback);
    window.removeEventListener(eventName, callback);
    window.removeEventListener('storage', callback);
  };
}
export function useMotionPreference() {
  return useSyncExternalStore(subscribe, motionReduced, () => true);
}
