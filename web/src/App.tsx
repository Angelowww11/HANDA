import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  PenTool,
  FileText,
  FileCheck2,
  BarChart3,
  Wallet,
  ArrowUpRight,
  Bell,
  Plus,
  Search,
  ChevronRight,
  Menu,
  X,
  Check,
  RotateCcw,
} from 'lucide-react';
import { WorkflowGuide } from './components/WorkflowGuide';
import { Overview, eventDestination, eventFinalized, eventStatus } from './components/Overview';
import './customer-workspace.css';
import { Studio, preloadFloorPlanner } from './components/Studio';
import { Quotes } from './components/Quotes';
import { Agreements } from './components/Agreements';
import { Payments } from './components/Payments';
import { EventPhoto } from './components/EventPhoto';
import { CreateEventPage } from './components/CreateEventPage';
import { EventJourney } from './components/EventJourney';
import { Badge, Empty, EventSelect, Modal, PageHeading } from './components/ui';
import { localRepository } from './services/repository';
import { clearReferencePhotos } from './services/referencePhotos';
import { slideChange } from './services/motion';
import { navigationDirection, restorePagePosition } from './services/routeHistory';
import { exitRoom, finishRoomArrival } from './transitions/roomDeparture';
import { useWorkspaceMotion } from './components/useWorkspaceMotion';
import { demoAuth, sessionSnapshot, currentSession, type DemoSession } from './services/auth';
import { createEvent } from './domain/seed';
import { toEventBrief } from './domain/brief';
import { CloudDraftContext, useCloudWorkspace } from './services/cloudWorkspace';
import { removeFormDraft } from './services/formDraft';
import { dateLabel } from './domain/engine';
import { occasionStyle } from './domain/occasion';
import type { EventRecord, View } from './domain/types';
let analyticsPromise: Promise<typeof import('./components/Analytics')> | undefined;
let analyticsModule: typeof import('./components/Analytics') | undefined;
const loadAnalytics = () =>
  (analyticsPromise ??= import('./components/Analytics').then((module) => {
    analyticsModule = module;
    return module;
  }));
const Analytics = lazy(loadAnalytics);
function AnalyticsScreen(props: ComponentProps<typeof Analytics>) {
  const [Insights] = useState(() => analyticsModule?.default ?? Analytics);
  return <Insights {...props} />;
}
const navigation = [
  { view: 'overview', label: 'Overview', icon: LayoutDashboard },
  { view: 'events', label: 'My events', icon: CalendarDays },
  { view: 'studio', label: 'Design studio', icon: PenTool },
  { view: 'quotes', label: 'Quotations', icon: FileText },
  { view: 'agreements', label: 'Agreements', icon: FileCheck2 },
  { view: 'payments', label: 'Payments', icon: Wallet },
] as const;
const views = new Set<View>([
  'overview',
  'events',
  'create',
  'studio',
  'quotes',
  'agreements',
  'payments',
  'analytics',
]);
class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="recovery">
        <h1>Let’s reopen your workspace.</h1>
        <p>
          An unexpected problem interrupted this screen. Your last saved changes are still in this
          browser.
        </p>
        <button className="button primary" onClick={() => window.location.reload()}>
          Reload workspace
        </button>
        <button
          className="button secondary"
          onClick={() => {
            localRepository.reset();
            window.location.href = window.location.pathname;
          }}
        >
          Reset sample data
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}
function Workspace() {
  const session = currentSession();
  const realAccount = session?.mode === 'firebase';
  const sessionKey = session?.mode === 'firebase' ? session.uid : session?.mode;
  const plannerName =
    (JSON.parse(sessionSnapshot() ?? 'null') as DemoSession | null)?.name ?? 'Guest planner';
  const [state, setState] = useState(() => localRepository.load());
  const [view, setView] = useState<View>(() =>
    views.has(location.hash.slice(1).split('?')[0] as View)
      ? (location.hash.slice(1).split('?')[0] as View)
      : 'overview',
  );
  const [resumingId, setResumingId] = useState(() =>
    new URLSearchParams(location.hash.split('?')[1]).get('draft'),
  );
  const cloud = useCloudWorkspace(state, setState, realAccount);
  const [modal, setModal] = useState<'activity' | 'reset' | 'features' | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All events');
  const mainRef = useRef<HTMLElement>(null);
  useWorkspaceMotion(mainRef, view);
  const requestedView = useRef(view);
  const currentView = useRef(view);
  currentView.current = view;
  const pendingNavigation = useRef<{ id?: string; role?: 'owner' | 'customer' }>({});
  const sidebarRef = useRef<HTMLElement>(null);
  const navigationRef = useRef<HTMLElement>(null);
  const emptyEvent = useRef(
    createEvent({ id: 'empty-workspace', name: 'Your next celebration', date: '' }),
  );
  const event =
    state.events.find((e) => e.id === state.selectedId) || state.events[0] || emptyEvent.current;
  const closeModal = useCallback(() => setModal(null), []);
  const notify = useCallback((message: string) => setToast(message), []);
  useLayoutEffect(() => {
    const nav = navigationRef.current;
    if (!nav) return;
    const measure = () => {
      const active = nav.querySelector<HTMLElement>('.nav-item.active');
      nav.style.setProperty('--nav-opacity', active ? '1' : '0');
      if (active) {
        nav.style.setProperty('--nav-top', active.offsetTop + 'px');
        nav.style.setProperty('--nav-height', active.offsetHeight + 'px');
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(nav);
    return () => observer.disconnect();
  }, [view, state.role]);
  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.activeElement as HTMLElement;
    const panel = sidebarRef.current;
    const controls = () =>
      Array.from(panel?.querySelectorAll<HTMLButtonElement>('button:not([disabled])') || []);
    controls()[0]?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const keydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
      if (e.key === 'Tab') {
        const buttons = controls(),
          first = buttons[0],
          last = buttons.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener('keydown', keydown);
    return () => {
      document.removeEventListener('keydown', keydown);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [mobileOpen]);
  useEffect(() => {
    setStorageError(!localRepository.save(state));
  }, [state]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 5500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const change = () => {
      const next = (location.hash.slice(1).split('?')[0] || 'overview') as View;
      if (views.has(next)) {
        navigate(
          next,
          next === 'create'
            ? (new URLSearchParams(location.hash.split('?')[1]).get('draft') ?? undefined)
            : undefined,
          undefined,
          false,
        );
      }
    };
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    if (view !== 'create')
      document.title = `${view === 'studio' ? 'Design studio' : view.charAt(0).toUpperCase() + view.slice(1)} · HANDA`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [view]);
  function navigate(next: View, id?: string, role?: 'owner' | 'customer', push = true) {
    const activeSession = currentSession();
    const activeKey = activeSession?.mode === 'firebase' ? activeSession.uid : activeSession?.mode;
    if (!activeKey || activeKey !== sessionKey) return;
    setMobileOpen(false);
    if (next === requestedView.current && !id && !role && !(next === 'create' && resumingId))
      return;
    if (realAccount && next === 'create' && !id && push) removeFormDraft();
    if (currentView.current === 'studio' && next === 'studio' && !id && !role) {
      requestedView.current = next;
      finishRoomArrival();
      if (push && location.hash !== '#studio') history.pushState(null, '', '#studio');
      return;
    }
    const order = [...views];
    const direction =
      order.indexOf(next) < order.indexOf(requestedView.current) ? 'back' : 'forward';
    const effect =
      next === 'create'
        ? 'invitation'
        : next === 'studio'
          ? 'unfold'
          : ['quotes', 'agreements', 'payments'].includes(next)
            ? 'folio'
            : next === 'analytics'
              ? 'dissolve'
              : 'gallery';
    const leavingRoom = currentView.current === 'studio' && next !== 'studio';
    if (currentView.current === 'studio' && next === 'studio') finishRoomArrival();
    requestedView.current = next;
    if (id) pendingNavigation.current.id = id;
    else if (next === 'create') pendingNavigation.current.id = undefined;
    if (role) pendingNavigation.current.role = role;
    const target = '#' + next + (next === 'create' && id ? '?draft=' + encodeURIComponent(id) : '');
    if (push && location.hash !== target) history.pushState(null, '', target);
    void slideChange(
      () => {
        const intent = pendingNavigation.current;
        pendingNavigation.current = {};
        if (next === 'create') setResumingId(intent.id ?? null);
        if (intent.id || intent.role)
          setState((s) => ({
            ...s,
            selectedId: intent.id ?? s.selectedId,
            role: intent.role ?? s.role,
          }));
        setView(next);
      },
      {
        kind: 'page',
        direction: push ? direction : navigationDirection(),
        effect,
        duration: leavingRoom ? 240 : undefined,
        carry: !leavingRoom,
        ready: Promise.all([
          leavingRoom ? exitRoom() : undefined,
          next === 'studio'
            ? preloadFloorPlanner()
            : next === 'analytics'
              ? loadAnalytics()
              : undefined,
        ]),
        afterUpdate: () => {
          window.scrollTo({ top: 0, behavior: 'instant' });
          mainRef.current?.focus({ preventScroll: true });
          requestAnimationFrame(restorePagePosition);
        },
      },
    );
  }
  function warmView(target: View) {
    if (target === 'studio') void preloadFloorPlanner();
    if (target === 'analytics') void loadAnalytics();
  }
  function update(updated: EventRecord, message: string) {
    setState((s) => ({
      ...s,
      events: s.events.map((e) =>
        e.id === updated.id
          ? {
              ...updated,
              remoteVersion: e.remoteVersion ?? updated.remoteVersion,
              syncDirty: realAccount && !updated.submissionReference ? true : updated.syncDirty,
              agreement: !updated.quote && !updated.baseline ? undefined : updated.agreement,
              activity: (message
                ? [{ text: message, at: new Date().toISOString() }, ...e.activity]
                : e.activity
              ).slice(0, 100),
            }
          : e,
      ),
    }));
    if (message) notify(message);
    if (realAccount && !updated.submissionReference) cloud.client?.queue(updated, 0);
  }
  function draftChanged(draft: EventRecord) {
    if (!realAccount) return;
    setState((previous) => {
      const existing = previous.events.find((event) => event.id === draft.id);
      let changed = true;
      try {
        changed =
          !existing ||
          JSON.stringify(toEventBrief(existing)) !== JSON.stringify(toEventBrief(draft));
      } catch {
        changed = true;
      }
      const next = {
        ...draft,
        remoteVersion: existing?.remoteVersion ?? draft.remoteVersion,
        syncDirty: !draft.submissionReference && (changed || !!existing?.syncDirty),
      };
      return {
        ...previous,
        selectedId: draft.id,
        events: existing
          ? previous.events.map((event) => (event.id === draft.id ? next : event))
          : [next, ...previous.events],
      };
    });
  }
  const eventFilters = realAccount
    ? ['All events', 'Drafts', 'Submitted']
    : ['All events', 'In planning', 'Confirmed'];
  const query = search.trim().toLowerCase();
  const filtered =
    view !== 'events'
      ? []
      : state.events.filter((e) => {
          const group = eventFinalized(e, realAccount) ? eventFilters[2] : eventFilters[1];
          if (filter !== eventFilters[0] && filter !== group) return false;
          if (!query) return true;
          return [
            e.name.trim() || 'Untitled event',
            e.type,
            e.motif,
            e.date,
            dateLabel(e.date),
            e.submissionReference,
          ]
            .join(' ')
            .toLowerCase()
            .includes(query);
        });
  const activeView =
    !state.events.length && ['studio', 'quotes', 'agreements', 'payments'].includes(view)
      ? 'create'
      : view === 'analytics' && state.role !== 'owner'
        ? 'overview'
        : view;
  return (
    <CloudDraftContext.Provider
      value={
        cloud.client
          ? {
              client: cloud.client,
              status: cloud.status,
              copyDraft: async (source) => {
                const id = await cloud.copyDraft(source);
                navigate('create', id);
              },
            }
          : null
      }
    >
      <div className="app-shell" style={occasionStyle(event)}>
        <a
          className="skip-link"
          href="#main-content"
          onClick={(event) => {
            event.preventDefault();
            mainRef.current?.focus({ preventScroll: true });
            mainRef.current?.scrollIntoView({ behavior: 'instant' });
          }}
        >
          Skip to main content
        </a>
        {mobileOpen && (
          <button
            className="nav-backdrop"
            aria-label="Close navigation backdrop"
            onClick={() => setMobileOpen(false)}
          />
        )}
        <aside id="main-sidebar" ref={sidebarRef} className={`sidebar ${mobileOpen ? 'open' : ''}`}>
          <div className="brand">
            <img src="./images/albertos-logo.webp" alt="Alberto’s Banquet Hall logo" />
            <strong>
              HANDA<span>Event Design & Contract Management</span>
            </strong>
            <p className="brand-description">
              Alberto’s Banquet Hall
              <br />
              Philippines
            </p>
            <button
              className="icon-button mobile-close"
              aria-label="Close navigation"
              onClick={() => setMobileOpen(false)}
            >
              <X size={19} />
            </button>
          </div>
          <div className="nav-caption">YOUR WORKSPACE</div>
          <nav aria-label="Main navigation" ref={navigationRef}>
            {navigation.map((n) => (
              <button
                key={n.view}
                className={`nav-item ${activeView === n.view ? 'active' : ''}`}
                aria-current={activeView === n.view ? 'page' : undefined}
                onMouseEnter={() => warmView(n.view)}
                onFocus={() => warmView(n.view)}
                onClick={() => navigate(n.view)}
              >
                <n.icon size={18} strokeWidth={1.5} />
                <span>
                  {n.view === 'events' && state.role === 'owner' ? 'All events' : n.label}
                </span>
                {n.view === 'events' && <small>{state.events.length}</small>}
              </button>
            ))}
            {state.role === 'owner' && (
              <button
                className={`nav-item ${activeView === 'analytics' ? 'active' : ''}`}
                aria-current={activeView === 'analytics' ? 'page' : undefined}
                onMouseEnter={() => warmView('analytics')}
                onFocus={() => warmView('analytics')}
                onClick={() => navigate('analytics')}
              >
                <BarChart3 size={18} strokeWidth={1.5} />
                <span>Owner dashboard</span>
              </button>
            )}
          </nav>
          <div className="sidebar-bottom">
            <div className="workspace-public-links">
              <a href="#home">
                Visit the venue website <ArrowUpRight size={13} />
              </a>
              <button
                onClick={async () => {
                  await demoAuth.signOut();
                  location.hash = 'home';
                }}
              >
                {realAccount ? 'Sign out' : 'Sign out of demo'}
              </button>
            </div>
            <div className="sidebar-occasion">
              <span>
                A LITTLE PLANNING.
                <br />A LIFETIME OF MEMORIES.
              </span>
              <p>Made for your occasion.</p>
            </div>
            {!realAccount && (
              <button
                className="workspace-switch"
                onMouseEnter={() => state.role === 'customer' && warmView('analytics')}
                onFocus={() => state.role === 'customer' && warmView('analytics')}
                onClick={() => {
                  const role = state.role === 'customer' ? 'owner' : 'customer';
                  navigate(role === 'owner' ? 'analytics' : 'overview', undefined, role);
                  notify(`Switched to the ${role} demo workspace.`);
                }}
              >
                <span className="workspace-avatar">{state.role === 'customer' ? 'A' : 'M'}</span>
                <span>
                  {state.role === 'customer' ? 'Owner workspace' : 'Customer workspace'}
                  <small>Switch demo role</small>
                </span>
                <ArrowUpRight size={16} />
              </button>
            )}
            {!realAccount && (
              <button
                className="reset-link"
                onClick={() => {
                  setMobileOpen(false);
                  setModal('reset');
                }}
              >
                <RotateCcw size={12} />
                Reset sample data
              </button>
            )}
            {realAccount && (
              <a className="text-button" href="#staff">
                Staff review <ArrowUpRight size={14} />
              </a>
            )}
          </div>
        </aside>
        <div className="workspace" inert={mobileOpen}>
          <header className="topbar">
            <div className="topbar-left">
              <button
                className="icon-button menu-button"
                aria-label="Open navigation"
                aria-controls="main-sidebar"
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen(true)}
              >
                <Menu size={22} />
              </button>
              <span className="workspace-label">
                {state.role === 'owner' ? 'OWNER WORKSPACE' : 'CLIENT WORKSPACE'}
              </span>
              <Badge tone="neutral">{realAccount ? 'Your planning space' : 'Prototype'}</Badge>
            </div>
            <div className="topbar-right">
              <span className="today-label">
                Today ·{' '}
                {new Date().toLocaleDateString('en-PH', {
                  timeZone: 'Asia/Manila',
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
              <button
                className="icon-button notification-button"
                aria-label="View event activity"
                onClick={() => setModal('activity')}
              >
                <Bell size={19} />
                <span />
              </button>
              <div className="profile">
                <span className="profile-avatar">
                  {state.role === 'owner' ? 'AB' : plannerName.slice(0, 2).toUpperCase()}
                </span>
                <span>
                  {state.role === 'owner' ? 'Alberto’s' : plannerName}
                  <small>{state.role === 'owner' ? 'Owner' : 'Event planner'}</small>
                </span>
              </div>
            </div>
          </header>
          {realAccount && (
            <div className="notice cloud-workspace-status" role="status">
              <span>
                {cloud.loading
                  ? 'Retrieving your saved briefs…'
                  : cloud.status.workspace || 'Your drafts stay private until submission.'}
              </span>
              <button
                className="text-button"
                disabled={cloud.loading}
                onClick={() => void cloud.refresh()}
              >
                Refresh saved briefs
              </button>
            </div>
          )}
          {storageError && (
            <div className="notice storage-warning" role="alert">
              Browser storage is unavailable or full. Changes may be lost when you close this page.
            </div>
          )}
          <main
            id="main-content"
            ref={mainRef}
            tabIndex={-1}
            className={`main-content page-${activeView}`}
          >
            {['studio', 'quotes', 'agreements', 'payments'].includes(activeView) && (
              <div className="event-context">
                <div className="context-art">
                  <EventPhoto type={event.type} />
                </div>
                <div className="context-identity">
                  <span className="context-kicker">EVENT FILE · {event.type.toUpperCase()}</span>
                  <div className="context-choice">
                    <button className="text-button" onClick={() => navigate('events')}>
                      My events
                    </button>
                    <ChevronRight size={13} aria-hidden="true" />
                    <EventSelect
                      events={state.events}
                      id={event.id}
                      onChange={(id) => {
                        void slideChange(() => setState((s) => ({ ...s, selectedId: id })), {
                          kind: 'page',
                          effect: 'dissolve',
                        });
                      }}
                    />
                  </div>
                </div>
                <div className="context-summary">
                  <strong>{dateLabel(event.date)}</strong>
                  <span>
                    {event.guests} guests · {event.motif}
                  </span>
                </div>
                <div className="context-palette" aria-label="Event colors">
                  <i />
                  <i />
                  <i />
                </div>
                <span className="context-note">Saved in this browser</span>
              </div>
            )}
            {['studio', 'quotes', 'agreements', 'payments'].includes(activeView) &&
              state.role === 'customer' && (
                <EventJourney event={event} view={activeView} onNavigate={navigate} />
              )}
            {activeView === 'overview' && state.events.length === 0 && (
              <Empty
                title="Make room for your celebration."
                description="Start an event brief to keep your date, layout, and ideas together."
                action={
                  <button className="button primary" onClick={() => navigate('create')}>
                    Create an event <Plus size={16} />
                  </button>
                }
              />
            )}
            {activeView === 'overview' && state.events.length > 0 && (
              <Overview
                events={state.events}
                event={event}
                realAccount={realAccount}
                onNavigate={navigate}
                onCreate={() => navigate('create')}
              />
            )}
            {activeView === 'events' && (
              <>
                <PageHeading
                  eyebrow="THE OCCASION COLLECTION"
                  title="Your celebrations, together."

                  action={
                    <button className="button primary" onClick={() => navigate('create')}>
                      <Plus size={17} />
                      Create an event
                    </button>
                  }
                />
                {state.events.length > 0 && (
                  <div className="events-toolbar">
                    <div className="filter-tabs" role="group" aria-label="Filter events">
                      {eventFilters.map((f) => (
                        <button
                          key={f}
                          aria-pressed={filter === f}
                          className={filter === f ? 'active' : ''}
                          onClick={() => {
                            if (f !== filter)
                              void slideChange(() => setFilter(f), {
                                target: '.events-results',
                                effect: 'swap',
                                direction:
                                  eventFilters.indexOf(f) < eventFilters.indexOf(filter)
                                    ? 'back'
                                    : 'forward',
                              });
                          }}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                    <label className="search-input">
                      <Search size={17} />
                      <input
                        type="search"
                        placeholder={
                          realAccount ? 'Name, date or reference' : 'Name, date or style'
                        }
                        aria-label="Search celebrations"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </label>
                  </div>
                )}
                <div className="events-results">
                  <span className="sr-only" role="status">
                    {filtered.length} of {state.events.length} events
                  </span>
                  {!state.events.length ? (
                    <Empty
                      title={
                        cloud.loading ? 'Retrieving your saved briefs…' : 'Start your first event'
                      }
                      description={
                        cloud.loading
                          ? 'Your saved events will appear here.'
                          : 'Choose Create an event to start a brief. You can save your date, style and room layout together.'
                      }
                    />
                  ) : !filtered.length ? (
                    <Empty
                      title="No celebrations found."
                      description="Try another name or filter, or create a new celebration."
                      action={
                        <button
                          className="button secondary"
                          onClick={() => {
                            setSearch('');
                            setFilter('All events');
                          }}
                        >
                          Clear filters
                        </button>
                      }
                    />
                  ) : (
                    <div className="celebration-grid">
                      {filtered.map((e, i) => (
                        <article className="celebration" key={e.id}>
                          <button
                            className={`celebration-image thumb-${i % 3}`}
                            onClick={() => navigate(eventDestination(e, realAccount), e.id)}
                            aria-label={`Open ${e.name.trim() || 'Untitled event'}`}
                          >
                            <EventPhoto type={e.type} />
                            <span>{e.type}</span>
                            <small className="photo-placeholder-label">Illustrative photo</small>
                          </button>
                          <div
                            className="occasion-stripe"
                            style={occasionStyle(e)}
                            aria-hidden="true"
                          >
                            <i />
                            <i />
                            <i />
                          </div>
                          <div className="celebration-content">
                            <Badge tone={eventFinalized(e, realAccount) ? 'green' : 'gold'}>
                              {eventStatus(e, realAccount)}
                            </Badge>
                            <h2>{e.name.trim() || 'Untitled event'}</h2>
                            <p>
                              {dateLabel(e.date)} <span>·</span> {e.guests} guests
                            </p>
                            <div className="celebration-footer">
                              <span>{e.submissionReference || e.motif}</span>
                              <button
                                className="text-button"
                                onClick={() => navigate(eventDestination(e, realAccount), e.id)}
                              >
                                {realAccount
                                  ? e.submissionReference
                                    ? 'View layout'
                                    : 'Resume brief'
                                  : e.briefConfirmed
                                    ? 'Open studio'
                                    : 'Review brief'}
                                <span className="sr-only">
                                  {' '}
                                  for {e.name.trim() || 'Untitled event'}
                                </span>
                                <ArrowUpRight size={15} />
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
            {activeView === 'studio' && (
              <Studio
                owner={state.role === 'owner'}
                guidance={(state.guidance ?? []).filter((g) => !g.state || g.state === 'Published')}
                key={event.id}
                event={event}
                onUpdate={update}
                onQuote={() => navigate('quotes')}
                notify={notify}
              />
            )}
            {activeView === 'create' &&
              realAccount &&
              resumingId &&
              !state.events.some((event) => event.id === resumingId) && (
                <Empty
                  title={cloud.loading ? 'Retrieving your brief…' : 'This brief is not available.'}
                  description="Your device keeps its saved drafts. Choose a brief from My events or start another."
                  action={
                    <button className="button primary" onClick={() => navigate('create')}>
                      Start another brief
                    </button>
                  }
                />
              )}
            {activeView === 'create' &&
              (!realAccount ||
                !resumingId ||
                state.events.some((event) => event.id === resumingId)) && (
                <CreateEventPage
                  key={realAccount ? (resumingId ?? 'new') : 'demo'}
                  event={
                    realAccount && resumingId
                      ? state.events.find((event) => event.id === resumingId)
                      : undefined
                  }
                  onDraftChange={realAccount ? draftChanged : undefined}
                  onCancel={() => navigate('events')}
                  onSave={(created) => {
                    setState((s) => {
                      const existing = s.events.find((event) => event.id === created.id);
                      return {
                        ...s,
                        events: [
                          {
                            ...created,
                            remoteVersion: existing?.remoteVersion ?? created.remoteVersion,
                            syncDirty:
                              realAccount && !created.submissionReference
                                ? true
                                : created.syncDirty,
                          },
                          ...s.events.filter((event) => event.id !== created.id),
                        ],
                        selectedId: created.id,
                      };
                    });
                    navigate('studio');
                    notify('Your event is ready. Start designing the space.');
                  }}
                />
              )}
            {activeView === 'quotes' && (
              <Quotes
                key={event.id + '-' + (event.quote?.version ?? 0) + '-' + state.role}
                event={event}
                role={state.role}
                onUpdate={update}
                notify={notify}
                onNavigate={navigate}
              />
            )}
            {activeView === 'agreements' && (
              <Agreements
                key={`${event.id}-${state.role}`}
                event={event}
                role={state.role}
                onUpdate={update}
                notify={notify}
                onNavigate={navigate}
              />
            )}
            {activeView === 'payments' && (
              <Payments
                events={state.events}
                key={event.id}
                event={event}
                role={state.role}
                onUpdate={update}
                notify={notify}
                onAgreement={() => navigate('quotes')}
              />
            )}
            {activeView === 'analytics' && (
              <Suspense fallback={<div className="empty">Preparing your insights…</div>}>
                <AnalyticsScreen
                  onUpdate={update}
                  state={state}
                  onNavigate={navigate}
                  onGuidance={(g) => {
                    setState((s) => ({
                      ...s,
                      guidance: [...(s.guidance ?? []).filter((x) => x.id !== g.id), g],
                      guidanceHistory: [
                        ...(s.guidanceHistory ?? []),
                        ...(s.guidance ?? []).filter((x) => x.id === g.id),
                      ],
                    }));
                    notify('Guidance decision saved.');
                  }}
                />
              </Suspense>
            )}
            <footer className="workspace-footer">
              <span>
                HANDA <i>for</i> Alberto’s Banquet Hall
              </span>
              <button className="text-button" onClick={() => setModal('features')}>
                Prototype features and integrations
              </button>
            </footer>
          </main>
        </div>
        {toast && (
          <div className="toast" role="status">
            <Check size={17} />
            <span>{toast}</span>
            <button aria-label="Dismiss notification" onClick={() => setToast('')}>
              <X size={15} />
            </button>
          </div>
        )}
        {modal === 'features' && (
          <Modal title="Prototype features" wide onClose={closeModal}>
            <WorkflowGuide />
          </Modal>
        )}
        {modal === 'activity' && (
          <Modal title="Event activity" onClose={closeModal}>
            <p className="modal-intro">Recent updates for {event.name}</p>
            <div className="activity-list">
              {event.activity.length ? (
                event.activity.map((a, i) => (
                  <div key={`${a.at}-${i}`}>
                    <span />
                    <div>
                      <strong>{a.text}</strong>
                      <small>
                        {new Date(a.at).toLocaleString('en-PH', {
                          timeZone: 'Asia/Manila',
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </small>
                    </div>
                  </div>
                ))
              ) : (
                <p>No updates yet. Confirm an event brief to get started.</p>
              )}
            </div>
          </Modal>
        )}
        {modal === 'reset' && (
          <Modal title="Start the demo again?" onClose={closeModal}>
            <p>
              Your locally saved events, designs, agreements, and payment records will be replaced
              with the original fictional samples.
            </p>
            <div className="button-row">
              <button className="button secondary" onClick={closeModal}>
                Keep my changes
              </button>
              <button
                className="button dark"
                onClick={async () => {
                  try {
                    await clearReferencePhotos(state.events.map((event) => event.id));
                  } catch {
                    notify('The browser could not clear saved pictures.');
                    return;
                  }
                  setState(localRepository.reset());
                  closeModal();
                  navigate('overview');
                  notify('Sample workspace restored.');
                }}
              >
                <RotateCcw size={15} />
                Reset sample data
              </button>
            </div>
          </Modal>
        )}
      </div>
    </CloudDraftContext.Provider>
  );
}
export function App() {
  return (
    <ErrorBoundary>
      <Workspace />
    </ErrorBoundary>
  );
}
