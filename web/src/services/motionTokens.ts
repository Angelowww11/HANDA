/** One timing family for the public invitation and the planning workspace. */
export const motionEase = {
  out: 'cubic-bezier(.23,1,.32,1)',
  move: 'cubic-bezier(.77,0,.175,1)',
  drawer: 'cubic-bezier(.32,.72,0,1)',
} as const;

export const motionTiming = {
  // Major route changes are infrequent invitation moments. Panels stay responsive.
  page: { cover: 440, reveal: 720, coverLead: 42, revealTrail: 56 },
  panel: { cover: 160, reveal: 240, coverLead: 12, revealTrail: 18 },
} as const;
