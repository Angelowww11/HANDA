import { useState, useEffect, useRef } from 'react';
import { ArrowRight, Search, BookOpen, Trash2 } from 'lucide-react';
import { FurniturePreview } from './FurniturePreview';
import { motionReduced } from '../services/motionPreference';
import { EventPhoto } from './EventPhoto';
import { sampleIdeas } from '../domain/inspiration';
import { suggestedFinish } from '../domain/requests';
import { explainRequest } from '../services/assistant';
import { finishes, materialList } from '../domain/catalog';
import { money } from '../domain/engine';
import {
  addReferencePhotos,
  listReferencePhotos,
  removeReferencePhoto,
} from '../services/referencePhotos';
import type { EventRecord, Guidance, Placement } from '../domain/types';
export function DesignBoard({
  event,
  owner,
  locked,
  guidance,
  onChoose,
  onUpdate,
}: {
  event: EventRecord;
  owner: boolean;
  locked: boolean;
  guidance: Guidance[];
  onChoose: (id: string, finish?: Placement['finish']) => void;
  onUpdate: (e: EventRecord, m: string) => void;
}) {
  const [request, setRequest] = useState(event.designRequest ?? ''),
    [searched, setSearched] = useState(event.designRequest ?? '');
  const [tags, setTags] = useState(event.referenceTags ?? '');
  const [error, setError] = useState(''),
    [consent, setConsent] = useState(false);
  const [savedPictures, setSavedPictures] = useState<{ id: string; name: string; url: string }[]>(
    [],
  );
  const savedUrls = useRef<string[]>([]);
  const mounted = useRef(false);
  async function refreshPictures() {
    const records = await listReferencePhotos(event.id);
    if (!mounted.current) return;
    const next = records.map((record) => ({
      id: record.id,
      name: record.name,
      url: URL.createObjectURL(record.blob),
    }));
    savedUrls.current.forEach((url) => URL.revokeObjectURL(url));
    savedUrls.current = next.map((picture) => picture.url);
    setSavedPictures(next);
  }
  useEffect(() => {
    mounted.current = true;
    refreshPictures().catch(() => setError('Saved pictures are unavailable in this browser.'));
    return () => {
      mounted.current = false;
      savedUrls.current.forEach((url) => URL.revokeObjectURL(url));
      savedUrls.current = [];
    };
  }, [event.id]);
  const matches = useRef<HTMLDivElement>(null);
  function showMatches(text: string) {
    setRequest(text);
    setSearched(text.trim());
    requestAnimationFrame(() => {
      matches.current?.focus({ preventScroll: true });
      matches.current?.scrollIntoView({
        block: 'nearest',
        behavior: motionReduced() ? 'instant' : 'smooth',
      });
    });
  }
  const result = searched
    ? explainRequest(searched + ' ' + (event.referenceTags ?? ''), event, guidance)
    : null;
  return (
    <div className="design-board-v2">
      <section className="catalog-advisor">
        <span className="eyebrow">DESIGN REQUEST</span>
        <h2>Describe your celebration</h2>
        <p>
          Describe the furniture, fabric and colors you want. Start with an idea or write your own.
        </p>
        <div className="mood-ideas" aria-label="Sample style ideas">
          {sampleIdeas.map((idea) => (
            <button
              key={idea.title}
              aria-pressed={request === idea.request}
              onClick={() => showMatches(idea.request)}
            >
              <div className="idea-setting" aria-hidden="true">
                <EventPhoto
                  type={
                    idea.finish === 'Champagne'
                      ? 'Wedding'
                      : idea.finish === 'Sage'
                        ? 'Family gathering'
                        : 'Corporate'
                  }
                />
                <i style={{ backgroundColor: finishes[idea.finish ?? 'Ivory'] }} />
              </div>
              <strong>{idea.title}</strong>
              <small>{idea.description}</small>
              <span>
                See matching items <ArrowRight size={13} />
              </span>
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (request.trim()) showMatches(request);
          }}
        >
          <label>
            Your request
            <textarea
              rows={3}
              value={request}
              placeholder="Ivory curtains behind the stage and long tables with sage linen"
              onChange={(e) => setRequest(e.target.value)}
            />
          </label>
          <div className="prompt-chips">
            {[
              'Ivory curtains and stage',
              'Gold ceremony chairs',
              'Round tables with sage linen',
            ].map((q) => (
              <button type="button" key={q} onClick={() => showMatches(q)}>
                {q}
              </button>
            ))}
          </div>
          <div className="plan-actions">
            <button className="button dark" disabled={!request.trim()}>
              <Search size={15} />
              Find catalog matches
            </button>
            <button
              type="button"
              className="button secondary"
              disabled={locked || !request.trim() || request.trim() === event.designRequest}
              onClick={() => {
                onUpdate(
                  { ...event, designRequest: request.trim() },
                  'Design request saved for consultation.',
                );
                setSearched(request.trim());
              }}
            >
              Save request for review
            </button>
          </div>
        </form>
        {event.designRequest && (
          <div className="request-review">
            <small>
              {event.requestReviewed === event.designRequest
                ? 'Owner reviewed this saved request.'
                : 'The saved request awaits owner review.'}
            </small>
            {owner && event.requestReviewed !== event.designRequest && (
              <button
                className="text-button"
                onClick={() =>
                  onUpdate(
                    { ...event, requestReviewed: event.designRequest },
                    'The owner reviewed the saved request.',
                  )
                }
              >
                Mark request reviewed
              </button>
            )}
          </div>
        )}
        {result && (
          <div
            className="retrieval-results"
            key={searched}
            ref={matches}
            role="region"
            tabIndex={-1}
            aria-label="Catalog matches"
            aria-live="polite"
          >
            <small>Matches from the sample catalog</small>
            <p>{result.text}</p>
            {result.items.map((i) => (
              <div className="catalog-match" key={i.id}>
                <FurniturePreview itemId={i.id} finish={suggestedFinish(searched)} />
                <div>
                  <strong>{i.name}</strong>
                  <small>
                    {i.specs} · {money(i.price)}
                  </small>
                  <small>Catalog ID {i.id}</small>
                </div>
                <button
                  className="text-button"
                  disabled={locked}
                  aria-label={'Preview item ' + i.name}
                  onClick={() => onChoose(i.id, suggestedFinish(searched))}
                >
                  Preview item <ArrowRight size={14} />
                </button>
              </div>
            ))}
            {result.guides.map((g) => (
              <details key={g.id}>
                <summary>
                  {g.title} · {g.id}
                </summary>
                <p>{g.text}</p>
              </details>
            ))}
            {result.approved.map((g) => (
              <p key={g.id}>
                Owner guidance · {g.title} · {g.count} of {g.population} events. Open the floor plan
                to preview this option.
              </p>
            ))}
          </div>
        )}
        <details className="work-details" open>
          <summary>Your reference pictures and style words</summary>
          <p>
            The pictures you add stay in this browser. Tell us which details you want to include.
          </p>
          {event.referenceNotes && (
            <p>
              <strong>Your picture notes:</strong> {event.referenceNotes}
            </p>
          )}
          {!!savedPictures.length && (
            <div className="create-reference-grid">
              {savedPictures.map((picture) => (
                <div className="create-reference-card" key={picture.id}>
                  <img src={picture.url} alt={`Reference: ${picture.name}`} />
                  <span title={picture.name}>{picture.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${picture.name}`}
                    disabled={locked}
                    onClick={async () => {
                      try {
                        await removeReferencePhoto(picture.id);
                        await refreshPictures();
                        setError('');
                      } catch {
                        setError('The browser could not remove this picture. Try again.');
                      }
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
          <label className="check-field">
            <input
              type="checkbox"
              checked={consent}
              disabled={locked}
              onChange={(e) => {
                setConsent(e.target.checked);
              }}
            />
            I have permission to use the pictures I add.
          </label>
          <label>
            Add a reference picture
            <input
              type="file"
              disabled={!consent || locked}
              accept="image/jpeg,image/png,image/webp"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = '';
                if (!f) return;
                if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 8e6) {
                  setError('Choose a JPG, PNG or WebP image under 8 MB.');
                  return;
                }
                if (savedPictures.length >= 5) {
                  setError('Add up to five reference pictures.');
                  return;
                }
                try {
                  await addReferencePhotos(event.id, [f]);
                  await refreshPictures();
                  setError('');
                } catch {
                  setError('The browser could not save this picture. Try again.');
                }
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <label>
            Confirmed reference tags
            <input
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Ivory curtain, floral arch, sage linen"
            />
          </label>
          <button
            className="button secondary small"
            disabled={locked || tags.trim() === (event.referenceTags ?? '')}
            onClick={() =>
              onUpdate(
                { ...event, referenceTags: tags.trim() },
                'Reference tags saved for catalog search.',
              )
            }
          >
            Save confirmed tags
          </button>
          <p>Your confirmed tags help us find matching pieces in the sample catalog.</p>
        </details>
      </section>
      <aside className="board-sample">
        <EventPhoto type={event.type} />
        <h3>{event.motif}</h3>
        <p>Sample inspiration · {event.name}</p>
        {!!event.palette?.length && (
          <div className="board-palette" role="group" aria-label="Your event palette">
            {event.palette.map((color, index) => (
              <span key={index}>
                <i style={{ backgroundColor: color }} />
                {color}
              </span>
            ))}
          </div>
        )}
        <details className="work-details">
          <summary>Available fabric colors</summary>
          <div className="board-colors">
            {Object.entries(finishes).map(([k, c]) => (
              <span key={k}>
                <i style={{ background: c }} />
                {k}
              </span>
            ))}
          </div>
        </details>
        <h3>
          <BookOpen size={16} /> Saved materials
        </h3>
        {!event.placements.length && (
          <p>Add furniture to your floor plan to see the materials here.</p>
        )}
        {materialList(event.placements).map(([k, n]) => (
          <div className="materials-row" key={k}>
            <span>{k}</span>
            <b>×{n}</b>
          </div>
        ))}
      </aside>
    </div>
  );
}
