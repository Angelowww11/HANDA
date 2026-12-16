import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import { EventPhoto } from '../components/EventPhoto';
import { BusinessHistoryCounter, FooterWordmark } from './VenueEditorial';
import { useVenueMotion } from './useVenueMotion';
import { loadEnquiryDraft, saveEnquiryDraft } from '../services/enquiries';
import { useMotionPreference } from '../services/motionPreference';
import { ExperienceScene } from './ExperienceScene';
import { ProcessSteps } from '../sections/ProcessSteps';
import { restoredPosition } from '../services/routeHistory';
import { useGalleryStrip } from '../sections/useGalleryStrip';
import { ClosingTable } from '../sections/ClosingTable';
import { HallDressing } from '../sections/HallDressing';
import { slideChange } from '../services/motion';
import { prepareCarry } from '../transitions/carryFrame';
import { ImageCursor } from '../sections/ImageCursor';

const occasions = [
  {
    type: 'Wedding',
    title: 'Weddings',
    line: 'THE START OF YOUR FOREVER',
    description:
      'An aisle, your favourite people, and a room that feels like you. Imagine your ceremony and reception in one beautifully considered setting.',
  },
  {
    type: 'Debut',
    title: 'Debuts',
    line: 'A NEW CHAPTER, BEAUTIFULLY YOURS',
    description:
      'From the first entrance to the final dance. Bring your colours, your personality, and your biggest ideas to your eighteenth.',
  },
  {
    type: 'Birthday',
    title: 'Celebrations',
    line: 'MAKE THE EVERYDAY EXTRAORDINARY',
    description:
      'Birthdays, anniversaries, and family milestones. Make space for the people who turn an occasion into a memory.',
  },
  {
    type: 'Corporate',
    title: 'Gatherings',
    line: 'A PLACE FOR PEOPLE & POSSIBILITIES',
    description:
      'A fresh setting for your next company gathering. Plan the seating, the programme, and the moments between.',
  },
];
const links = [
  ['venue', 'The venue'],
  ['occasions', 'Occasions'],
  ['gallery', 'Gallery'],
  ['contact', 'Contact'],
] as const;
const story =
  'A place is only the beginning. It is the people, the little details, and the moments you share that make it yours.';
const faqs = [
  [
    'Can I visit the venue first?',
    'Yes—prepare a visit enquiry below. The venue team will confirm the address, available visit times, and arrangements when the live service launches.',
  ],
  [
    'Can I choose a premade package?',
    'The planner includes Celebration, Signature, and Venue styling sample packages. You can also start with Custom. The owner confirms the final inclusions and price.',
  ],
  [
    'Can I design my own room layout?',
    'Yes. Sign in to the prototype, create your event, and open the design studio. Arrange tables and chairs, explore colours, and save your layout in this browser.',
  ],
  [
    'Does submitting a brief reserve my date?',
    'No. Your brief is a planning request. The venue must confirm availability, the agreement, and the required payment before your booking becomes official.',
  ],
];

function goPlan(type?: string) {
  if (type) {
    try {
      sessionStorage.setItem('handa.occasion-intent', type);
    } catch {
      /* The planner still opens without a preset. */
    }
  }
  location.hash = 'signup?next=create';
}

export function VenueWebsite({
  section,
  signedIn,
  ready = true,
}: {
  section: string;
  signedIn: boolean;
  ready?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const headerTimer = useRef(0);
  const suppressHeaderFocus = useRef(false);
  const showNavigation = () => {
    if (suppressHeaderFocus.current || menuOpen) return;
    clearTimeout(headerTimer.current);
    setNavigationOpen(true);
  };
  const hideNavigation = () => {
    clearTimeout(headerTimer.current);
    headerTimer.current = window.setTimeout(() => {
      const focused = document.activeElement;
      if (
        focused instanceof HTMLElement &&
        focused.matches(':focus-visible') &&
        headerRef.current?.contains(focused)
      )
        return;
      setNavigationOpen(false);
    }, 120);
  };
  useEffect(() => () => clearTimeout(headerTimer.current), []);
  const reduced = useMotionPreference();
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const moveGallery = useGalleryStrip(root, setGalleryIndex);
  const openLightbox = (index: number) => {
    prepareCarry(root.current?.querySelectorAll('.venue-journal-grid > button')[index] ?? null);
    void slideChange(() => setLightbox(index), {
      target: '.venue-site',
      kind: 'page',
      effect: 'gallery',
      destinationImage: () =>
        dialog.current?.querySelector<HTMLImageElement>('.venue-lightbox-image img') ?? null,
    });
  };
  const dialog = useRef<HTMLDialogElement>(null);
  const touchStart = useRef<number | undefined>(undefined);
  const [enquirySaved, setEnquirySaved] = useState(false);
  const [enquiryDraft] = useState(loadEnquiryDraft);
  const [enquiryError, setEnquiryError] = useState('');
  const { jumpGallery, scrollSection } = useVenueMotion(root, reduced, ready);
  const firstSection = useRef(true);
  useEffect(() => {
    document.title = 'Alberto’s Banquet Hall · A place to come together';
  }, []);
  useEffect(() => {
    setMenuOpen(false);
    if (!ready) return;
    let alive = true;
    let frame = 0;
    // Wait for the font layout and pin spacing before resolving a deep link.
    void document.fonts.ready.then(() => {
      frame = requestAnimationFrame(() => {
        if (!alive) return;
        const position = restoredPosition();
        if (firstSection.current && position) {
          window.scrollTo({ left: position.x, top: position.y, behavior: 'instant' });
          firstSection.current = false;
          return;
        }
        scrollSection(
          ['venue', 'occasions', 'experience', 'gallery', 'contact'].includes(section)
            ? section
            : 'home',
          firstSection.current,
        );
        firstSection.current = false;
      });
    });
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
    };
  }, [section, ready, scrollSection]);
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const controls = () =>
      [
        ...(headerRef.current?.querySelectorAll<HTMLButtonElement>(
          '.venue-nav-reveal, .venue-menu-toggle',
        ) ?? []),
        ...Array.from(menuRef.current?.querySelectorAll<HTMLAnchorElement>('a') ?? []),
      ].filter((item) => item && item.getClientRects().length > 0) as HTMLElement[];
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        controls()[0]?.focus();
      }
      if (e.key === 'Tab') {
        const items = controls(),
          first = items[0],
          last = items.at(-1);
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);
  useEffect(() => {
    const box = dialog.current;
    if (lightbox !== null && !box?.open) box?.showModal();
    if (lightbox === null && box?.open) box.close();
  }, [lightbox]);
  return (
    <div
      ref={root}
      className={`venue-site ${reduced ? 'venue-reduced' : ''}`}
      onClickCapture={(event) => {
        const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
        const id = anchor?.hash.slice(1);
        if (!id || !['home', 'venue', 'occasions', 'experience', 'gallery', 'contact'].includes(id))
          return;
        if (location.hash !== anchor?.hash && !(id === 'home' && !location.hash)) return;
        event.preventDefault();
        setMenuOpen(false);
        scrollSection(id);
      }}
    >
      <div className="venue-paper-surface" aria-hidden="true" />
      <ImageCursor host={root} />
      <a className="venue-skip" href="#venue" onClick={() => document.getElementById('venue')?.focus({ preventScroll: true })}>
        Skip to venue information
      </a>
      <header
        ref={headerRef}
        className={`venue-header ${menuOpen ? 'menu-open' : ''} ${navigationOpen ? 'navigation-open' : ''}`}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') showNavigation();
        }}
        onPointerLeave={hideNavigation}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) hideNavigation();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && navigationOpen) {
            setNavigationOpen(false);
            suppressHeaderFocus.current = true;
            headerRef.current?.querySelector<HTMLButtonElement>('.venue-nav-reveal')?.focus();
            queueMicrotask(() => {
              suppressHeaderFocus.current = false;
            });
          }
        }}
      >
        <a
          className="venue-brand"
          href="#home"
          aria-label="Alberto’s Banquet Hall home"
          onFocus={(event) => {
            if (event.currentTarget.matches(':focus-visible')) showNavigation();
          }}
        >
          <img src="./images/albertos-logo.webp" alt="" />
          <span>
            ALBERTO’S<small>BANQUET HALL</small>
          </span>
        </a>
        <button
          type="button"
          className="venue-nav-reveal"
          aria-label="Show website navigation"
          aria-controls={navigationOpen && !menuOpen ? 'venue-desktop-nav' : 'venue-mobile-nav'}
          aria-expanded={menuOpen || navigationOpen}
          onPointerEnter={(event) => {
            if (event.pointerType !== 'touch') showNavigation();
          }}
          onFocus={showNavigation}
          onClick={() => {
            clearTimeout(headerTimer.current);
            setNavigationOpen(false);
            setMenuOpen((open) => !open);
          }}
        >
          <span>{menuOpen ? 'Close' : 'Menu'}</span>
          <span className="venue-menu-lines" aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
        <nav
          id="venue-desktop-nav"
          className="venue-desktop-nav"
          aria-label="Website navigation"
          inert={!navigationOpen || menuOpen}
          onClick={(event) => {
            if (event.detail > 0) setNavigationOpen(false);
          }}
        >
          {links.map(([id, label]) => (
            <a key={id} href={`#${id}`}>
              <span className="venue-nav-label">
                <span>{label}</span>
                <span aria-hidden="true">{label}</span>
              </span>
            </a>
          ))}
          <a className="venue-signin" href={signedIn ? '#overview' : '#signin'}>
            <span className="venue-nav-label">
              <span>{signedIn ? 'My workspace' : 'Sign in'}</span>
              <span aria-hidden="true">{signedIn ? 'My workspace' : 'Sign in'}</span>
            </span>
            <ArrowUpRight size={13} />
          </a>
        </nav>
        <button
          ref={menuButton}
          type="button"
          className="venue-menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="venue-mobile-nav"
          aria-label={menuOpen ? 'Close website menu' : 'Open website menu'}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span />
          <span />
        </button>
      </header>
      <nav
        ref={menuRef}
        id="venue-mobile-nav"
        className={`venue-mobile-nav ${menuOpen ? 'is-open' : ''}`}
        aria-label="Mobile website navigation"
        inert={!menuOpen}
      >
        <div className="venue-menu-photograph" aria-hidden="true">
          <EventPhoto type="Wedding" />
          <p>
            Make room
            <br />
            <em>for your moment.</em>
          </p>
        </div>
        {links.map(([id, label], index) => (
          <a href={`#${id}`} key={id} aria-label={label} onClick={() => setMenuOpen(false)}>
            <small>0{index + 1}</small>
            <span className="venue-mobile-label">
              <span>{label}</span>
            </span>
            <ArrowUpRight size={22} />
          </a>
        ))}
        <a href={signedIn ? '#overview' : '#signin'} onClick={() => setMenuOpen(false)}>
          <span className="venue-mobile-label">
            <span>{signedIn ? 'My workspace' : 'Sign in'}</span>
          </span>
          <ArrowUpRight size={22} />
        </a>
      </nav>
      <main inert={menuOpen}>
        <section className="venue-hero" data-section="home" aria-labelledby="venue-hero-title">
          <div className="venue-hero-parallax">
            <div className="venue-hero-image">
              <img
                src="./images/wedding-1440.webp"
                srcSet="./images/wedding-768.webp 768w, ./images/wedding-1440.webp 1440w"
                sizes="100vw"
                alt="Illustrative banquet hall setting with ivory flowers and candlelit tables"
                fetchPriority="high"
                width={1440}
                height={810}
              />
            </div>
            <div className="venue-hero-light" aria-hidden="true" />
            <div className="venue-hero-veil" />
          </div>
          <div className="venue-hero-copy">
            <span className="venue-kicker">A SETTING FOR LIFE’S OCCASIONS</span>
            <h1 id="venue-hero-title">
              <span className="venue-line">
                <span>A PLACE TO</span>
              </span>
              <span className="venue-line">
                <span>
                  <em>come</em> TOGETHER.
                </span>
              </span>
            </h1>
            <a className="venue-pill venue-pill--light hero-plan" href="#signup?next=create">
              Plan your celebration <ArrowUpRight size={16} />
            </a>
          </div>
          <div className="venue-hero-foot">
            <span>
              ALBERTO’S BANQUET HALL
              <br />
              <small>Concept imagery · venue photographs coming soon</small>
            </span>
            <a href="#venue">
              EXPLORE THE VENUE
              <ArrowDown size={17} />
            </a>
          </div>
        </section>

        <section
          className="venue-manifesto"
          id="venue"
          tabIndex={-1}
          data-section="venue"
          aria-labelledby="venue-about-title"
        >
          <div className="venue-section-top">
            <span className="venue-kicker">THE VENUE</span>
            <span className="venue-kicker">MADE FOR YOUR OCCASION</span>
          </div>
          <h2
            id="venue-about-title"
            className="venue-manifesto-title venue-kinetic-title"
            aria-label="FROM A LITTLE IDEA to a lasting memory."
          >
            {['FROM A LITTLE IDEA', 'to a lasting', 'memory.'].map((line, index) => (
              <span
                className={`venue-kinetic-row kinetic-row-${index}`}
                key={line}
                aria-hidden="true"
              >
                <span className="manifesto-type-track">
                  {[0, 1, 2, 3, 4].map((copy) => (
                    <span
                      className={
                        copy === 2
                          ? `manifesto-solid row-${['one', 'two', 'three'][index]}`
                          : 'manifesto-outline'
                      }
                      key={copy}
                    >
                      {line}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </h2>
          <div className="venue-manifesto-grid">
            <figure className="venue-portrait" data-venue-reveal>
              <EventPhoto type="Family gathering" />
              <figcaption>SPACE TO GATHER. ROOM TO CELEBRATE.</figcaption>
            </figure>
            <div className="venue-manifesto-copy">
              <p className="venue-lead" data-venue-words>
                {story.split(' ').map((word, i) => (
                  <span key={i}>{word} </span>
                ))}
              </p>
            </div>
            <div className="venue-manifesto-followup">
              <p data-venue-reveal>
                Welcome to Alberto’s Banquet Hall. Picture your wedding, debut, or next celebration
                here. Explore a setting, find a style, and bring your vision into focus.
              </p>
              <p className="venue-subtle" data-venue-reveal>
                These images show possible event styles. Official venue photographs, capacity, and
                facility details will be added after verification.
              </p>
              <a className="venue-pill" href="#occasions" data-venue-reveal>
                Find your occasion
                <ArrowUpRight size={16} />
              </a>
            </div>
            <figure className="venue-detail" data-venue-reveal>
              <EventPhoto type="Wedding" />
              <figcaption>THE LITTLE DETAILS MAKE IT YOURS.</figcaption>
            </figure>
          </div>
        </section>

        <section className="venue-heritage" aria-labelledby="venue-heritage-title">
          <svg
            className="celebration-thread"
            viewBox="0 0 1200 900"
            fill="none"
            aria-hidden="true"
            preserveAspectRatio="none"
          >
            <path
              className="thread-draw"
              pathLength="1"
              d="M-40 180 C180 20 1050 30 1080 260 C1110 490 440 520 440 285 C440 95 1070 340 900 620 C790 810 160 660 70 950"
            />
          </svg>
          <div className="venue-heritage-top">
            <span className="venue-kicker">THE YEARS BRING US TOGETHER</span>
            <span>AND THE STORY CONTINUES</span>
          </div>
          <div className="venue-heritage-grid">
            <div className="venue-years" aria-hidden="true">
              <span data-years-count aria-hidden="true">
                15
              </span>
              <span aria-hidden="true">YEARS</span>
            </div>
            <div className="venue-heritage-copy">
              <h2 id="venue-heritage-title" data-venue-reveal>
                So many moments.
                <br />
                <em>Still making memories.</em>
              </h2>
              <p data-venue-reveal>
                For 15 years, Alberto’s has made room for people to come together. Your next
                celebration is part of the story.
              </p>
              <a href="#signup?next=create" className="venue-pill" data-venue-reveal>
                Make your next memory <ArrowUpRight size={16} />
              </a>
            </div>
            <figure className="venue-memory-card venue-memory-card--one">
              <EventPhoto type="Wedding" />
              <figcaption>THE FIRST DANCE</figcaption>
            </figure>
            <figure className="venue-memory-card venue-memory-card--two">
              <EventPhoto type="Family gathering" />
              <figcaption>THE PEOPLE WHO MATTER</figcaption>
            </figure>
          </div>
          <BusinessHistoryCounter />
          <div className="venue-marquee" aria-hidden="true">
            <div>
              {[0, 1].map((copy) => (
                <span key={copy} aria-hidden="true">
                  WEDDINGS <i>·</i> DEBUTS <i>·</i> MILESTONES <i>·</i> GATHERINGS <i>·</i>&nbsp;
                </span>
              ))}
            </div>
          </div>
        </section>

        <section
          className="venue-occasions"
          data-section="occasions"
          aria-labelledby="venue-occasions-title"
        >
          <div className="venue-gallery-intro">
            <div>
              <span className="venue-kicker">YOUR NEXT CHAPTER</span>
              <h2 id="venue-occasions-title" data-venue-reveal>
                EXTRAORDINARY MOMENTS.
                <br />
                <em>Beautifully personal.</em>
              </h2>
            </div>
            <p data-venue-reveal>
              One place. So many possibilities.
              <br />
              Explore a few ways to make it yours.
            </p>
          </div>
          <div className="venue-gallery-stage">
            {occasions.map((occasion, i) => (
              <article
                key={occasion.type}
                className="venue-slide"
                aria-label={`${i + 1} of 4: ${occasion.title}`}
                tabIndex={0}
                onClick={(event) => {
                  if ((event.target as Element).closest('button,a')) return;
                  prepareCarry(event.currentTarget);
                  goPlan(occasion.type);
                }}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key))
                    return;
                  event.preventDefault();
                  prepareCarry(event.currentTarget);
                  goPlan(occasion.type);
                }}
              >
                <div className="venue-slide-interior">
                  <div className="venue-slide-media">
                    <EventPhoto type={occasion.type} />
                  </div>
                  <div className="venue-slide-veil" />
                  <div className="venue-slide-copy">
                    <div>
                      <span className="venue-kicker">{occasion.line}</span>
                      <h3 className="venue-line">
                        <span>{occasion.title.toUpperCase()}</span>
                      </h3>
                    </div>
                    <p className="occasion-card-detail">{occasion.description}</p>
                    <div className="venue-slide-meta">
                      <span>ILLUSTRATIVE EVENT SETTING</span>
                      <button
                        className="venue-pill venue-pill--light"
                        onClick={() => goPlan(occasion.type)}
                      >
                        Plan this occasion
                        <ArrowUpRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
            <div className="venue-gallery-hud">
              <span>
                <b className="venue-gallery-count">01</b> / 04
              </span>
              <span className="venue-gallery-bar">
                <i />
              </span>
            </div>
            <div className="venue-gallery-controls" aria-label="Occasion gallery controls">
              <button onClick={() => jumpGallery(0)} aria-label="Show weddings">
                01
              </button>
              <button onClick={() => jumpGallery(1)} aria-label="Show debuts">
                02
              </button>
              <button onClick={() => jumpGallery(2)} aria-label="Show celebrations">
                03
              </button>
              <button onClick={() => jumpGallery(3)} aria-label="Show gatherings">
                04
              </button>
            </div>
          </div>
        </section>

        <ProcessSteps ready={ready} />

        <ExperienceScene reduced={reduced} />
        <HallDressing ready={ready} />

        <section className="venue-statement" aria-label="Our invitation">
          <div className="venue-statement-photo">
            <EventPhoto type="Family gathering" />
          </div>
          <div className="venue-statement-veil" />
          <div>
            <span className="venue-kicker">MORE THAN A DATE ON THE CALENDAR</span>
            <p className="invitation-lines">
              <span className="invitation-line">
                <span>Some days</span>
              </span>{' '}
              <span className="invitation-line">
                <span>stay with you.</span>
              </span>{' '}
              <span className="invitation-line">
                <span>
                  <em>Make this one yours.</em>
                </span>
              </span>
            </p>
          </div>
        </section>

        <section
          className="venue-photo-journal"
          data-section="gallery"
          aria-labelledby="venue-journal-title"
        >
          <div className="venue-section-top">
            <div>
              <span className="venue-kicker">THE MOODBOARD</span>
              <h2 id="venue-journal-title">
                A glimpse of <em>what could be.</em>
              </h2>
            </div>
            <span className="venue-subtle">Illustrative settings · tap to explore</span>
          </div>
          <div
            className="venue-journal-viewport"
            role="region"
            aria-label="Venue inspiration photographs. Drag or use the arrow keys."
            tabIndex={0}
          >
            <div className="venue-journal-grid">
              {occasions.map((occasion, i) => (
                <button
                  key={occasion.type}
                  type="button"
                  onClick={() => openLightbox(i)}
                  data-venue-reveal
                  aria-label={`View ${occasion.title.toLowerCase()} inspiration`}
                >
                  <div className="venue-journal-frame">
                    <EventPhoto type={occasion.type} />
                    <span className="venue-image-open">
                      <Plus size={24} strokeWidth={1} />
                    </span>
                  </div>
                  <span className="venue-journal-label">
                    <small>0{i + 1}</small>
                    <span>{occasion.title}</span>
                    <ArrowUpRight size={16} />
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div className="gallery-strip-controls">
            <span aria-live="polite">
              {String(galleryIndex + 1).padStart(2, '0')} /{' '}
              {String(occasions.length).padStart(2, '0')}
            </span>
            <span>Drag to discover</span>
            <button
              type="button"
              className="venue-pill"
              aria-label="Previous gallery photograph"
              disabled={galleryIndex === 0}
              onClick={() => moveGallery(galleryIndex - 1)}
            >
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              className="venue-pill"
              aria-label="Next gallery photograph"
              disabled={galleryIndex === occasions.length - 1}
              onClick={() => moveGallery(galleryIndex + 1)}
            >
              <ArrowRight size={18} />
            </button>
          </div>
        </section>

        <section className="venue-faq" aria-labelledby="venue-faq-title">
          <div data-venue-reveal>
            <span className="venue-kicker">BEFORE YOU BEGIN</span>
            <h2 id="venue-faq-title">
              A few
              <br />
              <em>good questions.</em>
            </h2>
            <p>
              Catering can be discussed with your event package. The setting and your celebration
              come first.
            </p>
          </div>
          <div>
            {faqs.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <Plus className="faq-plus" size={17} />
                  <Minus className="faq-minus" size={17} />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section
          className="venue-contact"
          data-section="contact"
          aria-labelledby="venue-contact-title"
        >
          <div className="venue-contact-head">
            <div>
              <span className="venue-kicker">LET’S MAKE IT HAPPEN</span>
              <h2 id="venue-contact-title">
                Let’s <em>celebrate.</em>
              </h2>
            </div>
            <a className="venue-pill venue-pill--light" href="#signup?next=create">
              Plan your celebration
              <ArrowUpRight size={16} />
            </a>
          </div>
          <ClosingTable />
          <div className="venue-contact-grid">
            <div>
              <p className="venue-contact-intro">
                Tell us what you have in mind.
                <br />
                We’ll make room for the possibilities.
              </p>
              <dl>
                <div>
                  <dt>COME SAY HELLO</dt>
                  <dd>
                    Alberto’s Banquet Hall
                    <br />
                    <span>Venue address coming soon</span>
                  </dd>
                </div>
                <div>
                  <dt>GET IN TOUCH</dt>
                  <dd>
                    Phone & email coming soon
                    <br />
                    <span>Official contact details await confirmation</span>
                  </dd>
                </div>
                <div>
                  <dt>VISIT THE VENUE</dt>
                  <dd>
                    By confirmed appointment
                    <br />
                    <span>Visit times will be published here</span>
                  </dd>
                </div>
              </dl>
            </div>
            <form
              className="venue-enquiry"
              onSubmit={(e) => {
                e.preventDefault();
                setEnquiryError('');
                const form = e.currentTarget;
                try {
                  saveEnquiryDraft(new FormData(form));
                  setEnquirySaved(true);
                } catch {
                  setEnquiryError(
                    'The browser could not save your draft. Keep a copy of your message.',
                  );
                }
              }}
              onChange={() => setEnquirySaved(false)}
            >
              <span className="venue-kicker">PREPARE AN ENQUIRY</span>
              <div className="venue-enquiry-row">
                <label>
                  Your name
                  <input
                    name="name"
                    defaultValue={enquiryDraft.name}
                    autoComplete="name"
                    required
                    maxLength={100}
                    placeholder="Name"
                  />
                </label>
                <label>
                  Email address
                  <input
                    name="email"
                    defaultValue={enquiryDraft.email}
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    placeholder="you@example.com"
                  />
                </label>
              </div>
              <label>
                Your occasion
                <select name="occasion" defaultValue={enquiryDraft.occasion}>
                  <option>Wedding</option>
                  <option>Debut</option>
                  <option>Birthday</option>
                  <option>Corporate gathering</option>
                  <option>Venue visit</option>
                  <option>Another occasion</option>
                </select>
              </label>
              <label>
                A little about your plans
                <textarea
                  name="message"
                  defaultValue={enquiryDraft.message}
                  required
                  maxLength={2000}
                  rows={3}
                  placeholder="Your date, guest count, and what you imagine…"
                />
              </label>
              <button className="venue-pill venue-pill--light" type="submit">
                {enquirySaved ? (
                  <>
                    <Check size={15} />
                    Draft saved
                  </>
                ) : (
                  <>
                    Save enquiry draft
                    <ArrowUpRight size={16} />
                  </>
                )}
              </button>
              <p className="venue-enquiry-note" role="status">
                {enquirySaved
                  ? 'Your enquiry is saved in this browser. It has not been sent to the venue.'
                  : 'Prototype form. Your draft stays in this browser. Nothing is sent to the venue.'}
              </p>
              {enquiryError && <p role="alert">{enquiryError}</p>}
            </form>
          </div>
        </section>
      </main>
      <footer className="venue-footer" inert={menuOpen}>
        <FooterWordmark />
        <div className="venue-footer-bottom">
          <span>BANQUET HALL · HANDA PROTOTYPE</span>
          <div>
            <a href={signedIn ? '#overview' : '#signin'}>{signedIn ? 'My workspace' : 'Sign in'}</a>
            <a href="#home">
              Back to top
              <ArrowUpRight size={13} />
            </a>
          </div>
          <small>© {new Date().getFullYear()} Alberto’s Banquet Hall</small>
        </div>
      </footer>
      <dialog
        ref={dialog}
        className="venue-lightbox"
        aria-labelledby="venue-lightbox-title"
        onClose={() => setLightbox(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setLightbox(null);
        }}
        onKeyDown={(e) => {
          if (lightbox === null) return;
          if (e.key === 'ArrowRight') setLightbox((lightbox + 1) % 4);
          if (e.key === 'ArrowLeft') setLightbox((lightbox + 3) % 4);
        }}
        onTouchStart={(event) => {
          touchStart.current = event.touches[0]?.clientX;
        }}
        onTouchEnd={(event) => {
          const end = event.changedTouches[0]?.clientX;
          if (
            lightbox !== null &&
            touchStart.current !== undefined &&
            end !== undefined &&
            Math.abs(end - touchStart.current) > 40
          )
            setLightbox((lightbox + (end < touchStart.current ? 1 : 3)) % 4);
          touchStart.current = undefined;
        }}
      >
        {lightbox !== null && (
          <>
            <button
              className="venue-lightbox-close"
              onClick={() => setLightbox(null)}
              aria-label="Close inspiration"
            >
              <X />
            </button>
            <div className="venue-lightbox-image">
              <EventPhoto type={occasions[lightbox].type} />
            </div>
            <div className="venue-lightbox-copy">
              <span className="venue-kicker">ILLUSTRATIVE INSPIRATION · {lightbox + 1} / 4</span>
              <h2 id="venue-lightbox-title">{occasions[lightbox].title}</h2>
              <p>{occasions[lightbox].description}</p>
              <div className="venue-lightbox-actions">
                <button className="venue-pill" onClick={() => goPlan(occasions[lightbox].type)}>
                  Plan this occasion
                  <ArrowUpRight size={15} />
                </button>
                <button
                  onClick={() => setLightbox((lightbox + 3) % 4)}
                  aria-label="Previous inspiration"
                >
                  <ArrowLeft />
                </button>
                <button
                  onClick={() => setLightbox((lightbox + 1) % 4)}
                  aria-label="Next inspiration"
                >
                  <ArrowRight />
                </button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </div>
  );
}
