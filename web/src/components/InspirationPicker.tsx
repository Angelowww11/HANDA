import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, Trash2 } from 'lucide-react';
import { MAX_PHOTO_BYTES, MAX_PHOTOS, PHOTO_TYPES } from '../domain/brief';
import type { EventRecord } from '../domain/types';
import { useCloudDraft } from '../services/cloudWorkspace';
import { briefApi } from '../services/briefApi';
import { downloadPhoto, uploadPhoto } from '../services/cloudPhotos';
import {
  addReferencePhotos,
  listReferencePhotos,
  putReferencePhoto,
  removeReferencePhoto,
  type ReferencePhoto,
} from '../services/referencePhotos';

type Picture = ReferencePhoto & { url: string; fresh?: boolean };
export type InspirationHandle = { synchronize: (event: EventRecord) => Promise<EventRecord> };
export const InspirationPicker = forwardRef<
  InspirationHandle,
  {
    event: EventRecord;
    permission: boolean;
    onPermission: (value: boolean) => void;
    onChange: (event: EventRecord) => void;
    onPictures: (pictures: { url: string }[]) => void;
  }
>(function InspirationPicker({ event, permission, onPermission, onChange, onPictures }, ref) {
  const cloud = useCloudDraft();
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [working, setWorking] = useState(false);
  const latest = useRef(event);
  latest.current = event;
  const images = useRef(pictures);
  images.current = pictures;
  const callbacks = useRef({ onChange, onPictures });
  callbacks.current = { onChange, onPictures };
  const chain = useRef<Promise<EventRecord> | null>(null);
  const urls = useRef(new Set<string>());
  const dragged = useRef('');
  const display = (photo: ReferencePhoto, fresh = false): Picture => {
    const url = URL.createObjectURL(photo.blob);
    urls.current.add(url);
    return { ...photo, url, fresh };
  };
  useEffect(() => {
    let active = true;
    (async () => {
      const local = await listReferencePhotos(event.id);
      const missing = (event.remotePhotoIds ?? []).filter(
        (id) => !local.some((p) => p.remoteId === id),
      );
      for (const id of missing) {
        const photo = await downloadPhoto(event.id, id);
        await putReferencePhoto(photo);
        local.push(photo);
      }
      if (active) setPictures(local.map((photo) => display(photo)));
    })()
      .catch(() => {
        if (active)
          setMessage('Some pictures cannot open. Connect and reopen the brief to try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      for (const url of urls.current) URL.revokeObjectURL(url);
      urls.current.clear();
    };
  }, [event.id]);
  useEffect(() => {
    callbacks.current.onPictures(pictures);
  }, [pictures]);

  function synchronize(input: EventRecord): Promise<EventRecord> {
    if (!cloud) return Promise.resolve(input);
    if (chain.current) return chain.current;
    const task = (async () => {
      if (!navigator.onLine)
        throw new Error('Offline, kept on this device. Connect before submitting.');
      setWorking(true);
      setMessage('Saving your pictures…');
      await cloud.client.save(input);
      const uploaded: Picture[] = [];
      for (const photo of images.current) {
        if (photo.remoteId) uploaded.push(photo);
        else {
          const complete = await uploadPhoto(photo);
          const next = { ...photo, ...complete };
          uploaded.push(next);
          images.current = images.current.map((p) => (p.id === photo.id ? next : p));
          setPictures([...images.current]);
        }
      }
      const next = { ...latest.current, remotePhotoIds: uploaded.map((p) => p.remoteId!) };
      latest.current = next;
      callbacks.current.onChange(next);
      await cloud.client.save(next);
      setMessage('Pictures saved privately.');
      return next;
    })()
      .catch((error: unknown) => {
        setMessage(error instanceof Error ? error.message : 'The pictures cannot save. Try again.');
        throw error;
      })
      .finally(() => {
        chain.current = null;
        setWorking(false);
      });
    chain.current = task;
    return task;
  }
  useImperativeHandle(ref, () => ({ synchronize }));
  useEffect(() => {
    if (!cloud || loading || !pictures.some((p) => !p.remoteId)) return;
    const attempt = () => void synchronize(latest.current).catch(() => undefined);
    const timer = setTimeout(attempt, 1200);
    window.addEventListener('online', attempt);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('online', attempt);
    };
  }, [pictures, loading, !!cloud]);

  async function add(files: File[]) {
    if (!files.length) return;
    if (!permission)
      return setMessage('Confirm that you may use these pictures before adding them.');
    if (images.current.length + files.length > MAX_PHOTOS)
      return setMessage('Add up to eight reference pictures.');
    if (
      files.some(
        (file) =>
          !(PHOTO_TYPES as readonly string[]).includes(file.type) || file.size > MAX_PHOTO_BYTES,
      )
    )
      return setMessage('Choose JPG, PNG, WebP, or AVIF pictures up to 5 MB each.');
    try {
      const added = await addReferencePhotos(event.id, files);
      const next = [...images.current, ...added.map((photo) => display(photo, true))];
      for (const [order, photo] of next.entries()) await putReferencePhoto({ ...photo, order });
      images.current = next;
      setPictures(next);
      setMessage('Pictures kept on this device.');
    } catch {
      setMessage('The browser cannot save these pictures. Free some device storage and try again.');
    }
  }
  async function reorder(from: number, to: number) {
    if (from < 0 || to < 0 || to >= pictures.length || working) return;
    const next = [...pictures];
    const [photo] = next.splice(from, 1);
    next.splice(to, 0, photo);
    for (const [order, picture] of next.entries()) await putReferencePhoto({ ...picture, order });
    setPictures(next);
    callbacks.current.onChange({
      ...latest.current,
      remotePhotoIds: next.flatMap((p) => (p.remoteId ? [p.remoteId] : [])),
    });
  }
  async function remove(photo: Picture) {
    try {
      if (photo.remoteId && cloud) {
        const next = {
          ...latest.current,
          remotePhotoIds: (latest.current.remotePhotoIds ?? []).filter(
            (id) => id !== photo.remoteId,
          ),
        };
        await cloud.client.save(next);
        callbacks.current.onChange(next);
        await briefApi({ op: 'upload.delete', briefId: event.id, id: photo.remoteId });
      } else if (photo.uploadingId && cloud) {
        await briefApi({ op: 'upload.delete', briefId: event.id, id: photo.uploadingId });
      }
      await removeReferencePhoto(photo.id);
      setPictures((previous) => previous.filter((p) => p.id !== photo.id));
      URL.revokeObjectURL(photo.url);
      urls.current.delete(photo.url);
      setMessage('Picture removed.');
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : 'The picture cannot be removed. Try again.',
      );
    }
  }
  return (
    <div
      className="inspiration-picker"
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        if (e.dataTransfer.files.length) void add(Array.from(e.dataTransfer.files));
      }}
    >
      <div className="create-reference-picker">
        <label className="create-consent-line">
          <input
            type="checkbox"
            checked={permission}
            onChange={(e) => onPermission(e.target.checked)}
          />
          I have permission to use the pictures I add.
        </label>
        <label className={`button secondary create-upload ${permission ? '' : 'is-disabled'}`}>
          <Camera size={17} /> Add pictures
          <input
            type="file"
            accept={PHOTO_TYPES.join(',')}
            multiple
            disabled={!permission || working}
            aria-label="Add reference pictures"
            onChange={(e) => {
              void add(Array.from(e.target.files ?? []));
              e.target.value = '';
            }}
          />
        </label>
        <span>{pictures.length}/8 pictures · Up to 5 MB each</span>
        <p>Drop images here. Drag pictures to reorder them, or use the arrow buttons.</p>
      </div>
      <p role="status">{loading ? 'Opening your saved pictures…' : message}</p>
      <div className="create-reference-grid" aria-label="Inspiration mood board">
        {pictures.map((photo, index) => (
          <div
            className="create-reference-card"
            key={photo.id}
            draggable={!working}
            onDragStart={() => {
              dragged.current = photo.id;
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              void reorder(
                pictures.findIndex((p) => p.id === dragged.current),
                index,
              );
            }}
          >
            <img
              src={photo.url}
              alt={`${photo.fresh ? 'New reference' : 'Reference'}: ${photo.name}`}
            />
            <span title={photo.name}>{photo.name}</span>
            <div className="picture-order-tools">
              <button
                type="button"
                disabled={working || index === 0}
                aria-label={`Move ${photo.name} earlier`}
                onClick={() => void reorder(index, index - 1)}
              >
                <ArrowLeft size={16} />
              </button>
              <button
                type="button"
                disabled={working || index === pictures.length - 1}
                aria-label={`Move ${photo.name} later`}
                onClick={() => void reorder(index, index + 1)}
              >
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                disabled={working}
                aria-label={`Remove ${photo.name}`}
                onClick={() => void remove(photo)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
      {cloud && pictures.length > 0 && (
        <button
          className="text-button"
          type="button"
          disabled={working}
          onClick={() => void synchronize(latest.current).catch(() => undefined)}
        >
          Retry picture saving
        </button>
      )}
    </div>
  );
});
