import { useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, SlidersHorizontal } from 'lucide-react';
import { PageHeading, Badge, Modal } from './ui';
import { slideChange } from '../services/motion';
import {
  Metric,
  Panel,
  GridTable,
  Bars,
  SalesChart,
  RuleCard,
  GuidanceEditor,
  Scenario,
  CsvButton,
  names,
} from './ReportParts';
import { venueName, venueCategory } from '../domain/venue';
import { EventPhoto } from './EventPhoto';
import { money, dateLabel } from '../domain/engine';
import { apriori } from '../domain/associations';
import {
  all,
  initialFilters,
  matches,
  inPeriod,
  ledgerFor,
  inquireFor,
  operationalReport,
  operatingPeriods,
  groups,
  sum,
  ratio,
  pct,
  compareSetups,
  type Filters,
  type Ledger,
} from '../domain/reporting';
import { itemById, hasChairs, chairDescription } from '../domain/catalog';
import type { AppState, Guidance, View } from '../domain/types';
const tabs = [
  'Overview',
  'Inquiries',
  'Changes & delivery',
  'Item patterns',
  'Cost scenario',
] as const;
const segmentKeys = ['branch', 'venue', 'venueKind', 'type', 'package'] as const;
const filterNames = {
  branch: 'Responsible branch',
  venue: 'Actual venue',
  venueKind: 'Venue type',
  type: 'Event type',
  package: 'Package',
};
function distinct(list: string[]) {
  return [...new Set(list)].sort();
}
function periodName(s: string) {
  return s === all
    ? 'All dates'
    : new Date(s + '-01T12:00:00').toLocaleDateString('en', { month: 'short', year: 'numeric' });
}
function DeliveryDetail({ row }: { row: Ledger }) {
  const ids = distinct(
    [...row.baseline, ...row.order, ...row.delivery.actual].map((p) => p.itemId),
  );
  const details = compareSetups(row.order, row.delivery.actual);
  return (
    <>
      <p>
        {row.delivery.status} · {row.delivery.evidence}
      </p>
      <p>
        {row.delivery.status !== 'Verified'
          ? 'The owner must resolve the evidence.'
          : details.length
            ? 'The observed differences fall outside the latest accepted scope.'
            : 'The observed setup matches the accepted scope.'}
      </p>
      <GridTable
        headers={['Catalog item', 'Signed', 'Accepted', 'Observed']}
        rows={ids.map((id) => [
          itemById(id).name,
          ...[row.baseline, row.order, row.delivery.actual].map(
            (a) => a.filter((p) => p.itemId === id).length,
          ),
        ])}
      />
      <p>
        Signed price {money(row.baselineSales)} · Accepted changes {money(row.addenda)} · Net sales{' '}
        {money(row.sales)}.
      </p>
      <p>
        {compareSetups(row.baseline, row.delivery.actual).length} differences from the signed
        baseline. {details.length} differences from the current order.
      </p>
      {details.map((d, i) => (
        <p key={i}>
          {itemById(d.item).name} · {d.kind} · {d.detail}
        </p>
      ))}
      <details>
        <summary>Change requests and decisions</summary>
        <GridTable
          headers={['Stage', 'Requested by', 'Decision', 'Applied price', 'Reason']}
          rows={row.requests.map((a) => [
            a.stage,
            a.initiator,
            a.outcome,
            money(a.amount),
            a.reason,
          ])}
        />
      </details>
      <details>
        <summary>Inspect placements and finishes</summary>
        <GridTable
          headers={['Snapshot', 'Item', 'Finish', 'X / Y (m)', 'Angle']}
          rows={[
            ['Signed', row.baseline],
            ['Accepted', row.order],
            ['Observed', row.delivery.actual],
          ].flatMap((entry) => {
            const [name, list] = entry as [string, Ledger['order']];
            return list.map((p) => [
              name,
              itemById(p.itemId).name,
              (p.customColor ?? p.finish ?? 'Ivory') +
                (hasChairs(p.itemId) ? ' / ' + chairDescription(p) : ''),
              p.x.toFixed(2) + ' / ' + p.y.toFixed(2),
              p.rotation + '°',
            ]);
          })}
        />
      </details>
    </>
  );
}
export default function Analytics({
  state,
  onGuidance,
  onNavigate,
  onUpdate,
}: {
  state: AppState;
  onUpdate: (e: AppState['events'][number], m: string) => void;
  onGuidance: (g: Guidance) => void;
  onNavigate: (v: View, id?: string) => void;
}) {
  const [tab, setTab] = useState<(typeof tabs)[number]>('Overview'),
    [filters, setFilters] = useState<Filters>(initialFilters),
    [extras, setExtras] = useState(false);
  const [support, setSupport] = useState(0.2),
    [confidence, setConfidence] = useState(0.6),
    [ruleLimit, setRuleLimit] = useState(4);
  const [candidate, setCandidate] = useState<Guidance | null>(null),
    [detail, setDetail] = useState<Ledger | null>(null);
  const ledger = useMemo(() => ledgerFor(state.events), [state.events]),
    inquiries = useMemo(() => inquireFor(state.events), [state.events]);
  const rows = ledger.filter((r) => matches(r, filters) && inPeriod(r.date, filters.period)),
    leads = inquiries.filter((r) => matches(r, filters) && inPeriod(r.date, filters.period));
  const report = operationalReport(rows),
    months = distinct(rows.map((r) => r.date.slice(0, 7))).map((m) => ({
      month: periodName(m),
      sales: sum(rows.filter((r) => r.date.startsWith(m)).map((r) => r.sales)),
      count: rows.filter((r) => r.date.startsWith(m)).length,
    }));
  const dates = distinct(
    [...ledger, ...inquiries]
      .map((r) => r.date.slice(0, 7))
      .concat(
        ledger.flatMap((r) => r.receipts.map((p) => p.date.slice(0, 7))),
        state.events.flatMap((e) => e.payments.map((p) => p.date.slice(0, 7))),
      ),
  );
  const peak = Math.max(0, ...months.map((m) => m.sales));
  const peakMonths = months.filter((m) => m.sales === peak).map((m) => m.month);
  const receipts = [
    ...ledger.filter((r) => matches(r, filters)).flatMap((r) => r.receipts),
    ...state.events
      .filter(
        (e) =>
          !e.closeout &&
          matches(
            {
              branch: e.branch || 'Main branch',
              venue: venueName(e),
              venueKind: venueCategory(e.venue),
              package: e.packageName ?? 'Custom',
              type: e.type,
            },
            filters,
          ),
      )
      .flatMap((e) => e.payments),
  ].filter((p) => inPeriod(p.date, filters.period));
  const paid = receipts.filter((p) => p.verified),
    sumSales = (k: 'sales' | 'discount' | 'refund' | 'addenda' | 'baselineSales') =>
      sum(rows.map((r) => r[k]));
  const completed = rows.length,
    yes = leads.filter((l) => l.offer === 'Accepted').length,
    no = leads.filter((l) => l.offer === 'Declined').length,
    pending = leads.filter((l) => l.offer === 'Pending').length,
    signed = leads.filter((l) => l.signed).length;
  const associations = useMemo(
    () =>
      apriori(
        rows.map((r) => ({ id: r.id, items: r.order.map((p) => p.itemId), fixed: r.fixed })),
        support,
        confidence,
      ),
    [rows, support, confidence],
  );
  const alternatives = leads.flatMap((l) => l.alternatives),
    acceptedOptions = alternatives.filter((s) => s === 'Applied').length;
  const period =
    periodName(filters.period) +
    ' · ' +
    segmentKeys
      .filter((k) => filters[k] !== all)
      .map((k) => filters[k])
      .join(' / ');
  function review(
    items: string[],
    basis: string,
    sources: string[],
    population: number,
    title: string,
  ) {
    const id = JSON.stringify([basis, items, filters, sources.slice().sort()]);
    setCandidate(
      state.guidance?.find((g) => g.id === id) ?? {
        id,
        title,
        items,
        count: sources.length,
        population,
        period: period.replace(/ · $/, ''),
        publishedAt: '',
        sources,
        basis,
      },
    );
  }
  const nextEvent = state.events
    .filter((e) => !e.closeout)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const queue = state.events.flatMap((e) => {
    const items: { view: View; message: string }[] = [];
    if (e.designRequest && e.designRequest !== e.requestReviewed)
      items.push({ view: 'studio', message: 'Review design request' });
    if (e.quote && !e.quote.ownerApproved)
      items.push({ view: 'quotes', message: 'Review quotation' });
    if (e.amendments.some((a) => a.status === 'pending'))
      items.push({ view: 'agreements', message: 'Review scope change' });
    if (e.payments.some((p) => !p.verified))
      items.push({ view: 'payments', message: 'Verify receipt' });
    if (e.agreement?.ownerSigned && e.agreement.customerSigned && e.closeout?.status !== 'Verified')
      items.push({ view: 'agreements', message: 'Review delivery' });
    return items.map((i) => ({ ...i, event: e }));
  });
  const offered = rows.filter((r) => r.guideOffered),
    used = offered.filter((r) => r.guideUsed),
    followup = report.verified.filter((x) => x.r.guideUsed && x.r.targetItems.length),
    recurrences = followup.filter((x) =>
      x.diffs.some((d) => x.r.targetItems.includes(d.item)),
    ).length;
  const shownRules = associations.population < 5 ? [] : associations.rules;
  const reviewCause = report.causes[0],
    causeCases = reviewCause
      ? report.changed.filter((c) => c.r.delivery.cause === reviewCause.name)
      : [],
    repeatItem = causeCases.length
      ? groups(
          causeCases.flatMap((c) => c.diffs),
          (d) => d.item,
        )[0]?.name
      : undefined;
  const affected = repeatItem
    ? causeCases.filter((x) => x.diffs.some((d) => d.item === repeatItem))
    : [];
  const pendingReview = rows.filter((r) => r.delivery.status !== 'Verified').length;
  return (
    <>
      <PageHeading
        eyebrow="ALBERTO’S BANQUET HALL"
        title="Owner dashboard"
        description="Review booking decisions, event earnings and the setup your team delivered."
        action={<Badge tone="neutral">Demo · Sample records</Badge>}
      />
      <nav className="insight-tabs" aria-label="Owner reports">
        {tabs.map((t) => (
          <button
            key={t}
            aria-current={tab === t ? 'page' : undefined}
            onClick={() => {
              if (t !== tab)
                void slideChange(() => setTab(t), {
                  target: '.analytics-panels',
                  effect: 'swap',
                  direction: tabs.indexOf(t) < tabs.indexOf(tab) ? 'back' : 'forward',
                });
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      <div className="analytics-panels">
        {tab === 'Overview' && (
          <section className="owner-start" aria-label="Owner tasks">
            <div>
              <span className="eyebrow">WHAT NEEDS YOUR ATTENTION</span>
              <h2>
                {queue.length
                  ? `${queue.length} active review ${queue.length === 1 ? 'task' : 'tasks'}`
                  : 'Your event reviews are up to date'}
              </h2>
              <p>
                {queue.length
                  ? 'Choose an event to review the customer’s request.'
                  : 'Explore sample bookings and costs below.'}
              </p>
              <a href="#staff">Open Firebase requests · Staff sign-in</a>
            </div>
            <div className="owner-start-actions">
              {queue.length
                ? queue.map((task) => (
                    <button
                      key={task.event.id + task.message}
                      onClick={() => onNavigate(task.view, task.event.id)}
                    >
                      <EventPhoto type={task.event.type} />
                      <span>
                        <strong>{task.event.name}</strong>
                        <small>
                          {task.event.contactName || task.event.type} · {dateLabel(task.event.date)}
                        </small>
                        <small>{task.message}</small>
                      </span>
                      <ArrowRight size={16} />
                    </button>
                  ))
                : nextEvent && (
                    <button onClick={() => onNavigate('studio', nextEvent.id)}>
                      <EventPhoto type={nextEvent.type} />
                      <span>
                        <strong>{nextEvent.name}</strong>
                        <small>
                          {nextEvent.contactName || nextEvent.type} · {dateLabel(nextEvent.date)}
                        </small>
                        <small>Open layout</small>
                      </span>
                      <ArrowRight size={16} />
                    </button>
                  )}
              <button onClick={() => onNavigate('events')}>
                <span>
                  <strong>All events</strong>
                  <small>Open an event brief or layout</small>
                </span>
                <ArrowRight size={16} />
              </button>
            </div>
          </section>
        )}
        {tab !== 'Cost scenario' && (
          <div className="report-scope">
            <div className="report-filters">
              <label>
                Reporting period
                <select
                  value={filters.period}
                  onChange={(e) => setFilters({ ...filters, period: e.target.value })}
                >
                  <option>{all}</option>
                  {dates.map((m) => (
                    <option key={m} value={m}>
                      {periodName(m)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="button secondary small"
                aria-expanded={extras}
                onClick={() => setExtras(!extras)}
              >
                <SlidersHorizontal size={15} />
                More filters <ChevronDown size={13} />
              </button>
              <span>
                {completed} completed events · {leads.length} inquiries
              </span>
              {Object.values(filters).some((v) => v !== all) && (
                <button className="text-button" onClick={() => setFilters(initialFilters)}>
                  Clear filters
                </button>
              )}
            </div>
            {extras && (
              <div className="report-filters segment-filters">
                {segmentKeys.map((k) => (
                  <label key={k}>
                    {filterNames[k]}
                    <select
                      aria-label={filterNames[k]}
                      value={filters[k]}
                      onChange={(e) => setFilters({ ...filters, [k]: e.target.value })}
                    >
                      <option>{all}</option>
                      {distinct([...ledger, ...inquiries].map((r) => r[k])).map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                ))}
              </div>
            )}
          </div>
        )}
        {tab === 'Overview' && (
          <>
            <div className="metric-grid report-metrics">
              <Metric
                label="Completed-event sales"
                value={money(report.sales)}
                note={
                  completed
                    ? 'Average ' + money(report.sales / completed) + ' per completed event.'
                    : 'No completed events in this group.'
                }
              />
              <Metric
                label="Gross margin"
                value={pct(report.margin)}
                note={
                  report.margin === null
                    ? 'Verified costs and positive sales are needed.'
                    : 'Each ₱100 of covered sales leaves ' +
                      money(100 * report.margin) +
                      ' after direct costs.'
                }
              />
              <Metric
                label="Cost records complete"
                value={pct(ratio(report.known.length, completed))}
                note={report.known.length + ' of ' + completed + ' events have all direct costs.'}
              />
              <Metric
                label="Verified cash"
                value={money(sum(paid.map((p) => p.amount)))}
                note={
                  paid.length +
                  ' receipts by payment date. ' +
                  (receipts.length - paid.length) +
                  ' await verification.'
                }
              />
            </div>
            <div className="report-layout">
              <Panel
                title="Sales by completion month"
                description={
                  months.length
                    ? (peakMonths.length === 1
                        ? 'Highest sales in ' + peakMonths[0]
                        : peakMonths.join(', ') + ' share the highest sales') +
                      ' at ' +
                      money(peak) +
                      '. Each event contributes one final sale.'
                    : 'Complete an event to see monthly sales.'
                }
              >
                <SalesChart rows={months} />
              </Panel>
              <Panel title="From price to contribution">
                <GridTable
                  headers={['Item', 'Amount']}
                  rows={[
                    ['Original signed charges', money(sumSales('baselineSales'))],
                    ['Accepted addenda', money(sumSales('addenda'))],
                    [
                      'Discounts / refunds',
                      money(sumSales('discount')) + ' / ' + money(sumSales('refund')),
                    ],
                    ['Net sales', money(report.sales)],
                    ['Sales with complete costs', money(report.coveredSales)],
                    ['Verified direct costs', money(report.cost)],
                    ['Gross profit on covered sales', money(report.coveredSales - report.cost)],
                  ]}
                />
                <p>
                  Gross profit covers {report.known.length} completed events. Operating profit
                  requires a complete overhead ledger.
                </p>
              </Panel>
              <Panel
                title="Direct costs"
                description="These amounts show where the business spent money on events with complete cost records."
              >
                <Bars
                  rows={(['materials', 'labor', 'transport'] as const).map((k) => ({
                    name: {
                      materials: 'Materials and hire',
                      labor: 'Labor',
                      transport: 'Transport',
                    }[k],
                    value: sum(report.known.map((r) => r.breakdown![k])),
                  }))}
                  format={money}
                />
              </Panel>
              <Panel
                title="Sales by package and venue"
                description="Each row groups completed sales by the responsible team, actual venue and selected package."
              >
                <GridTable
                  headers={['Branch / venue / package', 'Events', 'Net sales', 'Margin']}
                  rows={distinct(rows.map((r) => [r.branch, r.venue, r.package].join(' / '))).map(
                    (k) => {
                      const group = rows.filter(
                          (r) => [r.branch, r.venue, r.package].join(' / ') === k,
                        ),
                        stats = operationalReport(group);
                      return [k, group.length, money(stats.sales), pct(stats.margin)];
                    },
                  )}
                />
              </Panel>
            </div>
            <Panel
              title="Operating contribution"
              description="Deduct verified direct costs and the sample monthly overhead. A missing amount keeps that month open."
            >
              {operatingPeriods(rows, filters).length ? (
                <GridTable
                  headers={['Period', 'Overhead', 'Operating contribution', 'Coverage']}
                  rows={operatingPeriods(rows, filters).map((m) => [
                    periodName(m.period),
                    m.overhead === null ? '—' : money(m.overhead),
                    m.value === null ? '—' : money(m.value),
                    m.reason,
                  ])}
                />
              ) : (
                <p>
                  Use all branches, venues, packages and event types to compare the complete monthly
                  accounts.
                </p>
              )}
            </Panel>
            <CsvButton
              name="handa-completed-events.csv"
              headers={[
                'Event ID',
                'Date',
                'Branch',
                'Venue',
                'Package',
                'Net sales PHP',
                'Verified direct cost PHP',
                'Source',
              ]}
              rows={rows.map((r) => [
                r.id,
                r.date,
                r.branch,
                r.venue,
                r.package,
                r.sales,
                r.cost ?? '',
                r.source,
              ])}
            />
          </>
        )}
        {tab === 'Inquiries' && (
          <>
            <div className="metric-grid report-metrics">
              <Metric
                label="Inquiry conversion"
                value={pct(ratio(signed, leads.length))}
                note={signed + ' of ' + leads.length + ' inquiries reached a signed agreement.'}
              />
              <Metric
                label="Quotation acceptance"
                value={pct(ratio(yes, yes + no))}
                note={yes + ' accepted and ' + no + ' declined. Pending offers stay open.'}
              />
              <Metric
                label="Scope understanding"
                value={pct(
                  ratio(
                    leads.filter((l) => l.reviewed && ['Accepted', 'Declined'].includes(l.offer))
                      .length,
                    yes + no,
                  ),
                )}
                note="Share of resolved offers with a recorded scope check."
              />
              <Metric
                label="Open offers"
                value={pending}
                note="These customers have an offer and have yet to decide."
              />
            </div>
            <div className="report-layout">
              <Panel
                title="Inquiry progression"
                description="The bars follow the same inquiry group from first contact to signing."
              >
                <Bars
                  rows={[
                    { name: 'Inquiries', value: leads.length },
                    { name: 'Confirmed brief', value: leads.filter((l) => l.brief).length },
                    {
                      name: 'Offer issued',
                      value: leads.filter((l) => l.offer !== 'No offer').length,
                    },
                    { name: 'Offer accepted', value: yes },
                    { name: 'Signed', value: signed },
                  ]}
                />
              </Panel>
              <Panel
                title="Why customers declined"
                description={
                  no
                    ? no +
                      ' offers ended in a decline. The bars count the reasons customers recorded.'
                    : 'No customers declined an offer in this group.'
                }
              >
                <Bars
                  rows={groups(
                    leads.filter((l) => l.offer === 'Declined'),
                    (l) => l.reason || 'No reason recorded',
                  )}
                />
              </Panel>
            </div>
            <Panel
              title="Inquiry records"
              description="The date filter uses the inquiry date. Each event has one current outcome."
            >
              <GridTable
                headers={['Inquiry', 'Team / venue', 'Package', 'Current outcome']}
                rows={leads.map((l) => [
                  <div className="report-event">
                    <EventPhoto type={l.type} />
                    <span>
                      {state.events.find((e) => e.id === l.id)?.name ||
                        ledger.find((e) => e.id === l.id)?.name ||
                        l.type}
                      <small>
                        {dateLabel(l.date)} · {l.id}
                      </small>
                    </span>
                  </div>,
                  l.branch + ' / ' + l.venue,
                  l.package,
                  l.signed ? 'Signed' : l.offer,
                ])}
              />
              <CsvButton
                name="handa-inquiry-cohort.csv"
                headers={['ID', 'Inquiry date', 'Branch', 'Venue', 'Package', 'Offer', 'Signed']}
                rows={leads.map((r) => [
                  r.id,
                  r.date,
                  r.branch,
                  r.venue,
                  r.package,
                  r.offer,
                  String(r.signed),
                ])}
              />
            </Panel>
          </>
        )}
        {tab === 'Changes & delivery' && (
          <>
            <div className="metric-grid report-metrics">
              <Metric
                label="Delivered as accepted"
                value={pct(report.match)}
                note={
                  report.verified.length -
                  report.changed.length +
                  ' of ' +
                  report.verified.length +
                  ' verified setups match all accepted details.'
                }
              />
              <Metric
                label="Verified deviations"
                value={report.changed.length}
                note="Events with a different quantity, finish, item or position."
              />
              <Metric
                label="Awaiting evidence"
                value={pendingReview}
                note="Pending and disputed setups stay visible for review."
              />
              <Metric
                label="Verified cost of differences"
                value={money(sum(report.changed.flatMap((x) => x.r.delivery.extraCost ?? [])))}
                note={
                  report.changed.filter((x) => x.r.delivery.extraCost !== null).length +
                  ' changed events have a verified impact. An observation adds no charge.'
                }
              />
            </div>
            <div className="report-layout">
              <Panel
                title="Recurring causes"
                description={
                  reviewCause
                    ? reviewCause.name +
                      ' appears most often among changed events. Each event counts once.'
                    : 'There are no verified changes in this group.'
                }
              >
                <Bars rows={report.causes} />
                <GridTable
                  headers={['Reviewed cause', 'Events', 'Cumulative share']}
                  rows={report.causes.map((c, i) => [
                    c.name,
                    c.value,
                    pct(
                      ratio(
                        sum(report.causes.slice(0, i + 1).map((x) => x.value)),
                        report.changed.length,
                      ),
                    ),
                  ])}
                />
                {repeatItem && affected.length >= 2 && (
                  <button
                    className="text-button"
                    onClick={() =>
                      review(
                        [repeatItem],
                        'Reviewed delivery differences',
                        affected.map((x) => x.r.id),
                        report.verified.length,
                        'Review the ' +
                          itemById(repeatItem).name.toLowerCase() +
                          ' finish and placement before setup.',
                      )
                    }
                  >
                    Review guidance from these cases <ArrowRight size={14} />
                  </button>
                )}
              </Panel>
              <Panel
                title="Differences by event and item"
                description="Each event counts once for each item and type of difference. One event can appear in several rows."
              >
                <GridTable
                  headers={['Event type / item / difference', 'Events']}
                  rows={groups(
                    report.changed.flatMap((x) =>
                      distinct(
                        x.diffs.map((d) => [x.r.type, itemById(d.item).name, d.kind].join(' / ')),
                      ),
                    ),
                    (k) => k,
                  ).map((g) => [g.name, g.value])}
                />
              </Panel>
            </div>
            <Panel
              title="Change requests by stage and decision"
              description="Only accepted requests change the price. The team checks the actual setup separately."
            >
              <GridTable
                headers={['Stage / decision', 'Requests', 'Accepted price effect']}
                rows={groups(
                  rows.flatMap((r) => r.requests),
                  (a) => a.stage + ' / ' + a.outcome,
                ).map((g) => [
                  g.name,
                  g.value,
                  money(
                    sum(
                      rows
                        .flatMap((r) => r.requests)
                        .filter((a) => a.stage + ' / ' + a.outcome === g.name)
                        .map((a) => a.amount),
                    ),
                  ),
                ])}
              />
            </Panel>
            <Panel
              title="Signed, accepted and delivered"
              description="Open an event to compare all three records. Accepted price changes belong to the original event."
            >
              <GridTable
                headers={['Event', 'Evidence', 'Accepted price change', 'Compare']}
                rows={rows.map((r) => [
                  <div className="report-event">
                    <EventPhoto type={r.type} />
                    <span>
                      {r.name}
                      <small>
                        {dateLabel(r.date)} · {r.branch} · {r.id}
                      </small>
                    </span>
                  </div>,
                  r.delivery.status,
                  money(r.addenda),
                  <button className="text-button" onClick={() => setDetail(r)}>
                    Inspect setup
                  </button>,
                ])}
              />
            </Panel>
          </>
        )}
        {tab === 'Item patterns' && (
          <>
            <div className="metric-grid report-metrics">
              <Metric
                label="Eligible baskets"
                value={associations.population}
                note={
                  associations.excluded +
                  ' fixed packages excluded. Included chairs and linens stay inside their sets.'
                }
              />
              <Metric
                label="Apriori rules"
                value={shownRules.length}
                note="Rules meet the selected support, confidence and event count."
              />
              <Metric
                label="Guidance adoption"
                value={pct(ratio(used.length, offered.length))}
                note={
                  used.length +
                  ' of ' +
                  offered.length +
                  ' completed events with a preview applied an option.'
                }
              />
              <Metric
                label="Later recurrence"
                value={pct(ratio(recurrences, followup.length))}
                note={
                  recurrences +
                  ' of ' +
                  followup.length +
                  ' verified adopters had a difference on a tracked item.'
                }
              />
            </div>
            <Panel
              title="Items clients chose together"
              description="Each basket uses one event’s latest accepted order. Adjust the thresholds to explore the evidence."
            >
              <div className="report-filters">
                <label>
                  Minimum support
                  <select value={support} onChange={(e) => setSupport(+e.target.value)}>
                    {[0.1, 0.2, 0.3, 0.5, 0.75].map((n) => (
                      <option key={n} value={n}>
                        {pct(n)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Minimum confidence
                  <select value={confidence} onChange={(e) => setConfidence(+e.target.value)}>
                    {[0.25, 0.5, 0.6, 0.75, 1].map((n) => (
                      <option key={n} value={n}>
                        {pct(n)}
                      </option>
                    ))}
                  </select>
                </label>
                <span>
                  At least {associations.threshold} events per pattern · 5 eligible events per group
                </span>
              </div>
              <div className="rule-grid">
                {shownRules.slice(0, ruleLimit).map((r) => (
                  <RuleCard
                    key={JSON.stringify([r.from, r.to])}
                    rule={r}
                    sources={r.sources.map((id) => {
                      const source = ledger.find((e) => e.id === id);
                      return source
                        ? [source.name, dateLabel(source.date), source.branch, id].join(' · ')
                        : id;
                    })}
                    onReview={() =>
                      review(
                        [...r.from, ...r.to],
                        'Accepted item association',
                        r.sources,
                        r.population,
                        'Consider ' +
                          names([...r.from, ...r.to]).toLowerCase() +
                          ' for this event.',
                      )
                    }
                  />
                ))}
              </div>
              {!shownRules.length && (
                <p>No patterns meet the sample size and thresholds for this group.</p>
              )}
              {shownRules.length > ruleLimit && (
                <button className="button secondary" onClick={() => setRuleLimit(ruleLimit + 6)}>
                  Show more rules
                </button>
              )}
              <details>
                <summary>How to read support, confidence and lift</summary>
                <p>
                  Support counts all eligible events with both selections. Confidence uses only
                  events with the first selection. Lift compares confidence with the second
                  selection’s usual frequency.
                </p>
                <p>
                  A lift of 1 means the second choice occurred at its usual rate. These counts
                  describe past selections. They do not establish a cause.
                </p>
              </details>
            </Panel>
            <Panel
              title="Owner guidance"
              description="Published options appear in the customer’s floor planner. The owner can revise or withdraw an option."
            >
              {state.guidance?.length ? (
                state.guidance.map((g) => (
                  <button className="queue-action" key={g.id} onClick={() => setCandidate(g)}>
                    <strong>{g.title}</strong>
                    {g.state ?? 'Published'} · V{g.version ?? 1}
                    <ArrowRight size={15} />
                  </button>
                ))
              ) : (
                <p>
                  Review a pattern or a recurring delivery difference to create the first option.
                </p>
              )}
              <details>
                <summary>Earlier guidance decisions</summary>
                <GridTable
                  headers={['Guidance', 'Version', 'Decision', 'Date']}
                  rows={(state.guidanceHistory ?? []).map((g) => [
                    g.title,
                    g.version ?? 1,
                    g.state ?? 'Published',
                    g.publishedAt.slice(0, 10),
                  ])}
                />
              </details>
            </Panel>
          </>
        )}
        {tab === 'Cost scenario' && (
          <Scenario events={state.events} initial={state.selectedId} onUpdate={onUpdate} />
        )}
        {tab === 'Inquiries' && (
          <Panel title="Briefs and design alternatives">
            <p>
              {leads.filter((l) => !l.brief).length} of {leads.length} inquiries still need a
              confirmed brief. Review missing requirements before issuing an offer.
            </p>
            <p>
              <strong>
                Priced alternative acceptance · {pct(ratio(acceptedOptions, alternatives.length))}.
              </strong>{' '}
              Customers applied {acceptedOptions} of {alternatives.length} priced options offered to
              this inquiry group. {alternatives.filter((s) => s === 'Offered').length} options await
              a decision.
            </p>
            <details>
              <summary>Priced options and guidance decisions in this browser</summary>
              <GridTable
                headers={['Event', 'Option version', 'Decision', 'Date']}
                rows={state.events
                  .filter((e) => leads.some((l) => l.id === e.id))
                  .flatMap((e) => [
                    ...(e.options ?? []).map((o) => [
                      e.name,
                      'Design V' + o.baseVersion,
                      o.status,
                      o.at.slice(0, 10),
                    ]),
                    ...(e.guidanceLog ?? []).map((l) => [
                      e.name,
                      'V' + l.version,
                      l.action,
                      l.at.slice(0, 10),
                    ]),
                  ])}
              />
            </details>
          </Panel>
        )}
        <p className="report-source">
          Source · Fictional consultation and event records, plus changes saved in this browser.
          Amounts use Philippine pesos.
        </p>
      </div>
      {candidate && (
        <Modal title="Review customer guidance" onClose={() => setCandidate(null)}>
          <GuidanceEditor
            key={candidate.id}
            candidate={candidate}
            onClose={() => setCandidate(null)}
            onSave={onGuidance}
          />
        </Modal>
      )}
      {detail && (
        <Modal title={detail.name} wide onClose={() => setDetail(null)}>
          <DeliveryDetail row={detail} />
        </Modal>
      )}
    </>
  );
}
