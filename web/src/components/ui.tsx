import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { X, ArrowUpRight, ChevronDown } from 'lucide-react';
import type { EventRecord } from '../domain/types';
export function Badge({ children, tone = 'gold' }: { children: ReactNode; tone?: string }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}
export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
export function EventSelect({
  events,
  id,
  onChange,
}: {
  events: EventRecord[];
  id: string;
  onChange: (id: string) => void;
}) {
  return (
    <label className="event-select">
      <span className="sr-only">Selected event</span>
      <select value={id} onChange={(e) => onChange(e.target.value)}>
        {events.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
      </select>
      <ChevronDown size={16} />
    </label>
  );
}
export function Empty({
  title,
  description,
  action,
  chapter,
  chapterTitle,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  chapter?: string;
  chapterTitle?: string;
}) {
  return (
    <div className={`empty ${chapter ? 'empty--chapter' : ''}`}>
      {chapter && (
        <div className="empty-chapter" aria-hidden="true">
          <span>THE EVENT FILE</span>
          <strong>{chapter}</strong>
          <span>{chapterTitle}</span>
        </div>
      )}
      <div className="empty-mark">
        <ArrowUpRight size={28} />
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Modal({
  title,
  children,
  onClose,
  wide = false,
  sheet = false,
  dismissible = true,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
  sheet?: boolean;
  dismissible?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [closing, setClosing] = useState(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closeHandler = useRef(onClose);
  closeHandler.current = onClose;
  const canDismiss = useRef(dismissible);
  canDismiss.current = dismissible;
  const close = useCallback(() => {
    if (!canDismiss.current) return;
    if (closeTimer.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      closeHandler.current();
      return;
    }
    setClosing(true);
    closeTimer.current = setTimeout(() => closeHandler.current(), 200);
  }, []);
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const panel = ref.current;
    const background: HTMLElement[] = [];
    let ancestor = panel?.parentElement;
    while (ancestor && ancestor !== document.body) {
      for (const sibling of ancestor.parentElement?.children ?? []) {
        if (
          sibling === ancestor ||
          !(sibling instanceof HTMLElement) ||
          sibling.inert ||
          ['SCRIPT', 'STYLE', 'LINK'].includes(sibling.tagName)
        )
          continue;
        sibling.inert = true;
        background.push(sibling);
      }
      ancestor = ancestor.parentElement;
    }
    const first = panel?.querySelector<HTMLElement>('input,button,select,textarea');
    first?.focus({ preventScroll: true });
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const nodes = Array.from(
          panel?.querySelectorAll<HTMLElement>(
            'button:not([disabled]),input,select,textarea,a[href]',
          ) || [],
        );
        const first = nodes[0],
          last = nodes.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', handle);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handle);
      document.body.style.overflow = overflow;
      for (const node of background) node.inert = false;
      previous?.focus({ preventScroll: true });
    };
  }, [close]);
  return (
    <div
      className={`modal-backdrop${closing ? ' is-closing' : ''}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal ${wide ? 'wide' : ''}${sheet ? ' modal--sheet' : ''}`}
      >
        <div className="modal-title">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-button"
            aria-label="Close dialog"
            disabled={!dismissible}
            onClick={close}
          >
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
