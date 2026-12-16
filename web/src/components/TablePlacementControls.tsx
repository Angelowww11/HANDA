import { useEffect, useId, useRef, useState } from 'react';
import { itemById, placementSeats } from '../domain/catalog';
import { stockShortages } from '../domain/inventory';
import type { Placement } from '../domain/types';

/** The compact table editor shares the same fields in the popover and selection sheet. */
export function TablePlacementControls({
  placement,
  placements,
  onChange,
  onSwap,
}: {
  placement: Placement;
  placements: Placement[];
  onChange: (patch: Partial<Placement>) => void;
  onSwap?: (number: number) => void;
}) {
  const id = useId();
  const seats = placementSeats(placement);
  const previousSeats = useRef(seats);
  const direction = seats >= previousSeats.current ? 1 : -1;
  useEffect(() => {
    previousSeats.current = seats;
  }, [seats]);
  const maximum = itemById(placement.itemId).seats;
  const [number, setNumber] = useState(String(placement.tableNumber ?? ''));
  const [count, setCount] = useState(String(seats));
  const [errors, setErrors] = useState<{ number?: string; count?: string }>({});
  const setError = (field: 'number' | 'count', message?: string) =>
    setErrors((previous) => ({ ...previous, [field]: message }));
  useEffect(() => {
    setNumber(String(placement.tableNumber ?? ''));
    setCount(String(seats));
    setErrors({});
  }, [placement.id, placement.tableNumber, seats]);
  const applyNumber = () => {
    const value = Number(number);
    if (!number.trim() || !Number.isInteger(value) || value < 1 || value > 9999) {
      setError('number', 'Choose a table number from 1 to 9999.');
      return;
    }
    const conflict = placements.find((p) => p.id !== placement.id && p.tableNumber === value);
    if (conflict) {
      setError(
        'number',
        `Table ${value} is already in use. ${conflict.locked ? 'Unlock that table before swapping.' : 'Choose another number or swap.'}`,
      );
      return;
    }
    setError('number');
    if (value !== placement.tableNumber) onChange({ tableNumber: value });
  };
  const applyCount = (candidate = count) => {
    const value = Number(candidate);
    if (!candidate.trim() || !Number.isInteger(value) || value < 0 || value > maximum) {
      setError('count', `Choose a whole-number chair count from 0 to ${maximum}.`);
      return;
    }
    const shortages =
      value > seats
        ? stockShortages(
            placements.map((p) => (p.id === placement.id ? { ...p, chairCount: value } : p)),
          )
        : [];
    if (shortages.length) {
      setError('count', 'Sample inventory needs review. ' + shortages.join(', '));
      return;
    }
    setError('count');
    if (value !== seats) onChange({ chairCount: value });
  };
  return (
    <div className="table-placement-controls">
      <div className="table-editor-fields">
        <label htmlFor={id + '-number'}>
          Table number
          <input
            id={id + '-number'}
            type="number"
            inputMode="numeric"
            min={1}
            max={9999}
            step={1}
            value={number}
            aria-invalid={errors.number ? true : undefined}
            aria-describedby={errors.number ? id + '-number-error' : undefined}
            onChange={(event) => setNumber(event.target.value)}
            onBlur={applyNumber}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
        </label>
        <label htmlFor={id + '-chairs'}>
          Number of chairs
          <input
            id={id + '-chairs'}
            type="number"
            inputMode="numeric"
            min={0}
            max={maximum}
            step={1}
            value={count}
            aria-invalid={errors.count ? true : undefined}
            aria-describedby={id + '-capacity' + (errors.count ? ' ' + id + '-count-error' : '')}
            onChange={(event) => setCount(event.target.value)}
            onBlur={() => applyCount()}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
        </label>
      </div>
      <div className="chair-stepper" aria-label="Adjust included chairs">
        <button
          type="button"
          aria-label="Remove one chair"
          disabled={seats === 0}
          onClick={() => applyCount(String(seats - 1))}
        >
          −
        </button>
        <span className="chair-count-window">
          <output
            key={seats}
            style={{ '--chair-direction': direction } as React.CSSProperties}
            className="chair-count-roll"
            aria-live="polite"
          >
            {seats}
          </output>
        </span>
        <button
          type="button"
          aria-label="Add one chair"
          disabled={seats === maximum}
          onClick={() => applyCount(String(seats + 1))}
        >
          +
        </button>
      </div>
      <p id={id + '-capacity'} className="table-capacity-note">
        0–{maximum} chairs · The table footprint stays reserved.
      </p>
      {errors.number && (
        <p id={id + '-number-error'} className="table-editor-error" role="alert">
          {errors.number}
          {onSwap &&
            placements.some((p) => p.id !== placement.id && p.tableNumber === Number(number)) && (
              <button
                className="text-button"
                type="button"
                disabled={placements.some((p) => p.tableNumber === Number(number) && p.locked)}
                onClick={() => onSwap(Number(number))}
              >
                Swap with table {number}
              </button>
            )}
        </p>
      )}
      {errors.count && (
        <p id={id + '-count-error'} className="table-editor-error" role="alert">
          {errors.count}
        </p>
      )}
      <p className="table-rate-note">
        The sample set price stays the same. The owner confirms the final price.
      </p>
    </div>
  );
}
