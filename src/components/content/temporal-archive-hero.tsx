import Link from 'next/link';
import { ArrowDown } from 'lucide-react';
import { ThemeToggle } from '@/components/shell/theme-toggle';
import { temporalArchiveHero } from '@/data/temporal-archive';
import './temporal-archive.css';

export function TemporalArchiveHero() {
  return (
    <section className="hero-section temporal-archive-hero" aria-label="Personal timeline archive with portfolio navigation">
      <div className="temporal-archive-field" aria-hidden="true">
        <svg className="temporal-archive-diagram" viewBox="0 0 1200 760" preserveAspectRatio="none">
          <path className="archive-track archive-track--outer" d="M80 390 C190 80 1005 72 1120 380 C1005 690 190 680 80 390Z" />
          <path className="archive-track archive-track--inner" d="M175 390 C270 170 925 164 1025 380 C925 594 270 600 175 390Z" />
          <path className="archive-track archive-track--signal" d="M76 390 C188 80 1008 72 1124 380 C1007 690 188 680 76 390Z" />
          <path className="archive-axis" d="M600 82V678M110 380H1090" />
          <circle className="archive-node" cx="600" cy="82" r="5" />
          <circle className="archive-node" cx="1120" cy="380" r="5" />
          <circle className="archive-node" cx="600" cy="678" r="5" />
          <circle className="archive-node" cx="80" cy="390" r="5" />
        </svg>
        <div className="temporal-archive-core">
          <span className="temporal-archive-core__label">{temporalArchiveHero.coreLabel}</span>
          <span className="temporal-archive-core__monogram">{temporalArchiveHero.monogram}</span>
          <span className="temporal-archive-core__record">{temporalArchiveHero.recordState}</span>
        </div>
        <span className="archive-coordinate archive-coordinate--top">{temporalArchiveHero.topCoordinate}</span>
        <span className="archive-coordinate archive-coordinate--bottom">{temporalArchiveHero.bottomCoordinate}</span>
      </div>
      <div className="temporal-archive-copy">
        <p className="temporal-archive-copy__kicker">{temporalArchiveHero.kicker}</p>
        <h2>{temporalArchiveHero.heading[0]}<br />{temporalArchiveHero.heading[1]}</h2>
        <p>{temporalArchiveHero.description}</p>
        <Link className="temporal-archive-enter" href="#universe">{temporalArchiveHero.action} <ArrowDown aria-hidden="true" size={16} /></Link>
      </div>
      <ThemeToggle variant="home" />
      <h1 className="hero-heading-accessible">{temporalArchiveHero.accessibleHeading}</h1>
    </section>
  );
}
