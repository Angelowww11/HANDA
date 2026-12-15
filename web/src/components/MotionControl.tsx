import { Pause, Play } from 'lucide-react';
import { setMotionReduced, useMotionPreference } from '../services/motionPreference';

export function MotionControl() {
  const reduced = useMotionPreference();
  return (
    <button
      className="motion-control"
      type="button"
      aria-pressed={reduced}
      onClick={() => setMotionReduced(!reduced)}
      aria-label={reduced ? 'Resume animations' : 'Pause animations'}
    >
      {reduced ? <Play size={12} /> : <Pause size={12} />}
      <span>{reduced ? 'Motion paused' : 'Pause motion'}</span>
    </button>
  );
}
