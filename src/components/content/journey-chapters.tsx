import Link from 'next/link';
import {ArrowUpRight} from 'lucide-react';
import {navigation,profile} from '@/data/profile';
import {projects} from '@/data/projects';

export function JourneyChapters() {
  const chapters = [
    {title:'Learning the foundations', text:`${profile.education[1]?.qualification} · ${profile.education[1]?.institution}`, route:'about'},
    {title:'Building intelligent systems', text:`${profile.education[0]?.qualification} · ${profile.education[0]?.institution}`, route:'skills'},
    {title:'Turning ideas into prototypes', text:projects[1]?.description ?? profile.tagline, route:'projects'},
  ];

  return <section className="content-section journey-chapters" aria-label="My journey">
    <p className="eyebrow">THE JOURNEY / FIELD NOTES</p>
    <h2>From learning to building.</h2>
    <div className="journey-chapters__list">{chapters.map((chapter,index) => {
      const destination = navigation.find(item => item.id === chapter.route);
      return <article className="journey-chapter" key={chapter.route}>
        <span className="journey-chapter__number" aria-hidden="true">{String(index + 1).padStart(2,'0')}</span>
        <div><h3>{chapter.title}</h3><p>{chapter.text}</p>{destination && <Link className="text-link" href={destination.href}>Explore {destination.label} <ArrowUpRight size={15} aria-hidden="true"/></Link>}</div>
      </article>;
    })}</div>
  </section>;
}
