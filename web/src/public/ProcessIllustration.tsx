const drawings = [
  ['M12 28h56v38H12z', 'm12 28 28 24 28-24M12 66l20-23m36 23L48 43', 'M28 28V14h24v14M33 19h14'],
  [
    'M20 38c0-20 40-20 40 0s-40 20-40 0Z',
    'M40 18v40M20 38h40',
    'M30 62a7 7 0 1 0 14 0a7 7 0 1 0-14 0M14 60a5 5 0 1 0 10 0a5 5 0 1 0-10 0M54 60a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
  ],
  [
    'M12 14h56v52H12V14Z',
    'M18 20h44v8H18zM27 44a7 7 0 1 0 0 .1M53 44a7 7 0 1 0 0 .1',
    'M12 72h56M6 14v52M18 69v6m44-6v6',
  ],
  [
    'M10 18h28v36H10zM42 12h28v36H42z',
    'M24 42h34v28H24zM29 61l8-9 7 7 5-4 5 7',
    'M16 25h16M48 19h16M16 31h10',
  ],
  [
    'M20 12h40v56H20z',
    'M31 29a9 9 0 1 0 18 0a9 9 0 1 0-18 0M27 54c0-14 26-14 26 0',
    'M30 60h20M32 18h16',
  ],
  [
    'M40 10 48 17 59 17 62 28 70 36 62 45 59 57 48 57 40 65 31 57 20 57 18 45 10 36 18 28 20 17 31 17Z',
    'm27 36 9 9 17-20',
    'M28 59l-3 13 15-7 15 7-3-13',
  ],
];

export function ProcessIllustration({ index }: { index: number }) {
  return (
    <svg
      className="process-sketch"
      viewBox="0 0 80 80"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.15"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle className="process-sketch-wash" cx="40" cy="40" r="31" stroke="none" />
      {drawings[index].map((d, i) => (
        <path key={i} d={d} pathLength="1" />
      ))}
      <path className="process-sketch-leaf" d="M63 9q-11 1-8 12q11-1 8-12Z" stroke="none" />
    </svg>
  );
}
