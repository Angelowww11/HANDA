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
      className={`event-photo event-photo--optimized ${slot ? `event-photo--${slot}` : 'event-photo--wedding'} ${className}`}
    >
      <img
        src={slot ? `./images/occasion-${slot}.webp` : './images/wedding-1440.webp'}
        srcSet={
          slot ? undefined : './images/wedding-768.webp 768w, ./images/wedding-1440.webp 1440w'
        }
        sizes={slot ? undefined : '(max-width: 767px) 100vw, 85vw'}
        alt={`Illustrative ${type.toLowerCase()} setting`}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
        decoding="async"
        width={slot ? 768 : 1440}
        height={slot ? 512 : 810}
      />
    </div>
  );
}
