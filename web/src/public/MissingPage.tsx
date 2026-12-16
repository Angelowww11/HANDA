import { useEffect } from 'react';
import { Armchair, ArrowLeft } from 'lucide-react';
import { ClosingTable } from '../sections/ClosingTable';

export function MissingPage() {
  useEffect(() => {
    document.title = 'This seat is not here · Alberto’s';
  }, []);
  return (
    <main className="venue-missing venue-auth">
      <a className="venue-brand" href="#home" aria-label="Alberto’s Banquet Hall home">
        <img src="./images/albertos-logo.webp" alt="Alberto’s Banquet Hall" width={54} height={54} />
      </a>
      <div className="missing-table">
        <ClosingTable />
        <Armchair size={68} strokeWidth={1} aria-hidden="true" />
      </div>
      <span className="venue-kicker">404 · AN EMPTY PLACE</span>
      <h1>
        This seat is <em>not here.</em>
      </h1>
      <p>The page has no place in this event. Return to Alberto’s to continue planning.</p>
      <a className="venue-pill" href="#home">
        <ArrowLeft size={16} /> Back to home
      </a>
    </main>
  );
}
