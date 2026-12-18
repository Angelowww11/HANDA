import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import gsap from 'gsap';
import { RoomArrival, type RoomArrivalHandle } from '../transitions/RoomArrival';
import { createPortal } from 'react-dom';
import Konva from 'konva';
import { Stage, Layer, Rect, Circle, Group, Text, Line, Transformer } from 'react-konva';
import {
  finishes,
  hasFabric,
  hasChairs,
  isDiningTable,
  chairPresets,
  itemById,
  withTableNumbers,
} from '../domain/catalog';
import { modelSize, normalizeAngle, roomZones, snapValue } from '../domain/geometry';
import { AnimatedFurniture } from './AnimatedFurniture';
import { RoomLighting } from './RoomLighting';
import { TablePlacementControls } from './TablePlacementControls';
import './planner-editing.css';
import { lockEditorScroll } from '../services/lockEditorScroll';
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
  onSelect: (id: string | null, additive?: boolean) => void;
  selectedIds?: string[];
  onChangeMany?: (patches: { id: string; patch: Partial<Placement> }[]) => void;
  onScale?: (scale: number) => void;
  onChange: (id: string, patch: Partial<Placement>) => void;
  onDuplicate?: (id: string) => void;
  onRemove?: (id: string) => void;
  onArrange?: (id: string, direction: 'front' | 'back' | 'forward' | 'backward') => void;
  onSwapNumber?: (id: string, number: number) => void;
  onEditChairColors?: () => void;
  zoom: number;
  onZoom?: (zoom: number) => void;
  grid: number;
  snap: boolean;
  showGrid: boolean;
  advanced: boolean;
  unit: DisplayUnit;
  tool: PlanTool;
  locked: boolean;
  fitKey: number;
  expanded?: boolean;
  active?: boolean;
  arrivalController?: RefObject<RoomArrivalHandle | null>;
  evening?: boolean;
};
export function RoomCanvas({
  event,
  placements,
  selected,
  onSelect,
  selectedIds,
  onChangeMany,
  onScale,
  onChange,
  onDuplicate,
  onRemove,
  onArrange,
  onSwapNumber,
  onEditChairColors,
  zoom,
  onZoom,
  grid,
  snap,
  showGrid,
  advanced,
  unit,
  tool,
  locked,
  fitKey,
  expanded = false,
  active = false,
  arrivalController,
  evening = false,
}: Props) {
  const frame = useRef<HTMLDivElement>(null),
    wrap = useRef<HTMLDivElement>(null),
    stage = useRef<Konva.Stage>(null),
    tr = useRef<Konva.Transformer>(null);
  const pan = useRef<{ x: number; y: number; left: number; top: number } | null>(null);
  const [viewportHeight, setViewportHeight] = useState(window.innerHeight);
  useLayoutEffect(() => {
    if (!expanded) return;
    const update = () => setViewportHeight(window.innerHeight);
    update();
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, [expanded]);
  const [width, setWidth] = useState(0),
    [points, setPoints] = useState<Point[]>([]);
  const [menu, setMenu] = useState<{ id: string; x: number; y: number; number?: boolean } | null>(
    null,
  );
  const [measureHover, setMeasureHover] = useState<Point | null>(null);
  const [camera, setCamera] = useState<Point>({ x: 0, y: 0 });
  const selection = selectedIds ?? (selected ? [selected] : []);
  const dragging = useRef<Placement[]>([]);
  const guide = useRef<{ x?: number; y?: number }>({});
  const guideX = useRef<Konva.Line>(null),
    guideY = useRef<Konva.Line>(null);
  const longPress = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(
    null,
  );
  const cancelLongPress = () => {
    if (longPress.current) clearTimeout(longPress.current.timer);
    longPress.current = null;
  };
  useEffect(() => cancelLongPress, []);
  const measureStart = useRef<{ point: Point; x: number; y: number } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const arriving = useRef(
    new Map<
      Konva.Node,
      { x: number; y: number; scaleX: number; scaleY: number; opacity: number }
    >(),
  );
  const objectTweens = useRef<gsap.core.Tween[]>([]);
  const placedIds = useRef(new Set(placements.map((p) => p.id)));
  const finishObjects = () => {
    objectTweens.current.forEach((tween) => tween.kill());
    objectTweens.current = [];
    arriving.current.forEach((attributes, node) => {
      if (node.getStage()) node.setAttrs(attributes);
    });
    arriving.current.clear();
    stage.current?.batchDraw();
  };
  const objectPhase = (phase: 'prepare' | 'settle' | 'finish') => {
    if (phase === 'finish') {
      finishObjects();
      return;
    }
    if (phase === 'prepare') {
      finishObjects();
      stage.current
        ?.find((node: Konva.Node) => !!node.getAttr('placementId'))
        .forEach((node: Konva.Node) => {
          arriving.current.set(node, {
            x: node.x(),
            y: node.y(),
            scaleX: node.scaleX(),
            scaleY: node.scaleY(),
            opacity: node.opacity(),
          });
          node.setAttrs({ y: node.y() - 16, scaleX: 1.03, scaleY: 1.03, opacity: 0 });
        });
      stage.current?.batchDraw();
      return;
    }
    const ordered = [...arriving.current].sort(
      (a, b) =>
        Math.hypot(a[1].x - sw / 2, a[1].y - sh / 2) - Math.hypot(b[1].x - sw / 2, b[1].y - sh / 2),
    );
    ordered.forEach(([node, target], index) => {
      const value = { progress: 0 };
      objectTweens.current.push(
        gsap.to(value, {
          progress: 1,
          duration: 0.3,
          delay: index * Math.min(0.03, 0.2 / Math.max(1, ordered.length - 1)),
          ease: 'power3.out',
          onUpdate: () => {
            if (!node.getStage()) return;
            const p = value.progress;
            node.setAttrs({
              x: target.x,
              y: target.y - 16 * (1 - p),
              scaleX: target.scaleX * (1 + 0.03 * (1 - p)),
              scaleY: target.scaleY * (1 + 0.03 * (1 - p)),
              opacity: target.opacity * p,
            });
            stage.current?.batchDraw();
          },
        }),
      );
    });
  };
  useEffect(() => () => finishObjects(), []);
  useLayoutEffect(() => {
    if (!menu) return;
    const position = () => {
      const panel = menuRef.current;
      if (!panel) return;
      const margin = 12;
      const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
      const viewportTop = window.visualViewport?.offsetTop ?? 0;
      panel.style.maxHeight = `${viewportHeight - margin * 2}px`;
      const height = Math.min(panel.scrollHeight + 2, viewportHeight - margin * 2);
      const x = Math.max(margin, Math.min(menu.x, window.innerWidth - panel.offsetWidth - margin));
      const y = Math.max(
        viewportTop + margin,
        Math.min(menu.y, viewportTop + viewportHeight - height - margin),
      );
      panel.style.left = `${x}px`;
      panel.style.top = `${y}px`;
      panel.style.transformOrigin = `${Math.max(0, menu.x - x)}px ${Math.max(0, menu.y - y)}px`;
    };
    position();
    const observer = new ResizeObserver(position);
    if (menuRef.current) observer.observe(menuRef.current);
    window.addEventListener('resize', position);
    window.visualViewport?.addEventListener('resize', position);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', position);
      window.visualViewport?.removeEventListener('resize', position);
    };
  }, [menu]);
  useLayoutEffect(() => {
    const host = frame.current;
    if (!host) return;
    const read = () => {
      // Measure the non-scrolling frame, never the canvas's own scrollport.
      // Scrollbars and rounded fractional widths must not feed the observer.
      const next = Math.floor(host.getBoundingClientRect().width);
      if (next > 0) setWidth((previous) => (previous === next ? previous : next));
    };
    read();
    const ob = new ResizeObserver(read);
    ob.observe(host);
    // The studio can keep this panel hidden. Recheck after it becomes visible.
    const pendingFrame = requestAnimationFrame(read);
    return () => {
      cancelAnimationFrame(pendingFrame);
      ob.disconnect();
    };
  }, []);
  useEffect(() => {
    if (!menu) return;
    const release = menuRef.current ? lockEditorScroll(menuRef.current) : () => {};
    const close = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        const focused = document.activeElement;
        if (focused instanceof HTMLElement && menuRef.current?.contains(focused)) focused.blur();
        setMenu(null);
      }
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenu(null);
        wrap.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    menuRef.current
      ?.querySelector<HTMLElement>(menu.number ? 'input' : 'button')
      ?.focus({ preventScroll: true });
    return () => {
      release();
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
    setCamera({ x: 0, y: 0 });
  }, [fitKey, event.id]);
  useEffect(() => {
    setPoints([]);
    setMeasureHover(null);
    setMenu(null);
    measureStart.current = null;
  }, [tool, event.id]);
  const pad = 28,
    canvasWidth = Math.max(width, 150),
    viewHeight = expanded
      ? Math.max(
          230,
          Math.min(
            viewportHeight - 204,
            ((canvasWidth - pad * 2) * event.height) / event.width + pad * 2,
          ),
        )
      : Math.max(265, Math.min(580, canvasWidth * 0.72)),
    scale =
      Math.min((canvasWidth - 2 * pad) / event.width, (viewHeight - 2 * pad) / event.height) * zoom;
  const sw = zoom <= 1 ? canvasWidth : Math.max(canvasWidth, event.width * scale + 2 * pad),
    sh = zoom <= 1 ? viewHeight : Math.max(viewHeight, event.height * scale + 2 * pad);
  const ox = (sw - event.width * scale) / 2,
    oy = (sh - event.height * scale) / 2;
  useLayoutEffect(() => {
    const fresh = placements.filter((p) => !placedIds.current.has(p.id));
    placedIds.current = new Set(placements.map((p) => p.id));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Animate appearance only. Zoom, resize and keyboard movement own x and y.
    const transitions = fresh.map((p, i) => {
      const node = stage.current?.findOne((n: Konva.Node) => n.getAttr('placementId') === p.id);
      if (!node) return;
      const attributes = {
        x: node.x(),
        y: node.y(),
        scaleX: node.scaleX(),
        scaleY: node.scaleY(),
        opacity: node.opacity(),
      };
      node.setAttrs({ scaleX: 0.94, scaleY: 0.94, opacity: 0 });
      node.getLayer()?.batchDraw();
      const value = { progress: 0 };
      const restore = () => {
        node.setAttrs({
          scaleX: attributes.scaleX,
          scaleY: attributes.scaleY,
          opacity: attributes.opacity,
        });
        node.getLayer()?.batchDraw();
      };
      const tween = gsap.to(value, {
        progress: 1,
        duration: 0.34,
        delay: i * Math.min(0.055, 0.18 / Math.max(1, fresh.length - 1)),
        ease: 'power3.out',
        onUpdate: () => {
          node.setAttrs({
            scaleX: 0.94 + 0.06 * value.progress,
            scaleY: 0.94 + 0.06 * value.progress,
            opacity: value.progress,
          });
          node.getLayer()?.batchDraw();
        },
        onComplete: restore,
      });
      return () => {
        tween.kill();
        restore();
      };
    });
    return () => transitions.forEach((stop) => stop?.());
  }, [placements]);
  useEffect(() => {
    const host = wrap.current;
    if (!host) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      if (menu) return;
      const factor = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewHeight : 1;
      if ((e.ctrlKey || e.metaKey) && onZoom) {
        const next = Math.max(0.5, Math.min(3, zoom * Math.exp(-e.deltaY * factor * 0.005)));
        const bounds = host.getBoundingClientRect();
        const pointer = { x: e.clientX - bounds.left, y: e.clientY - bounds.top };
        const nextScale = (scale * next) / zoom;
        const nextWidth =
          next <= 1 ? canvasWidth : Math.max(canvasWidth, event.width * nextScale + 2 * pad);
        const nextHeight =
          next <= 1 ? viewHeight : Math.max(viewHeight, event.height * nextScale + 2 * pad);
        setCamera({
          x:
            pointer.x -
            (nextWidth - event.width * nextScale) / 2 -
            ((pointer.x - camera.x - ox) * next) / zoom,
          y:
            pointer.y -
            (nextHeight - event.height * nextScale) / 2 -
            ((pointer.y - camera.y - oy) * next) / zoom,
        });
        onZoom(next);
      } else {
        setCamera((p) => ({
          x: Math.max(
            -sw,
            Math.min(canvasWidth, p.x - (e.shiftKey ? e.deltaY : e.deltaX) * factor),
          ),
          y: Math.max(-sh, Math.min(viewHeight, p.y - (e.shiftKey ? e.deltaX : e.deltaY) * factor)),
        }));
      }
    };
    host.addEventListener('wheel', wheel, { passive: false });
    return () => host.removeEventListener('wheel', wheel);
  }, [
    menu,
    zoom,
    onZoom,
    camera,
    scale,
    ox,
    oy,
    sw,
    sh,
    canvasWidth,
    viewHeight,
    event.width,
    event.height,
  ]);
  useLayoutEffect(() => {
    onScale?.(scale);
  }, [scale, onScale]);
  const target =
    tool === 'move' && !locked && !placements.find((p) => p.id === selected)?.locked && selected;
  useLayoutEffect(() => {
    if (!tr.current) return;
    const node = stage.current?.findOne((n: Konva.Node) => n.getAttr('placementId') === target);
    tr.current.nodes(node ? [node] : []);
    tr.current.getLayer()?.batchDraw();
  }, [target, placements, scale]);
  const readPoint = () => {
    const p = stage.current?.getPointerPosition();
    if (!p) return null;
    return { x: (p.x - camera.x - ox) / scale, y: (p.y - camera.y - oy) / scale };
  };
  const onPress = (e: Konva.KonvaEventObject<PointerEvent>) => {
    if (arriving.current.size) finishObjects();
    if (e.evt.button !== 0) return;
    if (tool === 'measure') {
      const p = readPoint();
      if (p && p.x >= 0 && p.x <= event.width && p.y >= 0 && p.y <= event.height) {
        setPoints((prev) => (prev.length === 1 ? [prev[0], p] : [p]));
        setMeasureHover(null);
        measureStart.current = { point: p, x: e.evt.clientX, y: e.evt.clientY };
        (e.evt.target as Element)?.setPointerCapture?.(e.evt.pointerId);
      }
      return;
    }
    if (tool === 'pan' && wrap.current) {
      pan.current = {
        x: e.evt.clientX,
        y: e.evt.clientY,
        left: camera.x,
        top: camera.y,
      };
      (e.evt.target as Element)?.setPointerCapture?.(e.evt.pointerId);
      return;
    }
    if (e.target === stage.current || e.target.name() === 'room') onSelect(null);
  };
  const measured = points.length === 1 && measureHover ? [points[0], measureHover] : points;
  const measuredDistance =
    measured.length === 2
      ? distanceText(Math.hypot(measured[0].x - measured[1].x, measured[0].y - measured[1].y), unit)
      : '';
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
    <div className="room-canvas-frame" ref={frame}>
      {tool === 'measure' && (
        <div className="measure-bar">
          <output className="measure-result" aria-live="polite">
            {points.length === 2
              ? `${measuredDistance} · Select a new start point to measure again.`
              : points.length
                ? 'Select the end point, or finish dragging.'
                : 'Select two points in the room, or drag to measure.'}
          </output>
          <button
            className="text-button"
            type="button"
            disabled={!points.length}
            onClick={() => {
              setPoints([]);
              setMeasureHover(null);
            }}
          >
            Clear measurement
          </button>
        </div>
      )}
      <div
        className="room-canvas"
        ref={wrap}
        style={{
          height: width ? viewHeight + 12 : 360,
          cursor: tool === 'measure' ? 'crosshair' : tool === 'pan' ? 'grab' : 'default',
          touchAction: 'none',
        }}
        role="region"
        aria-label="Measured room plan"
        tabIndex={0}
        data-camera-x={camera.x}
        data-camera-y={camera.y}
        data-zoom={zoom}
      >
        {width > 0 && (
          <Stage
            ref={stage}
            width={sw}
            height={sh}
            onPointerDown={onPress}
            onPointerMove={(e) => {
              if (
                longPress.current &&
                Math.hypot(
                  e.evt.clientX - longPress.current.x,
                  e.evt.clientY - longPress.current.y,
                ) > 8
              )
                cancelLongPress();
              if (tool === 'measure' && points.length === 1) {
                const p = readPoint();
                if (p)
                  setMeasureHover({
                    x: Math.max(0, Math.min(event.width, p.x)),
                    y: Math.max(0, Math.min(event.height, p.y)),
                  });
              }
              if (pan.current && wrap.current) {
                setCamera({
                  x: pan.current.left + e.evt.clientX - pan.current.x,
                  y: pan.current.top + e.evt.clientY - pan.current.y,
                });
              }
            }}
            onPointerUp={(e) => {
              cancelLongPress();
              const start = measureStart.current;
              if (
                tool === 'measure' &&
                start &&
                Math.hypot(e.evt.clientX - start.x, e.evt.clientY - start.y) > 5
              ) {
                const p = readPoint();
                if (p)
                  setPoints([
                    start.point,
                    {
                      x: Math.max(0, Math.min(event.width, p.x)),
                      y: Math.max(0, Math.min(event.height, p.y)),
                    },
                  ]);
              }
              measureStart.current = null;
              setMeasureHover(null);
              pan.current = null;
            }}
            onPointerCancel={() => {
              cancelLongPress();
              pan.current = null;
              measureStart.current = null;
              setMeasureHover(null);
            }}
            onContextMenu={(e) => {
              e.evt.preventDefault();
              if (e.target === stage.current || e.target.name() === 'room') setMenu(null);
            }}
          >
            <Layer x={camera.x} y={camera.y}>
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
              {withTableNumbers(placements).map((p) => {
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
                    draggable={!locked && !p.locked && tool === 'move'}
                    listening={tool === 'move'}
                    onPointerDown={(e) => {
                      if (e.evt.pointerType !== 'touch' || locked) return;
                      cancelLongPress();
                      const { clientX: x, clientY: y } = e.evt;
                      longPress.current = {
                        x,
                        y,
                        timer: setTimeout(() => {
                          e.target.stopDrag();
                          onSelect(p.id);
                          setMenu({ id: p.id, x, y });
                          cancelLongPress();
                        }, 500),
                      };
                    }}
                    onClick={(e) =>
                      onSelect(p.id, e.evt.shiftKey || e.evt.ctrlKey || e.evt.metaKey)
                    }
                    onTap={() => {
                      onSelect(p.id);
                      if (locked || tool !== 'move') return;
                      const pointer = stage.current?.getPointerPosition();
                      const bounds = stage.current?.container().getBoundingClientRect();
                      if (pointer && bounds)
                        setMenu({
                          id: p.id,
                          x: bounds.left + pointer.x,
                          y: bounds.top + pointer.y,
                        });
                    }}
                    onContextMenu={(e) => {
                      e.evt.preventDefault();
                      e.cancelBubble = true;
                      onSelect(p.id);
                      if (locked || tool !== 'move') return;
                      setMenu({ id: p.id, x: e.evt.clientX, y: e.evt.clientY });
                    }}
                    onDragStart={() => {
                      const ids = selection.includes(p.id) ? selection : [p.id];
                      if (!selection.includes(p.id)) onSelect(p.id);
                      dragging.current = placements.filter(
                        (value) => ids.includes(value.id) && !value.locked,
                      );
                    }}
                    onDragMove={(e) => {
                      const node = e.target;
                      const x = (node.x() - ox) / scale,
                        y = (node.y() - oy) / scale;
                      const others = placements.filter(
                        (value) => !dragging.current.some((entry) => entry.id === value.id),
                      );
                      const nearest = (value: number, values: number[]) =>
                        values
                          .sort((a, b) => Math.abs(a - value) - Math.abs(b - value))
                          .find((n) => Math.abs(n - value) * scale <= 5);
                      guide.current = {
                        x: nearest(x, [event.width / 2, ...others.map((value) => value.x)]),
                        y: nearest(y, [event.height / 2, ...others.map((value) => value.y)]),
                      };
                      const nx = guide.current.x ?? x,
                        ny = guide.current.y ?? y;
                      node.position({ x: ox + nx * scale, y: oy + ny * scale });
                      for (const item of dragging.current) {
                        if (item.id === p.id) continue;
                        stage.current
                          ?.findOne((n: Konva.Node) => n.getAttr('placementId') === item.id)
                          ?.position({
                            x: ox + (item.x + nx - p.x) * scale,
                            y: oy + (item.y + ny - p.y) * scale,
                          });
                      }
                      guideX.current?.setAttrs({
                        visible: guide.current.x !== undefined,
                        points: [ox + nx * scale, oy, ox + nx * scale, sh - oy],
                      });
                      guideY.current?.setAttrs({
                        visible: guide.current.y !== undefined,
                        points: [ox, oy + ny * scale, sw - ox, oy + ny * scale],
                      });
                    }}
                    onDragEnd={(e) => {
                      const next = {
                        x:
                          guide.current.x ??
                          snapValue((e.target.x() - ox) / scale, snap ? grid : 0),
                        y:
                          guide.current.y ??
                          snapValue((e.target.y() - oy) / scale, snap ? grid : 0),
                      };
                      if (onChangeMany && dragging.current.length > 1)
                        onChangeMany(
                          dragging.current.map((item) => ({
                            id: item.id,
                            patch: { x: item.x + next.x - p.x, y: item.y + next.y - p.y },
                          })),
                        );
                      else onChange(p.id, next);
                      dragging.current = [];
                      guide.current = {};
                      guideX.current?.hide();
                      guideY.current?.hide();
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
                        stroke={selection.includes(p.id) ? '#507053' : undefined}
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
                        stroke={selection.includes(p.id) ? '#507053' : undefined}
                        strokeWidth={1.7}
                        dash={[4, 3]}
                      />
                    )}
                    <AnimatedFurniture placement={p} width={w} height={h} scale={scale} />
                    {p.tableNumber !== undefined && (
                      <Group
                        rotation={-p.rotation}
                        onDblClick={(e) => {
                          e.cancelBubble = true;
                          if (!locked)
                            setMenu({ id: p.id, x: e.evt.clientX, y: e.evt.clientY, number: true });
                        }}
                      >
                        <Rect
                          x={-Math.max(18, String(p.tableNumber).length * 7 + 8) / 2}
                          y={-8}
                          width={Math.max(18, String(p.tableNumber).length * 7 + 8)}
                          height={16}
                          fill="#fcfaf4"
                          stroke="#737c68"
                          strokeWidth={0.7}
                          cornerRadius={3}
                        />
                        <Text
                          x={-Math.max(18, String(p.tableNumber).length * 7 + 8) / 2}
                          y={-5}
                          width={Math.max(18, String(p.tableNumber).length * 7 + 8)}
                          text={String(p.tableNumber)}
                          fontSize={10}
                          fontStyle="bold"
                          align="center"
                          fill="#344537"
                        />
                      </Group>
                    )}
                  </Group>
                );
              })}
              <Line
                ref={guideX}
                visible={false}
                stroke="#9c743e"
                strokeWidth={1}
                dash={[5, 4]}
                listening={false}
              />
              <Line
                ref={guideY}
                visible={false}
                stroke="#9c743e"
                strokeWidth={1}
                dash={[5, 4]}
                listening={false}
              />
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
                measured.map((p, i) => (
                  <Circle
                    key={i}
                    x={ox + p.x * scale}
                    y={oy + p.y * scale}
                    radius={4}
                    fill="#934931"
                    listening={false}
                  />
                ))}
              {tool === 'measure' && measured.length === 2 && (
                <>
                  <Line
                    points={measured.flatMap((p) => [ox + p.x * scale, oy + p.y * scale])}
                    stroke="#934931"
                    strokeWidth={2}
                    dash={[6, 3]}
                    listening={false}
                  />
                  <Group
                    x={ox + ((measured[0].x + measured[1].x) / 2) * scale - 45}
                    y={oy + ((measured[0].y + measured[1].y) / 2) * scale - 28}
                    listening={false}
                  >
                    <Rect width={90} height={23} fill="#324c40" cornerRadius={3} />
                    <Text
                      text={measuredDistance}
                      width={90}
                      y={6}
                      fontSize={12}
                      align="center"
                      fill="#ffffff"
                    />
                  </Group>
                </>
              )}
            </Layer>
          </Stage>
        )}
        {width > 0 && (
          <RoomLighting
            event={event}
            placements={placements}
            width={sw}
            height={sh}
            ox={ox}
            oy={oy}
            scale={scale}
            camera={camera}
            evening={evening}
            active={active}
          />
        )}
        {(active || arrivalController) && (
          <RoomArrival
            event={event}
            active={active}
            ready={width > 0}
            width={sw}
            height={sh}
            ox={ox}
            oy={oy}
            scale={scale}
            controller={arrivalController}
            onObjects={objectPhase}
          />
        )}
        {menu &&
          menuPlacement &&
          !locked &&
          createPortal(
            <div
              ref={menuRef}
              className="canvas-context-menu"
              role="dialog"
              aria-label={`Edit ${itemById(menuPlacement.itemId).name}`}
              style={{
                left: 12,
                top: 12,
              }}
              onWheel={(event) => event.stopPropagation()}
              onTouchMove={(event) => event.stopPropagation()}
            >
              <div className="context-menu-heading">
                <div>
                  <small>
                    {menuPlacement.tableNumber !== undefined
                      ? `Table ${menuPlacement.tableNumber}`
                      : 'Selected item'}
                  </small>
                  <strong>{itemById(menuPlacement.itemId).name}</strong>
                </div>
                <button type="button" aria-label="Close item editor" onClick={() => setMenu(null)}>
                  ×
                </button>
              </div>
              <button
                type="button"
                className="button small secondary"
                onClick={() => action(() => onChange(menu.id, { locked: !menuPlacement.locked }))}
              >
                {menuPlacement.locked ? 'Unlock item' : 'Lock item'}
              </button>
              <fieldset disabled={menuPlacement.locked}>
                {isDiningTable(menuPlacement.itemId) && (
                  <TablePlacementControls
                    placement={menuPlacement}
                    placements={placements}
                    onChange={(patch) => onChange(menu.id, patch)}
                    onSwap={onSwapNumber ? (number) => onSwapNumber(menu.id, number) : undefined}
                  />
                )}
                <span>Quick actions</span>
                <div className="context-actions" role="menu" aria-label="Item actions">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() =>
                      action(() =>
                        onChange(menu.id, {
                          rotation: normalizeAngle(menuPlacement.rotation - 90),
                        }),
                      )
                    }
                  >
                    ↶ Rotate left
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() =>
                      action(() =>
                        onChange(menu.id, {
                          rotation: normalizeAngle(menuPlacement.rotation + 90),
                        }),
                      )
                    }
                  >
                    ↷ Rotate right
                  </button>
                  {onDuplicate && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => action(() => onDuplicate(menu.id))}
                    >
                      ＋ Duplicate
                    </button>
                  )}
                  {onRemove && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => action(() => onRemove(menu.id))}
                    >
                      × Remove
                    </button>
                  )}
                  {onArrange && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={placements.at(-1)?.id === menu.id}
                        onClick={() => action(() => onArrange(menu.id, 'front'))}
                      >
                        Bring to front
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={placements[0]?.id === menu.id}
                        onClick={() => action(() => onArrange(menu.id, 'back'))}
                      >
                        Send to back
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={placements.at(-1)?.id === menu.id}
                        onClick={() => action(() => onArrange(menu.id, 'forward'))}
                      >
                        Move forward
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        disabled={placements[0]?.id === menu.id}
                        onClick={() => action(() => onArrange(menu.id, 'backward'))}
                      >
                        Move backward
                      </button>
                    </>
                  )}
                </div>
                {hasChairs(menuPlacement.itemId) && (
                  <div className="context-finishes" role="menu" aria-label="Chair colors">
                    <span>Chair colors</span>
                    <div>
                      {chairPresets.map((preset) => (
                        <button
                          type="button"
                          key={preset.name}
                          role="menuitemradio"
                          aria-label={`Use ${preset.name} chairs`}
                          aria-checked={
                            (menuPlacement.chairColor ?? chairPresets[0].frame) === preset.frame &&
                            (menuPlacement.cushionColor ?? chairPresets[0].cushion) ===
                              preset.cushion
                          }
                          onClick={() =>
                            action(() =>
                              onChange(menu.id, {
                                chairColor: preset.frame,
                                cushionColor: preset.cushion,
                              }),
                            )
                          }
                        >
                          <i style={{ background: preset.frame }} />
                          {preset.name}
                        </button>
                      ))}
                    </div>
                    {onEditChairColors && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => action(onEditChairColors)}
                      >
                        Custom chair colors…
                      </button>
                    )}
                  </div>
                )}
                {hasFabric(menuPlacement.itemId) && (
                  <div className="context-finishes" role="menu" aria-label="Fabric colors">
                    <span>Fabric color</span>
                    <div>
                      {(
                        Object.entries(finishes) as [NonNullable<Placement['finish']>, string][]
                      ).map(([name, color]) => (
                        <button
                          type="button"
                          key={name}
                          role="menuitemradio"
                          aria-label={`Use ${name} fabric`}
                          title={name}
                          aria-checked={
                            !menuPlacement.customColor && (menuPlacement.finish ?? 'Ivory') === name
                          }
                          onClick={() =>
                            action(() =>
                              onChange(menu.id, { finish: name, customColor: undefined }),
                            )
                          }
                        >
                          <i style={{ backgroundColor: color }} />
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </fieldset>
            </div>,
            document.body,
          )}
      </div>
    </div>
  );
}
