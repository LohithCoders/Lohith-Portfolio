'use client';

import {useEffect, useRef, useState} from 'react';

const chapters = [
  {id:'universe', label:'Connections'},
  {id:'about', label:'About'},
  {id:'journey', label:'Journey'},
  {id:'career-launchpad', label:'Career'},
  {id:'profiles', label:'Profiles'},
];

export function MobileJourneyMotion() {
  const progressRef = useRef<HTMLDivElement>(null);
  const [chapter, setChapter] = useState(-1);

  useEffect(() => {
    const sections = chapters.map(({id}) => document.getElementById(id));
    const targets = sections.filter((section): section is HTMLElement => section !== null);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let observer: IntersectionObserver | undefined;
    const configureReveals = () => {
      observer?.disconnect();
      targets.forEach(section => section.classList.remove('story-pending', 'story-visible'));
      if (motion.matches || !('IntersectionObserver' in window)) return;
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.remove('story-pending');
          entry.target.classList.add('story-visible');
          observer?.unobserve(entry.target);
        }
      }, {rootMargin:'0px 0px -6% 0px'});
      targets.forEach(section => {
        if (section.getBoundingClientRect().top < window.innerHeight * .9) return;
        section.classList.add('story-pending');
        observer?.observe(section);
      });
    };
    const update = () => {
      frame = 0;
      const main = document.getElementById('content');
      if (!main) return;
      const bounds = main.getBoundingClientRect();
      const distance = Math.max(1, bounds.height - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -bounds.top / distance));
      progressRef.current?.style.setProperty('--story-progress', String(progress));
      let current = -1;
      sections.forEach((section, index) => {
        if (section && section.getBoundingClientRect().top <= window.innerHeight * .4) current = index;
      });
      setChapter(current);
    };
    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    configureReveals();
    update();
    window.addEventListener('scroll', onScroll, {passive:true});
    window.addEventListener('resize', onScroll);
    motion.addEventListener('change', configureReveals);
    return () => {
      window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      motion.removeEventListener('change', configureReveals);
      targets.forEach(section => section.classList.remove('story-pending', 'story-visible'));
    };
  }, []);

  return <div ref={progressRef} className={`story-progress${chapter >= 0 ? ' is-reading' : ''}`} aria-hidden="true">
    <span className="story-progress__line"/>
    <span className="story-progress__caption">{chapter >= 0 ? `${String(chapter + 1).padStart(2, '0')} / ${chapters[chapter]?.label}` : 'Journey'}</span>
  </div>;
}
