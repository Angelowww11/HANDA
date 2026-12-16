import { useLayoutEffect, useRef } from 'react';
import { Shape } from 'react-konva';
import type Konva from 'konva';
import gsap from 'gsap';
import { blendChairs, diningChairPoses, paintFurniture } from './furniture-art';
import type { Placement } from '../domain/types';
import { placementSeats } from '../domain/catalog';

/** Only chair poses animate. The table, hit region, and physical footprint stay fixed. */
export function AnimatedFurniture({
  placement,
  width,
  height,
  scale,
}: {
  placement: Placement;
  width: number;
  height: number;
  scale: number;
}) {
  const shape = useRef<Konva.Shape>(null);
  const poses = useRef(diningChairPoses(placement));
  const seats = placementSeats(placement);
  useLayoutEffect(() => {
    const from = poses.current;
    const to = diningChairPoses(placement);
    const progress = { value: 0 };
    const tween = gsap.to(progress, {
      value: 1,
      duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.3,
      ease: 'power3.out',
      onUpdate: () => {
        poses.current = blendChairs(from, to, progress.value);
        shape.current?.getLayer()?.batchDraw();
      },
      onComplete: () => {
        poses.current = to;
        shape.current?.getLayer()?.batchDraw();
      },
    });
    return () => {
      tween.kill();
    };
  }, [placement.id, seats, placement.itemId]);
  return (
    <Shape
      ref={shape}
      listening={false}
      width={width}
      height={height}
      x={-width / 2}
      y={-height / 2}
      perfectDrawEnabled={false}
      sceneFunc={(ctx) => {
        const g = ctx._context;
        g.save();
        g.translate(width / 2, height / 2);
        g.scale(scale, scale);
        paintFurniture(g, placement, false, poses.current);
        g.restore();
      }}
    />
  );
}
