import { useEffect, useRef, useState } from 'react';
import { Modal } from './ui';
import { MiniPlan } from './MiniPlan';
import { isDiningTable, placementSeats } from '../domain/catalog';
import { seatCount } from '../domain/engine';
import { useMotionPreference } from '../services/motionPreference';
import type { EventRecord } from '../domain/types';
import type { mountRoom } from './venueScene';
import './room-walkthrough.css';

export function RoomWalkthrough({ event, onClose }: { event: EventRecord; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const room = useRef<ReturnType<typeof mountRoom> | null>(null);
  const [status, setStatus] = useState<'loading' | 'available' | 'fallback'>('loading');
  const [view, select] = useState('overview');
  const reduced = useMotionPreference();
  const tables = event.placements.filter((p) => isDiningTable(p.itemId) && placementSeats(p) > 0);
  useEffect(() => {
    let disposed = false;
    setStatus('loading');
    select('overview');
    void import('./venueScene')
      .then(({ mountRoom }) => {
        if (disposed || !root.current) return;
        room.current = mountRoom(root.current, event, reduced);
        setStatus('available');
      })
      .catch(() => {
        if (!disposed) {
          root.current?.replaceChildren();
          setStatus('fallback');
        }
      });
    return () => {
      disposed = true;
      room.current?.destroy();
      room.current = null;
    };
  }, [event.placements, event.width, event.height, event.zones, reduced]);
  function move(next: string) {
    select(next);
    room.current?.viewpoint(next);
  }
  return (
    <Modal title="Preview your room" wide onClose={onClose}>
      <div className="view-controls">
        <strong>
          {seatCount(event.placements)} seats · {event.width} × {event.height} m
        </strong>
        {status === 'available' && (
          <select aria-label="Camera position" value={view} onChange={(e) => move(e.target.value)}>
            <option value="overview">Whole room</option>
            <option value="entrance">Entrance</option>
            {tables.map((p) => (
              <option key={p.id} value={p.id}>
                Table {p.tableNumber} · Guest view
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="room-walkthrough">
        <div className="scene-host" ref={root} />
        {status !== 'available' && <MiniPlan event={event} />}
      </div>
      {status === 'available' ? (
        <>
          <div className="view-controls">
            {['left', 'right', 'near', 'far'].map((action, i) => (
              <button
                type="button"
                key={action}
                className="button secondary"
                onClick={() => room.current?.adjust(action)}
              >
                {['Turn left', 'Turn right', 'Zoom in', 'Zoom out'][i]}
              </button>
            ))}
            <button type="button" className="button secondary" onClick={() => move('overview')}>
              Reset view
            </button>
            {!reduced && (
              <button
                type="button"
                className="button dark"
                onClick={() => {
                  select('entrance');
                  room.current?.viewpoint('tour');
                }}
              >
                Take a tour
              </button>
            )}
          </div>
          <p className="walk-instruction">
            Drag to look around. The furniture follows your plan. The room finishes, decorations and
            table settings are illustrative.
          </p>
        </>
      ) : (
        <p role="status">
          {status === 'loading'
            ? 'Preparing the 3D view…'
            : '3D is unavailable on this device. The measured plan shows your layout.'}
        </p>
      )}
      <button type="button" className="button primary" onClick={onClose}>
        Return to editing
      </button>
    </Modal>
  );
}
