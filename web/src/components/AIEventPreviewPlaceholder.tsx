import { generatePreview, previewAvailable, previewPayload } from '../services/venueAssistant';
import { useEffect, useState, useId } from 'react';
import type { EventRecord } from '../domain/types';
import './ai-event-preview-placeholder.css';

/** The image service stays off until the operator configures a server route. */
export function AIEventPreviewPlaceholder({
  event,
  pictureCount,
}: {
  event: EventRecord;
  pictureCount: number;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ key: string; blob: Blob }>();
  const [url, setUrl] = useState('');
  const key = previewAvailable ? JSON.stringify(previewPayload(event)) : '';
  useEffect(() => {
    if (!result || result.key !== key) {
      setUrl('');
      return;
    }
    const source = URL.createObjectURL(result.blob);
    setUrl(source);
    return () => URL.revokeObjectURL(source);
  }, [result, key]);
  async function generate() {
    setBusy(true);
    setError('');
    try {
      setResult({ key, blob: await generatePreview(event) });
    } catch {
      setError('The preview is unavailable. Check your sign-in and try again.');
    } finally {
      setBusy(false);
    }
  }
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
        {url && result?.key === key ? (
          <img
            src={url}
            alt="AI concept for this room"
            onError={() => {
              setResult(undefined);
              setError('The service returned an unreadable image.');
            }}
          />
        ) : (
          <>
            <span className="ai-event-placeholder-caption">A future view</span>
            <p>
              Your event,
              <br />
              <em>imagined.</em>
            </p>
            <span>No image generated</span>
          </>
        )}
      </div>
      <p className="ai-event-placeholder-description">
        {previewAvailable
          ? 'Generate a concept from the room plan, theme and style request. The assistant does not receive reference pictures.'
          : 'A place for a future AI image based on your wishes, chosen pictures, and venue layout.'}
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
        <p aria-live="polite" id={id + '-notice'}>
          {error ||
            (previewAvailable
              ? 'Leave personal information out of the style request. Check the measured plan for fit.'
              : 'Placeholder only. Image generation is not available yet.')}
        </p>
        <button
          type="button"
          disabled={!previewAvailable || busy}
          onClick={() => void generate()}
          aria-describedby={`${id}-notice`}
        >
          {busy ? 'Generating…' : 'Generate preview'}
        </button>
      </div>
    </section>
  );
}
