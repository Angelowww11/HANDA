import { finishes } from './catalog';
import type { Placement } from './types';
export function suggestedFinish(prompt: string): Placement['finish'] {
  const words: string[] = prompt.toLowerCase().match(/[a-z]+/g) ?? [];
  const requested = (Object.keys(finishes) as (keyof typeof finishes)[]).filter((color) =>
    words.includes(color.toLowerCase()),
  );
  return requested.length === 1 ? requested[0] : undefined;
}
