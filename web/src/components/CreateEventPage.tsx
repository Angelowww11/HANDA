import { ArrowLeft } from 'lucide-react';
import type { EventRecord } from '../domain/types';
import { EventForm } from './EventForm';

export function CreateEventPage({
  onSave,
  onCancel,
}: {
  onSave: (event: EventRecord) => void;
  onCancel: () => void;
}) {
  return (
    <div className="create-event-page">
      <div className="create-topline">
        <button className="text-button" type="button" onClick={onCancel}>
          <ArrowLeft size={16} /> Back to events
        </button>
        <span>Made for your occasion</span>
      </div>
      <header className="create-intro">
        <h1>Tell us what you imagine.</h1>
        <p>A few details. A little inspiration. The start of something beautiful.</p>
      </header>
      <EventForm isNew variant="page" onSave={onSave} />
    </div>
  );
}
