import { useEffect, useRef } from 'react';
import { itemById } from '../domain/catalog';
import { paintFurniture } from './furniture-art';
import type { Placement } from '../domain/types';
import { tableLimit } from '../domain/tableLimits';
export function FurniturePreview({
  itemId,
  finish,
  chairColor,
  cushionColor,
}: {
  itemId: string;
  finish?: Placement['finish'];
  chairColor?: string;
  cushionColor?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const g = canvas.getContext('2d');
    if (!g) return;
    const item = itemById(itemId),
      scale = Math.min(245 / item.width, 132 / item.height);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, 300, 150);
    g.translate(150, 75);
    g.scale(scale, scale);
    paintFurniture(g, {
      id: 'preview',
      itemId,
      x: 0,
      y: 0,
      rotation: 0,
      finish,
      chairColor,
      cushionColor,
      chairCount: tableLimit(itemId)?.default,
    });
  }, [itemId, finish, chairColor, cushionColor]);
  return (
    <canvas ref={ref} width={300} height={150} className="furniture-preview" aria-hidden="true" />
  );
}
