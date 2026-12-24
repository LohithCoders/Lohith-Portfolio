import { PortfolioRoadmap } from '@/components/content/portfolio-roadmap';
import { CinematicIntro, ReplayIntroButton } from '@/components/content/cinematic-intro';
import { JourneyChapters } from '@/components/content/journey-chapters';
import type { Metadata } from 'next';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { profile } from '@/data/profile';
import { PageHeading } from '@/components/content/shared';
import { ResumeLaunchpad } from '@/components/content/resume-launchpad';
import { MobileJourneyMotion } from '@/components/content/mobile-journey-motion';
import { assetPath } from '@/lib/asset-path';
import { TemporalArchiveHero } from '@/components/content/temporal-archive-hero';
import { ThemeToggle } from '@/components/shell/theme-toggle';

export const metadata: Metadata = {
  title: 'Home',
  description: profile.tagline,
  openGraph: { title: 'Lohith — Beyond the Interface', description: profile.tagline },
  twitter: { card: 'summary_large_image', title: 'Lohith — Beyond the Interface', description: profile.tagline },
};

export default function Home() {
  const person = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.fullName,
    jobTitle: profile.title,
    description: profile.tagline,
  };

  return (
    <>
      <CinematicIntro />
      <main id="content" tabIndex={-1}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
        <MobileJourneyMotion />
        <TemporalArchiveHero />
        <div className="cinematic-replay-row"><ReplayIntroButton /></div>
        <section className="content-section" id="universe">
          <PageHeading eyebrow="THE DIGITAL UNIVERSE" title="Navigate the connections." description="Follow the route to explore my work, experience and journey." />
          <div className="theme-action-row"><ThemeToggle variant="mobile-home" /></div>
          <PortfolioRoadmap />
        </section>
        <section className="content-section home-about" id="about">
          <p className="eyebrow">ABOUT</p>
          <h2>From circuits to<br /><em>intelligent systems.</em></h2>
          <p>I’m {profile.fullName}, an AI-focused developer studying Computer Science Engineering at KG Reddy College of Engineering and Technology, with a diploma foundation in Electrical Engineering.</p>
          <Link className="text-link" href="/about">Explore my journey <ArrowUpRight aria-hidden="true" size={14} /></Link>
        </section>
        <JourneyChapters />
        <ResumeLaunchpad />
        <section className="content-section home-profiles" id="profiles">
          <PageHeading eyebrow="FIND ME ONLINE" title="My profiles." description="Follow my work and connect with me across these platforms." />
          <div className="profile-links">
            <a href={profile.githubUrl} target="_blank" rel="noopener noreferrer">
              <small>CODE / REPOSITORIES</small>
              <b className="profile-brand"><Image src={assetPath('/images/github-logo.png')} alt="" width={30} height={30} /><span>GitHub</span></b>
              <span>Explore my repositories <ArrowUpRight aria-hidden="true" size={14} /></span>
            </a>
            <a href={profile.linkedinUrl} target="_blank" rel="noopener noreferrer">
              <small>NETWORK / PROFESSIONAL</small>
              <b className="profile-brand profile-brand-linkedin"><Image src={assetPath('/images/linkedin-logo.png')} alt="LinkedIn" width={76} height={30} /></b>
              <span>View my professional profile <ArrowUpRight aria-hidden="true" size={14} /></span>
            </a>
          </div>
        </section>
      </main>
    </>
  );
}
