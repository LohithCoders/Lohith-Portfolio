'use client';

import {motion, useReducedMotion} from 'framer-motion';
import Link from 'next/link';
import {
  ArrowUpRight, BookOpenText, BriefcaseBusiness, Compass, FolderKanban,
  Layers3, Mail, Network, Trophy, UserRound, type LucideIcon,
} from 'lucide-react';
import {navigation} from '@/data/profile';
import {roadmapDescriptions} from '@/data/portfolio-roadmap';
import './portfolio-roadmap.css';

const icons: Record<string, LucideIcon> = {
  about: UserRound, skills: Layers3, projects: FolderKanban,
  experience: BriefcaseBusiness, achievements: Trophy, leadership: Network,
  research: BookOpenText, contact: Mail,
};

const route = 'M255 70 H745 C1005 70 1005 242 745 242 H255 C-5 242 -5 414 255 414 H745 C1005 414 1005 586 745 586 H255';

export function PortfolioRoadmap() {
  const reduced = useReducedMotion();
  return <div className="portfolio-atlas">
    <div className="atlas-header">
      <span><Compass size={17} aria-hidden="true"/> Portfolio atlas</span>
      <span>{String(navigation.length).padStart(2, '0')} destinations</span>
    </div>
    <div className="atlas-map">
      <svg className="atlas-contours" viewBox="0 0 1000 656" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({length: 8}, (_, index) => <path key={index}
          d={`M ${620 + index * 18} -40 C ${540 + index * 18} 85, ${850 + index * 15} 92, 1040 ${160 + index * 17}`}/>)}
        {Array.from({length: 7}, (_, index) => <path key={index}
          d={`M -40 ${390 + index * 20} C ${110 + index * 9} ${325 + index * 18}, ${60 + index * 14} 620, ${290 + index * 21} 700`}/>)}
      </svg>
      <svg className="atlas-route" viewBox="0 0 1000 656" preserveAspectRatio="none" aria-hidden="true">
        <path className="atlas-route-bed" d={route}/>
        <path className="atlas-route-line" d={route}/>
        <motion.path className="atlas-route-ink" d={route}
          initial={reduced ? false : {pathLength: 0}}
          whileInView={{pathLength: 1}} viewport={{once: true, amount: .2}}
          transition={{duration: 1.8, ease: 'easeInOut'}}/>
        <path className="atlas-route-markings" d={route}/>
        <path className="atlas-route-signal" d={route} pathLength={1}/>
      </svg>
      <ol className="atlas-stops">
        {navigation.map((item, index) => {
          const Icon = icons[item.id] ?? Compass;
          return <motion.li key={item.id} data-stop={item.id} initial={false}
            whileHover={reduced ? undefined : {y: -3}}
            whileTap={reduced ? undefined : {scale: .985}}
            transition={{duration: .18}}>
            <Link href={item.href} className="atlas-stop">
              <span className="atlas-icon"><Icon size={23} strokeWidth={1.65} aria-hidden="true"/></span>
              <span className="atlas-stop-copy">
                <span className="atlas-number">Stop {String(index + 1).padStart(2, '0')}</span>
                <strong>{item.label}</strong>
                <span className="atlas-description">{roadmapDescriptions[item.id]}</span>
              </span>
              <ArrowUpRight className="atlas-arrow" size={20} aria-hidden="true"/>
            </Link>
          </motion.li>;
        })}
      </ol>
    </div>
    <div className="atlas-footer"><span className="atlas-end-dot"/> Select a destination to explore</div>
  </div>;
}
