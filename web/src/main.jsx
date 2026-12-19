import React from 'react';
import { createRoot } from 'react-dom/client';
import { SiteApp } from './SiteApp.tsx';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import './styles.css';
import './design-refinements.css';
import './responsive.css';
import './mobile-refinements.css';
import './workspace.css';
import './owner.css';
import './event-refresh.css';
import './motion.css';
import './occasion-theme.css';
import './public/booking-polish.css';
import './public/atmosphere.css';
import './public/continuity.css';
import './workspace-choreography.css';
import './transitions/carry-frame.css';
import './skill-motion.css';
import './public/setting-table.css';
import './components/studio-fit.css';
import './venue-studio.css';
import './owner-studio.css';

const bootRail = document.querySelector('.site-boot i');
if (bootRail) {
  document.documentElement.style.setProperty(
    '--intro-progress',
    String(new DOMMatrix(getComputedStyle(bootRail).transform).m11),
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <SiteApp />
  </React.StrictMode>,
);
