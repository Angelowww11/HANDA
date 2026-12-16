import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react';
import { DraftSync } from './DraftSync';
import { briefApi, type CloudBrief } from './briefApi';
import { fromEventBrief, toEventBrief } from '../domain/brief';
import type { AppState, EventRecord } from '../domain/types';
import { currentSession } from './auth';
import { localRepository } from './repository';
import { readFormDraft, saveFormDraft, removeFormDraft } from './formDraft';
import { clearReferencePhotos, listReferencePhotos, removeReferencePhoto } from './referencePhotos';
import { copyDraftPictures, deviceDraftCopy } from './draftRecovery';
import { removePlanDraft } from './planDraft';
export const CloudDraftContext = createContext<{
  client: DraftSync;
  status: Record<string, string>;
  copyDraft: (source: EventRecord) => Promise<void>;
} | null>(null);
export const useCloudDraft = () => useContext(CloudDraftContext);
const hash = (event: EventRecord) => {
  try {
    return JSON.stringify(toEventBrief(event));
  } catch {
    return null;
  }
};

export function useCloudWorkspace(
  state: AppState,
  setState: Dispatch<SetStateAction<AppState>>,
  enabled: boolean,
) {
  const [status, setStatus] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(enabled);
  const [hydrated, setHydrated] = useState(!enabled);
  const mounted = useRef(true);
  const latestState = useRef(state);
  latestState.current = state;
  const [client] = useState(
    () =>
      new DraftSync({
        send: briefApi,
        status(id, message) {
          if (mounted.current)
            setStatus((previous) =>
              previous[id] === message ? previous : { ...previous, [id]: message },
            );
        },
        acknowledged(id, version, savedHash) {
          if (!mounted.current) return;
          setState((previous) => ({
            ...previous,
            events: previous.events.map((event) =>
              event.id === id
                ? { ...event, remoteVersion: version, syncDirty: hash(event) !== savedHash }
                : event,
            ),
          }));
        },
      }),
  );
  const refresh = useCallback(async () => {
    if (!enabled) return;
    setLoading(true);
    try {
      const records: CloudBrief[] = [];
      let cursor: string | null | undefined;
      const seen = new Set<string>();
      do {
        const page = await briefApi<{ briefs: CloudBrief[]; cursor: string | null }>({
          op: 'drafts.list',
          ...(cursor ? { cursor } : {}),
        });
        records.push(...page.briefs);
        cursor = page.cursor;
        if (cursor) {
          if (seen.has(cursor)) break;
          seen.add(cursor);
        }
      } while (cursor);
      if (!mounted.current) return;
      setState((previous) => {
        const events = [...previous.events];
        for (const record of records) {
          const remote = fromEventBrief(record.brief, record),
            index = events.findIndex((event) => event.id === remote.id),
            local = events[index];
          if (!local) {
            events.push(remote);
            continue;
          }
          const localHash = hash(local);
          const pending = local.syncDirty && localHash !== client.acknowledged(local.id)?.hash;
          if (pending || (!local.remoteVersion && !local.submissionReference)) {
            if (hash(local) === JSON.stringify(record.brief))
              events[index] = {
                ...local,
                remoteVersion: record.version,
                syncDirty: false,
                submissionReference: record.reference ?? undefined,
              };
            continue;
          }
          if ((remote.remoteVersion ?? 0) >= (local.remoteVersion ?? 0))
            events[index] = {
              ...local,
              ...remote,
              quote: local.quote,
              agreement: local.agreement,
              baseline: local.baseline,
              amendments: local.amendments,
              payments: local.payments,
              activity: local.activity,
              options: local.options,
            };
        }
        return {
          ...previous,
          events,
          selectedId: events.some((event) => event.id === previous.selectedId)
            ? previous.selectedId
            : (events[0]?.id ?? ''),
        };
      });
      setStatus((previous) => ({ ...previous, workspace: '' }));
    } catch {
      if (mounted.current)
        setStatus((previous) => ({
          ...previous,
          workspace: navigator.onLine
            ? 'The saved briefs cannot load. Your device keeps its drafts. Try again.'
            : 'Offline, kept on this device',
        }));
    } finally {
      if (mounted.current) {
        setLoading(false);
        setHydrated(true);
      }
    }
  }, [enabled, setState, client]);
  useEffect(() => {
    mounted.current = true;
    client.activate();
    if (enabled) void refresh();
    const online = () => {
      if (enabled) void refresh().then(() => client.retry());
    };
    const offline = () => {
      if (enabled)
        setStatus((previous) => ({ ...previous, workspace: 'Offline, kept on this device' }));
    };
    window.addEventListener('online', online);
    window.addEventListener('offline', offline);
    return () => {
      mounted.current = false;
      client.dispose();
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
    };
  }, [client, enabled, refresh]);
  useEffect(() => {
    if (!enabled || !hydrated) return;
    for (const event of state.events) {
      if (event.submissionReference) continue;
      if (event.remoteVersion && !event.syncDirty) client.seed(event);
      else client.queue(event);
    }
  }, [client, state.events, enabled, hydrated]);
  const copyDraft = async (source: EventRecord) => {
    const session = currentSession();
    if (!enabled || session?.mode !== 'firebase') throw Error('Sign in to recover this draft.');
    const sameAccount = () => {
      const active = currentSession();
      return mounted.current && active?.mode === 'firebase' && active.uid === session.uid;
    };
    // Read the newest cloud version. A retained conflict also permits recovery offline.
    let remote = client.conflict(source.id);
    try {
      remote = await briefApi<CloudBrief>({ op: 'draft.get', id: source.id });
    } catch (error) {
      if (!remote) throw error;
    }
    if (!sameAccount()) throw Error('The account changed. Sign in again to recover this draft.');
    const copy = deviceDraftCopy(source, crypto.randomUUID());
    let committed = false;
    try {
      await copyDraftPictures(source, copy.id);
      if (!sameAccount())
        throw Error('The account changed. Your original draft stays on this device.');
      const previous = latestState.current;
      const unfinished = readFormDraft();
      const cached =
        readFormDraft(source.id) ?? (unfinished?.draft.id === source.id ? unfinished : null);
      // Keep local documents with the original record. They never become approvals for the copy.
      const original = previous.events.find((event) => event.id === source.id) ?? source;
      const saved = {
        ...original,
        ...fromEventBrief(remote.brief, remote),
        quote: original.quote,
        agreement: original.agreement,
        baseline: original.baseline,
        amendments: original.amendments,
        payments: original.payments,
        activity: original.activity,
        options: original.options,
        syncDirty: false,
      };
      const next: AppState = {
        ...previous,
        selectedId: copy.id,
        events: [...previous.events.filter((event) => event.id !== source.id), saved, copy],
      };
      saveFormDraft(
        {
          draft: copy,
          base: copy,
          step: cached?.step ?? 0,
          furthestStep: cached?.furthestStep ?? 0,
          picturePermission: cached?.picturePermission ?? false,
        },
        copy.id,
      );
      if (!localRepository.save(next))
        throw Error('Free some device storage, then try recovery again.');
      committed = true;
      latestState.current = next;
      setState(next);
      // Remove obsolete form caches only after the independent copy is durable.
      removeFormDraft(source.id);
      removePlanDraft(source.id);
      if (readFormDraft()?.draft.id === source.id) removeFormDraft();
      client.acceptSaved(saved);
      client.queue(copy, 0);
      // The device pictures now belong to the independent copy. Keep the original's cache current.
      const savedPhotoIds = new Set(remote.brief.inspiration.photos);
      await listReferencePhotos(source.id)
        .then((pictures) =>
          Promise.all(
            pictures
              .filter((photo) => !photo.remoteId || !savedPhotoIds.has(photo.remoteId))
              .map((photo) => removeReferencePhoto(photo.id)),
          ),
        )
        .catch(() => undefined);
      return copy.id;
    } finally {
      if (!committed) {
        await clearReferencePhotos([copy.id]).catch(() => undefined);
        if (sameAccount()) removeFormDraft(copy.id);
      }
    }
  };
  return { client: enabled ? client : null, status, loading, refresh, copyDraft };
}
