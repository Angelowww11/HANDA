const photoSlots: Record<string, string> = {
  Debut: 'debut',
  Birthday: 'birthday',
  Corporate: 'corporate',
  'Family gathering': 'family',
};

/** Local, illustrative photographs. These do not depict the business's actual venues. */
export function EventPhoto({
  type,
  className = '',
  priority = false,
}: {
  type: string;
  className?: string;
  priority?: boolean;
}) {
  const slot = photoSlots[type];
  return (
    <div
      className={`event-photo ${slot ? `event-photo--${slot}` : 'event-photo--wedding'} ${className}`}
    >
      <img
        src={slot ? './images/occasion-photos.png' : './images/wedding-hero.png'}
        alt={`Illustrative ${type.toLowerCase()} setting`}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
      />
    </div>
  );
}
