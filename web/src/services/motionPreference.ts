import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';
export function motionReduced() {
  return matchMedia(query).matches;
}
function subscribe(callback: () => void) {
  const media = matchMedia(query);
  media.addEventListener('change', callback);
  return () => {
    media.removeEventListener('change', callback);
  };
}
export function useMotionPreference() {
  return useSyncExternalStore(subscribe, motionReduced, () => true);
}
