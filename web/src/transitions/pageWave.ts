/** A viewport sibling keeps fixed controls and the live canvas in their own coordinate system. */
export function pageWave(effect: string, back: boolean, surface?: HTMLElement) {
  const host = document.createElement('div');
  host.className = 'handa-page-wave';
  host.dataset.variant = effect;
  host.setAttribute('aria-hidden', 'true');
  Object.assign(host.style, {
    position: 'fixed',
    inset: '0',
    zIndex: '1150',
    pointerEvents: 'none',
    overflow: 'hidden',
    contain: 'strict',
  });
  if (surface) {
    const box = surface.getBoundingClientRect();
    Object.assign(host.style, {
      inset: 'auto',
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
      height: `${Math.min(box.height, innerHeight - box.top)}px`,
    });
  }
  const lateral = effect === 'gallery' || effect === 'folio';
  const sign = (back ? -1 : 1) * (effect === 'folio' ? -1 : 1);
  const layers: SVGSVGElement[] = [];
  const animations: Animation[] = [];
  for (const color of ['#dce2d9', effect === 'unfold' ? '#232520' : '#f4f1e8']) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('preserveAspectRatio', 'none');
    Object.assign(svg.style, {
      position: 'absolute',
      inset: '0',
      width: '100%',
      height: '100%',
      overflow: 'visible',
      willChange: 'transform',
    });
    const path = document.createElementNS(svg.namespaceURI, 'path');
    path.setAttribute('fill', color);
    path.setAttribute(
      'd',
      lateral
        ? 'M-14 -2 C8 24 -30 65 -14 102 L114 102 C94 74 135 35 114 -2 Z'
        : 'M-2 -14 C24 8 65 -30 102 -14 L102 114 C74 94 35 135 -2 114 Z',
    );
    svg.append(path);
    host.append(svg);
    layers.push(svg);
  }
  const position = (value: number) =>
    lateral ? `translateX(${value * sign}%)` : `translateY(${value * sign}%)`;
  layers.forEach((layer) => (layer.style.transform = position(-140)));
  document.body.append(host);
  let stopped = false;
  const travel = async (from: number, to: number, duration: number, outgoing = false) => {
    if (stopped) return;
    host.dataset.phase = outgoing ? 'uncover' : 'cover';
    await Promise.all(
      layers.map((layer, index) => {
        const animation = layer.animate(
          [{ transform: position(from) }, { transform: position(to) }],
          {
            duration,
            delay: (outgoing ? 1 - index : index) * 32,
            easing: 'cubic-bezier(.65,0,.25,1)',
            fill: 'both',
          },
        );
        animations.push(animation);
        return animation.finished.catch(() => undefined);
      }),
    );
  };
  return {
    cover: () => travel(-140, 0, surface ? 130 : 285),
    uncover: () => travel(0, 140, surface ? 190 : 355, true),
    stop() {
      stopped = true;
      animations.forEach((animation) => animation.cancel());
      host.remove();
    },
  };
}
