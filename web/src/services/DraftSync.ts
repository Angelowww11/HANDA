import { z } from 'zod';
import { toEventBrief, eventBriefSchema, type EventBrief } from '../domain/brief';
import type { EventRecord } from '../domain/types';
import { BriefApiError, type CloudBrief } from './briefApi';
type Entry = {
  version: number;
  wanted?: EventBrief;
  hash: string;
  ack: string;
  timer?: ReturnType<typeof setTimeout>;
  chain: Promise<unknown>;
  submitted: boolean;
  localOnly: boolean;
  conflict?: CloudBrief;
};
type Options = {
  send: (body: unknown) => Promise<unknown>;
  acknowledged: (id: string, version: number, hash: string) => void;
  status: (id: string, message: string) => void;
  online?: () => boolean;
};
const acknowledgement = z.object({ version: z.number().int().positive() });
const remoteDraft = z.object({
  brief: eventBriefSchema,
  version: z.number().int().positive(),
  status: z.enum(['Draft', 'New', 'Contacted', 'Confirmed']).default('Draft'),
  reference: z.string().nullable().optional(),
});
const conflictMessage = 'This brief changed in another tab. Your device keeps these answers.';
/** Serialize writes per brief. Changes made during a request remain queued. */
export class DraftSync {
  private entries = new Map<string, Entry>();
  private disposed = false;
  constructor(private options: Options) {}
  activate() {
    this.disposed = false;
  }
  acknowledged(id: string) {
    const entry = this.entries.get(id);
    return entry ? { hash: entry.ack, version: entry.version } : null;
  }
  conflict(id: string) {
    const value = this.entries.get(id)?.conflict;
    return value ? structuredClone(value) : null;
  }
  private entry(event: EventRecord) {
    let entry = this.entries.get(event.id);
    if (!entry) {
      entry = {
        version: event.remoteVersion ?? 0,
        hash: '',
        ack: '',
        chain: Promise.resolve(),
        submitted: !!event.submissionReference,
        localOnly: false,
      };
      this.entries.set(event.id, entry);
    }
    return entry;
  }
  private status(id: string, message: string) {
    if (!this.disposed) this.options.status(id, message);
  }
  seed(event: EventRecord) {
    const entry = this.entry(event);
    if (entry.conflict) return;
    if (
      (!entry.wanted || entry.hash === entry.ack) &&
      event.remoteVersion &&
      event.remoteVersion >= entry.version
    ) {
      entry.version = event.remoteVersion;
      try {
        entry.ack = JSON.stringify(toEventBrief(event));
        entry.hash = entry.ack;
        entry.wanted = undefined;
        entry.localOnly = false;
        this.status(event.id, 'Saved');
      } catch {
        entry.wanted = undefined;
        entry.localOnly = true;
        this.status(event.id, 'Saved on this device');
      }
    }
  }
  queue(event: EventRecord, delay = 1000) {
    const entry = this.entry(event);
    if (this.disposed || entry.submitted || event.submissionReference) return;
    try {
      const next = JSON.stringify(toEventBrief(event));
      if (next === entry.hash && entry.timer && delay >= 0) return;
      clearTimeout(entry.timer);
      entry.timer = undefined;
      entry.hash = next;
      entry.wanted = JSON.parse(entry.hash) as EventBrief;
      entry.localOnly = false;
    } catch {
      clearTimeout(entry.timer);
      entry.timer = undefined;
      entry.wanted = undefined;
      entry.localOnly = true;
      this.status(event.id, entry.conflict ? conflictMessage : 'Saved on this device');
      return;
    }
    if (entry.conflict) {
      this.status(event.id, conflictMessage);
      return;
    }
    if (entry.hash === entry.ack) {
      if (entry.version && !this.disposed)
        this.options.acknowledged(event.id, entry.version, entry.ack);
      this.status(event.id, 'Saved');
      return;
    }
    if (!(this.options.online?.() ?? navigator.onLine)) {
      this.status(event.id, 'Offline, kept on this device');
      return;
    }
    this.status(event.id, 'Saving');
    if (delay >= 0)
      entry.timer = setTimeout(() => {
        entry.timer = undefined;
        void this.flush(event.id).catch(() => undefined);
      }, delay);
  }
  private async pump(id: string, entry: Entry) {
    if (entry.conflict) {
      this.status(id, conflictMessage);
      throw new BriefApiError(409, conflictMessage);
    }
    while (entry.wanted && entry.hash !== entry.ack && !entry.submitted) {
      if (!(this.options.online?.() ?? navigator.onLine)) {
        this.status(id, 'Offline, kept on this device');
        throw new BriefApiError(0, 'Connect to the internet to synchronize this draft.');
      }
      const sent = entry.wanted,
        hash = entry.hash;
      try {
        const response = await this.options.send({
          op: 'draft.save',
          brief: sent,
          expectedVersion: entry.version,
        });
        entry.version = acknowledgement.parse(response).version;
      } catch (error) {
        if (error instanceof BriefApiError && error.status === 409) {
          let remote: z.infer<typeof remoteDraft>;
          try {
            remote = remoteDraft.parse(await this.options.send({ op: 'draft.get', id }));
          } catch (readError) {
            this.status(
              id,
              'The saved version cannot load. Your device keeps these answers. Try again.',
            );
            throw readError;
          }
          if (JSON.stringify(remote.brief) !== hash) {
            entry.conflict = remote;
            this.status(id, conflictMessage);
            throw error;
          }
          entry.version = remote.version;
        } else {
          this.status(
            id,
            entry.localOnly
              ? 'Saved on this device'
              : error instanceof BriefApiError
                ? `${error.message} Your device keeps these answers.`
                : 'The connection stopped. Your device keeps these answers.',
          );
          throw error;
        }
      }
      entry.ack = hash;
      if (!this.disposed) this.options.acknowledged(id, entry.version, hash);
    }
    this.status(id, entry.localOnly ? 'Saved on this device' : 'Saved');
    return entry.version;
  }
  flush(id: string): Promise<number> {
    const entry = this.entries.get(id);
    if (!entry) return Promise.resolve(0);
    clearTimeout(entry.timer);
    entry.timer = undefined;
    const work = entry.chain.catch(() => undefined).then(() => this.pump(id, entry));
    entry.chain = work;
    return work;
  }
  save(event: EventRecord) {
    toEventBrief(event);
    this.queue(event, -1);
    return this.flush(event.id);
  }
  /** Call only after preserving the device answers in a separate draft. */
  acceptSaved(event: EventRecord) {
    const entry = this.entry(event);
    if (!event.remoteVersion) throw Error('The saved draft has no version.');
    clearTimeout(entry.timer);
    entry.timer = undefined;
    entry.version = event.remoteVersion;
    entry.ack = JSON.stringify(toEventBrief(event));
    entry.hash = entry.ack;
    entry.wanted = undefined;
    entry.conflict = undefined;
    entry.localOnly = false;
    entry.submitted = !!event.submissionReference;
    this.options.acknowledged(event.id, entry.version, entry.ack);
    this.status(event.id, entry.submitted ? 'Submitted' : 'Saved');
  }
  async submit(event: EventRecord, website: string) {
    await this.save(event);
    const entry = this.entry(event);
    const work = entry.chain
      .catch(() => undefined)
      .then(async () => {
        await this.pump(event.id, entry);
        const result = z.object({ reference: z.string().min(1), status: z.string() }).parse(
          await this.options.send({
            op: 'brief.submit',
            id: event.id,
            expectedVersion: entry.version,
            website,
          }),
        );
        entry.submitted = true;
        clearTimeout(entry.timer);
        this.status(event.id, 'Submitted');
        return { ...result, version: entry.version };
      });
    entry.chain = work;
    return work;
  }
  retry() {
    return Promise.allSettled([...this.entries.keys()].map((id) => this.flush(id)));
  }
  dispose() {
    this.disposed = true;
    this.entries.forEach((entry) => clearTimeout(entry.timer));
  }
}
