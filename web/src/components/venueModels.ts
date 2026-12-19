import * as T from 'three';
import { chairSize, finishes, roundTop, banquetTop, isDiningTable } from '../domain/catalog';
import { roomZones } from '../domain/geometry';
import type { EventRecord, Placement } from '../domain/types';
import { diningChairPoses } from './furniture-art';

// Local models use metres. Map floor coordinates to X/Z, and height to Y.
function pleatedLinen() {
  const geometry = new T.CylinderGeometry(0.98, 1, 1, 112, 4, true);
  const attr = geometry.getAttribute('position');
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      z = attr.getZ(i),
      y = attr.getY(i);
    const factor = 1 + 0.028 * Math.cos(28 * Math.atan2(x, z)) * (0.5 - y);
    attr.setXYZ(i, x * factor, y, z * factor);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function furnish(scene: T.Scene, event: EventRecord) {
  const shapes = {
    box: new T.BoxGeometry(),
    pole: new T.CylinderGeometry(1, 1, 1, 8),
    round: new T.CylinderGeometry(1, 1, 1, 32),
    ball: new T.SphereGeometry(1, 8, 5),
    bloom: new T.DodecahedronGeometry(1),
    cloth: pleatedLinen(),
    cup: new T.CylinderGeometry(1, 0.58, 1, 10),
    ring: new T.TorusGeometry(1, 0.038, 6, 32),
  };
  type Shape = keyof typeof shapes;
  const batches = new Map<Shape, { matrix: T.Matrix4; color: T.Color }[]>();
  let origin = new T.Matrix4();
  const frame = (x: number, y: number, z: number, angle = 0) =>
    new T.Matrix4().makeRotationY(-angle).setPosition(x, y, z);
  const add = (
    key: Shape,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tilt = 0,
    roll = 0,
  ) => {
    const list = batches.get(key) ?? [];
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(tilt, 0, roll))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    list.push({ matrix: m.premultiply(origin), color: new T.Color(color) });
    batches.set(key, list);
  };
  const brass = '#bc9253',
    porcelain = '#fffcf2',
    wood = '#775139',
    green = '#567551';
  const flowers = (x: number, y: number, z: number, size: number, count: number) => {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = size * Math.sqrt(i / count);
      const u = x + r * Math.cos(a),
        v = z + r * Math.sin(a),
        height = y + 0.48 * (size - r);
      add(
        'ball',
        i % 2 ? green : '#879772',
        u,
        height - 0.05,
        v,
        0.38 * size,
        0.15 * size,
        0.65 * size,
        Math.sin(a),
        a,
      );
      const petal = i % 3 === 0 ? '#eab2aa' : porcelain;
      add(
        'bloom',
        i % 3 === 0 ? '#c77a77' : '#e4cda7',
        u,
        height,
        v,
        0.19 * size,
        0.26 * size,
        0.19 * size,
        a,
      );
      for (let j = 0; j < 6; j++) {
        const t = a + (Math.PI * j) / 3;
        add(
          'bloom',
          petal,
          u + 0.17 * size * Math.cos(t),
          height + 0.025 * size * Math.sin(t),
          v + 0.17 * size * Math.sin(t),
          0.155 * size,
          0.225 * size,
          0.155 * size,
          0.3 * Math.sin(t),
          -0.3 * Math.cos(t),
        );
      }
    }
  };
  function chair(p: Placement) {
    const gold = p.chairColor || brass,
      seat = p.cushionColor || '#f4e9ce',
      w = chairSize.width,
      d = chairSize.depth;
    add('box', gold, 0, 0.425, 0, w, 0.047, d);
    add('box', seat, 0, 0.468, -0.013, w - 0.012, 0.052, d - 0.034);
    for (const side of [-1, 1]) {
      const x = side * (w / 2 - 0.025);
      add('pole', gold, x, 0.215, -0.171, 0.017, 0.43, 0.017, 0.05);
      add('pole', gold, x, 0.455, 0.178, 0.018, 0.91, 0.018);
      add('ball', gold, x, 0.919, 0.178, 0.026, 0.029, 0.026);
      add('box', gold, x, 0.17, 0, 0.018, 0.02, 0.35);
      for (const y of [0.55, 0.81, 0.89]) add('ball', gold, x, y, 0.178, 0.022, 0.027, 0.022);
    }
    for (const y of [0.55, 0.8, 0.877]) add('box', gold, 0, y, 0.18, w - 0.04, 0.022, 0.022);
    for (let i = -2; i <= 2; i++) add('pole', gold, i * 0.055, 0.68, 0.18, 0.009, 0.25, 0.009);
    add('box', gold, 0, 0.19, -0.17, w - 0.05, 0.024, 0.018);
  }
  function linen(w: number, d: number, color: string) {
    add('box', color, 0, 0.408, 0, w, 0.72, d);
    add('box', porcelain, 0, 0.765, 0, w + 0.012, 0.018, d + 0.012);
    for (let side of [-1, 1])
      for (let i = 0; i < w / 0.11; i++)
        add('pole', color, i * 0.11 - w / 2 + 0.05, 0.398, (side * d) / 2, 0.052, 0.69, 0.023);
  }
  function dining(p: Placement, color: string) {
    if (p.itemId === 'round-set') {
      add('cloth', color, 0, 0.397, 0, roundTop / 2, 0.715, roundTop / 2);
      add('round', color, 0, 0.755, 0, roundTop / 2, 0.035, roundTop / 2);
    } else linen(banquetTop.width, banquetTop.depth, color);
    add('round', brass, 0, 0.797, 0, 0.126, 0.05, 0.126);
    add('cup', brass, 0, 0.896, 0, 0.103, 0.16, 0.103);
    flowers(0, 1, 0, 0.207, 14);
    for (const x of [-0.235, 0.235]) {
      add('pole', porcelain, x, 0.894, 0, 0.023, 0.2, 0.023);
      add('round', brass, x, 0.79, 0, 0.042, 0.028, 0.042);
      add('ball', '#edb551', x, 1.016, 0, 0.009, 0.023, 0.009);
    }
    const parent = origin;
    for (const pose of diningChairPoses(p)) {
      origin = parent.clone().multiply(frame(pose.x, 0, pose.y, pose.angle));
      chair(p);
      add('round', brass, 0, 0.785, -0.44, 0.146, 0.012, 0.146);
      add('round', porcelain, 0, 0.798, -0.44, 0.13, 0.02, 0.13);
      add('box', p.cushionColor || '#a1ad92', 0, 0.821, -0.44, 0.071, 0.022, 0.19, 0, 0.04);
      add('box', brass, 0, 0.834, -0.44, 0.073, 0.005, 0.024);
      for (const side of [-1, 1]) add('box', brass, side * 0.163, 0.79, -0.44, 0.014, 0.009, 0.167);
      add('pole', brass, 0.145, 0.833, -0.58, 0.005, 0.12, 0.005);
      add('cup', '#b5c7c6', 0.145, 0.917, -0.58, 0.036, 0.074, 0.036);
      add('round', brass, 0.145, 0.782, -0.58, 0.03, 0.006, 0.03);
      add('round', brass, 0.145, 0.956, -0.58, 0.037, 0.003, 0.037);
    }
    origin = parent;
  }
  const w = event.width,
    h = event.height;
  add('box', '#d2b79a', w / 2, -0.08, h / 2, w, 0.155, h);
  for (let i = 0; i < h / 0.34; i++) {
    add(
      'box',
      ['#d9c2a8', '#dfc8ae', '#e1cbb5'][i % 3],
      w / 2,
      -0.005,
      i * 0.34 + 0.17,
      w,
      0.01,
      0.334,
    );
  }
  for (let i = 0; i < Math.floor(w / 2); i++) {
    const x = i * 2 + 1;
    add('box', '#f4efe1', x, 1.9, 0.018, 1.68, 3.1, 0.035);
    for (const side of [-1, 1])
      add('box', '#c4ae89', x + 0.65 * side, 1.9, 0.052, 0.018, 2.6, 0.022);
    for (const y of [0.6, 3.2]) add('box', '#c4ae89', x, y, 0.052, 1.32, 0.018, 0.022);
  }
  add('box', '#eee6d6', w / 2, 1.85, -0.12, w, 0.235 + 3.5, 0.2);
  for (let i = 0; i < w; i += 2) {
    add('box', '#e9dbc1', i, 1.8, 0, 0.13, 3.6, 0.14);
    add('box', '#fff9e9', i, 2.2, 0.12, 0.06, 0.48, 0.085);
    add('box', brass, i, 1.92, 0.1, 0.09, 0.092, 0.11);
  }
  for (const y of [0.1, 3.46, 3.58]) add('box', '#c2ac89', w / 2, y, 0.03, w, 0.055, 0.08);
  for (const zone of roomZones(w, h, event.zones)) {
    add(
      'box',
      zone.id === 'entrance' ? '#849777' : '#c2856b',
      zone.x + zone.width / 2,
      0.008,
      zone.y + zone.height / 2,
      zone.width,
      0.015,
      zone.height,
    );
  }
  for (const p of event.placements) {
    const color = p.customColor || (p.finish && finishes[p.finish]) || '#ede2cd';
    origin = frame(p.x, 0, p.y, T.MathUtils.degToRad(p.rotation));
    if (isDiningTable(p.itemId)) dining(p, color);
    else if (p.itemId === 'chair') chair(p);
    else if (p.itemId === 'buffet') {
      linen(banquetTop.width, banquetTop.depth, color);
      for (const x of [-0.77, 0, 0.77]) {
        add('box', '#999995', x, 0.895, 0, 0.59, 0.17, 0.36);
        add('ball', '#dad8cc', x, 0.99, 0, 0.31, 0.09, 0.19);
        add('box', brass, x, 1.082, 0, 0.13, 0.035, 0.04);
      }
    } else if (p.itemId === 'cake') {
      add('cloth', color, 0, 0.4, 0, 0.49, 0.75, 0.49);
      add('round', brass, 0, 0.798, 0, 0.31, 0.035, 0.31);
      for (let i = 0; i < 3; i++) {
        const r = 0.25 - 0.055 * i;
        add('round', porcelain, 0, 0.898 + i * 0.166, 0, r, 0.165, r);
        add('round', brass, 0, 0.83 + i * 0.166, 0, r + 0.002, 0.018, r + 0.002);
      }
      flowers(0, 1.34, 0, 0.1, 7);
    } else if (p.itemId === 'arch') {
      add('ring', brass, 0, 1.36, 0, 1.64, 1.32, 1);
      for (const sign of [-1, 1]) {
        add('box', brass, sign * 1.32, 0.06, 0, 0.45, 0.12, 0.84);
        add('pole', brass, sign * 1.32, 0.38, 0, 0.035, 0.62, 0.035);
      }
      for (let i = 0; i <= 24; i++) {
        const a = i * 0.164 - 0.32;
        flowers(
          1.64 * Math.cos(a),
          1.37 + 1.31 * Math.sin(a),
          0.02,
          0.22 + 0.045 * Math.sin(i),
          10,
        );
      }
    } else if (p.itemId === 'stage') {
      add('box', '#443c35', 0, 0.21, 0, 4, 0.42, 2);
      for (let i = 0; i < 4; i++)
        add('box', '#917560', i % 2 ? 1 : -1, 0.43, i < 2 ? -0.5 : 0.5, 1.99, 0.04, 0.99);
      for (let i = 0; i < 50; i++)
        add('pole', color, -1.96 + i * 0.08, 0.206, 0.972, 0.04, 0.41, 0.028);
    } else if (p.itemId === 'lectern') {
      add('box', wood, 0, 0.03, 0, 0.61, 0.06, 0.51);
      add('box', wood, 0, 0.53, 0, 0.42, 1, 0.34);
      add('box', brass, 0, 0.69, 0.175, 0.32, 0.38, 0.012);
      add('box', wood, 0, 1.06, 0, 0.64, 0.055, 0.46, -0.22);
      add('pole', '#353535', 0.15, 1.2, 0, 0.012, 0.35, 0.012, -0.38);
    } else {
      const drape = p.itemId === 'drape',
        span = drape ? 3 : 2.4;
      for (const sign of [-1, 1]) {
        add('box', brass, sign * (span / 2 - 0.1), 0.028, 0, 0.18, 0.055, 0.48);
        add('pole', brass, sign * (span / 2 - 0.03), 1.29, 0, 0.03, 2.58, 0.03);
      }
      add('box', brass, 0, 2.56, 0, span, 0.046, 0.048);
      add('box', color, 0, 1.29, 0, span - 0.08, 2.49, 0.04);
      if (drape)
        for (let i = 0; i < 27; i++)
          add('pole', color, (i - 13) * 0.108, 1.29, 0.02, 0.058, 2.49, 0.071);
      else for (const sign of [-1, 1]) flowers(sign * 0.95, 2.47, 0.055, 0.16, 8);
    }
  }
  const material = new T.MeshStandardMaterial({ roughness: 0.78, side: T.DoubleSide });
  const meshes: T.InstancedMesh[] = [];
  for (const [shape, instances] of batches) {
    const mesh = new T.InstancedMesh(shapes[shape], material, instances.length);
    instances.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    meshes.push(mesh);
  }
  return () => {
    for (const m of meshes) m.dispose();
    Object.values(shapes).forEach((g) => g.dispose());
    material.dispose();
  };
}
