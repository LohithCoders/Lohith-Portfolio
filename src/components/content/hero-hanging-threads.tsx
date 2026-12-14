'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  BookOpenText,
  Boxes,
  BrainCircuit,
  Lightbulb,
  PackageCheck,
  Telescope,
  UsersRound,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { heroThreads, type HeroThreadIcon } from '@/data/hero-threads';

const threadIcons: Record<HeroThreadIcon, LucideIcon> = {
  intelligence: BrainCircuit,
  agents: UsersRound,
  engineering: Boxes,
  automation: Workflow,
  research: Telescope,
  product: PackageCheck,
  curiosity: Lightbulb,
  learning: BookOpenText,
};

type ThreadStyle = CSSProperties & {
  '--thread-top': string;
  '--thread-mobile-top': string;
  '--swing-duration': string;
  '--swing-delay': string;
  '--thread-parallax-x': string;
  '--thread-parallax-y': string;
};

export function HeroHangingThreads() {
  const fieldRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry?.isIntersecting === true);
    }, {threshold: 0.04});
    observer.observe(field);

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduceMotion.matches || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      return () => observer.disconnect();
    }

    let frame = 0;
    let pointerX = 0;
    let pointerY = 0;
    const items = Array.from(field.querySelectorAll<HTMLElement>('.hero-thread'));
    const onPointerMove = (event: PointerEvent) => {
      if (!field.classList.contains('is-in-view')) return;
      pointerX = (event.clientX / window.innerWidth - 0.5) * 2;
      pointerY = (event.clientY / window.innerHeight - 0.5) * 2;
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        items.forEach((item, index) => {
          const factor = (index % 2 ? -1 : 1) * (0.7 + (index % 3) * 0.25);
          item.style.setProperty('--thread-parallax-x', `${pointerX * factor * 3}px`);
          item.style.setProperty('--thread-parallax-y', `${pointerY * factor * 2}px`);
        });
        frame = 0;
      });
    };
    window.addEventListener('pointermove', onPointerMove, {passive:true});
    const resetParallax = () => {
      items.forEach(item => {
        item.style.setProperty('--thread-parallax-x', '0px');
        item.style.setProperty('--thread-parallax-y', '0px');
      });
    };
    window.addEventListener('blur', resetParallax);

    return () => {
      observer.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('blur', resetParallax);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return <div ref={fieldRef} className={`hero-atmosphere${inView ? ' is-in-view' : ''}`} role="group" aria-label="Lohith Reddy’s interests and creative focus">
    <div className="hero-identity hero-identity--name">B LOHITH REDDY</div>
    <div className="hero-identity hero-identity--portfolio">PORTFOLIO</div>
    {heroThreads.map(item => {
      const Icon = threadIcons[item.icon];
      const style: ThreadStyle = {
        '--thread-top': item.desktopTop,
        '--thread-mobile-top': item.mobileTop,
        '--swing-duration': item.swingDuration,
        '--swing-delay': item.swingDelay,
        '--thread-parallax-x': '0px',
        '--thread-parallax-y': '0px',
      };
      return <div className={`hero-thread hero-thread--${item.side}`} key={item.id} style={style}>
        <svg className="hero-thread__filament" viewBox="0 0 180 88" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <pattern id={`jute-${item.id}`} width="16" height="12" patternUnits="userSpaceOnUse">
              <rect width="16" height="12" fill="#a86c33"/>
              <path d="M-2 10 8 2 18 10M-2 2 8 10 18 2" fill="none" stroke="#e0b46f" strokeWidth="3.2"/>
              <path d="M-2 10 8 2 18 10" fill="none" stroke="#704522" strokeWidth="1"/>
            </pattern>
          </defs>
          <path className="hero-thread__rope-shadow" d="M0 11 C27 5 52 16 82 10 S137 7 180 12"/>
          <path className="hero-thread__rope" style={{stroke:`url(#jute-${item.id})`}} d="M0 10 C27 4 52 15 82 9 S137 6 180 11"/>
          <path className="hero-thread__rope-glint" d="M0 7 C27 1 52 12 82 6 S137 3 180 8"/>
          <path className="hero-thread__hanger" d="M91 12 C90 22 92 30 90 43"/>
          <path className="hero-thread__hanger-mobile" d="M91 12 C90 17 92 21 90 25"/>
          <circle className="hero-thread__knot" cx="91" cy="13" r="3"/>
          <circle className="hero-thread__knot" cx="90" cy="43" r="2"/>
        </svg>
        <div className="hero-thread__pendant">
          <span className="hero-thread__plaque"><Icon aria-hidden="true" size={15} strokeWidth={1.8}/><span className="hero-thread__label">{item.label}</span></span>
        </div>
      </div>;
    })}
  </div>;
}
