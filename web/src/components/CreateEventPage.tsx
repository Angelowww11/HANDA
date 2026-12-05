import { ArrowLeft, ArrowRight, Camera, LayoutGrid, Sparkles } from 'lucide-react';
import type { EventRecord } from '../domain/types';
import { EventForm } from './EventForm';

type Props = {
  onSave: (event: EventRecord) => void;
  onCancel: () => void;
};

export function CreateEventPage({ onSave, onCancel }: Props) {
  return (
    <div className="create-event-page">
      <div className="create-topline">
        <button className="text-button" type="button" onClick={onCancel}>
          <ArrowLeft size={16} /> Back to events
        </button>
        <span>NEW CELEBRATION</span>
      </div>
      <header className="create-hero">
        <div className="create-hero-copy">
          <span className="eyebrow">YOUR EVENT STARTS HERE</span>
          <h1>Tell us what you imagine.</h1>
          <p>
            Gather the details, colors, and pictures for your event. Then shape the room in the
            design studio.
          </p>
          <div className="create-hero-steps" aria-label="Planning steps">
            <span>
              <b>01</b> Share your ideas
            </span>
            <ArrowRight size={15} aria-hidden="true" />
            <span>
              <b>02</b> Design the room
            </span>
            <ArrowRight size={15} aria-hidden="true" />
            <span>
              <b>03</b> Review the offer
            </span>
          </div>
        </div>
        <div className="create-hero-art" aria-hidden="true">
          <img src="./images/wedding-hero.png" alt="" />
          <span className="create-hero-art-label">A celebration made yours</span>
        </div>
      </header>
      <div className="create-form-layout">
        <EventForm isNew variant="page" onSave={onSave} />
        <aside className="create-summary">
          <span className="eyebrow">THE NEXT STEPS</span>
          <h2>Your ideas, in one place.</h2>
          <p>The brief starts your event. You can update it before you accept an offer.</p>
          <div>
            <Sparkles size={19} />
            <span>
              <strong>Make it personal</strong>Choose a palette or enter your exact colors.
            </span>
          </div>
          <div>
            <Camera size={19} />
            <span>
              <strong>Show what you like</strong>Add pictures and explain the details you want.
            </span>
          </div>
          <div>
            <LayoutGrid size={19} />
            <span>
              <strong>See the room</strong>Move real size catalog items in the 2D plan.
            </span>
          </div>
          <p className="create-summary-foot">
            Your event and pictures stay in this browser while this prototype runs.
          </p>
        </aside>
      </div>
    </div>
  );
}
