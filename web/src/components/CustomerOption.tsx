import { useState } from 'react';
import type { EventRecord } from '../domain/types';
import { itemById } from '../domain/catalog';
import { money } from '../domain/engine';
import { decideOption } from '../domain/options';
import { RoomCanvas } from './RoomCanvas';
export function CustomerOption({
  event,
  dirty,
  onUpdate,
}: {
  event: EventRecord;
  dirty: boolean;
  onUpdate: (e: EventRecord, m: string) => void;
}) {
  const [error, setError] = useState('');
  const option = event.options?.find((o) => o.status === 'Offered');
  if (!option) return null;
  const stale = option.baseVersion !== event.designVersion;
  function decide(apply: boolean) {
    try {
      onUpdate(
        decideOption(event, option!.id, apply),
        apply
          ? 'Customer applied the priced design option.'
          : 'Customer dismissed the design option.',
      );
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  return (
    <details className="surface delivery-editor customer-option">
      <summary>
        Review the owner’s design option <span>{money(option.price)}</span>
      </summary>
      <p>
        {option.quantity} × {itemById(option.itemId).name} added to design V{option.baseVersion}.
        The proposed price includes a {money(option.discount)} discount.
      </p>
      <RoomCanvas
        event={event}
        placements={option.placements}
        selected={null}
        onSelect={() => {}}
        onChange={() => {}}
        zoom={1}
        grid={1}
        snap={false}
        showGrid={true}
        advanced={false}
        unit="m"
        tool="move"
        locked={true}
        fitKey={0}
      />
      <p>
        {stale
          ? 'The saved plan changed. Ask the owner for a fresh option.'
          : dirty
            ? 'Save the current floor plan before reviewing a price change.'
            : 'Applying this option saves a new design. Later design edits require a new price review.'}
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="plan-actions">
        <button type="button" className="button primary" disabled={dirty || stale} onClick={() => decide(true)}>
          Apply priced option
        </button>
        <button type="button" className="button secondary" onClick={() => decide(false)}>
          Dismiss priced option
        </button>
      </div>
    </details>
  );
}
