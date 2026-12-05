import { useState, useEffect } from 'react';
import { ArrowRight, Search, BookOpen } from 'lucide-react';
import { suggestedFinish } from '../domain/requests';
import { explainRequest } from '../services/assistant';
import { finishes, materialList } from '../domain/catalog';
import { money } from '../domain/engine';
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
  const [photo, setPhoto] = useState(''),
    [error, setError] = useState(''),
    [consent, setConsent] = useState(false);
  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo);
    },
    [photo],
  );
  const result = searched
    ? explainRequest(searched + ' ' + (event.referenceTags ?? ''), event, guidance)
    : null;
  return (
    <div className="design-board-v2">
      <section className="catalog-advisor">
        <span className="eyebrow">DESIGN REQUEST</span>
        <h2>Describe your celebration</h2>
        <p>
          Describe the furniture, fabric and colors you want. Search the sample catalog for matching
          items and material guides.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (request.trim()) setSearched(request.trim());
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
              <button
                type="button"
                key={q}
                onClick={() => {
                  setRequest(q);
                  setSearched(q);
                }}
              >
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
          <div className="retrieval-results" aria-live="polite">
            <small>Catalog search · local retrieval demo</small>
            <p>{result.text}</p>
            {result.items.map((i) => (
              <div className="catalog-match" key={i.id}>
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
        <details className="work-details">
          <summary>Reference image and confirmed tags</summary>
          <p>
            Choose a sample photo that you have permission to use. The preview lasts until you leave
            this board. Enter the colors and items you see in your request.
          </p>
          <label className="check-field">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => {
                setConsent(e.target.checked);
                if (!e.target.checked) setPhoto('');
              }}
            />
            I have permission to preview this image.
          </label>
          <label>
            Preview image
            <input
              type="file"
              disabled={!consent}
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 8e6) {
                  setError('Choose a JPG, PNG or WebP image under 8 MB.');
                  return;
                }
                setError('');
                setPhoto(URL.createObjectURL(f));
              }}
            />
          </label>
          {error && <p role="alert">{error}</p>}
          {photo && (
            <img className="local-reference" src={photo} alt="Customer-selected reference" />
          )}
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
          <p>
            Planned AI functions include image tags, semantic retrieval and concept generation. Use
            the manual request and catalog matches in this prototype.
          </p>
        </details>
      </section>
      <aside className="board-sample">
        <img src="./images/wedding-hero.png" alt="Illustrative ivory and gold reception setting" />
        <h3>{event.motif}</h3>
        <p>Sample inspiration · {event.name}</p>
        <div className="board-colors">
          {Object.entries(finishes).map(([k, c]) => (
            <span key={k}>
              <i style={{ background: c }} />
              {k}
            </span>
          ))}
        </div>
        <h3>
          <BookOpen size={16} /> Saved materials
        </h3>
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
