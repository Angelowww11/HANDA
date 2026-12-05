import { useState } from 'react';
import type { EventRecord, Placement, ReviewStatus } from '../domain/types';
import { catalog, finishes, itemById } from '../domain/catalog';
import { compareSetups } from '../domain/reporting';
import { money } from '../domain/engine';
export function Closeout({
  event,
  onUpdate,
}: {
  event: EventRecord;
  onUpdate: (e: EventRecord, m: string) => void;
}) {
  const current = event.agreement!,
    existing = event.closeout;
  const [actual, setActual] = useState<Placement[]>(() =>
    structuredClone(existing?.actual ?? current.design.placements),
  );
  const [selected, setSelected] = useState(actual[0]?.id ?? ''),
    [newItem, setNewItem] = useState('chair');
  const [status, setStatus] = useState<ReviewStatus>(existing?.status ?? 'Pending'),
    [evidence, setEvidence] = useState(existing?.evidence ?? ''),
    [cause, setCause] = useState(existing?.cause ?? 'Setup as ordered');
  const [date, setDate] = useState(existing?.date ?? event.date),
    [costs, setCosts] = useState({
      materials: existing?.costs?.materials.toString() ?? '',
      labor: existing?.costs?.labor.toString() ?? '',
      transport: existing?.costs?.transport.toString() ?? '',
    });
  const [impact, setImpact] = useState(existing?.extraCost?.toString() ?? ''),
    [error, setError] = useState('');
  const subject = actual.find((p) => p.id === selected),
    diffs = compareSetups(current.design.placements, actual);
  const patch = (v: Partial<Placement>) =>
    setActual(actual.map((p) => (p.id === selected ? { ...p, ...v } : p)));
  function save(e: React.FormEvent) {
    e.preventDefault();
    if (!date || date < event.date) {
      setError('Choose the event date or a later completion date.');
      return;
    }
    if (
      status === 'Verified' &&
      (!evidence.trim() || (diffs.length && cause === 'Setup as ordered'))
    ) {
      setError('Record the evidence and select a cause for any difference.');
      return;
    }
    const entries = Object.values(costs),
      filled = entries.filter((v) => v.trim()).length;
    if (
      (filled && filled !== 3) ||
      entries.some((v) => !Number.isFinite(Number(v)) || Number(v) < 0) ||
      !Number.isFinite(Number(impact))
    ) {
      setError('Enter all three direct costs, or leave all three empty.');
      return;
    }
    onUpdate(
      {
        ...event,
        closeout: {
          date,
          status,
          actual: structuredClone(actual),
          cause,
          evidence: evidence.trim(),
          extraCost: impact.trim() && status === 'Verified' ? Number(impact) : undefined,
          costs:
            filled === 3 && status === 'Verified'
              ? { materials: +costs.materials, labor: +costs.labor, transport: +costs.transport }
              : undefined,
        },
      },
      'Delivery record saved for owner reports.',
    );
    setError('');
  }
  return (
    <details className="surface delivery-editor">
      <summary>
        Record the actual setup <span>Owner review</span>
      </summary>
      <form onSubmit={save}>
        <p>
          Start with the accepted order. Record what arrived, including differences. Saving a
          delivery record closes further changes to this order.
        </p>
        <div className="form-grid">
          <label>
            Completion date
            <input
              type="date"
              min={event.date}
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label>
            Evidence status
            <select value={status} onChange={(e) => setStatus(e.target.value as ReviewStatus)}>
              {['Pending', 'Verified', 'Disputed'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </div>
        <h3>Observed items</h3>
        <label>
          Choose an observed item
          <select value={subject?.id ?? ''} onChange={(e) => setSelected(e.target.value)}>
            <option value="">Select an item</option>
            {actual.map((p, i) => (
              <option value={p.id} key={p.id}>
                {i + 1}. {itemById(p.itemId).name}
              </option>
            ))}
          </select>
        </label>
        {subject && (
          <div className="report-filters">
            <label>
              Finish
              <select
                value={subject.finish ?? 'Ivory'}
                onChange={(e) => patch({ finish: e.target.value as Placement['finish'] })}
              >
                {Object.keys(finishes).map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            {(['x', 'y', 'rotation'] as const).map((k) => (
              <label key={k}>
                {k === 'rotation' ? 'Rotation (°)' : k.toUpperCase() + ' (m)'}
                <input
                  type="number"
                  step=".01"
                  value={subject[k]}
                  onChange={(e) => patch({ [k]: Number(e.target.value) })}
                />
              </label>
            ))}
            <button
              type="button"
              className="button secondary small"
              onClick={() => {
                setActual(actual.filter((p) => p.id !== selected));
                setSelected('');
              }}
            >
              Record missing item
            </button>
          </div>
        )}
        <div className="report-filters">
          <label>
            Extra or replacement item
            <select value={newItem} onChange={(e) => setNewItem(e.target.value)}>
              {catalog.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="button secondary small"
            onClick={() => {
              const item = { id: crypto.randomUUID(), itemId: newItem, x: 1, y: 1, rotation: 0 };
              setActual([...actual, item]);
              setSelected(item.id);
            }}
          >
            Record extra item
          </button>
        </div>
        <p>
          {actual.length} observed placements · {diffs.length} differences from the current order ·
          Agreed price {money(current.quote.total)}
        </p>
        <div className="form-grid">
          <label>
            Reviewed cause
            <select value={cause} onChange={(e) => setCause(e.target.value)}>
              {[
                'Setup as ordered',
                'Customer preference',
                'Material substitution',
                'Placement change',
                'Unclear inclusion',
                'Supplier availability',
                'Unauthorized change',
              ].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Verified extra cost or saving (PHP)
            <input type="number" value={impact} onChange={(e) => setImpact(e.target.value)} />
          </label>
          <label className="span-two">
            Evidence reference or observation
            <textarea
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="Record a fictional checklist reference and what the team observed."
            />
          </label>
        </div>
        <h3>Verified direct costs</h3>
        <p>
          Enter materials, labor and transport after checking all three amounts. A blank cost stays
          outside the margin report.
        </p>
        <div className="report-filters">
          {(['materials', 'labor', 'transport'] as const).map((k) => (
            <label key={k}>
              {k.charAt(0).toUpperCase() + k.slice(1)} (PHP)
              <input
                type="number"
                min="0"
                value={costs[k]}
                onChange={(e) => setCosts({ ...costs, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="button dark">Save delivery record</button>
      </form>
    </details>
  );
}
