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
          if (e.key === 'Enter') e.currentTarget.blur();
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
}: Props) {
  const [past, setPast] = useState<Placement[][]>([]),
    [placements, setPlacements] = useState(() => withTableNumbers(event.placements)),
    [future, setFuture] = useState<Placement[][]>([]);
  const [selected, setSelected] = useState<string | null>(null),
    current = placements.find((p) => p.id === selected);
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
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);
  const issues = layoutIssues(placements, event.width, event.height, event.zones),
    seats = seatCount(placements),
    lines = eventLines(event, placements),
    total = totalLines(lines);
  function commit(next: Placement[]) {
    if (locked) return;
    if (!placementsSchema.safeParse(next).success) {
      notify('Each table needs a unique number and a valid chair count.');
      return;
    }
    setPast([...past.slice(-69), placements]);
    setPlacements(next);
    setFuture([]);
  }
  function change(id: string, patch: Partial<Placement>) {
    commit(placements.map((p) => (p.id === id ? { ...p, ...patch } : p)));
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
      setPast([...past, placements]);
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
  const sideChoices = ['round-set', 'long-set', 'chair', 'drape'];
  return (
    <div className="drawing-workspace">
      {!owner && !locked && <CustomerOption event={event} dirty={dirty} onUpdate={onUpdate} />}
      <div className="plan-topline">
        <div>
          <span className="eyebrow">VENUE PLAN</span>
          <h2>{venueName(event)}</h2>
          <small>
            {distanceText(event.width, unit)} × {distanceText(event.height, unit)} ·{' '}
            {Number((event.width * event.height).toFixed(2))} m² · sample room
          </small>
        </div>
        <div className="plan-actions">
          <button
            className="button primary mobile-catalog-trigger"
            disabled={locked}
            onClick={() => setKiosk({})}
          >
            <Plus size={16} />
            Add items
          </button>
          <button
            className={'button secondary ' + (advanced ? 'pressed' : '')}
            aria-expanded={advanced}
            onClick={() => {
              setAdvanced(!advanced);
            }}
          >
            <SlidersHorizontal size={16} />
            Advanced tools
          </button>
          <button
            className="button dark"
            disabled={locked || !!issues.length}
            onClick={() => save()}
          >
            <Save size={15} />
            Save layout
          </button>
        </div>
      </div>
      <div className="workbench">
        <section className="drawing-column">
          <div className="plan-board">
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
                  <button key={v} aria-pressed={tool === v} onClick={() => setTool(v)}>
                    <Icon size={14} />
                    {name}
                  </button>
                ))}
              </div>
              <div className="toolbar-group">
                <button
                  className="icon-button"
                  aria-label="Undo placement"
                  title="Undo"
                  onClick={undo}
                  disabled={!past.length || locked}
                >
                  <Undo2 size={16} />
                </button>
                <button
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
                  className="icon-button"
                  aria-label="Zoom out"
                  onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                  disabled={zoom <= 0.5}
                >
                  <Minus size={15} />
                </button>
                <small>{Math.round(zoom * 100)}%</small>
                <button
                  className="icon-button"
                  aria-label="Zoom in"
                  onClick={() => setZoom((z) => Math.min(3, z + 0.25))}
                  disabled={zoom >= 3}
                >
                  <Plus size={15} />
                </button>
                <button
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
                  <input
                    type="checkbox"
                    checked={snap}
                    onChange={(e) => setSnap(e.target.checked)}
                  />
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
            <RoomCanvas
              active={active}
              arrivalController={arrivalController}
              event={event}
              placements={placements}
              selected={selected}
              onSelect={setSelected}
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
                commit(placements.filter((p) => p.id !== id));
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
                {dirty ? 'Unsaved changes' : 'Saved layout'} · V{event.designVersion}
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
                <Check size={16} />
                {seats < event.guests
                  ? 'Add ' + (event.guests - seats) + ' seats before requesting a quote.'
                  : 'The placed items fit. Your guests have seats.'}
              </>
            )}
          </div>
          {current && (
            <div className="selection-sheet" ref={selectionRef}>
              <div className="section-heading">
                <div>
                  <small>Selected item</small>
                  <h3>
                    {current.tableNumber !== undefined ? `Table ${current.tableNumber} · ` : ''}
                    {itemById(current.itemId).name}
                  </h3>
                </div>
                <button className="text-button" onClick={() => setSelected(null)}>
                  Deselect
                </button>
              </div>
              <p>
                {itemById(current.itemId).specs}
                {current.legacyFootprint ? ' · Saved legacy footprint' : ''}
              </p>
              <fieldset disabled={locked}>
                {isDiningTable(current.itemId) && (
                  <TablePlacementControls
                    placement={current}
                    placements={placements}
                    onChange={(patch) => change(current.id, patch)}
                    onSwap={(number) => commit(swapTableNumbers(placements, current.id, number))}
                  />
                )}
                <div className="selection-tools">
                  <button
                    className="button small secondary"
                    onClick={() =>
                      change(current.id, { rotation: normalizeAngle(current.rotation + 90) })
                    }
                  >
                    <RotateCw size={15} />
                    Rotate 90°
                  </button>
                  <button
                    className="button small secondary"
                    onClick={() => {
                      const msg = add(
                        current.itemId,
                        1,
                        current.finish,
                        current.rotation,
                        current.customColor,
                        { chairColor: current.chairColor, cushionColor: current.cushionColor },
                        isDiningTable(current.itemId) ? placementSeats(current) : undefined,
                      );
                      if (msg) notify(msg);
                    }}
                  >
                    <Copy size={14} />
                    Duplicate
                  </button>
                  <button
                    className="button small secondary"
                    onClick={() => {
                      commit(placements.filter((p) => p.id !== selected));
                      setSelected(null);
                    }}
                  >
                    <Trash2 size={14} />
                    Remove
                  </button>
                </div>
                <div className="layer-controls" aria-label="Selected item layer order">
                  <button
                    className="button small secondary"
                    disabled={placements.at(-1)?.id === current.id}
                    onClick={() => arrange(current.id, 'front')}
                  >
                    Bring to front
                  </button>
                  <button
                    className="button small secondary"
                    disabled={placements[0]?.id === current.id}
                    onClick={() => arrange(current.id, 'back')}
                  >
                    Send to back
                  </button>
                  <button
                    className="button small secondary"
                    disabled={placements.at(-1)?.id === current.id}
                    onClick={() => arrange(current.id, 'forward')}
                  >
                    Move forward
                  </button>
                  <button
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
          )}
          <details className="work-details">
            <summary>Placed items & layers ({placements.length})</summary>
            <button type="button" className="text-button" disabled={locked} onClick={() => commit(renumberTables(placements))}>Renumber left to right</button>
            <p className="layer-hint">
              Front to back. Select any item here, including items hidden under other items.
            </p>
            <div className="placement-rows">
              {[...placements].reverse().map((p, i) => (
                <button
                  key={p.id}
                  aria-pressed={selected === p.id}
                  onClick={() => setSelected(p.id)}
                >
                  <span>
                    {i === 0
                      ? 'Front'
                      : i === placements.length - 1
                        ? 'Back'
                        : `Layer ${placements.length - i}`}{' '}
                    · {p.tableNumber !== undefined ? `Table ${p.tableNumber} · ` : ''}
                    {itemById(p.itemId).name}
                  </span>
                  <small>
                    {distanceText(p.x, unit)}, {distanceText(p.y, unit)} · {p.rotation}°
                  </small>
                </button>
              ))}
            </div>
          </details>
        </section>
        <aside className="design-shelf">
          <div className="shelf-caption">
            <span className="eyebrow">ITEM LIBRARY</span>
            <Layers size={18} />
          </div>
          <h3>Furnish the room</h3>
          <p>
            Choose an item. Drag it into position. Right-click an item to rotate, copy, or change
            its color.
          </p>
          <div className="quick-products">
            {sideChoices.map((id) => (
              <button key={id} disabled={locked} onClick={() => setKiosk({ id })}>
                <FurniturePreview itemId={id} />
                <span>{itemById(id).name}</span>
              </button>
            ))}
          </div>
          <button className="button dark full" disabled={locked} onClick={() => setKiosk({})}>
            Browse all {catalog.length} items <ArrowRight size={15} />
          </button>
          <div className="style-ideas">
            <span className="eyebrow">STYLE IDEAS</span>
            <h3>Start with a look</h3>
            <p>Sample combinations from the catalog. Preview each idea before you add it.</p>
            {sampleIdeas.map((idea) => (
              <button key={idea.title} disabled={locked} onClick={() => inspectIdea(idea)}>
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
                  <button className="text-button" disabled={locked} onClick={() => inspectGuide(g)}>
                    Preview option
                  </button>
                </div>
              ))}
            </details>
          )}
          <button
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
      {kiosk && (
        <Modal title="Item catalog" wide onClose={closeKiosk}>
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
              className="button secondary"
              onClick={() => {
                if (preview.guide) recordGuide(preview.guide, 'Dismissed');
                closePreview();
              }}
            >
              Dismiss
            </button>
            <button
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
