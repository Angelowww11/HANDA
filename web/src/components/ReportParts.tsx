import { ReviewChecks } from './ReviewChecks';
import { useState, type ReactNode } from 'react';
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { ArrowRight, Download } from 'lucide-react';
import { offerDesign } from '../domain/options';
import { EventPhoto } from './EventPhoto';
import { FurniturePreview } from './FurniturePreview';
import { venueName } from '../domain/venue';
import { dateLabel, money, quoteLines, eventLines, totalLines } from '../domain/engine';
import { catalog, itemById, finishes, hasFabric } from '../domain/catalog';
import { addToPlan, costScenario, planChecks } from '../domain/planning';
import type { EventRecord, Guidance, Placement } from '../domain/types';
import { pct } from '../domain/reporting';
import type { Rule } from '../domain/associations';
export function Metric({ label, value, note }: { label: string; value: ReactNode; note: string }) {
  return (
    <article>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}
export function Panel({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="surface report-panel">
      <h2>{title}</h2>
      {description && <p>{description}</p>}
      {children}
    </section>
  );
}
export function GridTable({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return rows.length ? (
    <div className="report-table-scroll">
      <table className="simple-table">
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  ) : (
    <p className="quiet-empty">No records match these filters.</p>
  );
}
export function Bars({
  rows,
  format = String,
}: {
  rows: { name: string; value: number }[];
  format?: (v: number) => string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return rows.length ? (
    <div className="report-bars">
      {rows.map((r) => (
        <div key={r.name}>
          <span>{r.name}</span>
          <strong>{format(r.value)}</strong>
          <i>
            <b style={{ width: (r.value / max) * 100 + '%' }} />
          </i>
        </div>
      ))}
    </div>
  ) : (
    <p>No observations in this group.</p>
  );
}
export function SalesChart({ rows }: { rows: { month: string; sales: number; count: number }[] }) {
  if (!rows.length) return <p>No completed events in this period.</p>;
  return (
    <>
      <div
        className="trend-chart"
        role="img"
        aria-label={rows.map((r) => r.month + ' ' + money(r.sales)).join(', ')}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={rows} margin={{ top: 15, left: 3, right: 10, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e1ded3" strokeDasharray="3 6" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} fontSize={12} />
            <YAxis
              axisLine={false}
              tickLine={false}
              tickFormatter={(n) => Math.round(n / 1000) + 'k'}
              width={46}
              fontSize={11}
            />
            <Tooltip
              formatter={(n) => money(Number(n))}
              cursor={{ fill: '#eeeade' }}
              contentStyle={{ borderRadius: 0, boxShadow: 'none' }}
            />
            <Bar
              isAnimationActive={false}
              name="Completed sales"
              dataKey="sales"
              fill="#97773e"
              maxBarSize={70}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <details>
        <summary>Monthly figures</summary>
        <GridTable
          headers={['Month', 'Events', 'Net sales']}
          rows={rows.map((r) => [r.month, r.count, money(r.sales)])}
        />
      </details>
    </>
  );
}
export function CsvButton({
  rows,
  headers,
  name,
}: {
  rows: (string | number)[][];
  headers: string[];
  name: string;
}) {
  function download() {
    const escape = (v: string | number) => {
      let s = String(v);
      if (typeof v === 'string' && /^[=+@\-\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replaceAll('"', '""') + '"';
    };
    const blob = new Blob(
      ['\ufeff' + [headers, ...rows].map((r) => r.map(escape).join(',')).join('\r\n')],
      { type: 'text/csv;charset=utf-8' },
    );
    const url = URL.createObjectURL(blob),
      link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  return (
    <button className="button secondary small" onClick={download}>
      <Download size={14} />
      Export these records
    </button>
  );
}
export const names = (ids: string[]) => ids.map((i) => itemById(i).name).join(' + ');
export function RuleCard({
  rule,
  sources,
  onReview,
}: {
  rule: Rule;
  sources: string[];
  onReview: () => void;
}) {
  return (
    <article className="rule-card">
      <div>
        <small>WHEN CLIENTS CHOSE</small>
        <h3>{names(rule.from)}</h3>
        <ArrowRight size={15} />
        <strong>{names(rule.to)}</strong>
      </div>
      <p>
        {rule.count} of {rule.base} events with {names(rule.from).toLowerCase()} also included{' '}
        {names(rule.to).toLowerCase()}.
      </p>
      <dl>
        <div>
          <dt>Support</dt>
          <dd>{pct(rule.support)}</dd>
        </div>
        <div>
          <dt>Confidence</dt>
          <dd>{pct(rule.confidence)}</dd>
        </div>
        <div>
          <dt>Lift</dt>
          <dd>{rule.lift.toFixed(2)}×</dd>
        </div>
      </dl>
      <small>
        Across {rule.population} eligible events.{' '}
        {rule.lift > 1.005
          ? 'The second choice occurred more often in this group.'
          : rule.lift < 0.995
            ? 'The second choice occurred less often in this group.'
            : 'The second choice occurred at its usual rate.'}
      </small>
      <details className="rule-sources">
        <summary>View matching events ({sources.length})</summary>
        <ul>
          {sources.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </details>
      <button className="text-button" onClick={onReview}>
        Review this option <ArrowRight size={14} />
      </button>
    </article>
  );
}
export function GuidanceEditor({
  candidate,
  onSave,
  onClose,
}: {
  candidate: Guidance;
  onSave: (g: Guidance) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(candidate.title),
    [finish, setFinish] = useState<Placement['finish']>(candidate.finish);
  const save = (state: Guidance['state']) => {
    if (!title.trim()) return;
    onSave({
      ...candidate,
      state,
      finish,
      title: title.trim(),
      version: (candidate.version ?? 0) + 1,
      publishedAt: new Date().toISOString(),
    });
    onClose();
  };
  return (
    <div className="guide-editor">
      <p>
        {candidate.basis} · {candidate.count} of {candidate.population} eligible events ·{' '}
        {candidate.period}
      </p>
      <label>
        Customer guidance
        <textarea
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={180}
          rows={3}
        />
      </label>
      {candidate.items.some(hasFabric) && (
        <label>
          Optional fabric finish
          <select
            value={finish ?? ''}
            onChange={(e) => setFinish((e.target.value || undefined) as Placement['finish'])}
          >
            <option value="">Keep the customer’s finish</option>
            {Object.keys(finishes).map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
      )}
      <details>
        <summary>Evidence and catalog items</summary>
        <p>{names(candidate.items)}</p>
        <p>Event references: {(candidate.sources ?? []).join(', ')}</p>
      </details>
      <div className="plan-actions">
        <button
          className="button primary"
          disabled={!title.trim()}
          onClick={() => save('Published')}
        >
          Publish guidance
        </button>
        <button
          className="button secondary"
          disabled={!title.trim()}
          onClick={() => save(candidate.state === 'Published' ? 'Withdrawn' : 'Rejected')}
        >
          {candidate.state === 'Published' ? 'Withdraw' : 'Reject'}
        </button>
      </div>
    </div>
  );
}
export function Scenario({
  events,
  initial,
  onUpdate,
}: {
  events: EventRecord[];
  initial: string;
  onUpdate: (e: EventRecord, m: string) => void;
}) {
  const [feedback, setFeedback] = useState('');
  const [id, setId] = useState(initial),
    [item, setItem] = useState('round-set'),
    [qty, setQty] = useState(1),
    [discount, setDiscount] = useState(0),
    [labor, setLabor] = useState(2400),
    [transport, setTransport] = useState(900);
  const event = events.find((e) => e.id === id) ?? events[0],
    base = costScenario(event.placements, totalLines(eventLines(event))),
    valid =
      Number.isInteger(qty) &&
      qty >= 1 &&
      qty <= 50 &&
      [discount, labor, transport].every((n) => Number.isFinite(n) && n >= 0);
  let plan: Placement[] = [];
  let error = '';
  if (valid) {
    try {
      plan = addToPlan(event, event.placements, Array(qty).fill(item));
    } catch (err) {
      error = (err as Error).message;
    }
  } else error = 'Enter valid costs and a quantity from 1 to 50.';
  const result = costScenario(plan, totalLines(quoteLines(plan)) - discount, labor, transport);
  if (!error && result.price <= 0) error = 'Keep the offered price above zero.';
  const checks = error ? [] : planChecks(event, plan, result);
  return (
    <Panel
      title="Compare a proposed setup"
      description="Choose an event and test an addition. These estimates leave the saved layout and quotation unchanged."
    >
      <div className="scenario-identity">
        <EventPhoto key={event.id} type={event.type} />
        <div>
          <strong>{event.name}</strong>
          <p>
            {event.contactName || 'Contact pending'} ·{' '}
            {event.date ? dateLabel(event.date) : 'Date pending'} · {event.guests} guests
          </p>
          <p>
            {venueName(event)} · {event.branch || 'Unassigned'}
          </p>
        </div>
        <div className="scenario-addition">
          <FurniturePreview itemId={item} />
          <p>
            Add {qty || 0} × {itemById(item).name}
          </p>
        </div>
      </div>
      <div className="report-filters scenario-inputs" onChangeCapture={() => setFeedback('')}>
        <label>
          Planning event
          <select value={event.id} onChange={(e) => setId(e.target.value)}>
            {events.map((e) => (
              <option value={e.id} key={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Additional item
          <select value={item} onChange={(e) => setItem(e.target.value)}>
            {catalog.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        {[
          { label: 'Quantity', value: qty, set: setQty },
          { label: 'Discount (PHP)', value: discount, set: setDiscount },
          { label: 'Labor (PHP)', value: labor, set: setLabor },
          { label: 'Transport (PHP)', value: transport, set: setTransport },
        ].map((f) => (
          <label key={f.label}>
            {f.label}
            <input
              type="number"
              min={f.label === 'Quantity' ? 1 : 0}
              max={f.label === 'Quantity' ? 50 : undefined}
              value={f.value}
              onChange={(e) => f.set(Number(e.target.value))}
            />
          </label>
        ))}
      </div>
      {error ? (
        <p role="status" className="notice">
          {error}
        </p>
      ) : (
        <>
          <GridTable
            headers={['Estimate', 'Saved setup', 'Proposed setup']}
            rows={[
              ['Net price', money(base.price), money(result.price)],
              ['Item costs', money(base.items), money(result.items)],
              ['Direct cost with labor and transport', money(base.cost), money(result.cost)],
              ['Contribution', money(base.contribution), money(result.contribution)],
              ['Estimated margin', pct(base.margin), pct(result.margin)],
            ]}
          />
          <p>
            <b>
              {checks.every((c) => c.pass)
                ? 'Eligible for owner review.'
                : 'Review the failed checks before offering this setup.'}
            </b>{' '}
            The proposed setup changes estimated contribution by{' '}
            {money(result.contribution - base.contribution)}. Estimated margin after direct costs is{' '}
            {pct(result.margin)}.
          </p>
          <ReviewChecks event={{ ...event, placements: plan }} checks={checks} />
          <button
            className="button dark"
            disabled={
              !!event.closeout ||
              !!(event.agreement?.customerSigned && event.agreement.ownerSigned) ||
              !checks.every((c) => c.pass)
            }
            onClick={() => {
              try {
                onUpdate(
                  offerDesign(event, plan, item, qty, discount, labor, transport),
                  'Priced option ready in the customer floor plan.',
                );
                setFeedback('The customer can review this price and layout in Design studio.');
              } catch (e) {
                setFeedback((e as Error).message);
              }
            }}
          >
            Offer this setup to the customer
          </button>
          {feedback && <p role="status">{feedback}</p>}
        </>
      )}
    </Panel>
  );
}
