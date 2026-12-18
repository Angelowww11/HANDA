import { useLayoutEffect, useRef } from 'react';
import { useMotionPreference } from '../services/motionPreference';
import { EventPhoto } from './EventPhoto';

const order = ['Wedding', 'Debut', 'Birthday', 'Corporate', 'Family gathering'];

// Keep a decoded photograph behind the incoming print. Move the two crops as a
// single strip, so the frame stays filled even over a slow connection.
export function BriefPhotograph({
  type,
  picture,
  featured = false,
}: {
  type: string;
  picture?: string;
  featured?: boolean;
}) {
  const reduced = useMotionPreference();
  const frame = useRef<HTMLDivElement>(null);
  const previous = useRef<{ key: string; rank: number; node: HTMLImageElement } | null>(null);
  const key = picture ?? type;
  useLayoutEffect(() => {
    const host = frame.current!;
    const image = host.querySelector('img')!;
    const old = previous.current;
    const rank = picture ? order.length : order.indexOf(type);
    const remember = () => {
      previous.current = { key, rank, node: image };
    };
    if (!old || old.key === key || reduced || !host.offsetWidth) {
      remember();
      return;
    }
    let disposed = false;
    const print = document.createElement('div');
    print.style.backgroundImage =
      'url(' + JSON.stringify(old.node.currentSrc || old.node.src) + ')';
    const backwards = featured
      ? document.documentElement.dataset.slideDirection === 'back'
      : rank < old.rank;
    print.className = 'brief-previous-print';
    print.setAttribute('aria-hidden', 'true');
    host.append(print);
    const runs: Animation[] = [];
    const release = () => {
      disposed = true;
      runs.forEach((a) => a.cancel());
      print.remove();
      image.style.visibility = '';
      delete host.dataset.exchange;
    };
    image.style.visibility = 'hidden';
    const play = () => {
      if (disposed) return;
      remember();
      const sign = backwards ? -1 : 1;
      const distance = host.clientWidth;
      if (!image.naturalWidth || !distance || !image.animate) {
        release();
        return;
      }
      const timing: KeyframeAnimationOptions = {
        duration: 480,
        easing: 'cubic-bezier(.65,0,.22,1)',
        fill: 'both',
      };
      host.dataset.exchange = sign === 1 ? 'next' : 'previous';
      image.style.visibility = '';
      runs.push(
        print.animate(
          [{ transform: 'translateX(0)' }, { transform: 'translateX(' + -sign * distance + 'px)' }],
          timing,
        ),
        image.animate(
          [
            { transform: 'translateX(' + sign * (distance - 1) + 'px)' },
            { transform: 'translateX(0)' },
          ],
          timing,
        ),
      );
      void runs[1].finished.then(release, () => {});
    };
    void image.decode().then(play, play);
    return release;
  }, [key, reduced, featured, type, picture]);
  return (
    <div ref={frame} className={featured ? 'hero-photo' : 'event-preview-photo'}>
      {picture ? (
        <img key={key} src={picture} alt="Your chosen event inspiration" />
      ) : (
        <EventPhoto key={key} type={type} priority />
      )}
      {!featured && <span>{picture ? 'Your inspiration' : 'Illustrative event photo'}</span>}
    </div>
  );
}
