/** Setting the table: one timing family for the website and planner. */
export const motionEase = {
  out: 'cubic-bezier(.22,1,.36,1)',
  move: 'cubic-bezier(.76,0,.24,1)',
  drawer: 'cubic-bezier(.22,1,.36,1)',
} as const;

export const motionDuration = {
  touch: 180,
  place: 500,
  reveal: 900,
  travel: 1000,
  reduced: 150,
  exitRatio: 0.6,
} as const;

export const motionTokens = {
  touch: { duration: motionDuration.touch / 1000, ease: 'power2.out' },
  place: { duration: motionDuration.place / 1000, ease: 'power3.out' },
  reveal: { duration: motionDuration.reveal / 1000, ease: 'expo.out' },
  travel: { duration: motionDuration.travel / 1000, ease: motionEase.move },
} as const;

export function installMotionTokens() {
  const style = document.documentElement.style;
  for (const key of ['touch', 'place', 'reveal', 'travel', 'reduced'] as const)
    style.setProperty(`--motion-${key}`, `${motionDuration[key]}ms`);
  style.setProperty('--motion-out', motionEase.out);
  style.setProperty('--motion-move', motionEase.move);
  style.setProperty('--motion-drawer', motionEase.drawer);
}
