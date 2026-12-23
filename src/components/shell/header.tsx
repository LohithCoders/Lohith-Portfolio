'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {ArrowUpRight,Orbit,X} from 'lucide-react';
import {useState} from 'react';
import {navigation} from '@/data/profile';
import {orbitIcons} from '@/components/content/orbit-icons';
import {ThemeToggle} from './theme-toggle';

const orbitOffsets=[
  [-104,-92],[-34,-126],[48,-116],[112,-52],
  [106,32],[42,104],[-48,112],[-118,42],
] as const;

export function Header(){
  const pathname=usePathname();
  const [open,setOpen]=useState(false);

  return <header className={`site-header${pathname==='/'?' site-header-home':' site-header-route'}`}>
    <Link className="brand" href="/" aria-label="Return to the universe home" title="Return to the universe" onClick={()=>setOpen(false)}>
      <span>L.</span><b>LOHITH <i>— BEYOND THE INTERFACE</i></b>
    </Link>
    {pathname!=='/'&&<div className="site-header-actions">
      <ThemeToggle variant="route"/>
      <div className="orbit-menu-wrap">
      {open&&<button type="button" className="orbit-menu-scrim" aria-label="Close portfolio navigation" onClick={()=>setOpen(false)}/>}
      <button type="button" className="orbit-menu-toggle" aria-label={open?'Close orbit navigation':'Open orbit navigation'} aria-expanded={open} aria-controls="orbit-navigation" onClick={()=>setOpen(value=>!value)}>
        {open?<X aria-hidden="true" size={20}/>:<Orbit aria-hidden="true" size={20}/>}<span>{open?'Close':'Explore'}</span>
      </button>
      <nav id="orbit-navigation" className={`orbit-menu${open?' is-open':''}`} aria-label="Portfolio pages" aria-hidden={!open}>
        {navigation.map((item,index)=>{
          const Icon=orbitIcons[item.id];
          const [x,y]=orbitOffsets[index];
          return <Link key={item.id} className="orbit-menu-link" href={item.href} tabIndex={open?0:-1} onClick={()=>setOpen(false)} style={{left:`calc(50% + ${x}px)`,top:`calc(50% + ${y}px)`}}>
            <Icon aria-hidden="true" size={19}/><span>{item.label}</span><ArrowUpRight className="orbit-menu-arrow" aria-hidden="true" size={12}/>
          </Link>;
        })}
      </nav>
      </div>
    </div>}
  </header>;
}
