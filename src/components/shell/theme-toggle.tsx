'use client';

import {Moon,Sun} from 'lucide-react';
import {useEffect,useRef,useState,useSyncExternalStore} from 'react';

const subscribeToTheme=(notify:()=>void)=>{
  window.addEventListener('portfolio-theme-change',notify);
  return()=>window.removeEventListener('portfolio-theme-change',notify);
};
const getThemeSnapshot=()=>document.documentElement.dataset.theme==='dark';
const getServerThemeSnapshot=()=>false;

export function ThemeToggle({variant}:{variant:'home'|'mobile-home'|'route'}){
  const dark=useSyncExternalStore(subscribeToTheme,getThemeSnapshot,getServerThemeSnapshot);
  const [fogging,setFogging]=useState(false);
  const timers=useRef<number[]>([]);

  useEffect(()=>{
    const stored=window.localStorage.getItem('lohith-portfolio-theme');
    const initial=stored==='dark';
    document.documentElement.dataset.theme=initial?'dark':'light';
    const frame=window.requestAnimationFrame(()=>window.dispatchEvent(new Event('portfolio-theme-change')));
    return()=>{
      window.cancelAnimationFrame(frame);
      timers.current.forEach(timer=>window.clearTimeout(timer));
    };
  },[]);

  const applyTheme=(next:boolean)=>{
    document.documentElement.dataset.theme=next?'dark':'light';
    window.localStorage.setItem('lohith-portfolio-theme',next?'dark':'light');
    window.dispatchEvent(new Event('portfolio-theme-change'));
  };

  const toggle=()=>{
    if(fogging)return;
    const next=!dark;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      applyTheme(next);
      return;
    }
    timers.current.forEach(window.clearTimeout);
    setFogging(true);
    timers.current=[
      window.setTimeout(()=>applyTheme(next),250),
      window.setTimeout(()=>setFogging(false),1050),
    ];
  };

  const Icon=dark?Moon:Sun;
  return <>
    <button
      type="button"
      className={`theme-toggle theme-toggle--${variant}${dark?' is-dark':''}`}
      role="switch"
      aria-checked={dark}
      disabled={fogging}
      aria-label={`Switch to ${dark?'light':'dark'} theme`}
      title={`Switch to ${dark?'light':'dark'} theme`}
      onClick={toggle}
    >
      <span className="theme-toggle__track" aria-hidden="true">
        <span className="theme-toggle__thumb"><Icon size={15} strokeWidth={1.8}/></span>
      </span>
      <span className="theme-toggle__label">{dark?'Night':'Day'}</span>
    </button>
    <div className={`theme-fog${fogging?' is-active':''}`} aria-hidden="true"/>
  </>;
}
