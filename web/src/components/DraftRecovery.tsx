import { useState } from 'react';
import type { EventRecord } from '../domain/types';
import { useCloudDraft } from '../services/cloudWorkspace';
import { Modal } from './ui';

export function DraftRecovery({
  draft,
  onClose,
  onStart,
  onFailure,
}: {
  draft: EventRecord;
  onClose: () => void;
  onStart: () => void;
  onFailure: () => void;
}) {
  const cloud = useCloudDraft();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const remote = cloud?.client.conflict(draft.id);
  return (
    <Modal
      title="Keep both draft versions"
      dismissible={!busy}
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <p>
        Another tab or device saved different answers. Keep your answers in a separate private
        draft.
      </p>
      <p>The saved version stays in My events. Neither version replaces the other.</p>
      <dl>
        <dt>On this device</dt>
        <dd>
          {draft.name || 'Untitled event'} · {draft.guests} guests ·{' '}
          {draft.motif || 'Style to choose'}
        </dd>
        <dt>Saved version</dt>
        <dd>
          {remote?.brief.name || 'Saved event'} · {remote?.brief.guestCount} guests ·{' '}
          {remote?.brief.theme || 'Style to choose'}
        </dd>
      </dl>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <button type="button" className="button secondary" disabled={busy} onClick={onClose}>
          Cancel
        </button>
        <button
          type="button"
          className="button primary"
          disabled={busy || !cloud}
          onClick={async () => {
            if (!cloud || busy) return;
            setBusy(true);
            setError('');
            onStart();
            try {
              await cloud.copyDraft(draft);
            } catch (error) {
              onFailure();
              setBusy(false);
              setError(
                error instanceof Error
                  ? error.message
                  : 'The copy cannot save. Your original draft stays on this device.',
              );
            }
          }}
        >
          {busy ? 'Keeping both drafts…' : 'Keep both drafts'}
        </button>
      </div>
    </Modal>
  );
}
