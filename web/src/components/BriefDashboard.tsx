import { useState } from 'react';
import { itemById } from '../domain/catalog';
import { dateLabel, money } from '../domain/engine';
import { summarizeBriefs, type Submission } from '../domain/briefMetrics';
import { EventPhoto } from './EventPhoto';

import './brief-dashboard.css';

const monthFormat = new Intl.DateTimeFormat('en-PH', { month: 'short', year: 'numeric' });
const monthName = (value: string) =>
  /^\d{4}-(?:0[1-9]|1[0-2])$/.test(value)
    ? monthFormat.format(new Date(value + '-01T12:00:00'))
    : value;
type Selection = { category: 'items' | 'topics' | 'types' | 'packages' | 'months'; key: string };
export function BriefDashboard({
  records,
  incomplete,
  filter,
  setFilter,
  busy,
  onOpen,
}: {
  records: Submission[];
  incomplete: boolean;
  filter: string;
  setFilter: (status: string) => void;
  busy: boolean;
  onOpen: (id: string) => void;
}) {
  const [branch, choose] = useState('');
  const [month, period] = useState('');
  const [search, find] = useState('');
  const [selection, select] = useState<Selection | null>(null);
  const [fit, show] = useState(false);
  const branches = [
    ...new Set(records.flatMap((r) => (r.metrics ? [r.metrics.branch] : []))),
  ].sort();
  const months = [...new Set(records.map((r) => r.date.slice(0, 7)))].sort();
  const group = records.filter(
    (r) => (!branch || r.metrics?.branch === branch) && r.date.startsWith(month),
  );
  const report = summarizeBriefs(group);
  const name = (category: Selection['category'], key: string) =>
    category === 'topics' || category === 'items'
      ? itemById(key).name
      : category === 'months'
        ? monthName(key)
        : key;
  const filtered = report.rows.filter((r) => {
    if (filter !== 'All' && r.status !== filter) return false;
    if (fit && (!r.metrics || r.metrics.seats >= r.guestCount)) return false;
    if (
      ![r.name, r.metrics?.customer, r.reference, r.metrics?.venue]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase())
    )
      return false;
    if (!selection) return true;
    const { category, key } = selection;
    if (category === 'types') return r.occasion === key;
    if (category === 'months') return r.date.startsWith(key);
    if (category === 'packages') return r.metrics?.package === key;
    return r.metrics?.[category].includes(key);
  });
  const details = (category: Selection['category'], title: string, help: string) => {
    const data = report[category];
    const max = Math.max(1, ...data.map(([, v]) => v));
    return (
      <div className="brief-plot">
        <h3>{title}</h3>
        <p>{help}</p>
        {!data.length && <p>No matching records.</p>}
        {data.map(([key, count]) => (
          <button
            type="button"
            key={key}
            aria-pressed={selection?.category === category && selection.key === key}
            onClick={() => {
              select(
                selection?.category === category && selection.key === key
                  ? null
                  : { category, key },
              );
              find('');
              show(false);
              setFilter('All');
            }}
          >
            <span>{name(category, key)}</span>
            <strong>{count}</strong>
            <i>
              <b style={{ width: (100 * count) / max + '%' }} />
            </i>
          </button>
        ))}
      </div>
    );
  };
  function reset() {
    find('');
    select(null);
    show(false);
    setFilter('All');
  }
  return (
    <section className="brief-dashboard" aria-label="Submission analytics">
      <div className="brief-scope">
        <div>
          <span className="report-source">Firebase · Submitted briefs</span>
          <h2>Event requests</h2>
        </div>
        <label>
          Event month
          <select
            value={month}
            onChange={(e) => {
              period(e.target.value);
              reset();
            }}
          >
            <option value="">All months</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {monthName(m)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Branch
          <select
            value={branch}
            onChange={(e) => {
              choose(e.target.value);
              reset();
            }}
          >
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </label>
      </div>
      {incomplete && (
        <p role="status">
          The totals cover loaded briefs only. Load more briefs below to extend the report.
        </p>
      )}
      <div className="brief-totals">
        <div>
          Submitted<strong>{report.rows.length}</strong> {report.guests.toLocaleString()} guests
        </div>
        <div>
          New requests<strong>{report.status.find(([s]) => s === 'New')?.[1] ?? 0}</strong> Awaiting
          first review
        </div>
        <div>
          Typical budget<strong>{report.median === null ? '—' : money(report.median)}</strong>Median
          across {report.covered} briefs
        </div>
        <div>
          Check seating<strong>{report.short + report.missing}</strong>
          {report.short} short · {report.missing} without a plan
        </div>
      </div>
      <p>
        Each event counts once. Budgets describe requests. A confirmed brief records a staff
        decision. Sales and payments require separate records.
      </p>
      <div className="brief-plots">
        {details('months', 'Requested dates', 'Events by month of the celebration.')}
        {details('types', 'Occasions', 'Select a bar to see the matching briefs.')}
        {details('packages', 'Package requests', 'Includes custom plans.')}
      </div>
      <details className="brief-preferences">
        <summary>Layout items and customer requests · {report.covered} briefs with details</summary>
        <div className="brief-plots">
          {details(
            'items',
            'On the plan',
            'Each item counts once per layout, including package items.',
          )}
          {details(
            'topics',
            'In customer notes',
            'English and Filipino keyword matches. Excludes default package text. Check the original wording for intent.',
          )}
          <div className="brief-plot">
            <h3>Reference photos</h3>
            <p>
              {report.references} of {report.covered} briefs include pictures. Open a brief to
              review its private references.
            </p>
            <p>
              Item associations require completed orders. Requests stay out of the Apriori report.
            </p>
          </div>
        </div>
      </details>
      <div className="brief-scope">
        <label>
          Find a request
          <input
            type="search"
            value={search}
            placeholder="Name, reference or venue"
            aria-label="Find a request"
            onChange={(e) => find(e.target.value)}
          />
        </label>
        <label>
          Filter by status
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            {['All', 'New', 'Contacted', 'Confirmed'].map((s) => (
              <option key={s} value={s}>
                {s} (
                {s === 'All'
                  ? report.rows.length
                  : (report.status.find(([v]) => v === s)?.[1] ?? 0)}
                )
              </option>
            ))}
          </select>
        </label>
        <button className="button secondary" aria-pressed={fit} onClick={() => show(!fit)}>
          Check seating
        </button>
        <button className="text-button" onClick={reset}>
          Clear list filters
        </button>
      </div>
      <p aria-live="polite">
        {filtered.length} matching briefs{' '}
        {selection && ' · ' + name(selection.category, selection.key)}
      </p>
      <div className="request-index" role="region" aria-label="Submitted briefs">
        {filtered.map((r) => (
          <button key={r.id} disabled={busy} onClick={() => onOpen(r.id)}>
            <EventPhoto type={r.occasion} />
            <span>
              <strong>{r.name}</strong>
              {r.metrics?.customer || 'Contact in brief'} · {r.status}
              <small>
                {dateLabel(r.date)} · {r.reference}
              </small>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
