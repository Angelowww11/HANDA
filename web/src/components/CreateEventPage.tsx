import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { EventRecord } from '../domain/types';
import { occasionStyle } from '../domain/occasion';
import { EventForm } from './EventForm';
import { EventPhoto } from './EventPhoto';
import { readFormDraft } from '../services/formDraft';

export function CreateEventPage({
  onSave,
  onCancel,
  event,
  onDraftChange,
}: {
  onSave: (event: EventRecord) => void;
  onCancel: () => void;
  event?: EventRecord;
  onDraftChange?: (event: EventRecord) => void;
}) {
  const [initialEvent] = useState(event);
  const [submitting, setSubmitting] = useState(false);
  const locked = submitting || !!initialEvent?.submissionReference;
  const [occasion, setOccasion] = useState(() => {
    if (event) return event.type;
    try {
      const selected = sessionStorage.getItem('handa.occasion-intent');
      return selected &&
        ['Wedding', 'Debut', 'Birthday', 'Corporate', 'Family gathering'].includes(selected)
        ? selected
        : (readFormDraft()?.draft.type ?? 'Wedding');
    } catch {
      return 'Wedding';
    }
  });
  useEffect(() => {
    sessionStorage.removeItem('handa.occasion-intent');
  }, []);
  return (
    <div className="create-event-page">
      <div className="create-topline">
        <a className="text-button" href="#home">
          <ArrowLeft size={16} /> Back to Alberto’s website
        </a>
        <button className="text-button" type="button" onClick={onCancel}>
          My events
        </button>
      </div>
      <header className="create-intro" style={occasionStyle({ type: occasion })}>
        <div className="create-intro-copy">
          <span className="eyebrow">YOUR NEXT OCCASION</span>
          <h1>Tell us what you imagine.</h1>
          <p>A few details. A little inspiration. The start of something beautiful.</p>
          <span className="create-occasion-hint">Choose a picture to start with an occasion.</span>
        </div>
        <div className="create-photo-strip" role="group" aria-label="Choose an occasion">
          {(['Wedding', 'Debut', 'Birthday'] as const).map((type) => (
            <button
              type="button"
              disabled={locked}
              key={type}
              aria-pressed={occasion === type}
              aria-label={`Choose ${type}`}
              onClick={() => setOccasion(type)}
            >
              <EventPhoto type={type} />
              <span>{type}</span>
            </button>
          ))}
        </div>
      </header>
      <button
        type="button"
        className="text-button create-additional-occasion"
        disabled={locked}
        onClick={() => setOccasion('Family gathering')}
      >
        Choose Family gathering
      </button>
      <EventForm
        event={initialEvent}
        onDraftChange={onDraftChange}
        onBusyChange={setSubmitting}
        isNew
        variant="page"
        onSave={onSave}
        selectedOccasion={occasion}
        onOccasionChange={setOccasion}
      />
    </div>
  );
}
