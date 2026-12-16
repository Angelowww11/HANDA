import { useEffect, useRef } from 'react';
import { paintFurniture } from './furniture-art';
import { roomZones } from '../domain/geometry';
import type { EventRecord } from '../domain/types';

export function drawMiniPlan(canvas: HTMLCanvasElement, event: EventRecord) {
  const g = canvas.getContext('2d');
  if (!g || !(event.width > 0 && event.height > 0)) return;
  const padding = 22,
    unit = Math.min(
      (canvas.width - padding * 2) / event.width,
      (canvas.height - padding * 2) / event.height,
    );
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#f4f1e8';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.translate((canvas.width - event.width * unit) / 2, (canvas.height - event.height * unit) / 2);
  g.scale(unit, unit);
  g.strokeStyle = '#737e61';
  g.lineWidth = 0.05;
  g.strokeRect(0, 0, event.width, event.height);
  for (const zone of roomZones(event.width, event.height, event.zones)) {
    g.fillStyle = '#dce2d9';
    g.fillRect(zone.x, zone.y, zone.width, zone.height);
  }
  for (const placement of event.placements) {
    g.save();
    g.translate(placement.x, placement.y);
    g.rotate((placement.rotation * Math.PI) / 180);
    paintFurniture(g, placement, false);
    g.restore();
    if (placement.tableNumber !== undefined) {
      g.save();
      g.translate(placement.x, placement.y);
      g.fillStyle = '#f4f1e8';
      g.fillRect(-0.32, -0.21, 0.64, 0.42);
      g.fillStyle = '#232520';
      g.font = '600 .3px Georgia';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(placement.tableNumber), 0, 0.02);
      g.restore();
    }
  }
}
export function MiniPlan({ event, className = '' }: { event: EventRecord; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawMiniPlan(ref.current, event);
  }, [event]);
  return (
    <canvas
      ref={ref}
      width={900}
      height={600}
      className={`mini-plan ${className}`}
      role="img"
      aria-label={`Floor plan for ${event.name || 'your celebration'}, with numbered tables`}
    />
  );
}
