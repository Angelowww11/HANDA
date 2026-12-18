import { Component, lazy, Suspense, useEffect, useCallback, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { VenueWebsite } from './public/VenueWebsite';
import {
  demoAuth,
  sessionSnapshot,
  subscribeSession,
  workspaceDestination,
  workspaceRoutes,
  restoreFirebaseSession,
  firebaseConfigured,
} from './services/auth';
import { slideChange } from './services/motion';
import { installMotionTokens } from './services/motionTokens';
import { installCarryFrame } from './transitions/carryFrame';
import {
  installRouteHistory,
  navigationDirection,
  restorePagePosition,
} from './services/routeHistory';
import { EventPhoto } from './components/EventPhoto';
import { AccountAccess } from './components/AccountAccess';
import { MissingPage } from './public/MissingPage';
import { useMotionPreference } from './services/motionPreference';
import { IntroSequence } from './public/IntroSequence';
import './public/public.css';

let workspacePromise: Promise<typeof import('./App')> | undefined;
let workspaceModule: typeof import('./App') | undefined;
export const preloadWorkspace = () =>
  (workspacePromise ??= import('./App')
    .then((module) => {
      workspaceModule = module;
      return module;
    })
    .catch((error) => {
      workspacePromise = undefined;
      throw error;
    }));
const warmWorkspace = () => {
  void preloadWorkspace().catch(() => undefined);
};
const WorkspaceApp = lazy(() => preloadWorkspace().then((module) => ({ default: module.App })));
const StaffPage = lazy(() => import('./components/StaffPage'));
function WorkspaceScreen() {
  // Sign-in preloads the module. Capture its real first page, not a Suspense fallback.
  const [Workspace] = useState(() => workspaceModule?.App ?? WorkspaceApp);
  return <Workspace />;
}
const routeOf = (hash: string) => hash.replace(/^#/, '').split('?')[0];
const publicRoutes = new Set([
  '',
  'home',
  'venue',
  'occasions',
  'experience',
  'gallery',
  'contact',
]);

class SiteBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <main className="site-loading">
        <h1>Let’s try that again.</h1>
        <p>Your saved plans stay in this browser.</p>
        <button className="venue-pill" onClick={() => location.reload()}>
          Reload the website
        </button>
      </main>
    ) : (
      this.props.children
    );
  }
}

function SignIn({ destination, signup = false }: { destination: string; signup?: boolean }) {
  const [occasion] = useState(() => {
    try {
      return sessionStorage.getItem('handa.occasion-intent') || 'Wedding';
    } catch {
      return 'Wedding';
    }
  });
  const [name, setName] = useState(() => {
    const saved = sessionSnapshot();
    return signup && saved ? (JSON.parse(saved) as { name: string }).name : '';
  });
  useEffect(() => {
    document.title = `${signup ? 'Create your planning profile' : 'Sign in'} · Alberto’s Banquet Hall`;
    window.scrollTo(0, 0);
  }, [signup]);
  return (
    <main className="venue-auth">
      <div className="venue-auth-image">
        <EventPhoto type={occasion} priority />
        <div className="venue-auth-caption">
          <span className="venue-kicker">YOUR OCCASION, YOUR WAY</span>
          <p>
            A little planning.
            <br />
            <em>A lifetime of memories.</em>
          </p>
          <small>Concept imagery · actual venue photographs coming soon</small>
        </div>
      </div>
      <div className="venue-auth-panel">
        <a href="#home" className="venue-back">
          <ArrowLeft size={16} /> Back to Alberto’s
        </a>
        <img
          className="venue-auth-logo"
          src="./images/albertos-logo.webp"
          alt="Alberto’s Banquet Hall"
        />
        <span className="venue-kicker">
          {signup ? 'YOUR PLANNING PROFILE' : 'WELCOME TO HANDA'}
        </span>
        <h1>
          <span className="venue-line">
            <span>Make room</span>
          </span>
          <span className="venue-line">
            <span>
              for <em>your moment.</em>
            </span>
          </span>
        </h1>
        <p>
          {signup
            ? firebaseConfigured
              ? 'Keep your occasion, layout, and ideas together. Your selected occasion will be ready in your event brief.'
              : 'Create your demo planning profile before you begin. Your selected occasion will be ready in your event brief.'
            : 'Sign in to create your event brief, explore layouts, and keep your ideas together.'}
        </p>
        <AccountAccess
          name={name}
          setName={setName}
          signup={signup}
          destination={destination}
          prepare={preloadWorkspace}
        />
      </div>
    </main>
  );
}

function Site() {
  const [hash, setHash] = useState(location.hash);
  const reduced = useMotionPreference();
  const [introRevealing, setIntroRevealing] = useState(false);
  const revealIntro = useCallback(() => setIntroRevealing(true), []);
  const [introDone, setIntroDone] = useState(() => {
    if (location.hash && location.hash !== '#home') return true;
    try {
      return sessionStorage.getItem('handa.intro-seen') === 'true';
    } catch {
      return false;
    }
  });
  const finishIntro = useCallback(() => {
    try {
      sessionStorage.setItem('handa.intro-seen', 'true');
    } catch {
      // The page remains usable when browser storage is unavailable.
    }
    setIntroDone(true);
  }, []);
  const [rawSession, setRawSession] = useState(sessionSnapshot);
  const route = routeOf(hash);
  const staff = route === 'staff';
  const workspace = workspaceRoutes.has(route);
  const signin = route === 'signin' || route === 'signup' || (workspace && !rawSession);
  const missing = !signin && !workspace && !publicRoutes.has(route);
  const mode = signin ? 'signin' : workspace ? 'workspace' : missing ? 'missing' : 'public';
  const introActive = !introDone && !reduced && mode === 'public';
  useEffect(() => {
    document.documentElement.toggleAttribute('data-reduced-motion', reduced);
    if (reduced) finishIntro();
  }, [reduced, finishIntro]);
  useEffect(() => {
    if (!introActive) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [introActive]);
  useEffect(() => {
    const update = () => {
      const next = location.hash;
      const nextSession = sessionSnapshot();
      const nextRoute = routeOf(next);
      const nextMode =
        nextRoute === 'signin' ||
        nextRoute === 'signup' ||
        (workspaceRoutes.has(nextRoute) && !nextSession)
          ? 'signin'
          : workspaceRoutes.has(nextRoute)
            ? 'workspace'
            : publicRoutes.has(nextRoute)
              ? 'public'
              : 'missing';
      const apply = () => {
        if (nextMode === 'public' && nextRoute === 'home' && mode !== 'public') {
          setIntroRevealing(false);
          setIntroDone(false);
        }
        setHash(next);
        setRawSession(nextSession);
      };
      if (nextMode === mode) apply();
      else
        void slideChange(apply, {
          target: '#site-stage',
          kind: 'page',
          direction: navigationDirection(),
          effect:
            nextMode === 'signin' ? 'unfold' : nextMode === 'workspace' ? 'invitation' : 'dissolve',
          afterUpdate: () => {
            window.scrollTo({ top: 0, behavior: 'instant' });
            requestAnimationFrame(restorePagePosition);
          },
        });
    };
    window.addEventListener('hashchange', update);
    const unsubscribe = subscribeSession(update);
    return () => {
      window.removeEventListener('hashchange', update);
      unsubscribe();
    };
  }, [mode]);
  useEffect(() => {
    document.body.dataset.siteMode = mode;
    return () => {
      delete document.body.dataset.siteMode;
    };
  }, [mode]);
  return (
    <>
      {introActive && <IntroSequence onComplete={finishIntro} onReveal={revealIntro} />}
      <div id="site-stage" inert={introActive}>
        <Suspense
          fallback={
            <main className="site-loading" role="status">
              <img src="./images/albertos-logo.webp" alt="" />
              <p>Opening your planning space…</p>
            </main>
          }
        >
          {signin ? (
            <SignIn
              key={route === 'signup' ? 'signup' : 'signin'}
              signup={route === 'signup'}
              destination={workspaceDestination(hash)}
            />
          ) : staff ? (
            <StaffPage key={JSON.parse(rawSession || 'null')?.uid || 'visitor'} />
          ) : workspace ? (
            <WorkspaceScreen key={JSON.parse(rawSession || 'null')?.uid || 'demo'} />
          ) : missing ? (
            <MissingPage />
          ) : (
            <VenueWebsite
              section={route || 'home'}
              signedIn={!!rawSession}
              ready={!introActive || introRevealing}
            />
          )}
        </Suspense>
      </div>
    </>
  );
}
export function SiteApp() {
  useEffect(installMotionTokens, []);
  useEffect(restoreFirebaseSession, []);
  useEffect(installRouteHistory, []);
  useEffect(installCarryFrame, []);
  return (
    <SiteBoundary>
      <Site />
    </SiteBoundary>
  );
}
