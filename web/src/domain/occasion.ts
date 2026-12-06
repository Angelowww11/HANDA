import type { EventRecord } from './types';
import type { CSSProperties } from 'react';

const defaults: Record<string, [string, string, string]> = {
  Wedding: ['#b69a68', '#d8c0b3', '#6f806d'],
  Debut: ['#98798a', '#d2b8c2', '#b29b71'],
  Birthday: ['#b98e79', '#d6b49b', '#7b8e75'],
  Corporate: ['#647c82', '#a9b7b1', '#b89d73'],
  'Family gathering': ['#6f8879', '#c5b998', '#ac8980'],
};

export function occasionColors(
  event: Pick<EventRecord, 'type' | 'palette'>,
): [string, string, string] {
  const fallback = defaults[event.type] ?? defaults.Wedding;
  return [
    event.palette?.[0] ?? fallback[0],
    event.palette?.[1] ?? fallback[1],
    event.palette?.[2] ?? fallback[2],
  ];
}

export function occasionStyle(event: Pick<EventRecord, 'type' | 'palette'>) {
  const [first, second, third] = occasionColors(event);
  return {
    '--occasion-one': first,
    '--occasion-two': second,
    '--occasion-three': third,
  } as CSSProperties;
}
