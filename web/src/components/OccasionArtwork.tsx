type Props = { type: string; className?: string };

const palettes: Record<string, { ground: string; ink: string; accent: string; light: string }> = {
  Wedding: { ground: '#684551', ink: '#f5dfc4', accent: '#c98f79', light: '#fff3e1' },
  Debut: { ground: '#ad7081', ink: '#fff0d9', accent: '#e8b09e', light: '#fff8e8' },
  Birthday: { ground: '#b66f52', ink: '#fff1d8', accent: '#dfad7b', light: '#fff7e8' },
  Corporate: { ground: '#4e6573', ink: '#f4e4c9', accent: '#8cabaa', light: '#fff6e9' },
  'Family gathering': { ground: '#647d68', ink: '#fae8ce', accent: '#b0ba8d', light: '#fff7e7' },
};

export function OccasionArtwork({ type, className = '' }: Props) {
  const colors = palettes[type] ?? palettes.Birthday;
  const corporate = type === 'Corporate';
  return (
    <svg
      className={className}
      viewBox="0 0 420 250"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`${type} event illustration`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="420" height="250" fill={colors.ground} />
      <path d="M38 210V75a172 172 0 0 1 344 0v135" fill="none" stroke={colors.ink} strokeWidth="2" opacity=".72" />
      <path d="M66 210V91a144 144 0 0 1 288 0v119" fill="none" stroke={colors.ink} strokeWidth="1" opacity=".45" />
      <path d="M0 210H420" stroke={colors.ink} strokeWidth="2" opacity=".65" />
      {corporate ? (
        <g>
          <rect x="158" y="38" width="104" height="32" fill={colors.accent} stroke={colors.ink} strokeWidth="2" />
          {[105, 210, 315].map((x) => (
            <g key={x}>
              <rect x={x - 30} y="112" width="60" height="62" rx="4" fill={colors.light} stroke={colors.ink} strokeWidth="2" />
              {[-23, 0, 23].map((dy) => (
                <g key={dy}>
                  <circle cx={x - 42} cy={143 + dy} r="6" fill={colors.accent} />
                  <circle cx={x + 42} cy={143 + dy} r="6" fill={colors.accent} />
                </g>
              ))}
            </g>
          ))}
        </g>
      ) : (
        <g>
          <path d="M176 52 Q210 17 244 52" fill="none" stroke={colors.ink} strokeWidth="5" strokeLinecap="round" />
          <circle cx="176" cy="52" r="8" fill={colors.accent} />
          <circle cx="210" cy="32" r="8" fill={colors.accent} />
          <circle cx="244" cy="52" r="8" fill={colors.accent} />
          {[104, 210, 316].map((x) => (
            <g key={x}>
              <circle cx={x} cy="143" r="34" fill={colors.light} stroke={colors.ink} strokeWidth="2" />
              <circle cx={x} cy="143" r="23" fill="none" stroke={colors.accent} strokeWidth="2" />
              <circle cx={x} cy="143" r="7" fill={colors.accent} />
              {[0, 60, 120, 180, 240, 300].map((deg) => {
                const radians = (deg * Math.PI) / 180;
                return <circle key={deg} cx={x + Math.cos(radians) * 45} cy={143 + Math.sin(radians) * 45} r="7" fill={colors.accent} stroke={colors.ink} strokeWidth="1" />;
              })}
            </g>
          ))}
        </g>
      )}
      <path d="M15 227H405" stroke={colors.ink} strokeWidth="1" opacity=".4" />
      <circle cx="25" cy="29" r="3" fill={colors.ink} />
      <circle cx="395" cy="29" r="3" fill={colors.ink} />
    </svg>
  );
}
