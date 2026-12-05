import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Konva from 'konva';
import { Stage, Layer, Rect, Circle, Group, Text, Line, Shape, Transformer } from 'react-konva';
import { finishes, hasFabric, itemById } from '../domain/catalog';
import { modelSize, normalizeAngle, roomZones, snapValue } from '../domain/geometry';
import { paintFurniture } from './furniture-art';
import type { EventRecord, Placement } from '../domain/types';
export type PlanTool = 'move' | 'measure' | 'pan';
export type DisplayUnit = 'm' | 'ft';
export const inUnit = (metres: number, unit: DisplayUnit) =>
  unit === 'ft' ? metres / 0.3048 : metres;
export const distanceText = (v: number, u: DisplayUnit) =>
  Number(inUnit(v, u).toFixed(2)) + ' ' + u;
type Point = { x: number; y: number };
type Props = {
  event: EventRecord;
  placements: Placement[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  onChange: (id: string, patch: Partial<Placement>) => void;
  onDuplicate?: (id: string) => void;
  onRemove?: (id: string) => void;
  zoom: number;
  grid: number;
  snap: boolean;
  showGrid: boolean;
  advanced: boolean;
  unit: DisplayUnit;
  tool: PlanTool;
  locked: boolean;
  fitKey: number;
};
export function RoomCanvas({
  event,
  placements,
  selected,
  onSelect,
  onChange,
  onDuplicate,
  onRemove,
  zoom,
  grid,
  snap,
  showGrid,
  advanced,
  unit,
  tool,
  locked,
  fitKey,
}: Props) {
  const wrap = useRef<HTMLDivElement>(null),
    stage = useRef<Konva.Stage>(null),
    tr = useRef<Konva.Transformer>(null);
  const pan = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [width, setWidth] = useState(0),
    [points, setPoints] = useState<Point[]>([]);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const host = wrap.current;
    if (!host) return;
    const read = () => {
      const next = host.clientWidth;
      if (next > 0) setWidth((previous) => (previous === next ? previous : next));
    };
    read();
    const ob = new ResizeObserver(read);
    ob.observe(host);
    // The studio can keep this panel hidden. Recheck after it becomes visible.
    const frame = requestAnimationFrame(read);
    return () => {
      cancelAnimationFrame(frame);
      ob.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!menu) return;
    const close = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(null);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(null);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    menuRef.current?.querySelector('button')?.focus();
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', escape);
    };
  }, [menu]);
  const menuPlacement = menu ? placements.find((p) => p.id === menu.id) : undefined;
  const action = (run: () => void) => {
    run();
    setMenu(null);
  };
  useEffect(() => {
    wrap.current?.scrollTo(0, 0);
  }, [fitKey, event.id]);
  useEffect(() => {
    setPoints([]);
  }, [tool, event.id]);
  const pad = 28,
    canvasWidth = Math.max(width, 150),
    viewHeight = Math.max(265, Math.min(580, canvasWidth * 0.72)),
    scale = Math.min((canvasWidth - 2 * pad) / event.width, (viewHeight - 2 * pad) / event.height) * zoom;
  const sw = Math.max(canvasWidth, event.width * scale + 2 * pad),
    sh = Math.max(viewHeight, event.height * scale + 2 * pad);
  const ox = (sw - event.width * scale) / 2,
    oy = (sh - event.height * scale) / 2;
  const target = advanced && tool === 'move' && !locked && selected;
  useLayoutEffect(() => {
    if (!tr.current) return;
    const node = stage.current?.findOne((n: Konva.Node) => n.getAttr('placementId') === target);
    tr.current.nodes(node ? [node] : []);
    tr.current.getLayer()?.batchDraw();
  }, [target, placements, scale]);
  const readPoint = () => {
    const p = stage.current?.getPointerPosition();
    if (!p) return null;
    return { x: (p.x - ox) / scale, y: (p.y - oy) / scale };
  };
  const onPress = (e: Konva.KonvaEventObject<PointerEvent>) => {
    if (tool === 'measure') {
      const p = readPoint();
      if (p && p.x >= 0 && p.x <= event.width && p.y >= 0 && p.y <= event.height)
        setPoints((prev) => (prev.length === 1 ? [prev[0], p] : [p]));
      return;
    }
    if (tool === 'pan' && wrap.current) {
      pan.current = {
        x: e.evt.clientX,
        y: e.evt.clientY,
        left: wrap.current.scrollLeft,
        top: wrap.current.scrollTop,
      };
      (e.evt.target as Element)?.setPointerCapture?.(e.evt.pointerId);
      return;
    }
    if (e.target === stage.current || e.target.name() === 'room') onSelect(null);
  };
  const drawGrid = (n: number, horizontal: boolean) => {
    const values = Array.from({ length: Math.floor(n / grid) + 1 }, (_, i) => i * grid);
    return values.map((m, i) => {
      const major = Math.abs(m - Math.round(m)) < 0.0001;
      if (!major && grid * scale < 5) return null;
      const pos = (horizontal ? oy : ox) + m * scale;
      return (
        <Line
          key={(horizontal ? 'h' : 'v') + i}
          points={horizontal ? [ox, pos, sw - ox, pos] : [pos, oy, pos, sh - oy]}
          stroke={major ? '#d4d6ca' : '#e7e6da'}
          strokeWidth={major ? 0.8 : 0.5}
          listening={false}
        />
      );
    });
  };
  return (
    <div
      className="room-canvas"
      ref={wrap}
      style={{
        height: width ? viewHeight + 12 : 360,
        cursor: tool === 'measure' ? 'crosshair' : tool === 'pan' ? 'grab' : 'default',
      }}
      role="region"
      aria-label="Measured room plan"
      tabIndex={0}
    >
      {width > 0 && <Stage
        ref={stage}
        width={sw}
        height={sh}
        onPointerDown={onPress}
        onPointerMove={(e) => {
          if (pan.current && wrap.current) {
            wrap.current.scrollLeft = pan.current.left + pan.current.x - e.evt.clientX;
            wrap.current.scrollTop = pan.current.top + pan.current.y - e.evt.clientY;
          }
        }}
        onPointerUp={() => {
          pan.current = null;
        }}
        onPointerCancel={() => {
          pan.current = null;
        }}
        onContextMenu={(e) => {
          e.evt.preventDefault();
          if (e.target === stage.current || e.target.name() === 'room') setMenu(null);
        }}
      >
        <Layer>
          <Rect
            name="room"
            x={ox}
            y={oy}
            width={event.width * scale}
            height={event.height * scale}
            fill="#fcfbf3"
            stroke="#696f5e"
            strokeWidth={2.2}
          />
          {showGrid && (
            <>
              {drawGrid(event.width, false)}
              {drawGrid(event.height, true)}
            </>
          )}
          {roomZones(event.width, event.height, event.zones).map((z) => (
            <Group key={z.id} x={ox + z.x * scale} y={oy + z.y * scale} listening={false}>
              <Rect
                width={z.width * scale}
                height={z.height * scale}
                fill={z.id === 'entrance' ? '#e4ebdf' : '#ede0d3'}
                stroke={z.id === 'entrance' ? '#82987a' : '#a07b61'}
                dash={[4, 3]}
              />
              {z.id !== 'entrance' && z.width * scale > 37 && (
                <Text
                  text={z.name}
                  width={z.width * scale}
                  y={4}
                  fontSize={10}
                  align="center"
                  fill="#665642"
                />
              )}
            </Group>
          ))}
          <Text
            x={ox}
            y={oy - 19}
            width={event.width * scale}
            align="center"
            text={distanceText(event.width, unit)}
            fontSize={11}
            fill="#4c584d"
            listening={false}
          />
          <Text
            x={ox - 21}
            y={oy + event.height * scale}
            width={event.height * scale}
            align="center"
            rotation={-90}
            text={distanceText(event.height, unit)}
            fontSize={11}
            fill="#4c584d"
            listening={false}
          />
          <Line
            points={[sw / 2 - 0.8 * scale, sh - oy, sw / 2 + 0.8 * scale, sh - oy]}
            stroke="#e4ebdf"
            strokeWidth={4}
          />
          <Text
            x={0}
            y={sh - oy + 6}
            width={sw}
            align="center"
            text="ENTRANCE"
            fontSize={9}
            letterSpacing={1.3}
            fill="#516747"
            listening={false}
          />
          {placements.map((p) => {
            const item = itemById(p.itemId),
              size = modelSize(p),
              w = size.width * scale,
              h = size.height * scale;
            return (
              <Group
                key={p.id}
                placementId={p.id}
                x={ox + p.x * scale}
                y={oy + p.y * scale}
                rotation={p.rotation}
                draggable={!locked && tool === 'move'}
                listening={tool === 'move'}
                onClick={() => onSelect(p.id)}
                onTap={() => {
                  onSelect(p.id);
                  if (locked || tool !== 'move') return;
                  const pointer = stage.current?.getPointerPosition();
                  const bounds = stage.current?.container().getBoundingClientRect();
                  if (pointer && bounds)
                    setMenu({ id: p.id, x: bounds.left + pointer.x, y: bounds.top + pointer.y });
                }}
                onContextMenu={(e) => {
                  e.evt.preventDefault();
                  e.cancelBubble = true;
                  onSelect(p.id);
                  if (locked || tool !== 'move') return;
                  setMenu({ id: p.id, x: e.evt.clientX, y: e.evt.clientY });
                }}
                onDragStart={() => onSelect(p.id)}
                onDragEnd={(e) => {
                  const next = {
                    x: snapValue((e.target.x() - ox) / scale, snap ? grid : 0),
                    y: snapValue((e.target.y() - oy) / scale, snap ? grid : 0),
                  };
                  onChange(p.id, next);
                }}
                onTransformEnd={(e) =>
                  onChange(p.id, {
                    rotation: normalizeAngle(Math.round(e.target.rotation())),
                    x: snapValue((e.target.x() - ox) / scale, 0),
                    y: snapValue((e.target.y() - oy) / scale, 0),
                  })
                }
              >
                {item.shape === 'circle' ? (
                  <Circle
                    radius={w / 2}
                    fill="rgba(0,0,0,0)"
                    stroke={selected === p.id ? '#507053' : undefined}
                    strokeWidth={1.7}
                    dash={[4, 3]}
                  />
                ) : (
                  <Rect
                    x={-w / 2}
                    y={-h / 2}
                    width={w}
                    height={h}
                    fill="rgba(0,0,0,0)"
                    stroke={selected === p.id ? '#507053' : undefined}
                    strokeWidth={1.7}
                    dash={[4, 3]}
                  />
                )}
                <Shape
                  listening={false}
                  width={w}
                  height={h}
                  x={-w / 2}
                  y={-h / 2}
                  perfectDrawEnabled={false}
                  sceneFunc={(ctx) => {
                    const g = ctx._context;
                    g.save();
                    g.translate(w / 2, h / 2);
                    g.scale(scale, scale);
                    paintFurniture(g, p);
                    g.restore();
                  }}
                />
              </Group>
            );
          })}
          {target && (
            <Transformer
              ref={tr}
              resizeEnabled={false}
              enabledAnchors={[]}
              flipEnabled={false}
              rotateAnchorOffset={20}
              borderStroke="#507053"
              anchorStroke="#507053"
              anchorSize={9}
              ignoreStroke
            />
          )}
          {tool === 'measure' &&
            points.map((p, i) => (
              <Circle
                key={i}
                x={ox + p.x * scale}
                y={oy + p.y * scale}
                radius={4}
                fill="#934931"
                listening={false}
              />
            ))}
          {tool === 'measure' && points.length === 2 && (
            <Line
              points={points.flatMap((p) => [ox + p.x * scale, oy + p.y * scale])}
              stroke="#934931"
              strokeWidth={2}
              dash={[6, 3]}
              listening={false}
            />
          )}
        </Layer>
      </Stage>}
      {menu && menuPlacement && !locked && createPortal(
        <div
          ref={menuRef}
          className="canvas-context-menu"
          role="menu"
          aria-label={`Edit ${itemById(menuPlacement.itemId).name}`}
          style={{
            left: Math.max(8, Math.min(menu.x, window.innerWidth - 230)),
            top: Math.max(8, Math.min(menu.y, window.innerHeight - 410)),
          }}
        >
          <strong>{itemById(menuPlacement.itemId).name}</strong>
          <span>Quick actions</span>
          <div className="context-actions">
            <button role="menuitem" onClick={() => action(() => onChange(menu.id, { rotation: normalizeAngle(menuPlacement.rotation - 90) }))}>↶ Rotate left</button>
            <button role="menuitem" onClick={() => action(() => onChange(menu.id, { rotation: normalizeAngle(menuPlacement.rotation + 90) }))}>↷ Rotate right</button>
            {onDuplicate && <button role="menuitem" onClick={() => action(() => onDuplicate(menu.id))}>＋ Duplicate</button>}
            {onRemove && <button role="menuitem" onClick={() => action(() => onRemove(menu.id))}>× Remove</button>}
          </div>
          {hasFabric(menuPlacement.itemId) && (
            <div className="context-finishes">
              <span>Fabric color</span>
              <div>
                {(Object.entries(finishes) as [NonNullable<Placement['finish']>, string][]).map(([name, color]) => (
                  <button
                    key={name}
                    role="menuitemradio"
                    aria-label={`Use ${name} fabric`}
                    title={name}
                    aria-checked={(menuPlacement.finish ?? 'Ivory') === name}
                    onClick={() => action(() => onChange(menu.id, { finish: name }))}
                  >
                    <i style={{ backgroundColor: color }} />
                    {name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>,
        document.body,
      )}
      {tool === 'measure' && (
        <output className="measure-result">
          {points.length === 2
            ? distanceText(Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y), unit) +
              ' · Tap to measure again'
            : points.length
              ? 'Tap the end point'
              : 'Tap the start point'}
        </output>
      )}
    </div>
  );
}
