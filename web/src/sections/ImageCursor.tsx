import { useRef, type RefObject } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';

export function ImageCursor({ host }: { host: RefObject<HTMLDivElement | null> }) {
  const cursor = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const root = host.current,
        node = cursor.current;
      if (
        !root ||
        !node ||
        !matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
          .matches
      )
        return;
      const x = gsap.quickTo(node, 'x', { duration: 0.18, ease: 'power2.out' });
      const y = gsap.quickTo(node, 'y', { duration: 0.18, ease: 'power2.out' });
      const move = (event: PointerEvent) => {
        if (matchMedia('(prefers-reduced-motion:reduce)').matches) {
          node.removeAttribute('data-visible');
          return;
        }
        const image = (event.target as Element).closest('.venue-journal-viewport,.venue-slide');
        node.toggleAttribute('data-visible', !!image);
        if (!image) return;
        node.textContent = image.matches('.venue-journal-viewport') ? 'Drag' : 'View';
        x(event.clientX - 28);
        y(event.clientY - 28);
      };
      const leave = () => node.removeAttribute('data-visible');
      root.addEventListener('pointermove', move, { passive: true });
      root.addEventListener('pointerleave', leave);
      return () => {
        root.removeEventListener('pointermove', move);
        root.removeEventListener('pointerleave', leave);
      };
    },
    { scope: cursor },
  );
  return <div ref={cursor} className="venue-image-cursor" aria-hidden="true" />;
}
