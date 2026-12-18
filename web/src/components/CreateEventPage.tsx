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
          <p>Choose a picture or select another occasion in the form.</p>
        </div>
        <div className="create-photo-strip" role="group" aria-label="Choose an occasion">
          {(['Wedding', 'Debut', 'Birthday', 'Corporate', 'Family gathering'] as const).map(
            (type) => (
              <button
                type="button"
                disabled={locked}
                key={type}
                aria-pressed={occasion === type}
                aria-label={`Choose ${type}`}
                onClick={() => setOccasion(type)}
              >
                <EventPhoto type={type} />
                <span>{type === 'Family gathering' ? 'Family' : type}</span>
              </button>
            ),
          )}
        </div>
      </header>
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
