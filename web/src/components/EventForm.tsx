import { useState } from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { briefSchema } from '../domain/engine';
import { createEvent } from '../domain/seed';
import type { EventRecord } from '../domain/types';
export function EventForm({
  event,
  onSave,
  isNew = false,
}: {
  event?: EventRecord;
  onSave: (event: EventRecord) => void;
  isNew?: boolean;
}) {
  const [draft, setDraft] = useState(() => (event ? structuredClone(event) : createEvent()));
  const [error, setError] = useState('');
  const set = (key: keyof EventRecord, value: unknown) => setDraft((d) => ({ ...d, [key]: value }));
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const result = briefSchema.safeParse(draft);
        if (!result.success) {
          setError(result.error.issues[0].message);
          return;
        }
        const invalidZone = draft.zones?.some(
          (z) =>
            !z.name.trim() ||
            z.x < 0 ||
            z.y < 0 ||
            z.width <= 0 ||
            z.height <= 0 ||
            z.x + z.width > draft.width ||
            z.y + z.height > draft.height,
        );
        if (invalidZone) {
          setError('Place every restricted area fully inside the room.');
          return;
        }
        onSave({ ...draft, name: result.data.name, briefConfirmed: true });
      }}
    >
      <div className="form-grid">
        <label className="span-2">
          Celebration name
          <input
            required
            minLength={2}
            maxLength={80}
            value={draft.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="e.g. Maya & Luis"
          />
        </label>
        <label>
          Occasion
          <select value={draft.type} onChange={(e) => set('type', e.target.value)}>
            {['Wedding', 'Debut', 'Birthday', 'Corporate', 'Family gathering', 'Other'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Event date
          <input
            type="date"
            required
            value={draft.date}
            onChange={(e) => set('date', e.target.value)}
          />
        </label>
        <label>
          Number of guests
          <input
            type="number"
            required
            min={1}
            max={500}
            value={draft.guests}
            onChange={(e) => set('guests', Number(e.target.value))}
          />
        </label>
        <label>
          Budget (PHP)
          <input
            type="number"
            required
            min={1000}
            step={100}
            value={draft.budget}
            onChange={(e) => set('budget', Number(e.target.value))}
          />
        </label>
        <label>
          Venue
          <select value={draft.venue} onChange={(e) => set('venue', e.target.value)}>
            <option>Alberto’s Main Hall</option>
            <option>Alberto’s Upper Hall</option>
            <option>External venue</option>
          </select>
        </label>
        {draft.venue === 'External venue' && (
          <label>
            External venue name
            <input
              required
              value={draft.externalVenue ?? ''}
              placeholder="Enter the venue name"
              onChange={(e) => set('externalVenue', e.target.value)}
            />
          </label>
        )}
        <label>
          Service package
          <select
            value={draft.packageName ?? 'Custom'}
            onChange={(e) => set('packageName', e.target.value)}
          >
            {['Custom', 'Celebration', 'Signature', 'Venue styling'].map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Responsible branch
          <select
            value={draft.branch ?? 'Main branch'}
            onChange={(e) => set('branch', e.target.value)}
          >
            <option>Main branch</option>
            <option>Second branch</option>
          </select>
        </label>
        <label>
          Exact colors / motif
          <input required value={draft.motif} onChange={(e) => set('motif', e.target.value)} />
        </label>
        <label>
          Venue width (meters)
          <input
            required
            type="number"
            min={6}
            max={50}
            step={0.1}
            value={draft.width}
            onChange={(e) => set('width', Number(e.target.value))}
          />
        </label>
        <label>
          Venue depth (meters)
          <input
            required
            type="number"
            min={6}
            max={50}
            step={0.1}
            value={draft.height}
            onChange={(e) => set('height', Number(e.target.value))}
          />
        </label>
        <label className="span-2">
          What are you imagining?
          <textarea
            rows={3}
            value={draft.notes}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="Your inspiration, must-haves, and venue restrictions…"
          />
        </label>
      </div>
      <details className="work-details zone-editor">
        <summary>Room restrictions · {draft.zones?.length ?? 0} marked areas</summary>
        <p>
          Measure from the left and top walls. Use metres. Furniture must stay outside these
          rectangles.
        </p>
        {(draft.zones ?? []).map((z, index) => {
          const change = (key: string, v: string | number) =>
            set(
              'zones',
              draft.zones!.map((a) => (a.id === z.id ? { ...a, [key]: v } : a)),
            );
          return (
            <fieldset key={z.id}>
              <legend>Restricted area {index + 1}</legend>
              <label>
                Area name
                <input required value={z.name} onChange={(e) => change('name', e.target.value)} />
              </label>
              <div className="exact-position">
                {(['x', 'y', 'width', 'height'] as const).map((k) => (
                  <label key={k}>
                    {{ x: 'From left', y: 'From top', width: 'Width', height: 'Depth' }[k]} (m)
                    <input
                      required
                      type="number"
                      min={k === 'x' || k === 'y' ? 0 : 0.1}
                      step=".1"
                      value={z[k]}
                      onChange={(e) => change(k, Number(e.target.value))}
                    />
                  </label>
                ))}
              </div>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  set(
                    'zones',
                    draft.zones!.filter((a) => a.id !== z.id),
                  )
                }
              >
                Remove area
              </button>
            </fieldset>
          );
        })}
        <button
          type="button"
          className="button small secondary"
          onClick={() =>
            set('zones', [
              ...(draft.zones ?? []),
              { id: crypto.randomUUID(), name: 'Column', x: 0, y: 0, width: 0.5, height: 0.5 },
            ])
          }
        >
          Add restricted area
        </button>
      </details>
      <p className="form-note">
        Venue dimensions and rates are illustrative. The owner must verify measurements,
        availability, and terms before real use.
      </p>
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      <button className="button primary" type="submit">
        {isNew ? 'Create celebration' : 'Confirm event brief'}
        {isNew ? <ArrowRight size={17} /> : <Check size={17} />}
      </button>
    </form>
  );
}
