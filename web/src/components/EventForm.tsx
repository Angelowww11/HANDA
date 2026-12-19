import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FocusEvent,
  type FormEvent,
} from 'react';
import { composeLayout } from '../domain/composeLayout';
import { slideChange } from '../services/motion';
import { motionReduced } from '../services/motionPreference';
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
import { briefSchema, dateLabel, money, quoteLines, totalLines } from '../domain/engine';
import { itemById, hasFabric, hasChairs } from '../domain/catalog';
import { packageTemplate, packageTemplates, type PackageTemplate } from '../domain/packages';
import { EventPhoto } from './EventPhoto';
import { ColorPaletteEditor } from './ColorPaletteEditor';
import { createEvent } from '../domain/seed';
import {
  readFormDraft,
  saveFormDraft,
  prepareDraftCleanup,
  restoreCachedForm,
} from '../services/formDraft';
import type { EventRecord, Placement } from '../domain/types';
import { starterLayout } from '../domain/starterLayouts';
import { layoutIssues, seatCount } from '../domain/engine';
import { MiniPlan } from './MiniPlan';
const BriefFloorPlanner = lazy(() => import('./FloorPlanner'));
import { useCloudDraft } from '../services/cloudWorkspace';
import { BriefReceipt } from './BriefReceipt';
import { submittedBriefSchema, toEventBrief } from '../domain/brief';
import { InspirationPicker, type InspirationHandle } from './InspirationPicker';
import './brief-planner.css';
import { DraftRecovery } from './DraftRecovery';
import { AIEventPreviewPlaceholder } from './AIEventPreviewPlaceholder';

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
type FormIssue = { field: string; message: string };
type Props = {
  event?: EventRecord;
  onSave: (event: EventRecord) => void;
  isNew?: boolean;
  variant?: 'page' | 'compact';
  selectedOccasion?: string;
  onOccasionChange?: (occasion: string) => void;
  onDraftChange?: (event: EventRecord) => void;
  onBusyChange?: (busy: boolean) => void;
};

export function EventForm({
  event,
  onSave,
  isNew = false,
  variant = 'compact',
  selectedOccasion,
  onOccasionChange,
  onDraftChange,
  onBusyChange,
}: Props) {
  const cloud = useCloudDraft();
  const draftChanged = useRef(onDraftChange);
  draftChanged.current = onDraftChange;
  const [cached] = useState(() => readFormDraft(event?.id));
  const [draftStorageError, setDraftStorageError] = useState('');
  const [draft, setDraft] = useState<EventRecord>(
    () =>
      restoreCachedForm(event, cached) ??
      (event
        ? structuredClone(event)
        : createEvent({
            name: '',
            date: '',
            motif: '',
            notes: '',
            designRequest: '',
            referenceNotes: '',
            contactConsent: false,
          })),
  );
  const [base, setBase] = useState(() => structuredClone(cached?.base ?? event ?? draft));
  const [pictures, setPictures] = useState<{ url: string }[]>([]);
  const inspiration = useRef<InspirationHandle>(null);
  const [picturePermission, setPicturePermission] = useState(cached?.picturePermission ?? false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const setSubmitting = (next: boolean) => {
    submitting.current = next;
    setBusy(next);
    onBusyChange?.(next);
  };
  const [retrying, setRetrying] = useState(false);
  const [recovering, setRecovering] = useState(false);
  const [receipt, setReceipt] = useState<EventRecord | null>(
    event?.submissionReference ? event : null,
  );
  const [website, setWebsite] = useState('');
  const [autoPackage, setAutoPackage] = useState(false);
  const [packageNote, setPackageNote] = useState('');
  const [plannerOpened, setPlannerOpened] = useState(draft.placements.length > 0);
  const plannerRef = useRef<HTMLDivElement>(null);
  const [editingReview, setEditingReview] = useState(false);
  const updatePlan = useCallback((placements: Placement[]) => {
    setAutoPackage(false);
    setDraft((current) => ({ ...current, placements }));
  }, []);
  const updatePlanner = useCallback((next: EventRecord) => setDraft(next), []);
  const [error, setError] = useState('');
  const [invalidField, setInvalidField] = useState('');
  const [step, setStep] = useState(() => {
    if (variant !== 'page') return 0;
    try {
      const intent = sessionStorage.getItem('handa.brief-step-intent');
      return intent !== null ? Math.max(0, Math.min(5, Number(intent) || 0)) : (cached?.step ?? 0);
    } catch {
      return cached?.step ?? 0;
    }
  });
  const [furthestStep, setFurthestStep] = useState(Math.max(step, cached?.furthestStep ?? 0));
  const completed = useRef(false);
  useEffect(() => {
    if (variant === 'page') sessionStorage.removeItem('handa.brief-step-intent');
  }, [variant]);
  useEffect(() => {
    if (!completed.current) draftChanged.current?.(draft);
  }, [draft]);
  let cloudStatus = cloud?.status[draft.id];
  // Never announce the preceding save while React queues the latest edit.
  if (cloud && cloudStatus === 'Saved') {
    try {
      if (cloud.client.acknowledged(draft.id)?.hash !== JSON.stringify(toEventBrief(draft)))
        cloudStatus = 'Saving';
    } catch {
      cloudStatus = 'Saved on this device';
    }
  }
  useEffect(() => {
    if (cloudStatus !== 'Saved' || !cloud) return;
    const acknowledged = cloud.client.acknowledged(draft.id);
    try {
      if (acknowledged?.hash === JSON.stringify(toEventBrief(draft)))
        setBase({ ...structuredClone(draft), remoteVersion: acknowledged.version });
    } catch {
      /* Keep unfinished fields on this device. */
    }
  }, [draft, cloudStatus]);
  useEffect(() => {
    if (completed.current) return;
    try {
      saveFormDraft({ draft, step, furthestStep, picturePermission, base }, event?.id);
      if (isNew && !event)
        saveFormDraft({ draft, step, furthestStep, picturePermission, base }, draft.id);
      setDraftStorageError('');
    } catch {
      setDraftStorageError(
        'This browser cannot keep the draft. Free some device storage before you leave this page.',
      );
    }
  }, [draft, step, furthestStep, picturePermission, event?.id, base]);
  const formRef = useRef<HTMLFormElement>(null);
  const requestedStep = useRef(step);
  const wizard = variant === 'page';
  useEffect(() => {
    if (wizard) document.title = `Step ${step + 1} of 6: ${steps[step]} · Alberto’s event planner`;
  }, [wizard, step]);
  const estimate =
    wizard && step === 5 && draft.placements.length
      ? totalLines(quoteLines(draft.placements))
      : null;
  const selectedPackage = packageTemplate(draft.packageName);
  const set = (key: keyof EventRecord, value: unknown) =>
    setDraft((current) => ({ ...current, [key]: value }));
  const field = (key: string, label: string) => ({
    id: `event-${draft.id}-${key}`,
    name: key,
    onBlur: (e: FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      // Step controls validate on click. Inserting an error during pointer-down
      // moves the button before pointer-up and cancels the activation.
      if (e.relatedTarget instanceof Element && e.relatedTarget.closest('.create-actions')) return;
      if (!e.target.checkValidity()) {
        setInvalidField(key);
        setError(
          e.target.validity.typeMismatch
            ? `Enter a valid ${label.toLowerCase()}.`
            : `Check the ${label.toLowerCase()}.`,
        );
      } else if (invalidField === key) {
        setError('');
        setInvalidField('');
      }
    },
    'aria-label': label,
    'data-field-label': label,
    'aria-invalid': invalidField === key || undefined,
    'aria-describedby': invalidField === key ? `error-${draft.id}-${key}` : undefined,
  });
  const fieldError = (key: string) =>
    invalidField === key && error ? (
      <small className="field-error" id={`error-${draft.id}-${key}`}>
        {error}
      </small>
    ) : null;
  function focusField(key: string) {
    const input = formRef.current?.elements.namedItem(key) as HTMLElement | null;
    input?.closest('details')?.setAttribute('open', '');
    input?.focus({ preventScroll: true });
    input?.scrollIntoView({ block: 'center', behavior: motionReduced() ? 'instant' : 'smooth' });
  }

  useEffect(() => {
    if (selectedOccasion !== undefined)
      setDraft((current) =>
        current.type === selectedOccasion ? current : { ...current, type: selectedOccasion },
      );
  }, [selectedOccasion]);

  function chooseColours(colours: string[], motif?: string) {
    setDraft((current) => ({
      ...current,
      palette: colours,
      ...(motif ? { motif } : {}),
      placements: current.placements.map((placement) =>
        placement.locked
          ? placement
          : {
              ...placement,
              ...(colours[0] && hasFabric(placement.itemId) ? { customColor: colours[0] } : {}),
              ...(colours[1] && hasChairs(placement.itemId) ? { cushionColor: colours[1] } : {}),
            },
      ),
    }));
  }
  // Only regenerate an untouched new draft. The studio handles replacements through Undo.
  useEffect(() => {
    if (!wizard || !autoPackage) return;
    const proposal = composeLayout(draft, undefined, '', true);
    setPackageNote(proposal.reason.join(' '));
    setDraft((current) => ({
      ...current,
      placements: proposal.plan,
      designVersion: current.designVersion + 1,
    }));
    setPlannerOpened(!!proposal.plan.length);
  }, [
    autoPackage,
    wizard,
    draft.guests,
    draft.width,
    draft.height,
    draft.zones,
    draft.budget,
    draft.packageName,
  ]);
  function choosePackage(next: PackageTemplate) {
    if (wizard) {
      setPackageNote('');
      if (autoPackage || (!draft.placements.length && !plannerOpened)) {
        setAutoPackage(next.name !== 'Custom');
        if (next.name === 'Custom') {
          setPlannerOpened(false);
          setDraft((current) => ({ ...current, placements: [] }));
        }
      } else
        setPackageNote(
          'Your current layout stays in place. Use Design a layout in the editor to preview a replacement.',
        );
    }
    setDraft((current) => {
      const previousRequest = packageTemplate(current.packageName).request;
      const request =
        !current.designRequest || current.designRequest === previousRequest
          ? next.request
          : current.designRequest;
      return { ...current, packageName: next.name, designRequest: request };
    });
  }

  function stepError(index: number): FormIssue | null {
    const fields = formRef.current?.querySelectorAll<HTMLInputElement>(
      `[data-step="${index}"] input, [data-step="${index}"] select, [data-step="${index}"] textarea`,
    );
    const invalid = Array.from(fields ?? []).find((field) => !field.checkValidity());
    if (invalid) {
      const label = invalid.dataset.fieldLabel ?? 'field';
      const message =
        invalid.type === 'checkbox'
          ? 'Confirm how this prototype saves your details.'
          : invalid.validity.typeMismatch
            ? `Enter a valid ${label.toLowerCase()}.`
            : invalid.validity.rangeUnderflow || invalid.validity.rangeOverflow
              ? `Enter ${label.toLowerCase()} from ${invalid.min || '0'} to ${invalid.max || 'the room limit'}.`
              : invalid.validity.stepMismatch
                ? `Use increments of ${invalid.step} for ${label.toLowerCase()}.`
                : invalid.validity.tooShort
                  ? `Enter at least ${invalid.minLength} characters for ${label.toLowerCase()}.`
                  : `Enter the ${label.toLowerCase()}.`;
      return { field: invalid.name, message };
    }
    if (index === 0 && draft.name.trim().length < 2)
      return { field: 'name', message: 'Enter an event name with at least two characters.' };
    if (index === 1 && !draft.motif.trim())
      return { field: 'motif', message: 'Enter a name for your colors or theme.' };
    if (index === 2) {
      if (draft.venue === 'External venue' && !draft.externalVenue?.trim())
        return { field: 'externalVenue', message: 'Enter the external venue name.' };
      const invalidZone = draft.zones?.find(
        (z) =>
          !z.name.trim() ||
          z.x < 0 ||
          z.y < 0 ||
          z.width <= 0 ||
          z.height <= 0 ||
          z.x + z.width > draft.width ||
          z.y + z.height > draft.height,
      );
      if (invalidZone)
        return {
          field: `zone-${invalidZone.id}-name`,
          message: `Place ${invalidZone.name || 'this restricted area'} inside the room. Check its position and dimensions.`,
        };
    }
    if (index === 4 && isNew) {
      if (draft.preferredContact === 'Email' && !draft.contactEmail?.trim())
        return {
          field: 'contactEmail',
          message: 'Enter an email address for your preferred contact method.',
        };
      if (draft.preferredContact === 'Phone' && !draft.contactPhone?.trim())
        return {
          field: 'contactPhone',
          message: 'Enter a phone number for your preferred contact method.',
        };
      if (!draft.contactName?.trim())
        return { field: 'contactName', message: 'Enter your contact name.' };
      if (!draft.contactEmail?.trim() && !draft.contactPhone?.trim())
        return { field: 'contactEmail', message: 'Enter an email address or phone number.' };
      if (!draft.contactConsent)
        return {
          field: 'contactConsent',
          message: 'Confirm how this prototype saves your details.',
        };
    }
    return null;
  }
  function goToStep(next: number, issue?: FormIssue) {
    if (submitting.current) return Promise.resolve();
    const previousRequest = requestedStep.current;
    requestedStep.current = next;
    const apply = () => {
      if (submitting.current) return;
      setStep(next);
      if (next === 5) setEditingReview(false);
      setError(issue?.message ?? '');
      setInvalidField(issue?.field ?? '');
    };
    if (!wizard || (next === step && next === previousRequest)) {
      apply();
      return Promise.resolve();
    }
    return slideChange(apply, {
      target: '.wizard-fields',
      spatial: true,
      effect: (['invitation', 'gallery', 'unfold', 'folio', 'dissolve', 'gallery'] as const)[next],
      direction: next < step ? 'back' : 'forward',
      afterUpdate: () => {
        formRef.current
          ?.querySelector<HTMLElement>(`[data-step="${next}"] h2`)
          ?.focus({ preventScroll: true });
        formRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
      },
    });
  }
  function reportStep(index: number, issue: FormIssue) {
    void goToStep(index, issue).then(() =>
      requestAnimationFrame(() => {
        if (requestedStep.current === index) focusField(issue.field);
      }),
    );
  }
  function nextStep() {
    const message = stepError(step);
    if (message) return reportStep(step, message);
    setFurthestStep((last) => Math.max(last, step + 1));
    goToStep(step + 1);
  }

  async function submit(input: FormEvent<HTMLFormElement>) {
    input.preventDefault();
    if (submitting.current) return;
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
    const clearSavedDraft = prepareDraftCleanup(draft.id, event?.id);
    setSubmitting(true);
    try {
      const synchronized = (await inspiration.current?.synchronize(draft)) ?? draft;
      const saved = {
        ...synchronized,
        name: result.data.name,
        motif: draft.motif.trim(),
        contactName: draft.contactName?.trim(),
        contactEmail: draft.contactEmail?.trim(),
        contactPhone: draft.contactPhone?.trim(),
        briefConfirmed: true,
      };
      if (cloud && wizard) {
        const validated = submittedBriefSchema.safeParse(toEventBrief(saved));
        if (!validated.success) throw new Error(validated.error.issues[0].message);
        const result = await cloud.client.submit(saved, website);
        const submitted = {
          ...saved,
          submissionReference: result.reference,
          remoteVersion: result.version,
          syncDirty: false,
        };
        completed.current = true;
        draftChanged.current?.(submitted);
        setReceipt(submitted);
      } else onSave(saved);
      completed.current = true;
      clearSavedDraft();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The brief cannot save. Try again.');
      setSubmitting(false);
    }
  }

  const pictureCount = pictures.length;
  const previewPicture = pictures[0]?.url;
  const palette = draft.palette ?? looks.find((look) => look.name === draft.motif)?.colors ?? [];
  if (receipt) return <BriefReceipt event={receipt} />;
  return (
    <form
      ref={formRef}
      aria-busy={busy || undefined}
      className={`event-form event-form--${variant}`}
      onSubmit={submit}
      onChangeCapture={(e) => {
        const input = e.target;
        if (!(
          input instanceof HTMLInputElement ||
          input instanceof HTMLSelectElement ||
          input instanceof HTMLTextAreaElement
        ))
          return;
        if (
          invalidField &&
          (input.name === invalidField ||
            (invalidField === 'contactEmail' && input.name === 'contactPhone'))
        ) {
          setInvalidField('');
          setError('');
        }
      }}
      noValidate
    >
      {cloud && (
        <label className="brief-honeypot" aria-hidden="true">
          Website
          <input
            name="website"
            autoComplete="off"
            tabIndex={-1}
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      )}
      {draftStorageError && (
        <p className="notice" role="alert">
          {draftStorageError}
        </p>
      )}
      {cloud && (
        <p className="notice brief-sync-status" role="status">
          {cloudStatus ?? 'Saved on this device'} · Your draft stays private until you submit it.
          {cloud.client.conflict(draft.id) ? (
            <button type="button" className="text-button" onClick={() => setRecovering(true)}>
              Recover draft
            </button>
          ) : cloudStatus &&
            !['Saved', 'Saving', 'Submitted', 'Saved on this device'].includes(cloudStatus) ? (
            <button
              type="button"
              className="text-button"
              disabled={retrying || busy}
              onClick={async () => {
                setRetrying(true);
                setError('');
                try {
                  if (inspiration.current) await inspiration.current.synchronize(draft);
                  else await cloud.client.save(draft);
                } catch (error) {
                  setError(
                    error instanceof Error ? error.message : 'The draft cannot save. Try again.',
                  );
                } finally {
                  setRetrying(false);
                }
              }}
            >
              {retrying ? 'Saving…' : 'Retry saving'}
            </button>
          ) : null}
        </p>
      )}
      {recovering && (
        <DraftRecovery
          draft={draft}
          onClose={() => setRecovering(false)}
          onStart={() => {
            completed.current = true;
          }}
          onFailure={() => {
            completed.current = false;
          }}
        />
      )}
      {wizard && (
        <nav className="wizard-progress" aria-label="Event creation steps">
          <div className="brief-meter">
            <div className="wizard-progress-caption">
              <strong>Event brief</strong>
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
          <p className="brief-running-summary">
            {draft.type} · {draft.date ? dateLabel(draft.date) : 'Choose a date'} · {draft.guests}{' '}
            {draft.guests === 1 ? 'guest' : 'guests'}
            {draft.motif && ` · ${draft.motif}`}
          </p>
        </nav>
      )}
      <div
        className={
          wizard
            ? `wizard-layout ${plannerOpened && step === 2 ? 'wizard-layout--editing' : ''}`
            : 'brief-fields-layout'
        }
      >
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
                <p>Enter a name and date. You can adjust the guest count and budget later.</p>
              </div>
            </div>
            <div className="form-grid create-fields">
              <label className="span-2">
                Event name
                <input
                  {...field('name', 'Event name')}
                  required
                  minLength={2}
                  maxLength={80}
                  value={draft.name}
                  onChange={(input) => set('name', input.target.value)}
                  placeholder="e.g. Maya & Luis · Wedding reception"
                />
                {fieldError('name')}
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
                  {...field('date', 'Event date')}
                  type="date"
                  required
                  value={draft.date}
                  onChange={(input) => set('date', input.target.value)}
                />
                {fieldError('date')}
              </label>
              <label>
                Estimated guests
                <input
                  {...field('guests', 'Estimated guests')}
                  type="number"
                  required
                  min={1}
                  max={500}
                  value={draft.guests}
                  onChange={(input) => set('guests', Number(input.target.value))}
                />
                <input
                  type="range"
                  min={1}
                  max={500}
                  value={Math.min(draft.guests, 500)}
                  aria-label="Guest count slider"
                  onChange={(input) => set('guests', Number(input.target.value))}
                />
                {fieldError('guests')}
              </label>
              <label>
                Planning budget (PHP)
                <input
                  {...field('budget', 'Planning budget (PHP)')}
                  type="number"
                  required
                  min={1000}
                  max={100000000}
                  step={100}
                  value={draft.budget}
                  onChange={(input) => set('budget', Number(input.target.value))}
                />
                {fieldError('budget')}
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
                    {packageTemplates.map((choice) => (
                      <button
                        type="button"
                        key={choice.name}
                        aria-label={`Choose ${choice.name} package`}
                        aria-pressed={selectedPackage.name === choice.name}
                        onClick={() => choosePackage(choice)}
                      >
                        <strong>{choice.name}</strong>
                        <small>{choice.lead}</small>
                      </button>
                    ))}
                  </div>
                  <div className="package-detail" key={selectedPackage.name} aria-live="polite">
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
                    ) : null}
                    {autoPackage && draft.placements.length > 0 && (
                      <div>
                        <MiniPlan event={draft} />
                        <small>
                          {draft.placements.length} items · {seatCount(draft.placements)} seats
                        </small>
                      </div>
                    )}
                    {packageNote && <p role="status">{packageNote}</p>}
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
                <p>Choose a palette or enter your own theme. You can change each color below.</p>
              </div>
            </div>
            <div className="create-palette" role="group" aria-label="Suggested color palettes">
              {looks.map((look) => (
                <button
                  type="button"
                  className={`create-palette-option ${draft.motif === look.name ? 'selected' : ''}`}
                  aria-pressed={draft.motif === look.name}
                  key={look.name}
                  onClick={() => chooseColours([...look.colors], look.name)}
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
              onChange={(colors) => chooseColours(colors)}
            />
            <div className="form-grid create-fields">
              <label className="span-2">
                Exact colors or motif
                <input
                  {...field('motif', 'Exact colors or motif')}
                  required
                  value={draft.motif}
                  onChange={(input) => set('motif', input.target.value)}
                  placeholder="e.g. Dusty rose, cream, and a little gold"
                />
                {fieldError('motif')}
              </label>
              <label className="span-2">
                What would you like in the setup?
                <textarea
                  {...field('designRequest', 'What would you like in the setup?')}
                  maxLength={4000}
                  rows={3}
                  value={draft.designRequest ?? ''}
                  onChange={(input) => set('designRequest', input.target.value)}
                  placeholder="Tell us about tables, flowers, a stage, a photo area, or anything else you want."
                />
              </label>
              <label className="span-2">
                Other event details
                <textarea
                  {...field('notes', 'Other event details')}
                  maxLength={4000}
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
                  Choose the venue and check the room size. The venue team confirms the
                  measurements.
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
                    {...field('externalVenue', 'External venue name')}
                    required
                    value={draft.externalVenue ?? ''}
                    onChange={(input) => set('externalVenue', input.target.value)}
                    placeholder="Enter the venue name"
                  />
                  {fieldError('externalVenue')}
                </label>
              )}
              <label>
                Room width (meters)
                <input
                  {...field('width', 'Room width (meters)')}
                  required
                  type="number"
                  min={6}
                  max={50}
                  step={0.1}
                  value={draft.width}
                  onChange={(input) => set('width', Number(input.target.value))}
                />
                {fieldError('width')}
              </label>
              <label>
                Room depth (meters)
                <input
                  {...field('height', 'Room depth (meters)')}
                  required
                  type="number"
                  min={6}
                  max={50}
                  step={0.1}
                  value={draft.height}
                  onChange={(input) => set('height', Number(input.target.value))}
                />
                {fieldError('height')}
              </label>
            </div>
            <label className="brief-venue-use">
              How will you use the venue?
              <textarea
                {...field('venueUse', 'How will you use the venue?')}
                maxLength={500}
                value={draft.venueUse ?? ''}
                onChange={(e) => set('venueUse', e.target.value)}
                placeholder="Reception, ceremony, dinner, dancing…"
              />
            </label>
            {wizard && (
              <div className="brief-layout-entry">
                <p id="layout-entry-hint">
                  {plannerOpened
                    ? `${seatCount(draft.placements)} seats for ${draft.guests} guests. Your floor plan is below.`
                    : 'Optional. Start with a sample layout for your guests or continue without a floor plan.'}
                </p>
                <button
                  type="button"
                  className="button primary design-layout-button"
                  aria-describedby="layout-entry-hint"
                  onClick={() => {
                    setAutoPackage(false);
                    if (!plannerOpened && !draft.placements.length) {
                      const kind =
                        draft.type === 'Wedding'
                          ? 'Wedding'
                          : draft.type === 'Debut'
                            ? 'Debut'
                            : 'Dinner';
                      setDraft((current) => ({
                        ...current,
                        placements: (selectedPackage.name === 'Custom'
                          ? starterLayout(current, kind)
                          : composeLayout(current, undefined, '', true).plan
                        ).map((p) => ({
                          ...p,
                          customColor: current.palette?.[0],
                          cushionColor: current.palette?.[1],
                        })),
                      }));
                    }
                    setPlannerOpened(true);
                    requestAnimationFrame(() => {
                      const planner = plannerRef.current;
                      if (!planner || planner.hidden) return;
                      planner.focus({ preventScroll: true });
                      planner.scrollIntoView({
                        block: 'start',
                        behavior: motionReduced() ? 'instant' : 'smooth',
                      });
                    });
                  }}
                >
                  {plannerOpened ? 'Go to my layout' : 'Design my layout'} <ArrowRight size={16} />
                </button>
              </div>
            )}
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
                        {...field(`zone-${zone.id}-name`, `Restricted area ${index + 1} name`)}
                        value={zone.name}
                        onChange={(input) => change('name', input.target.value)}
                      />
                      {fieldError(`zone-${zone.id}-name`)}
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
                            {...field(
                              `zone-${zone.id}-${key}`,
                              `Restricted area ${index + 1} ${{ x: 'left position', y: 'top position', width: 'width', height: 'depth' }[key]}`,
                            )}
                            value={zone[key]}
                            onChange={(input) => change(key, Number(input.target.value))}
                          />
                          {fieldError(`zone-${zone.id}-${key}`)}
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
                  {cloud
                    ? 'Pictures and notes are optional. Only you and the venue team can open submitted pictures.'
                    : 'Pictures and notes are optional. Your pictures stay in this browser.'}
                </p>
              </div>
            </div>
            <InspirationPicker
              ref={inspiration}
              event={draft}
              permission={picturePermission}
              onPermission={setPicturePermission}
              onChange={setDraft}
              onPictures={setPictures}
            />
            <div className="form-grid create-fields">
              <label className="span-2">
                What should we notice in your references?
                <textarea
                  {...field('referenceNotes', 'What should we notice in your references?')}
                  maxLength={4000}
                  rows={2}
                  value={draft.referenceNotes ?? ''}
                  onChange={(input) => set('referenceNotes', input.target.value)}
                  placeholder="e.g. The shape of the backdrop and the flowers, but not the table color."
                />
              </label>
              <label className="span-2">
                Style and item keywords
                <input
                  maxLength={500}
                  value={draft.referenceTags ?? ''}
                  onChange={(input) => set('referenceTags', input.target.value)}
                  placeholder="e.g. round tables, soft florals, warm lights"
                />
              </label>
              <AIEventPreviewPlaceholder event={draft} pictureCount={pictures.length} />
            </div>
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
                <p>
                  Enter your name and at least one way to reach you. Choose your preferred method
                  below.
                </p>
              </div>
            </div>
            <div className="form-grid create-fields">
              <label className="span-2">
                Contact name
                <input
                  {...field('contactName', 'Contact name')}
                  required={isNew}
                  value={draft.contactName ?? ''}
                  onChange={(input) => set('contactName', input.target.value)}
                  placeholder="Your full name"
                  autoComplete="name"
                />
                {fieldError('contactName')}
              </label>
              <label>
                Email address
                <input
                  {...field('contactEmail', 'Email address')}
                  type="email"
                  value={draft.contactEmail ?? ''}
                  onChange={(input) => set('contactEmail', input.target.value)}
                  placeholder="name@example.com"
                  autoComplete="email"
                />
                {fieldError('contactEmail')}
              </label>
              <label>
                Phone number
                <input
                  {...field('contactPhone', 'Phone number')}
                  type="tel"
                  value={draft.contactPhone ?? ''}
                  onChange={(input) => set('contactPhone', input.target.value)}
                  placeholder="09…"
                  autoComplete="tel"
                />
                {fieldError('contactPhone')}
              </label>
            </div>
            <label className="brief-preferred-contact">
              Preferred contact method
              <select
                {...field('preferredContact', 'Preferred contact method')}
                value={draft.preferredContact ?? 'Either'}
                onChange={(e) => set('preferredContact', e.target.value)}
              >
                <option>Either</option>
                <option>Email</option>
                <option>Phone</option>
              </select>
            </label>
            {cloud && (
              <p className="brief-privacy">
                We keep your name and contact details to discuss this event request. Your draft is
                private. The venue team receives it when you submit.
              </p>
            )}
            <label className="create-consent-line create-data-consent">
              <input
                {...field(
                  'contactConsent',
                  cloud
                    ? 'The venue team can use these contact details for this event request.'
                    : 'I understand that this prototype saves my event and contact details in this browser only.',
                )}
                type="checkbox"
                required={isNew}
                checked={!!draft.contactConsent}
                onChange={(input) => set('contactConsent', input.target.checked)}
              />
              {cloud
                ? 'The venue team can use these contact details for this event request.'
                : 'I understand that this prototype saves my event and contact details in this browser only.'}
            </label>
            {fieldError('contactConsent')}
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
                  <p>Check your details. You can change each part before submitting the brief.</p>
                </div>
              </div>
              {draft.placements.length > 0 && (
                <div className="review-mini-plan">
                  <MiniPlan event={draft} />
                  <p>
                    {seatCount(draft.placements)} seats for {draft.guests} guests ·{' '}
                    {draft.placements.filter((p) => p.tableNumber !== undefined).length} numbered
                    tables
                  </p>
                  <p>
                    {draft.placements
                      .filter((p) => p.tableNumber !== undefined)
                      .map((p) => `Table ${p.tableNumber}`)
                      .join(' · ') || 'No tables added'}
                  </p>
                  {seatCount(draft.placements) < draft.guests && (
                    <p className="notice">
                      The plan has fewer seats than guests. The venue team will review your request.
                    </p>
                  )}
                  {layoutIssues(draft.placements, draft.width, draft.height, draft.zones).map(
                    (issue) => (
                      <p role="alert" key={issue}>
                        {issue}
                      </p>
                    ),
                  )}
                </div>
              )}
              {[
                {
                  title: 'The occasion',
                  index: 0,
                  rows: [
                    ['Event', draft.name],
                    ['Occasion', draft.type],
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
                    ...(palette.length ? [['Colors', palette.join(' · ')]] : []),
                    ['Setup', draft.designRequest || 'To be discussed'],
                    ...(draft.notes ? [['Notes', draft.notes]] : []),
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
                    ['Branch', draft.branch ?? 'Main branch'],
                    ...(draft.venueUse ? [['Use', draft.venueUse]] : []),
                    ...(draft.zones?.length
                      ? [['Restricted areas', draft.zones.map((zone) => zone.name).join(', ')]]
                      : []),
                    ...(!draft.placements.length ? [['Layout', 'No floor plan added']] : []),
                  ],
                },
                {
                  title: 'Your inspiration',
                  index: 3,
                  rows: [
                    ['Pictures', `${pictureCount} reference pictures`],
                    ['Details', draft.referenceNotes || 'No additional notes'],
                    ...(draft.referenceTags ? [['Keywords', draft.referenceTags]] : []),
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
                    ['Preference', draft.preferredContact ?? 'Either'],
                  ],
                },
              ].map((group) => (
                <div className="review-group" key={group.title}>
                  <div>
                    <h3>{group.title}</h3>
                    <button
                      className="text-button"
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEditingReview(true);
                        void goToStep(group.index);
                      }}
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
          {wizard && plannerOpened && (
            <div
              className="brief-embedded-planner"
              ref={plannerRef}
              role="region"
              aria-label="Floor plan editor"
              tabIndex={-1}
              hidden={step !== 2}
            >
              <Suspense fallback={<p role="status">Preparing your room…</p>}>
                <BriefFloorPlanner
                  event={draft}
                  active={step === 2}
                  locked={false}
                  owner={false}
                  guidance={[]}
                  onUpdate={updatePlanner}
                  onDraft={updatePlan}
                  onQuote={() => {
                    setFurthestStep(5);
                    void goToStep(5);
                  }}
                  onEditBrief={(index) => {
                    setFurthestStep((last) => Math.max(last, index));
                    void goToStep(index);
                  }}
                  notify={setError}
                />
              </Suspense>
            </div>
          )}
          <div className="create-actions">
            {(!wizard || step === 5) && (
              <p className="create-save-note">
                {cloud
                  ? 'This is an event request. The venue team checks the date, room measurements, availability, prices, and terms before confirmation.'
                  : 'This is a planning prototype. The owner checks the date, room measurements, availability, prices, and terms.'}
              </p>
            )}
            {error && (
              <div role="alert" tabIndex={-1} className="form-error-summary">
                <span>{error}</span>
                {invalidField && (
                  <button type="button" onClick={() => focusField(invalidField)}>
                    Show the field <ArrowLeft size={13} />
                  </button>
                )}
              </div>
            )}
            {wizard && editingReview && step < 4 && (
              <button
                type="button"
                className="text-button brief-return"
                disabled={busy}
                onClick={() => {
                  const issue = stepError(step);
                  if (issue) reportStep(step, issue);
                  else void goToStep(5);
                }}
              >
                Return to review
              </button>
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
                  : cloud && wizard
                    ? 'Submit event brief'
                    : isNew
                      ? 'Create event and open studio'
                      : 'Save event brief'}
              {isNew ? <ArrowRight size={17} /> : <Check size={17} />}
            </button>
          </div>
        </div>
        {wizard && (
          <aside className="event-preview" aria-label="Your event preview">
            {step !== 5 && draft.placements.length > 0 && (
              <MiniPlan event={draft} className="brief-live-plan" />
            )}
            {step === 5 ? (
              <section className="review-estimate" aria-label="Planning estimate">
                <span className="eyebrow">
                  {estimate === null ? 'Room plan pending' : 'Estimated setup price'}
                </span>
                <strong>{estimate === null ? 'Request a layout' : money(estimate)}</strong>
                {estimate !== null && (
                  <p>
                    {estimate === draft.budget
                      ? 'Matches your budget'
                      : money(Math.abs(draft.budget - estimate)) +
                        (estimate > draft.budget ? ' above your budget' : ' under your budget')}
                  </p>
                )}
                <small>
                  {estimate === null
                    ? 'The team can help you plan the room after submission.'
                    : 'Includes sample venue, setup and item rates. The owner confirms the final quotation.'}
                </small>
              </section>
            ) : (
              <div className="event-preview-photo" key={previewPicture ?? draft.type}>
                {previewPicture ? (
                  <img src={previewPicture} alt="Your chosen event inspiration" />
                ) : (
                  <EventPhoto type={draft.type} />
                )}
                <span>{previewPicture ? 'Your inspiration' : 'Illustrative event photo'}</span>
              </div>
            )}
            <div className="event-preview-details">
              <span className="preview-occasion">{draft.type}</span>
              <h2>{draft.name || 'Your next celebration'}</h2>
              <p>
                {draft.date ? dateLabel(draft.date) : 'Choose a date'} · {draft.guests}{' '}
                {draft.guests === 1 ? 'guest' : 'guests'}
              </p>
              <div className="preview-palette" aria-label="Selected event colors">
                {palette.map((color, i) => (
                  <i key={i} style={{ backgroundColor: color }} title={color} />
                ))}
              </div>
              {draft.motif && <p>{draft.motif}</p>}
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
              {step === 4 && draft.contactName && (
                <p className="preview-footnote">
                  Contact · {draft.contactName}
                  {draft.preferredContact !== 'Phone' &&
                    draft.contactEmail &&
                    ` · ${draft.contactEmail}`}
                  {draft.preferredContact !== 'Email' &&
                    draft.contactPhone &&
                    ` · ${draft.contactPhone}`}
                </p>
              )}
            </div>
          </aside>
        )}
      </div>
    </form>
  );
}
