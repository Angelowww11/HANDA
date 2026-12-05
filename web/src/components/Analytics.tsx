import { useState } from 'react';
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Download, ArrowUpRight } from 'lucide-react';
import { Badge, PageHeading } from './ui';
import { completedEvents } from '../domain/seed';
import { summarizeEvents } from '../domain/analytics';
import { itemById } from '../domain/catalog';
import { money } from '../domain/engine';
function exportLedger(rows: typeof completedEvents) {
  const csv = [
    'Event,Date,Type,Final sales PHP,Actual cost PHP,Reviewed cause',
    ...rows.map((r) => [r.name, r.date, r.type, r.sales, r.cost ?? '', r.reason].join(',')),
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'handa-sample-event-ledger.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function Analytics() {
  const [period, setPeriod] = useState('all');
  const rows = completedEvents.filter((r) => period === 'all' || r.date.startsWith(period));
  const stats = summarizeEvents(rows);
  return (
    <>
      <PageHeading
        eyebrow="OWNER’S INSIGHTS"
        title="See the bigger picture."
        description="A considered look at completed events, sales, and the details clients choose."
        action={
          <button className="button secondary" onClick={() => exportLedger(rows)}>
            <Download size={16} />
            Export sample ledger
          </button>
        }
      />
      <div className="analytics-filter">
        <Badge tone="neutral">Fictional data · {rows.length} completed events</Badge>
        <label>
          Reporting period
          <select value={period} onChange={(e) => setPeriod(e.target.value)}>
            <option value="all">August – November 2026</option>
            <option value="2026-11">November 2026 · through the 17th</option>
            <option value="2026-10">October 2026</option>
            <option value="2026-09">September 2026</option>
            <option value="2026-08">August 2026</option>
          </select>
        </label>
      </div>
      <div className="metric-grid">
        <div>
          <span>Completed-event sales</span>
          <strong>{money(stats.sales)}</strong>
          <small>Final agreed sales · not cash collected</small>
        </div>
        <div>
          <span>Completed events</span>
          <strong>{stats.count.toString().padStart(2, '0')}</strong>
          <small>One final record per event</small>
        </div>
        <div>
          <span>Average event value</span>
          <strong>{money(stats.average)}</strong>
          <small>Sales ÷ completed events</small>
        </div>
        <div>
          <span>Gross margin</span>
          <strong>{stats.margin === null ? '—' : `${(stats.margin * 100).toFixed(1)}%`}</strong>
          <small>
            Actual costs recorded for {stats.known}/{stats.count} events
          </small>
        </div>
      </div>
      <div className="analytics-grid">
        <section className="surface chart-panel">
          <div className="section-heading">
            <div>
              <span className="eyebrow">COMPLETED CELEBRATIONS</span>
              <h2>Sales over time</h2>
            </div>
            <span className="chart-unit">Philippine pesos</span>
          </div>
          <div
            className="chart-container"
            role="img"
            aria-label={`Monthly completed-event sales: ${stats.months.map((m) => `${m.month} ${money(m.sales)}`).join(', ')}`}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.months} margin={{ top: 15, right: 8, bottom: 0, left: 2 }}>
                <CartesianGrid strokeDasharray="3 6" vertical={false} stroke="#e5e1d9" />
                <XAxis
                  dataKey="month"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#777368', fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  tickFormatter={(v) => `${Number(v) / 1000}k`}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#777368', fontSize: 11 }}
                  width={44}
                />
                <Tooltip
                  cursor={{ fill: '#f0ece3' }}
                  formatter={(v) => money(Number(v))}
                  contentStyle={{
                    border: '1px solid #dfdbd1',
                    borderRadius: 0,
                    boxShadow: 'none',
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="sales" name="Completed-event sales" fill="#aa884b" maxBarSize={65} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <details className="data-details">
            <summary>View chart data</summary>
            <table className="simple-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Events</th>
                  <th>Sales</th>
                </tr>
              </thead>
              <tbody>
                {stats.months.map((m) => (
                  <tr key={m.month}>
                    <td>{m.month}</td>
                    <td>{m.events}</td>
                    <td>{money(m.sales)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </section>
        <section className="surface reason-panel">
          <span className="eyebrow">UNDERSTAND THE CHANGES</span>
          <h2>Why plans changed</h2>
          <p>Reviewed causes in the sample ledger.</p>
          {stats.reasons.map((r) => (
            <div className="reason-row" key={r.reason}>
              <div>
                <span>{r.reason}</span>
                <strong>{r.count}</strong>
              </div>
              <div className="bar-track">
                <span
                  style={{
                    width: `${(r.count / Math.max(...stats.reasons.map((r) => r.count))) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}
          <small>
            One illustrative change per completed event. Customer preferences are separate from
            corrections and unclear inclusions.
          </small>
        </section>
      </div>
      <div className="analytics-grid lower">
        <section className="surface pair-panel">
          <span className="eyebrow">CATALOG INSIGHTS</span>
          <h2>Often selected together</h2>
          <p>Item pairs found in final event selections.</p>
          {stats.pairs.slice(0, 4).map((pair) => (
            <div className="pair-row" key={pair.items.join('-')}>
              <div>
                <strong>{pair.items.map((i) => itemById(i).name).join(' + ')}</strong>
                <small>
                  {pair.count} of {stats.count} event baskets
                </small>
              </div>
              <Badge tone="neutral">{Math.round(pair.support * 100)}% support</Badge>
            </div>
          ))}
          <p className="form-note">
            Descriptive sample counts, not validated recommendations. Production recommendations
            need enough completed events, support and confidence checks, and owner approval.
          </p>
        </section>
        <section className="method-panel">
          <ArrowUpRight size={25} strokeWidth={1.3} />
          <h2>Numbers with context.</h2>
          <p>
            Sales use completed events only. Active planning events and payment entries are kept out
            of this sample report.
          </p>
          <dl>
            <dt>Gross margin</dt>
            <dd>
              (Sales − actual costs) ÷ sales, using only {stats.known} events with recorded costs.{' '}
              {stats.count - stats.known} excluded.
            </dd>
            <dt>Pair support</dt>
            <dd>
              Completed event baskets containing both items ÷ all completed event baskets. Each item
              counts once per event.
            </dd>
            <dt>Data window</dt>
            <dd>
              Fixed fictional ledger, August 3 – November 13, 2026. No real business performance is
              represented.
            </dd>
          </dl>
        </section>
      </div>
    </>
  );
}
