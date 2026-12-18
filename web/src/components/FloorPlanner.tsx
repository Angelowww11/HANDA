import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { RoomArrivalHandle } from '../transitions/roomDeparture';
import {
  Plus,
  Minus,
  Undo2,
  Redo2,
  RotateCw,
  Copy,
  Trash2,
  Maximize,
  Save,
  ArrowRight,
  SlidersHorizontal,
  Ruler,
  Check,
  Grid2X2,
  Armchair,
  Layers,
  Hand,
  MousePointer2,
} from 'lucide-react';
import { venueName } from '../domain/venue';
import {
  catalog,
  finishes,
  hasFabric,
  hasChairs,
  isDiningTable,
  itemById,
  materialList,
  withTableNumbers,
  placementSeats,
} from '../domain/catalog';
import { layoutIssues, money, quoteLines, seatCount, totalLines } from '../domain/engine';
import { normalizeAngle, snapValue } from '../domain/geometry';
import { sampleIdeas, type SampleIdea } from '../domain/inspiration';
import { addToPlan, planChecks } from '../domain/planning';
import { RoomCanvas, distanceText, inUnit, type DisplayUnit, type PlanTool } from './RoomCanvas';
import { SeatingPreview } from './SeatingPreview';
import { RoomWalkthrough } from './RoomWalkthrough';
import { FurniturePreview } from './FurniturePreview';
import { CatalogKiosk } from './CatalogKiosk';
import { CustomerOption } from './CustomerOption';
import { eventLines } from '../domain/engine';
import { Modal } from './ui';
import { ColorInput } from './ColorPaletteEditor';
import { ChairColorControls, type ChairStyle } from './ChairColorControls';
import { TablePlacementControls } from './TablePlacementControls';
import { renumberTables, swapTableNumbers } from '../domain/tableNumbers';
import { placementsSchema } from '../domain/storage-schema';
import { readPlanDraft, writePlanDraft } from '../services/planDraft';
import { useMedia } from '../services/useMedia';
import { starterLayout, type StarterLayout } from '../domain/starterLayouts';
import type { EventRecord, Guidance, Placement } from '../domain/types';

type Props = {
  event: EventRecord;
  locked: boolean;
  owner: boolean;
  guidance: Guidance[];
  catalogRequest?: { id: string; serial: number; finish?: Placement['finish'] };
  onUpdate: (e: EventRecord, message: string) => void;
  onQuote: () => void;
  notify: (s: string) => void;
  active?: boolean;
  arrivalController?: RefObject<RoomArrivalHandle | null>;
  onEditBrief?: (step: number) => void;
  onDraft?: (placements: Placement[]) => void;
};
function NumberEdit({
  label,
  value,
  onChange,
  step = 0.01,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
}) {
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const apply = () => {
    const v = Number(draft);
    if (draft.trim() && Number.isFinite(v) && v !== value) onChange(v);
    else setDraft(String(value));
  };
  return (
    <label>
      {label}
      <input
        type="number"
        value={draft}
        step={step}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={apply}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.currentTarget.blur();
          }
        }}
      />
    </label>
  );
}
export default function FloorPlanner({
  event,
  locked,
  owner,
  guidance,
  catalogRequest,
  onUpdate,
  onQuote,
  notify,
  active = true,
  arrivalController,
  onEditBrief,
  onDraft,
}: Props) {
  const [past, setPast] = useState<Placement[][]>([]),
    [placements, setPlacements] = useState(() => readPlanDraft(event)),
    [future, setFuture] = useState<Placement[][]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selected = selectedIds.at(-1) ?? null;
  const current = placements.find((p) => p.id === selected);
  const setSelected = (id: string | null) => setSelectedIds(id ? [id] : []);
  const select = (id: string | null, additive = false) => {
    if (!id || !additive) setSelected(id);
    else
      setSelectedIds((ids) =>
        ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id],
      );
  };
  const workspace = useRef<HTMLDivElement>(null);
  const canvasScale = useRef(1);
  const [online, setOnline] = useState(navigator.onLine);
  const [expanded, setExpanded] = useState(false);
  const expandButton = useRef<HTMLButtonElement>(null);
  const returnY = useRef(0);
  function toggleWorkspace() {
    if (!expanded) returnY.current = window.scrollY;
    setExpanded(!expanded);
    arrivalController?.current?.finish();
    setZoom(1);
    setFitKey((k) => k + 1);
    requestAnimationFrame(() => {
      window.scrollTo({ top: expanded ? returnY.current : 0, behavior: 'instant' });
      expandButton.current?.focus({ preventScroll: true });
    });
  }
  useEffect(() => {
    if (!active) setExpanded(false);
  }, [active]);
  const [comparing, setComparing] = useState(false);
  const [walking, setWalking] = useState(false);
  const closeWalk = useCallback(() => setWalking(false), []);
  const [evening, setEvening] = useState(() => {
    try {
      return sessionStorage.getItem(`handa.lighting.${event.id}`) === 'evening';
    } catch {
      return false;
    }
  });
  const [saveStatus, setSaveStatus] = useState('Saved');
  const mobile = useMedia('(max-width: 780px)');
  const [mobileSheet, setMobileSheet] = useState<'tools' | 'properties' | null>(null);
  useEffect(() => {
    if (!mobile) setMobileSheet(null);
  }, [mobile]);
  const [advanced, setAdvanced] = useState(false),
    [zoom, setZoom] = useState(1),
    [fitKey, setFitKey] = useState(0);
  const [grid, setGrid] = useState(0.5),
    [snap, setSnap] = useState(true),
    [showGrid, setShowGrid] = useState(true),
    [unit, setUnit] = useState<DisplayUnit>('m'),
    [tool, setTool] = useState<PlanTool>('move');
  const [kiosk, setKiosk] = useState<{ id?: string; finish?: Placement['finish'] } | null>(null),
    [preview, setPreview] = useState<{
      title: string;
      items: string[];
      finish?: Placement['finish'];
      guide?: Guidance;
      plan: Placement[];
      base: Placement[];
    } | null>(null);
  const closeKiosk = useCallback(() => setKiosk(null), []),
    closePreview = useCallback(() => setPreview(null), []);
  const priorVersion = useRef(event.designVersion);
  const selectionRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (event.designVersion !== priorVersion.current) {
      priorVersion.current = event.designVersion;
      setPlacements(withTableNumbers(event.placements));
      setPast([]);
      setFuture([]);
      setSelected(null);
    }
  }, [event.designVersion, event.placements]);
  useEffect(() => {
    if (catalogRequest && !locked)
      setKiosk({ id: catalogRequest.id, finish: catalogRequest.finish });
  }, [catalogRequest, locked]);
  const dirty = !locked && JSON.stringify(placements) !== JSON.stringify(event.placements);
  const paletteKey = JSON.stringify(event.palette ?? []);
  const priorPalette = useRef(paletteKey);
  useEffect(() => {
    if (priorPalette.current === paletteKey) return;
    priorPalette.current = paletteKey;
    if (!onDraft || locked || !event.palette?.length) return;
    setPlacements((current) =>
      current.map((placement) =>
        placement.locked
          ? placement
          : {
              ...placement,
              ...(hasFabric(placement.itemId) ? { customColor: event.palette![0] } : {}),
              ...(hasChairs(placement.itemId) && event.palette![1]
                ? { cushionColor: event.palette![1] }
                : {}),
            },
      ),
    );
  }, [paletteKey, onDraft, locked]);
  useEffect(() => {
    if (dirty && onDraft) onDraft(placements);
  }, [placements, dirty, onDraft]);
  useEffect(() => {
    if (!dirty || !saveStatus.startsWith('Device storage')) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, saveStatus]);
  const issues = layoutIssues(placements, event.width, event.height, event.zones),
    seats = seatCount(placements),
    lines = eventLines(event, placements),
    total = totalLines(lines);
  useEffect(() => {
    const connection = () => setOnline(navigator.onLine);
    window.addEventListener('online', connection);
    window.addEventListener('offline', connection);
    return () => {
      window.removeEventListener('online', connection);
      window.removeEventListener('offline', connection);
    };
  }, []);
  useEffect(() => {
    if (locked || !dirty) {
      setSaveStatus(online ? 'Saved' : 'Offline, kept on this device');
      return;
    }
    try {
      writePlanDraft(event, placements);
    } catch {
      setSaveStatus('Device storage is full. Save or export the layout.');
      return;
    }
    setSaveStatus(online ? 'Saving' : 'Offline, kept on this device');
    const timer = setTimeout(() => {
      // Invalid arrangements stay recoverable locally, but cannot become a quotation.
      if (!issues.length) {
        const next = {
          ...event,
          placements: structuredClone(placements),
          designVersion: event.designVersion + 1,
          agreement: undefined,
        };
        priorVersion.current = next.designVersion;
        onUpdate(next, '');
        try {
          writePlanDraft(next, placements);
        } catch {
          /* The workspace also keeps a saved copy. */
        }
      }
      setSaveStatus(online ? 'Saved' : 'Offline, kept on this device');
    }, 1000);
    return () => clearTimeout(timer);
  }, [placements, event, dirty, locked, online, onUpdate]);
  function commit(next: Placement[]) {
    if (locked) return;
    if (!placementsSchema.safeParse(next).success) {
      notify('Each table needs a unique number and a valid chair count.');
      return;
    }
    if (JSON.stringify(next) === JSON.stringify(placements)) return;
    setPast([...past.slice(-49), placements]);
    setPlacements(next);
    setFuture([]);
  }
  function change(id: string, patch: Partial<Placement>) {
    if (placements.find((p) => p.id === id)?.locked && patch.locked !== false) return;
    commit(placements.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }
  function changeMany(patches: { id: string; patch: Partial<Placement> }[]) {
    commit(
      placements.map((p) => {
        const edit = patches.find((value) => value.id === p.id);
        return edit && !p.locked ? { ...p, ...edit.patch } : p;
      }),
    );
  }
  function removeSelection() {
    commit(placements.filter((p) => !selectedIds.includes(p.id) || p.locked));
    setSelected(null);
  }
  function duplicateSelection() {
    try {
      let next = placements;
      for (const p of placements.filter((value) => selectedIds.includes(value.id))) {
        next = addToPlan(event, next, [p.itemId], p.finish, p.rotation, {
          ...(isDiningTable(p.itemId) ? { chairCount: placementSeats(p) } : {}),
          chairColor: p.chairColor,
          cushionColor: p.cushionColor,
          customColor: p.customColor,
        });
      }
      commit(next);
      setSelectedIds(next.slice(placements.length).map((p) => p.id));
    } catch (error) {
      notify((error as Error).message);
    }
  }
  function undo() {
    if (!locked && past.length) {
      setFuture([placements, ...future]);
      setPlacements(past[past.length - 1]);
      setPast(past.slice(0, -1));
    }
  }
  function redo() {
    if (!locked && future.length) {
      setPast([...past.slice(-49), placements]);
      setPlacements(future[0]);
      setFuture(future.slice(1));
    }
  }
  function add(
    id: string,
    n: number,
    finish: Placement['finish'],
    rotation = 0,
    customColor?: string,
    chairStyle?: ChairStyle,
    chairCount?: number,
  ) {
    if (locked) return 'This agreement is confirmed. Request an addition in Agreements.';
    try {
      const next = addToPlan(event, placements, Array(n).fill(id), finish, rotation, {
        ...(customColor ? { customColor } : {}),
        ...chairStyle,
        ...(chairCount !== undefined ? { chairCount } : {}),
      });
      commit(next);
      setSelected(next[next.length - 1].id);
      setKiosk(null);
      notify('Added ' + n + ' × ' + itemById(id).name + '.');
      return undefined;
    } catch (e) {
      return (e as Error).message;
    }
  }
  function arrange(id: string, direction: 'front' | 'back' | 'forward' | 'backward') {
    if (placements.find((p) => p.id === id)?.locked) return;
    const index = placements.findIndex((p) => p.id === id);
    if (index < 0) return;
    const next = [...placements];
    const [item] = next.splice(index, 1);
    const to =
      direction === 'front'
        ? next.length
        : direction === 'back'
          ? 0
          : Math.max(0, Math.min(next.length, index + (direction === 'forward' ? 1 : -1)));
    if (to === index) return;
    next.splice(to, 0, item);
    commit(next);
    notify('Layer order updated. Room overlap checks still apply.');
  }
  function save(review = false) {
    if (issues.length) {
      notify(issues[0]);
      return;
    }
    if (dirty && !locked) {
      priorVersion.current = event.designVersion + 1;
      onUpdate(
        {
          ...event,
          placements: structuredClone(placements),
          designVersion: event.designVersion + 1,
          agreement: undefined,
        },
        'Layout and material list saved.',
      );
    } else if (!review) notify('The layout is saved.');
    if (review) onQuote();
  }
  function recordGuide(guide: Guidance, action: 'Previewed' | 'Applied' | 'Dismissed') {
    const entry = {
      id: guide.id,
      version: guide.version ?? 1,
      action,
      at: new Date().toISOString(),
      items: guide.items,
    };
    onUpdate(
      { ...event, guidanceLog: [...(event.guidanceLog ?? []), entry] },
      'Guidance ' + action.toLowerCase() + '.',
    );
  }
  function inspectGuide(guide: Guidance) {
    const missing = guide.items.filter((id) => !placements.some((p) => p.itemId === id));
    try {
      const augmented = addToPlan(event, placements, missing);
      const plan = augmented.map((p) =>
        guide.finish && guide.items.includes(p.itemId) && hasFabric(p.itemId)
          ? { ...p, finish: guide.finish }
          : p,
      );
      recordGuide(guide, 'Previewed');
      setPreview({
        title: guide.title,
        items: guide.items,
        finish: guide.finish,
        guide,
        plan,
        base: placements,
      });
    } catch (e) {
      notify((e as Error).message);
    }
  }
  function inspectIdea(idea: SampleIdea) {
    const missing = idea.items.filter((id) => !placements.some((p) => p.itemId === id));
    try {
      const plan = addToPlan(event, placements, missing).map((p) =>
        idea.items.includes(p.itemId) && hasFabric(p.itemId) ? { ...p, finish: idea.finish } : p,
      );
      setPreview({
        title: idea.title,
        items: idea.items,
        finish: idea.finish,
        plan,
        base: placements,
      });
    } catch (e) {
      notify((e as Error).message);
    }
  }
  const sideChoices = ['round-set', 'long-set', 'chair', 'stage', 'buffet', 'drape'];
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (!active || document.querySelector('[role="dialog"], .canvas-context-menu')) return;
      if (e.key === 'Escape' && expanded && !walking) {
        toggleWorkspace();
        return;
      }
      if (locked) return;
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable="true"]'))
        return;
      const command = e.ctrlKey || e.metaKey;
      if (command && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (command && e.key.toLowerCase() === 'd' && selectedIds.length) {
        e.preventDefault();
        duplicateSelection();
        return;
      }
      if (
        command &&
        e.key.toLowerCase() === 'a' &&
        (e.target as HTMLElement).closest('.drawing-workspace')
      ) {
        e.preventDefault();
        setSelectedIds(placements.map((p) => p.id));
        return;
      }
      if (!selectedIds.length) return;
      if (['Delete', 'Backspace'].includes(e.key)) {
        e.preventDefault();
        removeSelection();
        return;
      }
      const direction: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      };
      if (direction[e.key]) {
        e.preventDefault();
        const [x, y] = direction[e.key],
          distance = (e.shiftKey ? 10 : 1) / canvasScale.current;
        changeMany(
          placements
            .filter((p) => selectedIds.includes(p.id))
            .map((p) => ({ id: p.id, patch: { x: p.x + x * distance, y: p.y + y * distance } })),
        );
      }
    };
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });
  const toolbar = (
    <div className="editor-tool-content">
      <div className="plan-toolbar">
        <span>
          <Grid2X2 size={15} />
          Floor plan
        </span>
        <div className="tool-modes">
          {(
            [
              { v: 'move', name: 'Move', Icon: MousePointer2 },
              { v: 'pan', name: 'Pan', Icon: Hand },
              { v: 'measure', name: 'Measure', Icon: Ruler },
            ] as const
          ).map(({ v, name, Icon }) => (
            <button
              type="button"
              key={v}
              aria-pressed={tool === v}
              onClick={() => {
                setTool(v);
                setMobileSheet(null);
              }}
            >
              <Icon size={14} />
              {name}
            </button>
          ))}
        </div>
        <div className="toolbar-group">
          <button
            type="button"
            className="icon-button"
            aria-label="Undo placement"
            title="Undo"
            onClick={undo}
            disabled={!past.length || locked}
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Redo placement"
            title="Redo"
            onClick={redo}
            disabled={!future.length || locked}
          >
            <Redo2 size={16} />
          </button>
          <i />
          <button
            type="button"
            className="icon-button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            disabled={zoom <= 0.5}
          >
            <Minus size={15} />
          </button>
          <small>{Math.round(zoom * 100)}%</small>
          <button
            type="button"
            className="icon-button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
            disabled={zoom >= 3}
          >
            <Plus size={15} />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label="Fit room to view"
            title="Fit room to view"
            onClick={() => {
              setZoom(1);
              setFitKey((k) => k + 1);
            }}
          >
            <Maximize size={15} />
          </button>
        </div>
      </div>
      {advanced && (
        <div className="precision-panel">
          <label>
            Grid spacing
            <select value={grid} onChange={(e) => setGrid(Number(e.target.value))}>
              {[0.1, 0.25, 0.5, 1].map((n) => (
                <option key={n} value={n}>
                  {distanceText(n, unit)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Display units
            <select value={unit} onChange={(e) => setUnit(e.target.value as DisplayUnit)}>
              <option value="m">Metres</option>
              <option value="ft">Feet</option>
            </select>
          </label>
          <label className="check-field">
            <input type="checkbox" checked={snap} onChange={(e) => setSnap(e.target.checked)} />
            Snap to grid
          </label>
          <label className="check-field">
            <input
              type="checkbox"
              checked={showGrid}
              onChange={(e) => setShowGrid(e.target.checked)}
            />
            Show grid
          </label>
        </div>
      )}
    </div>
  );
  const suggestSeats = !locked && !issues.length && seats < event.guests;
  const showSeatAction = mobile && suggestSeats && !onDraft && placements.length > 0;
  const properties = current ? (
    <div className="selection-sheet" ref={selectionRef}>
      <div className="section-heading">
        <div>
          <small>Selected item</small>
          <h3>
            {current.tableNumber !== undefined ? `Table ${current.tableNumber} · ` : ''}
            {itemById(current.itemId).name}
          </h3>
        </div>
        <button type="button" className="text-button" onClick={() => setSelected(null)}>
          Deselect
        </button>
      </div>
      <p>
        {selectedIds.length > 1 &&
          `${selectedIds.length} items selected. Shift-click adds or removes an item. `}
        {itemById(current.itemId).specs}
        {current.legacyFootprint ? ' · Saved legacy footprint' : ''}
      </p>
      <button
        type="button"
        className="button small secondary"
        disabled={locked}
        onClick={() => change(current.id, { locked: !current.locked })}
      >
        {current.locked ? 'Unlock item' : 'Lock item'}
      </button>
      <fieldset disabled={locked || current.locked}>
        {isDiningTable(current.itemId) && (
          <TablePlacementControls
            placement={current}
            placements={placements}
            onChange={(patch) => change(current.id, patch)}
            onSwap={(number) => commit(swapTableNumbers(placements, current.id, number))}
          />
        )}
        <details className="plan-nudge">
          <summary>Move by {distanceText(grid, unit)}</summary>
          <div>
            {(
              [
                ['Left', -1, 0],
                ['Up', 0, -1],
                ['Down', 0, 1],
                ['Right', 1, 0],
              ] as const
            ).map(([label, dx, dy]) => (
              <button
                type="button"
                key={label}
                aria-label={'Move selection ' + label.toLowerCase()}
                onClick={() =>
                  changeMany(
                    placements
                      .filter((p) => selectedIds.includes(p.id))
                      .map((p) => ({
                        id: p.id,
                        patch: {
                          x: snapValue(p.x + dx * grid, 0),
                          y: snapValue(p.y + dy * grid, 0),
                        },
                      })),
                  )
                }
              >
                {label}
              </button>
            ))}
          </div>
          <small aria-live="polite">
            X {distanceText(current.x, unit)} · Y {distanceText(current.y, unit)}
          </small>
        </details>
        <div className="selection-tools">
          <button
            type="button"
            className="button small secondary"
            onClick={() => change(current.id, { rotation: normalizeAngle(current.rotation + 90) })}
          >
            <RotateCw size={15} />
            Rotate 90°
          </button>
          <button type="button" className="button small secondary" onClick={duplicateSelection}>
            <Copy size={14} />
            Duplicate
          </button>
          <button type="button" className="button small secondary" onClick={removeSelection}>
            <Trash2 size={14} />
            Remove
          </button>
        </div>
        <div className="layer-controls" aria-label="Selected item layer order">
          <button
            type="button"
            className="button small secondary"
            disabled={placements.at(-1)?.id === current.id}
            onClick={() => arrange(current.id, 'front')}
          >
            Bring to front
          </button>
          <button
            type="button"
            className="button small secondary"
            disabled={placements[0]?.id === current.id}
            onClick={() => arrange(current.id, 'back')}
          >
            Send to back
          </button>
          <button
            type="button"
            className="button small secondary"
            disabled={placements.at(-1)?.id === current.id}
            onClick={() => arrange(current.id, 'forward')}
          >
            Move forward
          </button>
          <button
            type="button"
            className="button small secondary"
            disabled={placements[0]?.id === current.id}
            onClick={() => arrange(current.id, 'backward')}
          >
            Move backward
          </button>
        </div>
        {hasFabric(current.itemId) && (
          <div className="fabric-color-tools">
            <label className="finish-field">
              Fabric finish
              <select
                value={current.customColor ? 'Custom' : (current.finish ?? 'Ivory')}
                onChange={(e) =>
                  change(current.id, {
                    finish: e.target.value as Placement['finish'],
                    customColor: undefined,
                  })
                }
              >
                {current.customColor && (
                  <option value="Custom">Custom {current.customColor}</option>
                )}
                {Object.keys(finishes).map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
            </label>
            <div className="custom-fabric">
              <span>Custom fabric color</span>
              <ColorInput
                label="Custom fabric color"
                value={current.customColor ?? finishes[current.finish ?? 'Ivory']}
                onChange={(color) => change(current.id, { customColor: color })}
              />
            </div>
            {!!event.palette?.length && (
              <div className="theme-fabric">
                <span>Your event palette</span>
                <div>
                  {event.palette.map((color, i) => (
                    <button
                      type="button"
                      key={i}
                      aria-label={`Use theme color ${color}`}
                      aria-pressed={current.customColor === color}
                      style={{ backgroundColor: color }}
                      onClick={() => change(current.id, { customColor: color })}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        {hasChairs(current.itemId) && (
          <ChairColorControls
            value={current}
            palette={event.palette}
            onChange={(patch) => change(current.id, patch)}
          />
        )}
        {advanced && (
          <div className="exact-position">
            <NumberEdit
              label={'X position (' + unit + ')'}
              value={Number(inUnit(current.x, unit).toFixed(3))}
              onChange={(v) =>
                change(current.id, { x: snapValue(v * (unit === 'ft' ? 0.3048 : 1), 0) })
              }
            />
            <NumberEdit
              label={'Y position (' + unit + ')'}
              value={Number(inUnit(current.y, unit).toFixed(3))}
              onChange={(v) =>
                change(current.id, { y: snapValue(v * (unit === 'ft' ? 0.3048 : 1), 0) })
              }
            />
            <NumberEdit
              label="Rotation (degrees)"
              step={1}
              value={current.rotation}
              onChange={(v) => change(current.id, { rotation: normalizeAngle(v) })}
            />
            <label>
              Turn the item
              <input
                aria-label="Rotation slider"
                type="range"
                min={0}
                max={360}
                value={current.rotation}
                onChange={(e) =>
                  change(current.id, { rotation: normalizeAngle(Number(e.target.value)) })
                }
              />
            </label>
          </div>
        )}
      </fieldset>
    </div>
  ) : (
    <div className="selection-placeholder">
      <span className="eyebrow">PROPERTIES</span>
      <h3>
        {seats} of {event.guests} seats
      </h3>
      <progress aria-label="Seats for guests" max={Math.max(1, event.guests)} value={seats} />
      {suggestSeats && !mobile && (
        <>
          <p>
            Preview seating for {event.guests - seats} more{' '}
            {event.guests - seats === 1 ? 'guest' : 'guests'}.
          </p>
          <button type="button" className="button primary full" onClick={() => setComparing(true)}>
            Find seats
          </button>
        </>
      )}
      <p>
        {locked
          ? 'This layout is read-only.'
          : 'Select an item to change its chairs, number, colours, and position.'}
      </p>
      {!mobile && !locked && (
        <p>Shift-click to select several items. Use the arrow keys to move them.</p>
      )}
    </div>
  );
  return (
    <div ref={workspace} className="drawing-workspace" data-expanded={expanded && active}>
      {onEditBrief && !expanded && (
        <details className="planner-jump">
          <summary>Event brief stages</summary>
          <nav className="planner-brief-progress" aria-label="Event brief stages">
            {['Occasion', 'Style', 'Venue', 'Inspiration', 'Contact', 'Review'].map(
              (label, index) => (
                <button
                  key={label}
                  type="button"
                  aria-current={index === 2 ? 'step' : undefined}
                  onClick={(e) => {
                    e.currentTarget.closest('details')?.removeAttribute('open');
                    onEditBrief(index);
                  }}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {label}
                </button>
              ),
            )}
          </nav>
        </details>
      )}
      {!owner && !locked && <CustomerOption event={event} dirty={dirty} onUpdate={onUpdate} />}
      <div className="plan-topline">
        <div className="plan-identity">
          <h2>{venueName(event)}</h2>
          <button
            type="button"
            ref={expandButton}
            className="text-button expand-plan"
            onClick={toggleWorkspace}
          >
            {expanded ? 'Exit full view' : 'Full view'}
          </button>
          <small>
            {distanceText(event.width, unit)} × {distanceText(event.height, unit)} ·{' '}
            {Number((event.width * event.height).toFixed(2))} m² · sample room
          </small>
        </div>
        <div className="plan-actions">
          <button
            type="button"
            className="button secondary"
            onClick={(event) => {
              event.currentTarget.focus({ preventScroll: true });
              setWalking(true);
            }}
          >
            Preview room
          </button>
          <div className="lighting-toggle" role="group" aria-label="Preview lighting">
            {['Day', 'Evening'].map((label) => (
              <button
                key={label}
                type="button"
                aria-pressed={evening === (label === 'Evening')}
                onClick={() => {
                  setEvening(label === 'Evening');
                  try {
                    sessionStorage.setItem(`handa.lighting.${event.id}`, label.toLowerCase());
                  } catch {
                    /* The preview remains usable. */
                  }
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="button primary mobile-catalog-trigger"
            disabled={locked}
            onClick={() => setKiosk({})}
          >
            <Plus size={16} />
            Add items
          </button>
          <button
            type="button"
            className={'button secondary ' + (advanced ? 'pressed' : '')}
            aria-expanded={advanced}
            onClick={() => {
              setAdvanced(!advanced);
              if (mobile) setMobileSheet('tools');
            }}
          >
            <SlidersHorizontal size={16} />
            Advanced tools
          </button>
          <button
            type="button"
            className="button dark"
            disabled={locked || !!issues.length}
            onClick={() => save()}
          >
            <Save size={15} />
            Save layout
          </button>
          {showSeatAction ? (
            <button type="button" className="button primary" onClick={() => setComparing(true)}>
              Find seats
            </button>
          ) : (
            <button
              type="button"
              className="button primary"
              disabled={
                (!event.briefConfirmed && !onDraft) ||
                !!issues.length ||
                (!onDraft && seats < event.guests) ||
                !placements.length
              }
              onClick={() => save(true)}
            >
              Review <ArrowRight size={15} />
            </button>
          )}
        </div>
      </div>
      <div className="workbench">
        <section className="drawing-column">
          <div className="plan-board">
            {!mobile && toolbar}
            {!placements.length && locked && (
              <p className="locked-room-note">This layout is read-only. It has no furniture yet.</p>
            )}
            {!placements.length && !locked && (
              <div className="planner-empty">
                <h3>Add your first table</h3>
                <p>
                  Choose a sample starting layout for {event.guests} guests. Review the fit and
                  seats before you continue.
                </p>
                <div>
                  {(['Wedding', 'Debut', 'Dinner'] as StarterLayout[]).map((kind) => (
                    <button
                      type="button"
                      key={kind}
                      className="button secondary"
                      disabled={locked}
                      onClick={() => {
                        commit(starterLayout(event, kind));
                        notify(
                          'Sample layout added. Review the seats, entrance, and marked areas.',
                        );
                      }}
                    >
                      {kind}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <RoomCanvas
              expanded={expanded}
              evening={evening}
              active={active}
              arrivalController={arrivalController}
              event={event}
              placements={placements}
              selected={selected}
              onSelect={select}
              selectedIds={selectedIds}
              onChangeMany={changeMany}
              onScale={(value) => {
                canvasScale.current = value;
              }}
              onChange={change}
              onArrange={arrange}
              onSwapNumber={(id, number) => commit(swapTableNumbers(placements, id, number))}
              onEditChairColors={() => {
                requestAnimationFrame(() => {
                  selectionRef.current
                    ?.querySelector<HTMLInputElement>('[aria-label="Chair frame color hex code"]')
                    ?.focus();
                });
              }}
              onDuplicate={(id) => {
                const placement = placements.find((p) => p.id === id);
                if (!placement) return;
                const message = add(
                  placement.itemId,
                  1,
                  placement.finish,
                  placement.rotation,
                  placement.customColor,
                  { chairColor: placement.chairColor, cushionColor: placement.cushionColor },
                  isDiningTable(placement.itemId) ? placementSeats(placement) : undefined,
                );
                if (message) notify(message);
              }}
              onRemove={(id) => {
                commit(placements.filter((p) => p.id !== id || p.locked));
                setSelected(null);
              }}
              zoom={zoom}
              onZoom={setZoom}
              grid={grid}
              snap={snap}
              showGrid={showGrid}
              advanced={advanced}
              unit={unit}
              tool={tool}
              locked={locked}
              fitKey={fitKey}
            />
            <div className="plan-legend">
              <span>
                <i />
                Clear entrance
              </span>
              <span>{showGrid ? 'Grid ' + distanceText(grid, unit) : 'Grid hidden'}</span>
              <span>
                <output aria-live="polite" className="plan-save-status">
                  {saveStatus}
                </output>{' '}
                · V{event.designVersion}
              </span>
            </div>
          </div>
          <div className="plan-stats">
            <div>
              <Armchair size={17} />
              <span>
                <strong>
                  {seats} / {event.guests}
                </strong>
                <small>Guest seats</small>
              </span>
            </div>
            <div>
              <Layers size={17} />
              <span>
                <strong>{placements.length}</strong>
                <small>Placed items</small>
              </span>
            </div>
            <div>
              <span>
                <strong>{money(total)}</strong>
                <small>Sample estimate</small>
              </span>
            </div>
          </div>
          <div className="plan-status" role="status">
            {issues.length ? (
              <>
                <strong>Check the layout</strong>
                <ul>
                  {issues.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </>
            ) : (
              <>
                {seats >= event.guests && <Check size={16} />}
                {seats < event.guests
                  ? 'Add ' + (event.guests - seats) + ' seats before requesting a quote.'
                  : 'The placed items fit. Your guests have seats.'}
              </>
            )}
            {suggestSeats && !showSeatAction && (mobile || current) && (
              <button
                type="button"
                className="button secondary small"
                onClick={() => setComparing(true)}
              >
                Find seats
              </button>
            )}
          </div>
          <details className="work-details">
            <summary>Placed items & layers ({placements.length})</summary>
            <button
              type="button"
              className="text-button"
              disabled={locked}
              onClick={() => commit(renumberTables(placements))}
            >
              Renumber left to right
            </button>
            <p className="layer-hint">
              Front to back. Select any item here, including items hidden under other items.
            </p>
            <div className="placement-rows">
              {[...placements].reverse().map((p, i) => (
                <button
                  type="button"
                  key={p.id}
                  aria-pressed={selectedIds.includes(p.id)}
                  onClick={(e) => select(p.id, e.shiftKey || e.ctrlKey || e.metaKey)}
                >
                  <span>
                    {i === 0
                      ? 'Front'
                      : i === placements.length - 1
                        ? 'Back'
                        : `Layer ${placements.length - i}`}{' '}
                    · {p.tableNumber !== undefined ? `Table ${p.tableNumber} · ` : ''}
                    {itemById(p.itemId).name}
                    {p.locked ? ' · Locked' : ''}
                  </span>
                  <small>
                    {distanceText(p.x, unit)}, {distanceText(p.y, unit)} · {p.rotation}°
                  </small>
                </button>
              ))}
            </div>
          </details>
        </section>
        {!mobile && (
          <aside className="planner-inspector" aria-label="Selection properties">
            {properties}
          </aside>
        )}
        <aside className="design-shelf">
          <div className="shelf-caption">
            <span className="eyebrow">ITEM LIBRARY</span>
            <Layers size={18} />
          </div>
          <h3>Furniture</h3>
          <p>Choose an item, then drag it into place.</p>
          <div className="quick-products">
            {sideChoices.map((id) => (
              <button type="button" key={id} disabled={locked} onClick={() => setKiosk({ id })}>
                <FurniturePreview itemId={id} />
                <span>{itemById(id).name}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            className="text-button"
            disabled={locked}
            onClick={() => setKiosk({ id: 'long-set' })}
          >
            Head table · banquet set
          </button>
          {onEditBrief && (
            <button
              type="button"
              className="text-button"
              disabled={locked}
              onClick={() => {
                setExpanded(false);
                onEditBrief(2);
              }}
            >
              Dance floor &amp; protected areas
            </button>
          )}
          <p>Entrance · keep the marked doorway clear.</p>
          <button
            type="button"
            className="button dark full"
            disabled={locked}
            onClick={() => setKiosk({})}
          >
            Browse all {catalog.length} items <ArrowRight size={15} />
          </button>
          <div className="style-ideas">
            <span className="eyebrow">STYLE IDEAS</span>
            <h3>Start with a look</h3>
            <p>Sample combinations from the catalog. Preview each idea before you add it.</p>
            {sampleIdeas.map((idea) => (
              <button
                type="button"
                key={idea.title}
                disabled={locked}
                onClick={() => inspectIdea(idea)}
              >
                <span
                  className="style-idea-dot"
                  style={{ backgroundColor: finishes[idea.finish ?? 'Ivory'] }}
                />
                <span>
                  <strong>{idea.title}</strong>
                  <small>{idea.description}</small>
                </span>
                <ArrowRight size={15} />
              </button>
            ))}
          </div>
          <details className="work-details">
            <summary>Materials to prepare</summary>
            {materialList(placements).length ? (
              materialList(placements).map(([label, n]) => (
                <div className="materials-row" key={label}>
                  <span>{label}</span>
                  <b>×{n}</b>
                </div>
              ))
            ) : (
              <p>Add furniture to see the materials.</p>
            )}
          </details>
          <details className="work-details">
            <summary>Estimate breakdown</summary>
            {lines.map((l) => (
              <div className="materials-row" key={l.itemId}>
                <span>
                  {l.label} × {l.quantity}
                </span>
                <b>{money(l.unitPrice * l.quantity)}</b>
              </div>
            ))}
            <p>
              Budget {money(event.budget)} ·{' '}
              {total > event.budget
                ? money(total - event.budget) + ' over'
                : money(event.budget - total) + ' left'}
            </p>
          </details>
          {guidance.length > 0 && (
            <details className="work-details">
              <summary>Owner-approved options</summary>
              {guidance.map((g) => (
                <div key={g.id}>
                  <p>{g.title}</p>
                  <small>
                    {g.count} of {g.population} sample events · {g.period}
                  </small>
                  <button
                    type="button"
                    className="text-button"
                    disabled={locked}
                    onClick={() => inspectGuide(g)}
                  >
                    Preview option
                  </button>
                </div>
              ))}
            </details>
          )}
          <button
            type="button"
            className="button primary full"
            disabled={
              !event.briefConfirmed || !!issues.length || seats < event.guests || !placements.length
            }
            onClick={() => save(true)}
          >
            Review quotation <ArrowRight size={15} />
          </button>
        </aside>
      </div>
      {mobile && (
        <div className="mobile-editor-dock" aria-label="Floor plan controls">
          <button type="button" className="button dark" onClick={() => setMobileSheet('tools')}>
            <SlidersHorizontal size={16} /> Tools
          </button>
          <button
            type="button"
            className="button secondary"
            onClick={() => setMobileSheet('properties')}
          >
            Properties {selectedIds.length ? `(${selectedIds.length})` : ''}
          </button>
        </div>
      )}
      {mobile && mobileSheet && (
        <Modal
          sheet
          title={mobileSheet === 'tools' ? 'Floor plan tools' : 'Item properties'}
          onClose={() => setMobileSheet(null)}
        >
          {mobileSheet === 'tools' ? toolbar : properties}
        </Modal>
      )}
      {comparing && suggestSeats && (
        <SeatingPreview
          key={JSON.stringify([
            placements,
            event.width,
            event.height,
            event.zones,
            event.guests,
            event.palette,
          ])}
          event={event}
          placements={placements}
          onClose={() => setComparing(false)}
          onApply={(plan) => {
            commit(plan);
            setSelected(null);
            setComparing(false);
            setZoom(1);
            setFitKey((k) => k + 1);
            requestAnimationFrame(() =>
              workspace.current?.querySelector<HTMLElement>('.room-canvas')?.focus(),
            );
            notify('Seating added. Use Undo to restore the previous layout.');
          }}
        />
      )}
      {walking && (
        <RoomWalkthrough event={{ ...event, placements }} evening={evening} onClose={closeWalk} />
      )}
      {kiosk && (
        <Modal title="Item catalog" wide sheet={mobile} onClose={closeKiosk}>
          <CatalogKiosk
            initialItem={kiosk.id}
            initialFinish={kiosk.finish}
            palette={event.palette}
            onAdd={(id, n, finish, chairs) => add(id, n, finish, 0, undefined, chairs)}
          />
        </Modal>
      )}
      {preview && (
        <Modal title="Preview catalog option" onClose={closePreview}>
          <p>{preview.title}</p>
          <p>
            Revised total {money(totalLines(quoteLines(preview.plan)))}. Your plan includes{' '}
            {preview.items.map((id) => itemById(id).name).join(' and ')}.{' '}
            {preview.finish && 'Fabric color · ' + preview.finish + '.'}
          </p>
          <ul>
            {planChecks(event, preview.plan).map((c) => (
              <li key={c.label}>
                {c.label.includes('margin') ? 'Owner pricing rule' : c.label} ·{' '}
                {c.pass ? 'Passed' : 'Needs review'}
              </li>
            ))}
          </ul>
          <div className="plan-actions">
            <button
              type="button"
              className="button secondary"
              onClick={() => {
                if (preview.guide) recordGuide(preview.guide, 'Dismissed');
                closePreview();
              }}
            >
              Dismiss
            </button>
            <button
              type="button"
              className="button primary"
              disabled={
                locked ||
                preview.base !== placements ||
                !planChecks(event, preview.plan).every((c) => c.pass)
              }
              onClick={() => {
                if (JSON.stringify(placements) !== JSON.stringify(preview.plan))
                  commit(preview.plan);
                if (preview.guide) recordGuide(preview.guide, 'Applied');
                closePreview();
                notify('Option applied to draft. Review and save the layout.');
              }}
            >
              Apply to draft
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
