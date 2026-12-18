import { useState } from 'react';
import {
  composeLayout,
  preferences,
  proposedArrangement,
  type Arrangement,
} from '../domain/composeLayout';
import { money } from '../domain/engine';
import type { EventRecord, Placement } from '../domain/types';
import { itemById } from '../domain/catalog';
import { aiAvailable, askDesigner } from '../services/venueAssistant';
import { explainRequest } from '../services/assistant';
import { Modal } from './ui';
import { MiniPlan } from './MiniPlan';
import './layout-assistant.css';

export function LayoutAssistant({
  event,
  onApply,
  onClose,
}: {
  event: EventRecord;
  onApply: (p: Placement[]) => void;
  onClose: () => void;
}) {
  const [arrange, setArrange] = useState<Arrangement>(proposedArrangement(event));
  const [prompt, ask] = useState('');
  const [answer, reply] = useState('');
  const [busy, setBusy] = useState(false);
  const [option, show] = useState<ReturnType<typeof composeLayout>>();
  const locked = event.placements.some((p) => p.locked);
  async function generate(useAI = false) {
    setBusy(true);
    try {
      const suggestion = useAI ? await askDesigner(event, prompt) : null;
      if (suggestion) setArrange(suggestion.arrangement);
      reply(suggestion?.answer ?? (prompt ? explainRequest(prompt, event).text : ''));
      show(
        composeLayout(event, suggestion?.arrangement ?? arrange, prompt, false, suggestion?.items),
      );
    } catch {
      reply('The AI service is unavailable. Use the local layout generator.');
      show(undefined);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title="Design a layout" wide onClose={onClose}>
      <div className="design-assistant">
        <div>
          <span className="eyebrow">
            {event.name || event.type} · {event.packageName || 'Custom'}
          </span>
          <p>
            {event.guests} guests · {event.width} × {event.height} m · {money(event.budget)} budget
          </p>
          <label>
            Seating arrangement
            <select
              disabled={busy}
              value={arrange}
              onChange={(e) => {
                setArrange(e.target.value as Arrangement);
                show(undefined);
              }}
            >
              {preferences.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          <label>
            What would you like in the room?
            <textarea
              disabled={busy}
              placeholder="Sage drapes, a cake table and flowers"
              maxLength={500}
              value={prompt}
              onChange={(e) => {
                ask(e.target.value);
                show(undefined);
                reply('');
              }}
            />
          </label>
          <button
            type="button"
            className="button dark"
            disabled={busy}
            onClick={() => void generate()}
          >
            Generate layout
          </button>
          <p>
            Local catalog rules check seating, the entrance, marked areas, sample stock and prices.
            The owner must confirm the setup.
          </p>
          <details>
            <summary>AI design assistant {aiAvailable ? '' : '· Not connected'}</summary>
            <p>
              {aiAvailable
                ? 'Send your question and room preferences to the assistant. Leave out personal information.'
                : 'The AI chat and style suggestions need a connected service. The local generator works without AI.'}
            </p>
            <button
              type="button"
              className="button secondary"
              disabled={busy || !aiAvailable || !prompt.trim()}
              onClick={() => void generate(true)}
            >
              Ask AI for a layout
            </button>
          </details>
        </div>
        <div className="proposal-sheet" aria-live="polite">
          <h3>{busy ? 'Checking the room…' : option ? 'Proposed layout' : 'Current layout'}</h3>
          <MiniPlan event={option ? { ...event, placements: option.plan } : event} />
          {answer && <p>{answer}</p>}
          {option && (
            <>
              <strong>
                {option.seats} seats · {money(option.price)} estimate
              </strong>
              <p>
                {option.items
                  .map(itemById)
                  .map((i) => i.name)
                  .join(' · ')}
              </p>
              {option.reason.map((r, i) => (
                <p key={i}>{r}</p>
              ))}
              {locked ? (
                <p>Unlock the items before you replace this plan.</p>
              ) : (
                <p>Replace the current layout with this draft. Use Undo to restore it.</p>
              )}
              <button
                type="button"
                className="button primary"
                disabled={
                  busy ||
                  locked ||
                  option.seats < event.guests ||
                  option.price > event.budget ||
                  !option.plan.length
                }
                onClick={() => onApply(option.plan)}
              >
                Use this layout
              </button>
            </>
          )}
        </div>
      </div>
    </Modal>
  );
}
