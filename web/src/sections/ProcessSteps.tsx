import { useRef } from 'react';
import { CalendarDays, SwatchBook, LayoutPanelTop, Images, Mail, Check, ArrowUpRight } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { useGSAP } from '@gsap/react';
import { useMotionPreference } from '../services/motionPreference';
import { motionTokens } from '../services/motionTokens';
import './process-steps.css';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, useGSAP);
const stages = [
  ['YOUR OCCASION', 'Choose your occasion, date, guest count, and optional starting package.', CalendarDays],
  ['YOUR STYLE', 'Choose a theme and the colours you want to bring into the room.', SwatchBook],
  ['YOUR VENUE', 'Tell us how you would like to use the venue.', LayoutPanelTop],
  ['YOUR INSPIRATION', 'Share the ideas and references that capture your celebration.', Images],
  ['YOUR CONTACT', 'Add the contact details for your event.', Mail],
  ['YOUR REVIEW', 'Review the details together before you submit your event brief.', Check],
] as const;

export function ProcessSteps({ready}: {ready: boolean}) {
  const root = useRef<HTMLElement>(null);
  const reduced = useMotionPreference();
  useGSAP(() => {
    const host = root.current;
    if (!host || !ready || reduced) return;
    const mm = gsap.matchMedia();
    mm.add({desktop:'(min-width:1024px) and (min-height:800px)', all:'all'}, context => {
      const desktop = !!context.conditions?.desktop;
      host.classList.toggle('has-process-pin', desktop);
      const columns = host.querySelector<HTMLElement>('.venue-detail-columns')!;
      const cards = [...columns.querySelectorAll<HTMLElement>(':scope > div')];
      const svg = columns.querySelector<SVGSVGElement>('.process-path')!;
      const path = svg.querySelector('path')!;
      const measure = () => {
        const box = columns.getBoundingClientRect();
        svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
        const centres = cards.map(card => {
          const b = card.querySelector('.process-number-wrap')!.getBoundingClientRect();
          return {x: b.left - box.left + b.width / 2, y: b.top - box.top + b.height / 2};
        });
        if (innerWidth < 768) path.setAttribute('d', `M12 0V${box.height}`);
        else {
          const [a,b,c,d,e,f] = centres;
          const mid = (c.y + d.y) / 2;
          path.setAttribute('d', `M${a.x} ${a.y}H${c.x}Q${box.width - 4} ${c.y} ${box.width - 4} ${mid}H4Q4 ${d.y} ${d.x} ${d.y}H${f.x}`);
        }
      };
      measure();
      ScrollTrigger.addEventListener('refreshInit', measure);
      gsap.fromTo(host.querySelector('.process-top-rule'), {scaleX:0}, {
        scaleX:1, ...motionTokens.reveal, transformOrigin:'left',
        scrollTrigger:{trigger:host,start:'top 88%',once:true},
      });
      const timeline = gsap.timeline({
        scrollTrigger:{id:'planning-steps',trigger:host,start:desktop?'top top':'top 80%',
          end:desktop?'+=150%':'bottom 70%',pin:desktop,scrub:true,invalidateOnRefresh:true,
          onUpdate:self => host.dataset.processProgress = self.progress.toFixed(3)},
      });
      timeline.fromTo(path,{drawSVG:'0%'},{drawSVG:'100%',ease:'none',duration:6},0);
      cards.forEach((card,index) => {
        timeline.fromTo(card.querySelector('.process-number-ink'),{opacity:0.2},{opacity:1,duration:0.5,ease:'none'},index);
        timeline.fromTo(card.querySelector('.process-title-ink'),{scaleX:1.025},{scaleX:1,transformOrigin:'left',duration:0.6,ease:'none'},index);
        timeline.fromTo(card.querySelector('p'),{y:16},{y:0,duration:0.7,ease:'none'},index);
        timeline.fromTo(card.querySelectorAll('.process-icon *'),{drawSVG:'0%'},{drawSVG:'100%',duration:0.75,stagger:0.04,ease:'none'},index);
      });
      return () => {host.classList.remove('has-process-pin');ScrollTrigger.removeEventListener('refreshInit',measure);};
    });
    return () => mm.revert();
  }, {scope:root, dependencies:[ready,reduced],revertOnUpdate:true});

  return <section ref={root} className="venue-details setting-process" aria-labelledby="venue-details-title">
    <div className="venue-section-top">
      <span className="venue-kicker" id="venue-details-title">A LITTLE MORE POSSIBILITY</span>
      <p>Your celebration begins with a clear plan.<br/>Shape the details at your own pace.</p>
    </div>
    <i className="process-top-rule" aria-hidden="true" />
    <div className="venue-detail-columns">
      <svg className="process-path" fill="none" aria-hidden="true" preserveAspectRatio="none"><path d="M0 0H1200" /></svg>
      {stages.map(([title,copy,Icon],index) => <div className="process-stage" key={title}>
        <div className="process-number-wrap">
          <span className="venue-large-number"><span className="process-number-ink">{String(index+1).padStart(2,'0')}</span></span>
          <Icon className="process-icon" size={34} strokeWidth={1} aria-hidden="true" />
        </div>
        <h3><span className="process-title-ink">{title}</span></h3>
        <p>{copy}</p>
        <a className="process-start" href="#signup?next=create" aria-label={`Start here: ${title.toLowerCase()}`} onClick={() => {
          try {sessionStorage.setItem('handa.brief-step-intent', String(index));} catch { /* The brief still opens. */ }
        }}>Start here <ArrowUpRight size={16}/></a>
      </div>)}
    </div>
  </section>;
}
