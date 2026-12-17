import { useId } from 'react';
import type { EventRecord } from '../domain/types';
import './ai-event-preview-placeholder.css';

/** Presentation only. This component does not generate, upload, or save an image. */
export function AIEventPreviewPlaceholder({
  event,
  pictureCount,
}: {
  event: EventRecord;
  pictureCount: number;
}) {
  const id = useId();
  const wishes =
    event.designRequest?.trim() ||
    event.referenceNotes?.trim() ||
    event.motif?.trim() ||
    'Your style and event details';

  return (
    <section className="ai-event-placeholder span-2" aria-labelledby={`${id}-title`}>
      <header className="ai-event-placeholder-heading">
        <h3 id={`${id}-title`}>AI event preview</h3>
        <span className="ai-event-placeholder-status">Concept only</span>
      </header>
      <div className="ai-event-placeholder-canvas">
        <span className="ai-event-placeholder-caption">A future view</span>
        <p>
          Your event,
          <br />
          <em>imagined.</em>
        </p>
        <span>No image generated</span>
      </div>
      <p className="ai-event-placeholder-description">
        A place for a future AI image based on your wishes, chosen pictures, and venue layout.
      </p>
      <dl className="ai-event-placeholder-inputs">
        <div>
          <dt>Your wishes</dt>
          <dd>{wishes}</dd>
        </div>
        <div>
          <dt>Your pictures</dt>
          <dd>{pictureCount ? `${pictureCount} added` : 'No pictures added'}</dd>
        </div>
        <div>
          <dt>Your layout</dt>
          <dd>{event.placements.length ? 'Layout added to your brief' : 'No layout added'}</dd>
        </div>
      </dl>
      <div className="ai-event-placeholder-footer">
        <p id={`${id}-notice`}>Placeholder only. Image generation is not available yet.</p>
        <button type="button" disabled aria-describedby={`${id}-notice`}>
          Generate preview
        </button>
      </div>
    </section>
  );
}
