import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { slideChange } from '../services/motion';
import {
  ArrowRight,
  ArrowLeft,
  Camera,
  Check,
  MapPin,
  Palette,
  PartyPopper,
  Plus,
  Trash2,
  UserRound,
} from 'lucide-react';
import { briefSchema, dateLabel, money } from '../domain/engine';
import { itemById } from '../domain/catalog';
import { packageTemplate, packageTemplates, type PackageTemplate } from '../domain/packages';
import { EventPhoto } from './EventPhoto';
import { ColorPaletteEditor } from './ColorPaletteEditor';
import { createEvent } from '../domain/seed';
import type { EventRecord } from '../domain/types';
import {
  addReferencePhotos,
  listReferencePhotos,
  removeReferencePhoto,
} from '../services/referencePhotos';

const looks = [
  { name: 'Champagne & ivory', colors: ['#b68b3c', '#f1e7cf'] },
  { name: 'Terracotta & cream', colors: ['#b8694e', '#f1e2cf'] },
  { name: 'Navy & champagne', colors: ['#263c5c', '#c6a46c'] },
  { name: 'Rose & mauve', colors: ['#bf6a75', '#8b6177'] },
  { name: 'Forest & gold', colors: ['#355744', '#bb934e'] },
  { name: 'Coral & ivory', colors: ['#cc7868', '#f5ecdd'] },
  { name: 'Black & gold', colors: ['#262526', '#b79554'] },
  { name: 'Lilac & blush', colors: ['#9b83aa', '#e2b7b7'] },
];
const steps = ['Occasion', 'Style', 'Venue', 'Inspiration', 'Contact', 'Review'];
type SavedPicture = { id: string; name: string; url: string };
type QueuedPicture = { file: File; url: string };
type Props = {
  event?: EventRecord;
  onSave: (event: EventRecord) => void;
  isNew?: boolean;
  variant?: 'page' | 'compact';
  selectedOccasion?: string;
  onOccasionChange?: (occasion: string) => void;
};

export function EventForm({
  event,
  onSave,
  isNew = false,
  variant = 'compact',
  selectedOccasion,
  onOccasionChange,
}: Props) {
  const [draft, setDraft] = useState<EventRecord>(() =>
    event
      ? structuredClone(event)
      : createEvent({
          name: '',
          date: '',
          motif: '',
          notes: '',
          designRequest: '',
          referenceNotes: '',
          contactConsent: false,
        }),
  );
  const [savedPictures, setSavedPictures] = useState<SavedPicture[]>([]);
  const [queuedPictures, setQueuedPictures] = useState<QueuedPicture[]>([]);
  const [picturePermission, setPicturePermission] = useState(false);
  const [loadingPictures, setLoadingPictures] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(0);
  const [furthestStep, setFurthestStep] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const requestedStep = useRef(0);
  const wizard = variant === 'page';
  useEffect(() => {
    if (wizard) document.title = `Step ${step + 1} of 6: ${steps[step]} · Alberto’s event planner`;
  }, [wizard, step]);
  const selectedPackage = packageTemplate(draft.packageName);
  const pictureUrls = useRef(new Set<string>());
  const set = (key: keyof EventRecord, value: unknown) =>
    setDraft((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    if (selectedOccasion !== undefined)
      setDraft((current) =>
        current.type === selectedOccasion ? current : { ...current, type: selectedOccasion },
      );
  }, [selectedOccasion]);

  function choosePackage(next: PackageTemplate) {
    setDraft((current) => {
      const previousRequest = packageTemplate(current.packageName).request;
      const request =
        !current.designRequest || current.designRequest === previousRequest
          ? next.request
          : current.designRequest;
      return { ...current, packageName: next.name, designRequest: request };
    });
  }

  function stepError(index: number) {
    const fields = formRef.current?.querySelectorAll<HTMLInputElement>(
      `[data-step="${index}"] input, [data-step="${index}"] select, [data-step="${index}"] textarea`,
    );
    const invalid = Array.from(fields ?? []).find((field) => !field.checkValidity());
    if (invalid) return invalid.validationMessage;
    if (index === 0 && draft.name.trim().length < 2)
      return 'Enter an event name with at least two characters.';
    if (index === 1 && !draft.motif.trim()) return 'Enter a name for your colors or theme.';
    if (index === 2) {
      if (draft.venue === 'External venue' && !draft.externalVenue?.trim())
        return 'Enter the external venue name.';
      if (
        draft.zones?.some(
          (z) =>
            !z.name.trim() ||
            z.x < 0 ||
            z.y < 0 ||
            z.width <= 0 ||
            z.height <= 0 ||
            z.x + z.width > draft.width ||
            z.y + z.height > draft.height,
        )
      )
        return 'Place every restricted area inside the room.';
    }
    if (index === 4 && isNew) {
      if (!draft.contactName?.trim()) return 'Enter your contact name.';
      if (!draft.contactEmail?.trim() && !draft.contactPhone?.trim())
        return 'Enter an email address or phone number.';
      if (!draft.contactConsent) return 'Confirm how this prototype saves your details.';
    }
    return '';
  }
  function goToStep(next: number, message = '') {
    const previousRequest = requestedStep.current;
    requestedStep.current = next;
    const apply = () => {
      setStep(next);
      setError(message);
    };
    if (!wizard || (next === step && next === previousRequest)) {
      apply();
      return Promise.resolve();
    }
    return slideChange(apply, {
      target: '.wizard-fields',
      effect: 'swap',
      direction: next < step ? 'back' : 'forward',
      afterUpdate: () => {
        formRef.current
          ?.querySelector<HTMLElement>(`[data-step="${next}"] h2`)
          ?.focus({ preventScroll: true });
        formRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
      },
    });
  }
  function reportStep(index: number, message: string) {
    void goToStep(index, message).then(() =>
      requestAnimationFrame(() => {
        const section = formRef.current?.querySelector<HTMLElement>(`[data-step="${index}"]`);
        const invalid = section?.querySelector<HTMLInputElement>(
          'input:invalid, select:invalid, textarea:invalid',
        );
        invalid?.closest('details')?.setAttribute('open', '');
        (invalid ?? formRef.current?.querySelector<HTMLElement>('[role="alert"]'))?.focus({
          preventScroll: true,
        });
      }),
    );
  }
  function nextStep() {
    const message = stepError(step);
    if (message) return reportStep(step, message);
    setFurthestStep((last) => Math.max(last, step + 1));
    goToStep(step + 1);
  }

  useEffect(() => {
    let active = true;
    const urls = pictureUrls.current;
    listReferencePhotos(draft.id)
      .then((pictures) => {
        if (!active) return;
        setSavedPictures(
          pictures.map((picture) => {
            const url = URL.createObjectURL(picture.blob);
            urls.add(url);
            return { id: picture.id, name: picture.name, url };
          }),
        );
      })
      .catch(() => {
        // The text brief remains usable when local picture storage is unavailable.
      })
      .finally(() => {
        if (active) setLoadingPictures(false);
      });
    return () => {
      active = false;
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, [draft.id]);

  function queuePictures(input: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(input.target.files ?? []);
    input.target.value = '';
    if (!files.length) return;
    if (!picturePermission)
      return setError('Confirm that you may use these pictures before adding them.');
    if (savedPictures.length + queuedPictures.length + files.length > 5)
      return setError('Add up to five reference pictures.');
    if (
      files.some(
        (file) =>
          !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 8_000_000,
      )
    ) {
      return setError('Choose JPG, PNG, or WebP pictures under 8 MB each.');
    }
    setError('');
    setQueuedPictures((current) => [
      ...current,
      ...files.map((file) => {
        const url = URL.createObjectURL(file);
        pictureUrls.current.add(url);
        return { file, url };
      }),
    ]);
  }

  function removeQueued(url: string) {
    URL.revokeObjectURL(url);
    pictureUrls.current.delete(url);
    setQueuedPictures((current) => current.filter((picture) => picture.url !== url));
  }
  async function removeSaved(picture: SavedPicture) {
    try {
      await removeReferencePhoto(picture.id);
      URL.revokeObjectURL(picture.url);
      pictureUrls.current.delete(picture.url);
      setSavedPictures((current) => current.filter((item) => item.id !== picture.id));
      setError('');
    } catch {
      setError('The browser could not remove this picture. Try again.');
    }
  }

  async function submit(input: FormEvent<HTMLFormElement>) {
    input.preventDefault();
    if (busy) return;
    if (wizard && step < 5) return nextStep();
    for (let index = 0; index < 5; index++) {
      const message = stepError(index);
      if (message) return reportStep(index, message);
    }
    setError('');
    const result = briefSchema.safeParse(draft);
    if (!result.success) return setError(result.error.issues[0].message);
    if (!draft.motif.trim()) return setError('Enter the exact colors or motif you want.');
    if (draft.venue === 'External venue' && !draft.externalVenue?.trim())
      return setError('Enter the external venue name.');
    if (isNew && !draft.contactName?.trim()) return setError('Enter a contact name.');
    if (isNew && !draft.contactEmail?.trim() && !draft.contactPhone?.trim())
      return setError('Enter an email address or phone number.');
    if (isNew && !draft.contactConsent)
      return setError('Confirm how this prototype saves your details.');
    const invalidZone = draft.zones?.some(
      (zone) =>
        !zone.name.trim() ||
        zone.x < 0 ||
        zone.y < 0 ||
        zone.width <= 0 ||
        zone.height <= 0 ||
        zone.x + zone.width > draft.width ||
        zone.y + zone.height > draft.height,
    );
    if (invalidZone) return setError('Place every restricted area inside the room.');
    setBusy(true);
    try {
      await addReferencePhotos(
        draft.id,
        queuedPictures.map((picture) => picture.file),
      );
      onSave({
        ...draft,
        name: result.data.name,
        motif: draft.motif.trim(),
        contactName: draft.contactName?.trim(),
        contactEmail: draft.contactEmail?.trim(),
        contactPhone: draft.contactPhone?.trim(),
        briefConfirmed: true,
      });
    } catch {
      setError('The browser could not save your pictures. Remove them or try again.');
      setBusy(false);
    }
  }

  const pictureCount = savedPictures.length + queuedPictures.length;
  const previewPicture = queuedPictures[0]?.url ?? savedPictures[0]?.url;
  const palette = draft.palette ?? looks.find((look) => look.name === draft.motif)?.colors ?? [];
  return (
    <form
      ref={formRef}
      className={`event-form event-form--${variant}`}
      onSubmit={submit}
      noValidate
    >
      {wizard && (
        <nav className="wizard-progress" aria-label="Event creation steps">
          <div className="wizard-progress-caption">
            <strong>Shape your celebration</strong>
            <span aria-live="polite">
              Step {step + 1} of 6 · {steps[step]}
            </span>
          </div>
          <div
            className="wizard-track"
            role="progressbar"
            aria-label="Event creation progress"
            aria-valuemin={1}
            aria-valuemax={6}
            aria-valuenow={step + 1}
            aria-valuetext={`Step ${step + 1} of 6: ${steps[step]}`}
          >
            <span style={{ transform: `scaleX(${(step + 1) / 6})` }} />
          </div>
          <ol>
            {steps.map((label, index) => (
              <li key={label}>
                <button
                  type="button"
                  disabled={index > furthestStep || busy}
                  aria-current={step === index ? 'step' : undefined}
                  onClick={() => goToStep(index)}
                >
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  {label}
                </button>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <div className={wizard ? 'wizard-layout' : 'brief-fields-layout'}>
        <div className="wizard-fields">
          <section
            data-step="0"
            hidden={wizard && step !== 0}
            className="create-section"
            aria-labelledby="create-occasion-heading"
          >
            <div className="create-section-head">
              <span className="create-section-number">
                <PartyPopper size={18} /> 01
              </span>
              <div>
                <h2 id="create-occasion-heading" tabIndex={-1}>
                  The occasion
                </h2>
                <p>Start with the details that shape your celebration.</p>
              </div>
            </div>
            <div className="form-grid create-fields">
              <label className="span-2">
                Event name
                <input
                  required
                  minLength={2}
                  maxLength={80}
                  value={draft.name}
                  onChange={(input) => set('name', input.target.value)}
                  placeholder="e.g. Maya & Luis · Wedding reception"
                />
              </label>
              <label>
                Occasion
                <select
                  value={draft.type}
                  onChange={(input) => {
                    set('type', input.target.value);
                    onOccasionChange?.(input.target.value);
                  }}
                >
                  {['Wedding', 'Debut', 'Birthday', 'Corporate', 'Family gathering', 'Other'].map(
                    (type) => (
                      <option key={type}>{type}</option>
                    ),
                  )}
                </select>
              </label>
              <label>
                Event date
                <input
                  type="date"
                  required
                  value={draft.date}
                  onChange={(input) => set('date', input.target.value)}
                />
              </label>
              <label>
                Estimated guests
                <input
                  type="number"
                  required
                  min={1}
                  max={500}
                  value={draft.guests}
                  onChange={(input) => set('guests', Number(input.target.value))}
                />
              </label>
              <label>
                Planning budget (PHP)
                <input
                  type="number"
                  required
                  min={1000}
                  max={100000000}
                  step={100}
                  value={draft.budget}
                  onChange={(input) => set('budget', Number(input.target.value))}
                />
              </label>
              {wizard ? (
                <div className="span-2 package-picker">
                  <div className="package-heading">
                    <div>
                      <strong>Choose a starting package</strong>
                      <p>
                        Pick a sample setup or make your own. You can change every detail later.
                      </p>
                    </div>
                    <span>OPTIONAL</span>
                  </div>
                  <div className="package-options" role="group" aria-label="Premade packages">
                    {packageTemplates.map((choice, index) => (
                      <button
                        type="button"
                        key={choice.name}
                        aria-label={`Choose ${choice.name} package`}
                        aria-pressed={selectedPackage.name === choice.name}
                        onClick={() => choosePackage(choice)}
                      >
                        <span className="package-index">{String(index + 1).padStart(2, '0')}</span>
                        <strong>{choice.name}</strong>
                        <small>{choice.lead}</small>
                      </button>
                    ))}
                  </div>
                  <div className="package-detail" aria-live="polite">
                    <div>
                      <span>YOUR STARTING POINT</span>
                      <strong>{selectedPackage.name}</strong>
                      <p>{selectedPackage.summary}</p>
                    </div>
                    {selectedPackage.items.length ? (
                      <ul>
                        {selectedPackage.items.map((id) => (
                          <li key={id}>
                            {itemById(id).name}
                            {id === 'round-set' ? ' · sized to your guest count' : ''}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p>Start with your own ideas and choose items in the design studio.</p>
                    )}
                    <small>The owner checks the room, stock, and prices before an offer.</small>
                  </div>
                </div>
              ) : (
                <label className="span-2">
                  Service interest
                  <select
                    value={selectedPackage.name}
                    onChange={(input) => choosePackage(packageTemplate(input.target.value))}
                  >
                    {packageTemplates.map((choice) => (
                      <option key={choice.name}>{choice.name}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </section>

          <section
            data-step="1"
            hidden={wizard && step !== 1}
            className="create-section"
            aria-labelledby="create-look-heading"
          >
            <div className="create-section-head">
              <span className="create-section-number">
                <Palette size={18} /> 02
              </span>
              <div>
                <h2 id="create-look-heading" tabIndex={-1}>
                  The look and feel
                </h2>
                <p>Pick a starting palette, then tell us the exact colors and details you want.</p>
              </div>
            </div>
            <div className="create-palette" role="group" aria-label="Suggested color palettes">
              {looks.map((look) => (
                <button
                  type="button"
                  className={`create-palette-option ${draft.motif === look.name ? 'selected' : ''}`}
                  aria-pressed={draft.motif === look.name}
                  key={look.name}
                  onClick={() =>
                    setDraft((current) => ({
                      ...current,
                      motif: look.name,
                      palette: [...look.colors],
                    }))
                  }
                >
                  <span className="create-palette-swatches" aria-hidden="true">
                    {look.colors.map((color) => (
                      <i key={color} style={{ backgroundColor: color }} />
                    ))}
                  </span>
                  <span>{look.name}</span>
                </button>
              ))}
            </div>
            <ColorPaletteEditor
              colors={draft.palette ?? []}
              onChange={(colors) => set('palette', colors)}
            />
            <div className="form-grid create-fields">
              <label className="span-2">
                Exact colors or motif
                <input
                  required
                  value={draft.motif}
                  onChange={(input) => set('motif', input.target.value)}
                  placeholder="e.g. Dusty rose, cream, and a little gold"
                />
              </label>
              <label className="span-2">
                What would you like in the setup?
                <textarea
                  rows={3}
                  value={draft.designRequest ?? ''}
                  onChange={(input) => set('designRequest', input.target.value)}
                  placeholder="Tell us about tables, flowers, a stage, a photo area, or anything else you want."
                />
              </label>
              <label className="span-2">
                Other event details
                <textarea
                  rows={2}
                  value={draft.notes}
                  onChange={(input) => set('notes', input.target.value)}
                  placeholder="Add the schedule, accessibility needs, or other details we should know."
                />
              </label>
            </div>
          </section>

          <section
            data-step="2"
            hidden={wizard && step !== 2}
            className="create-section"
            aria-labelledby="create-venue-heading"
          >
            <div className="create-section-head">
              <span className="create-section-number">
                <MapPin size={18} /> 03
              </span>
              <div>
                <h2 id="create-venue-heading" tabIndex={-1}>
                  The venue
                </h2>
                <p>
                  Use room measurements for the 2D plan. The owner checks them before an official
                  offer.
                </p>
              </div>
            </div>
            <div className="form-grid create-fields">
              <label>
                Venue
                <select value={draft.venue} onChange={(input) => set('venue', input.target.value)}>
                  <option>Alberto’s Main Hall</option>
                  <option>Alberto’s Upper Hall</option>
                  <option>External venue</option>
                </select>
              </label>
              <label>
                Responsible branch
                <select
                  value={draft.branch ?? 'Main branch'}
                  onChange={(input) => set('branch', input.target.value)}
                >
                  <option>Main branch</option>
                  <option>Second branch</option>
                </select>
              </label>
              {draft.venue === 'External venue' && (
                <label className="span-2">
                  External venue name
                  <input
                    required
                    value={draft.externalVenue ?? ''}
                    onChange={(input) => set('externalVenue', input.target.value)}
                    placeholder="Enter the venue name"
                  />
                </label>
              )}
              <label>
                Room width (meters)
                <input
                  required
                  type="number"
                  min={6}
                  max={50}
                  step={0.1}
                  value={draft.width}
                  onChange={(input) => set('width', Number(input.target.value))}
                />
              </label>
              <label>
                Room depth (meters)
                <input
                  required
                  type="number"
                  min={6}
                  max={50}
                  step={0.1}
                  value={draft.height}
                  onChange={(input) => set('height', Number(input.target.value))}
                />
              </label>
            </div>
            <details className="work-details zone-editor create-zone-editor">
              <summary>
                Columns, reserved aisles, or other restricted areas · {draft.zones?.length ?? 0}
              </summary>
              <p>Measure from the left and top walls. Furniture stays outside these areas.</p>
              {(draft.zones ?? []).map((zone, index) => {
                const change = (key: string, value: string | number) =>
                  set(
                    'zones',
                    draft.zones!.map((item) =>
                      item.id === zone.id ? { ...item, [key]: value } : item,
                    ),
                  );
                return (
                  <fieldset key={zone.id}>
                    <legend>Restricted area {index + 1}</legend>
                    <label>
                      Area name
                      <input
                        required
                        value={zone.name}
                        onChange={(input) => change('name', input.target.value)}
                      />
                    </label>
                    <div className="exact-position">
                      {(['x', 'y', 'width', 'height'] as const).map((key) => (
                        <label key={key}>
                          {{ x: 'From left', y: 'From top', width: 'Width', height: 'Depth' }[key]}{' '}
                          (m)
                          <input
                            required
                            type="number"
                            min={key === 'x' || key === 'y' ? 0 : 0.1}
                            step=".1"
                            value={zone[key]}
                            onChange={(input) => change(key, Number(input.target.value))}
                          />
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() =>
                        set(
                          'zones',
                          draft.zones!.filter((item) => item.id !== zone.id),
                        )
                      }
                    >
                      Remove area
                    </button>
                  </fieldset>
                );
              })}
              <button
                type="button"
                className="button small secondary"
                onClick={() =>
                  set('zones', [
                    ...(draft.zones ?? []),
                    {
                      id: crypto.randomUUID(),
                      name: 'Column',
                      x: 0,
                      y: 0,
                      width: 0.5,
                      height: 0.5,
                    },
                  ])
                }
              >
                <Plus size={15} /> Add restricted area
              </button>
            </details>
          </section>

          <section
            data-step="3"
            hidden={wizard && step !== 3}
            className="create-section"
            aria-labelledby="create-reference-heading"
          >
            <div className="create-section-head">
              <span className="create-section-number">
                <Camera size={18} /> 04
              </span>
              <div>
                <h2 id="create-reference-heading" tabIndex={-1}>
                  Your inspiration
                </h2>
                <p>
                  Add pictures and tell us what you like in them. Your pictures stay in this
                  browser.
                </p>
              </div>
            </div>
            <div className="form-grid create-fields">
              <label className="span-2">
                What should we notice in your references?
                <textarea
                  rows={2}
                  value={draft.referenceNotes ?? ''}
                  onChange={(input) => set('referenceNotes', input.target.value)}
                  placeholder="e.g. The shape of the backdrop and the flowers, but not the table color."
                />
              </label>
              <label className="span-2">
                Confirmed style and item words
                <input
                  value={draft.referenceTags ?? ''}
                  onChange={(input) => set('referenceTags', input.target.value)}
                  placeholder="e.g. round tables, soft florals, warm lights"
                />
              </label>
            </div>
            <div className="create-reference-picker">
              <label className="create-consent-line">
                <input
                  type="checkbox"
                  checked={picturePermission}
                  onChange={(input) => setPicturePermission(input.target.checked)}
                />
                I have permission to use the pictures I add.
              </label>
              <label
                className={`button secondary create-upload ${picturePermission ? '' : 'is-disabled'}`}
              >
                <Camera size={17} /> Add pictures
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  disabled={!picturePermission}
                  onChange={queuePictures}
                  aria-label="Add reference pictures"
                />
              </label>
              <span>{pictureCount}/5 pictures · JPG, PNG, or WebP · 8 MB each</span>
            </div>
            {(loadingPictures || pictureCount > 0) && (
              <div className="create-reference-grid" aria-live="polite">
                {loadingPictures && <p>Opening your saved pictures…</p>}
                {savedPictures.map((picture) => (
                  <div className="create-reference-card" key={picture.id}>
                    <img src={picture.url} alt={`Reference: ${picture.name}`} />
                    <span title={picture.name}>{picture.name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${picture.name}`}
                      onClick={() => removeSaved(picture)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
                {queuedPictures.map((picture) => (
                  <div className="create-reference-card" key={picture.url}>
                    <img src={picture.url} alt={`New reference: ${picture.file.name}`} />
                    <span title={picture.file.name}>{picture.file.name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${picture.file.name}`}
                      onClick={() => removeQueued(picture.url)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section
            data-step="4"
            hidden={wizard && step !== 4}
            className="create-section"
            aria-labelledby="create-contact-heading"
          >
            <div className="create-section-head">
              <span className="create-section-number">
                <UserRound size={18} /> 05
              </span>
              <div>
                <h2 id="create-contact-heading" tabIndex={-1}>
                  Your contact details
                </h2>
                <p>Keep the event brief and your contact details together.</p>
              </div>
            </div>
            <div className="form-grid create-fields">
              <label className="span-2">
                Contact name
                <input
                  required={isNew}
                  value={draft.contactName ?? ''}
                  onChange={(input) => set('contactName', input.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                />
              </label>
              <label>
                Email address
                <input
                  type="email"
                  value={draft.contactEmail ?? ''}
                  onChange={(input) => set('contactEmail', input.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                />
              </label>
              <label>
                Phone number
                <input
                  type="tel"
                  value={draft.contactPhone ?? ''}
                  onChange={(input) => set('contactPhone', input.target.value)}
                  placeholder="09…"
                  autoComplete="tel"
                />
              </label>
            </div>
            <label className="create-consent-line create-data-consent">
              <input
                type="checkbox"
                required={isNew}
                checked={!!draft.contactConsent}
                onChange={(input) => set('contactConsent', input.target.checked)}
              />
              I understand that this prototype saves my event and contact details in this browser
              only.
            </label>
          </section>

          {wizard && step === 5 && (
            <section
              data-step="5"
              className="create-section review-section"
              aria-labelledby="create-review-heading"
            >
              <div className="create-section-head">
                <div>
                  <h2 id="create-review-heading" tabIndex={-1}>
                    A little look before we begin.
                  </h2>
                  <p>Check your details. You can return to any step before creating the event.</p>
                </div>
              </div>
              {[
                {
                  title: 'The occasion',
                  index: 0,
                  rows: [
                    ['Event', draft.name],
                    ['Date', draft.date ? dateLabel(draft.date) : 'Not set'],
                    ['Guests', String(draft.guests)],
                    ['Budget', money(draft.budget)],
                    ['Package', selectedPackage.name],
                  ],
                },
                {
                  title: 'Your style',
                  index: 1,
                  rows: [
                    ['Theme', draft.motif],
                    ['Setup', draft.designRequest || 'To be discussed'],
                  ],
                },
                {
                  title: 'The venue',
                  index: 2,
                  rows: [
                    [
                      'Location',
                      draft.venue === 'External venue' ? (draft.externalVenue ?? '') : draft.venue,
                    ],
                    ['Room', `${draft.width} × ${draft.height} meters`],
                  ],
                },
                {
                  title: 'Your inspiration',
                  index: 3,
                  rows: [
                    ['Pictures', `${pictureCount} reference pictures`],
                    ['Details', draft.referenceNotes || 'No additional notes'],
                  ],
                },
                {
                  title: 'Your contact',
                  index: 4,
                  rows: [
                    ['Name', draft.contactName ?? ''],
                    [
                      'Contact',
                      [draft.contactEmail, draft.contactPhone].filter(Boolean).join(' · '),
                    ],
                  ],
                },
              ].map((group) => (
                <div className="review-group" key={group.title}>
                  <div>
                    <h3>{group.title}</h3>
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => goToStep(group.index)}
                    >
                      Edit {steps[group.index].toLowerCase()}
                    </button>
                  </div>
                  <dl>
                    {group.rows.map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </section>
          )}
          <div className="create-actions">
            {(!wizard || step === 5) && (
              <p className="create-save-note">
                This is a planning prototype. The owner checks the date, room measurements,
                availability, prices, and terms.
              </p>
            )}
            {error && (
              <p role="alert" tabIndex={-1} className="error-text">
                {error}
              </p>
            )}
            {wizard && (
              <button
                className="button secondary"
                type="button"
                disabled={step === 0 || busy}
                onClick={() => goToStep(step - 1)}
              >
                <ArrowLeft size={16} /> Back
              </button>
            )}
            <button className="button primary" type="submit" disabled={busy}>
              {busy
                ? 'Saving…'
                : wizard && step < 5
                  ? `Continue to ${steps[step + 1].toLowerCase()}`
                  : isNew
                    ? 'Create event and open studio'
                    : 'Save event brief'}
              {isNew ? <ArrowRight size={17} /> : <Check size={17} />}
            </button>
          </div>
        </div>
        {wizard && (
          <aside className="event-preview" aria-label="Your event preview">
            <div className="event-preview-photo" key={previewPicture ?? draft.type}>
              {previewPicture ? (
                <img src={previewPicture} alt="Your chosen event inspiration" />
              ) : (
                <EventPhoto type={draft.type} />
              )}
              <span>{previewPicture ? 'Your inspiration' : 'Illustrative event photo'}</span>
            </div>
            <div className="event-preview-details">
              <span className="preview-occasion">{draft.type}</span>
              <h2>{draft.name || 'Your next celebration'}</h2>
              <p>
                {draft.date ? dateLabel(draft.date) : 'A date to look forward to'} · {draft.guests}{' '}
                guests
              </p>
              <div className="preview-palette" aria-label="Selected event colors">
                {palette.map((color, i) => (
                  <i key={i} style={{ backgroundColor: color }} title={color} />
                ))}
              </div>
              <p>{draft.motif || 'Your style, your way.'}</p>
              <dl>
                <div>
                  <dt>Starting package</dt>
                  <dd>{selectedPackage.name}</dd>
                </div>
                <div>
                  <dt>Venue</dt>
                  <dd>
                    {draft.venue === 'External venue'
                      ? draft.externalVenue || 'Your chosen venue'
                      : draft.venue}
                  </dd>
                </div>
                <div>
                  <dt>Planning budget</dt>
                  <dd>{money(draft.budget)}</dd>
                </div>
              </dl>
              <p className="preview-footnote">
                Your ideas take shape here as you plan. You can change every detail.
              </p>
            </div>
          </aside>
        )}
      </div>
    </form>
  );
}
