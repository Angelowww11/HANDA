import { useState, lazy, Suspense } from 'react';
import { LayoutGrid, ClipboardList, Palette } from 'lucide-react';
import { EventForm } from './EventForm';
import { EventPhoto } from './EventPhoto';
import { DesignBoard } from './DesignBoard';
import { PageHeading, Badge } from './ui';
import type { EventRecord, Guidance, Placement } from '../domain/types';
const FloorPlanner = lazy(() => import('./FloorPlanner'));
type Props = {
  event: EventRecord;
  owner: boolean;
  guidance: Guidance[];
  onUpdate: (e: EventRecord, m: string) => void;
  onQuote: () => void;
  notify: (s: string) => void;
};
export function Studio({ event, owner, guidance, onUpdate, onQuote, notify }: Props) {
  const [tab, setTab] = useState<'brief' | 'floor' | 'board'>(
      event.briefConfirmed ? 'floor' : 'brief',
    ),
    [opened, setOpened] = useState(event.briefConfirmed);
  const [request, setRequest] = useState<{
    id: string;
    serial: number;
    finish?: Placement['finish'];
  }>();
  const locked = !!event.agreement?.customerSigned && !!event.agreement?.ownerSigned;
  return (
    <>
      <PageHeading
        title="Design studio"
        description={event.name + ' · ' + event.guests + ' guests · ' + event.motif}
        action={<Badge tone="neutral">Design V{event.designVersion}</Badge>}
      />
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
            aria-selected={tab === key}
            key={key}
            className={tab === key ? 'active' : ''}
            onClick={() => {
              setTab(key);
              if (key === 'floor') setOpened(true);
            }}
          >
            <Icon size={17} />
            {label}
          </button>
        ))}
      </div>
      {locked && (
        <p className="notice">This agreement is confirmed. Open Agreements to request a change.</p>
      )}
      {tab === 'brief' && (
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
                  setOpened(true);
                  setTab('floor');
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
            <FloorPlanner
              event={event}
              locked={locked}
              owner={owner}
              guidance={guidance}
              catalogRequest={request}
              onUpdate={onUpdate}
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
            setRequest({ id, finish, serial: Date.now() });
            setOpened(true);
            setTab('floor');
          }}
        />
      )}
    </>
  );
}
