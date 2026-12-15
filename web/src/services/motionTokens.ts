/** One timing family for the public invitation and the planning workspace. */
export const motionEase = {
  out: 'cubic-bezier(.23,1,.32,1)',
  move: 'cubic-bezier(.77,0,.175,1)',
  drawer: 'cubic-bezier(.32,.72,0,1)',
} as const;

export const motionTiming = {
  // Editing panels settle faster than full routes.
  page: { cover: 155, reveal: 320 },
  panel: { cover: 95, reveal: 180 },
} as const;
