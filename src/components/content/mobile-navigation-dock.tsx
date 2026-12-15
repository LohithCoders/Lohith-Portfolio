import Link from 'next/link';
import { type LucideIcon } from 'lucide-react';
import { navigation } from '@/data/profile';
import { orbitIcons } from '@/components/content/orbit-icons';

export function MobileNavigationDock() {
  return <nav className="mobile-journey-nav" aria-label="Quick section navigation">
    <div className="mobile-journey-links">
      {navigation.map(item => {
        const Icon: LucideIcon = orbitIcons[item.id];
        return <Link href={item.href} key={item.id} className="mobile-journey-link">
          <Icon aria-hidden="true" size={21} strokeWidth={1.8}/>
          <span>{item.label}</span>
        </Link>;
      })}
    </div>
  </nav>;
}
