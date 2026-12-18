import { useState } from 'react';
import { ArrowUpRight, Plus, Minus } from 'lucide-react';
import { EventPhoto } from '../components/EventPhoto';
import './process-steps.css';

const stages = [
  [
    'Occasion',
    'Choose the date, guest count, budget and starting package for your event.',
    'Plan my occasion',
    'Wedding',
  ],
  [
    'Style',
    'Choose your colours and tell us how you want the room to feel.',
    'Choose my colours',
    'Debut',
  ],
  [
    'Venue',
    'Arrange the tables and check the view from a guest’s seat.',
    'Design my layout',
    'Corporate',
  ],
  [
    'Inspiration',
    'Share a photograph or describe the details you want us to include.',
    'Add inspiration',
    'Birthday',
  ],
  [
    'Contact',
    'Tell us who to contact about your event and how to reach them.',
    'Add contact details',
    'Family gathering',
  ],
  [
    'Review',
    'Check the plan and the details before you send your brief.',
    'Review my brief',
    'Wedding',
  ],
] as const;

export function ProcessSteps() {
  const [current, select] = useState(0);
  return (
    <section className="venue-details brief-guide" aria-labelledby="venue-details-title">
      <div className="guide-photo">
        <EventPhoto type={stages[current][3]} key={current} />
        <span>Illustrative setting</span>
      </div>
      <div>
        <span className="venue-kicker">Your event brief</span>
        <h2 id="venue-details-title">
          Plan your <em>celebration.</em>
        </h2>
        {stages.map(([title, description, action], index) => {
          const open = index === current;
          return (
            <div className="guide-chapter" key={title}>
              <h3>
                <button
                  aria-expanded={open}
                  aria-disabled={open}
                  aria-controls={'chapter-' + index}
                  onClick={() => select(index)}
                >
                  {title} {open ? <Minus size={18} /> : <Plus size={18} />}
                </button>
              </h3>
              <div id={'chapter-' + index} hidden={!open}>
                <p>{description}</p>
                <a
                  className="venue-pill"
                  href="#signup?next=create"
                  onClick={() => {
                    try {
                      sessionStorage.setItem('handa.brief-step-intent', String(index));
                    } catch {
                      /* the first step remains available */
                    }
                  }}
                >
                  {action}
                  <ArrowUpRight size={16} />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
