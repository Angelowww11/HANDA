import { useState, useRef, useLayoutEffect, lazy, Suspense } from 'react';
import { LayoutGrid, ClipboardList, Palette } from 'lucide-react';
import { EventForm } from './EventForm';
import { BriefReceipt } from './BriefReceipt';
import { EventPhoto } from './EventPhoto';
import { DesignBoard } from './DesignBoard';
import { PageHeading } from './ui';
import { slideChange } from '../services/motion';
import type { RoomArrivalHandle } from '../transitions/roomDeparture';
import type { EventRecord, Guidance, Placement } from '../domain/types';
let floorPlannerPromise: Promise<typeof import('./FloorPlanner')> | undefined;
let floorPlannerModule: typeof import('./FloorPlanner') | undefined;
const loadFloorPlanner = () =>
  (floorPlannerPromise ??= import('./FloorPlanner').then((module) => {
    floorPlannerModule = module;
    return module;
  }));
const FloorPlanner = lazy(loadFloorPlanner);
export const preloadFloorPlanner = () => loadFloorPlanner();
type Props = {
  event: EventRecord;
  owner: boolean;
  guidance: Guidance[];
  onUpdate: (e: EventRecord, m: string) => void;
  onQuote: () => void;
  notify: (s: string) => void;
};
export function Studio({ event, owner, guidance, onUpdate, onQuote, notify }: Props) {
  const [Planner] = useState(() => floorPlannerModule?.default ?? FloorPlanner);
  const [tab, setTab] = useState<'brief' | 'floor' | 'board'>(
      event.briefConfirmed ? 'floor' : 'brief',
    ),
    [opened, setOpened] = useState(event.briefConfirmed);
  const requestedTab = useRef(tab);
  const panels = useRef<HTMLDivElement>(null);
  const briefSection = useRef<number | null>(null);
  useLayoutEffect(() => {
    const step = briefSection.current;
    if (tab !== 'brief' || step === null) return;
    briefSection.current = null;
    // The saved brief is one form. Its final stage is the save action.
    const selector = step === 5 ? '.create-actions [type="submit"]' : `[data-step="${step}"] h2`;
    const heading = panels.current?.querySelector<HTMLElement>(selector);
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView({ block: 'center', behavior: 'instant' });
  }, [tab]);
  const arrivalController = useRef<RoomArrivalHandle | null>(null);
  const [request, setRequest] = useState<{
    id: string;
    serial: number;
    finish?: Placement['finish'];
  }>();
  const locked =
    !!event.submissionReference ||
    (!!event.agreement?.customerSigned && !!event.agreement?.ownerSigned);
  function changeTab(next: typeof tab, prepare?: () => void) {
    const previousRequest = requestedTab.current;
    if (next === previousRequest) {
      if (next === 'floor') arrivalController.current?.finish();
      prepare?.();
      return;
    }
    requestedTab.current = next;
    if (next === 'floor' && tab === 'floor') {
      arrivalController.current?.finish();
      prepare?.();
      return;
    }
    if (tab === 'floor' && next !== 'floor' && arrivalController.current) {
      void arrivalController.current.exit().then(() => {
        if (requestedTab.current !== next) return;
        prepare?.();
        setTab(next);
      });
      return;
    }
    void slideChange(
      () => {
        prepare?.();
        setTab(next);
        if (next === 'floor') setOpened(true);
      },
      {
        target: '.studio-panels',
        effect: next === 'floor' ? 'unfold' : next === 'board' ? 'gallery' : 'folio',
        ready: next === 'floor' ? preloadFloorPlanner() : undefined,
        direction:
          ['brief', 'floor', 'board'].indexOf(next) <
          ['brief', 'floor', 'board'].indexOf(previousRequest)
            ? 'back'
            : 'forward',
      },
    );
  }
  return (
    <>
      <div className="studio-heading">
        <PageHeading title="Design studio" />
        <div className="tabs" role="tablist" aria-label="Design studio views">
          {(
            [
              { key: 'brief', label: 'Event brief', Icon: ClipboardList },
              { key: 'floor', label: 'Floor plan', Icon: LayoutGrid },
              { key: 'board', label: 'Design board', Icon: Palette },
            ] as const
          ).map(({ key, label, Icon }) => (
            <button
              role="tab"
              type="button"
              tabIndex={tab === key ? 0 : -1}
              onKeyDown={(e) => {
                if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
                e.preventDefault();
                e.stopPropagation();
                const tabs = Array.from(e.currentTarget.parentElement!.querySelectorAll('button'));
                const index = tabs.indexOf(e.currentTarget);
                const target =
                  e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                      ? tabs.length - 1
                      : (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
                tabs[target].focus();
                tabs[target].click();
              }}
              aria-selected={tab === key}
              key={key}
              className={tab === key ? 'active' : ''}
              onClick={() => changeTab(key)}
            >
              <Icon size={17} />
              {label}
            </button>
          ))}
        </div>
      </div>
      {locked && (
        <p className="notice">
          {event.submissionReference
            ? `Submitted brief · ${event.submissionReference}. Contact the venue team to request a change.`
            : 'This agreement is confirmed. Open Agreements to request a change.'}
        </p>
      )}
      <div className="studio-panels" ref={panels}>
        {tab === 'brief' && event.submissionReference && <BriefReceipt event={event} />}
        {tab === 'brief' && !event.submissionReference && (
          <div className="brief-layout">
            <section className="surface form-surface">
              <h2>Event and room details</h2>
              <fieldset disabled={locked}>
                <EventForm
                  key={event.id}
                  event={event}
                  onSave={(e) => {
                    onUpdate(
                      { ...e, designVersion: event.designVersion + 1, agreement: undefined },
                      'Event brief confirmed.',
                    );
                    changeTab('floor');
                  }}
                />
              </fieldset>
            </section>
            <aside className="brief-aside">
              <EventPhoto type={event.type} />
              <h2>Measure your venue</h2>
              <p>
                Enter the inside width and depth of the room. Add columns and reserved aisles under
                Room restrictions. The owner reviews these measurements before confirming a setup.
              </p>
            </aside>
          </div>
        )}
        {opened && (
          <div hidden={tab !== 'floor'}>
            <Suspense fallback={<p>Opening the floor plan…</p>}>
              <Planner
                active={tab === 'floor'}
                arrivalController={arrivalController}
                event={event}
                locked={locked}
                owner={owner}
                guidance={guidance}
                catalogRequest={request}
                onUpdate={onUpdate}
                onEditBrief={(step) => {
                  changeTab('brief', () => {
                    briefSection.current = step;
                  });
                }}
                onQuote={onQuote}
                notify={notify}
              />
            </Suspense>
          </div>
        )}
        {tab === 'board' && (
          <DesignBoard
            owner={owner}
            event={event}
            locked={locked}
            guidance={guidance}
            onUpdate={onUpdate}
            onChoose={(id, finish) => {
              changeTab('floor', () => setRequest({ id, finish, serial: Date.now() }));
            }}
          />
        )}
      </div>
    </>
  );
}
