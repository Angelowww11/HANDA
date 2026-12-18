import { useState } from 'react';
import { eventLines, money, seatCount, totalLines } from '../domain/engine';
import { seatingChoices } from '../domain/seatingChoices';
import type { EventRecord, Placement } from '../domain/types';
import { Modal } from './ui';
import { MiniPlan } from './MiniPlan';

type Props = {
  event: EventRecord;
  placements: Placement[];
  onApply: (next: Placement[]) => void;
  onClose: () => void;
};

export function SeatingPreview({ event, placements, onApply, onClose }: Props) {
  const [choices] = useState(() => seatingChoices(event, placements));
  const [index, setIndex] = useState(0);
  const choice = choices[index];
  const estimate = choice && totalLines(eventLines(event, choice.plan));
  const missing = event.guests - seatCount(placements);
  return (
    <Modal title="Seating options" wide onClose={onClose}>
      {choice ? (
        <div className="seating-comparison">
          <MiniPlan event={{ ...event, placements: choice.plan }} />
          <div>
            <p>
              Seat {missing} more {missing === 1 ? 'guest' : 'guests'} without moving your
              furniture.
            </p>
            <div className="seat-choices" role="group" aria-label="Table arrangement">
              {choices.map((option, i) => (
                <button
                  type="button"
                  key={option.label}
                  aria-pressed={index === i}
                  onClick={() => setIndex(i)}
                >
                  <strong>{option.label}</strong>
                  <small>{option.detail}</small>
                </button>
              ))}
            </div>
            <div className="seat-estimate" aria-live="polite">
              <span>{event.guests} seats · Sample estimate</span>
              <strong>{money(estimate)}</strong>
              {event.budget > 0 && (
                <span>
                  {money(Math.abs(event.budget - estimate))}{' '}
                  {estimate > event.budget ? 'over budget' : 'left in your budget'}
                </span>
              )}
            </div>
            <button
              className="button primary full"
              type="button"
              onClick={() => onApply(choice.plan)}
            >
              Add {missing} {missing === 1 ? 'seat' : 'seats'}
            </button>
          </div>
        </div>
      ) : (
        <p>
          No complete arrangement fits the available space and sample stock. Try moving furniture or
          adjusting chair counts. Your plan has not changed.
        </p>
      )}
    </Modal>
  );
}
