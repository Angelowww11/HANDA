import gsap from 'gsap';
import { motionReduced } from '../services/motionPreference';
let stop: (() => void) | undefined;
export function preparePlanCarry() {
  stop?.();
  if (motionReduced()) return () => {};
  const source = document.querySelector<HTMLCanvasElement>('.brief-live-plan');
  if (!source) return () => {};
  const rect = source.getBoundingClientRect();
  if (!rect.width || rect.bottom < 0 || rect.top > innerHeight) return () => {};
  const image = new Image(); image.src = source.toDataURL('image/png'); image.alt = '';
  Object.assign(image.style, { position:'fixed', left:`${rect.left}px`, top:`${rect.top}px`,
    width:`${rect.width}px`, height:`${rect.height}px`, zIndex:'150', pointerEvents:'none', transformOrigin:'0 0' });
  let tween: gsap.core.Tween | undefined;
  const clear = () => { tween?.kill(); image.remove(); };
  stop = clear;
  return () => {
    const destination = document.querySelector('.review-mini-plan canvas');
    if (!destination) return clear();
    const target = destination.getBoundingClientRect();
    document.body.append(image);
    tween = gsap.to(image, { x:target.left - rect.left, y:target.top - rect.top,
      scaleX:target.width / rect.width, scaleY:target.height / rect.height, duration:.7,
      ease:'power3.inOut', onComplete:clear });
  };
}
