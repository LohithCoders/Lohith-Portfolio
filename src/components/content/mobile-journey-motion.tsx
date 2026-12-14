'use client';

import { useEffect } from 'react';

const revealTargets = '#universe, .home-about, .career-launchpad, .home-profiles, .universe-links > a, .project-card, .profile-links > a';

export function MobileJourneyMotion() {
  useEffect(() => {
    const mobile = window.matchMedia('(max-width: 600px), (max-height: 480px) and (max-width: 900px)');
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!mobile.matches || reducedMotion.matches || !('IntersectionObserver' in window)) return;

    const targets = Array.from(document.querySelectorAll<HTMLElement>(revealTargets));
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove('journey-pending');
        entry.target.classList.add('journey-revealed');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -10% 0px' });

    targets.forEach((target, index) => {
      if (target.getBoundingClientRect().top < window.innerHeight * 0.86) return;
      target.style.setProperty('--journey-delay', `${Math.min(index % 8, 5) * 42}ms`);
      target.classList.add('journey-reveal', 'journey-pending');
      observer.observe(target);
    });

    return () => {
      observer.disconnect();
      for (const target of targets) {
        target.classList.remove('journey-reveal', 'journey-pending', 'journey-revealed');
        target.style.removeProperty('--journey-delay');
      }
    };
  }, []);

  return null;
}
