import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { furnish } from './venueModels';
import { diningChairPoses } from './furniture-art';
import type { EventRecord } from '../domain/types';

export function mountRoom(host: HTMLDivElement, event: EventRecord, reduced: boolean) {
  const renderer = new T.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: 'low-power',
  });
  const canvas = renderer.domElement;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute(
    'aria-label',
    '3D view of ' + event.name + ' with ' + event.placements.length + ' placements',
  );
  host.append(canvas);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(44, 1, 0.035, 1200);
  const w = event.width,
    h = event.height;
  const controls = new OrbitControls(camera, canvas);
  controls.minDistance = 0.35;
  controls.maxDistance = 800;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.enableDamping = false;
  controls.enablePan = false;
  const daylight = new T.HemisphereLight(0xfff6eb, 0xd7bb9f, 1.68);
  const sun = new T.DirectionalLight(0xffeed9, 2.1);
  sun.position.set(w * 0.1, 15, h * 0.86);
  sun.target.position.set(w / 2, 0, h / 2);
  sun.castShadow = true;
  const bound = Math.max(w, h) * 0.86;
  Object.assign(sun.shadow.camera, {
    left: -bound,
    right: bound,
    top: bound,
    bottom: -bound,
    near: 0.05,
    far: 260,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.setScalar(host.clientWidth < 600 ? 1024 : 2048);
  sun.shadow.bias = -0.00025;
  sun.shadow.normalBias = 0.012;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
  scene.background = new T.Color('#e3e6df');
  scene.add(daylight, sun, sun.target);
  const dispose = furnish(scene, event);
  const centre = new T.Vector3(w / 2, 0.5, h / 2);
  let frame = 0,
    moving = false,
    current = 'overview';
  function paint() {
    renderer.render(scene, camera);
    canvas.dataset.calls = String(renderer.info.render.calls);
    canvas.dataset.triangles = String(renderer.info.render.triangles);
  }
  const redraw = () => {
    if (!moving && !frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        paint();
      });
  };
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    moving = false;
  }
  function viewpoint(mode: string) {
    stop();
    current = mode;
    canvas.dataset.view = mode;
    const focus = event.placements.find((p) => p.id === mode);
    const pose = focus && diningChairPoses(focus)[0];
    if (mode === 'tour' && !reduced) {
      moving = true;
      const start = performance.now();
      const advance = (time: number) => {
        const t = Math.min(1, (time - start) / 6000),
          p = (1 - Math.cos(Math.PI * t)) / 2;
        camera.position.set(w / 2, 1.61 + p * 4.6, h * (0.98 - 0.4 * p));
        controls.target.set(w / 2, 1.15, h * 0.22);
        controls.update();
        paint();
        if (t < 1) frame = requestAnimationFrame(advance);
        else stop();
      };
      frame = requestAnimationFrame(advance);
      return;
    }
    if (mode === 'entrance') {
      camera.position.set(w / 2, 1.63, h - 0.05);
      controls.target.set(w / 2, 1.13, h * 0.25);
    } else if (focus && pose) {
      const a = T.MathUtils.degToRad(focus.rotation),
        c = Math.cos(a),
        s = Math.sin(a);
      camera.position.set(
        focus.x + pose.x * c - pose.y * s,
        1.27,
        focus.y + pose.x * s + pose.y * c,
      );
      controls.target.set(focus.x, 1.075, focus.y);
    } else {
      const distance = Math.max((w + 0.7) / camera.aspect, h + 3) * 1.54;
      camera.position
        .copy(centre)
        .addScaledVector(new T.Vector3(0.13, 0.77, 0.84).normalize(), distance);
      controls.target.copy(centre);
    }
    controls.update();
    redraw();
  }
  const resize = () => {
    const { clientWidth: x, clientHeight: y } = host;
    if (!x || !y) return;
    renderer.setSize(x, y, false);
    camera.aspect = x / y;
    camera.updateProjectionMatrix();
    if (current === 'overview') viewpoint(current);
    else redraw();
  };
  controls.addEventListener('change', redraw);
  controls.addEventListener('start', () => {
    stop();
    redraw();
  });
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  return {
    viewpoint,
    adjust(action: string) {
      stop();
      const v = camera.position.clone().sub(controls.target);
      if (action === 'left' || action === 'right')
        v.applyAxisAngle(new T.Vector3(0, 1, 0), action === 'left' ? -0.23 : 0.23);
      else v.multiplyScalar(action === 'near' ? 0.78 : 1.28);
      camera.position.copy(controls.target).add(v);
      controls.update();
      redraw();
    },
    destroy() {
      stop();
      observer.disconnect();
      controls.dispose();
      sun.shadow.dispose();
      dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
