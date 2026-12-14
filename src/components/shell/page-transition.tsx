'use client';

import {motion} from 'framer-motion';
import {usePathname} from 'next/navigation';
import {useSyncExternalStore} from 'react';

function subscribeToMotionPreference(callback:()=>void){
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  preference.addEventListener('change',callback);
  return ()=>preference.removeEventListener('change',callback);
}
const getMotionPreference=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const getServerMotionPreference=()=>false;

export function PageTransition({children}:{children:React.ReactNode}){
  const pathname=usePathname();
  const reducedMotion=useSyncExternalStore(subscribeToMotionPreference,getMotionPreference,getServerMotionPreference);
  return <motion.div key={pathname} initial={reducedMotion?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={{duration:reducedMotion?0:.32,ease:'easeOut'}}>{children}</motion.div>;
}
