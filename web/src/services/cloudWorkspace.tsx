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
export const CloudDraftContext = createContext<{
  client: DraftSync;
  status: Record<string, string>;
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
  return { client: enabled ? client : null, status, loading, refresh };
}
