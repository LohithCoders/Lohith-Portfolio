'use client';

import Link from 'next/link';
import {useEffect} from 'react';
import {temporalArrival} from '@/data/temporal-archive';
import './temporal-arrival.css';

export type TemporalArrivalStage='welcome'|'universe'|'portfolio';

type TemporalArrivalProps={stage:TemporalArrivalStage;onDismiss:()=>void};

export function TemporalArrival({stage,onDismiss}:TemporalArrivalProps){
  useEffect(()=>{
    if(stage!=='portfolio')return;
    const dismissOnIntent=(event:Event)=>{
      if(event.target instanceof Element&&event.target.closest('.temporal-arrival__continue'))return;
      if(event.type==='keydown'&&!(event instanceof KeyboardEvent&&['ArrowDown','PageDown',' ','End','Escape'].includes(event.key)))return;
      onDismiss();
    };
    window.addEventListener('wheel',dismissOnIntent,{passive:true});
    window.addEventListener('touchstart',dismissOnIntent,{passive:true});
    window.addEventListener('keydown',dismissOnIntent);
    return()=>{
      window.removeEventListener('wheel',dismissOnIntent);
      window.removeEventListener('touchstart',dismissOnIntent);
      window.removeEventListener('keydown',dismissOnIntent);
    };
  },[onDismiss,stage]);

  return <div className={`temporal-arrival temporal-arrival--${stage}`} aria-live="polite" aria-atomic="true">
    <div className="temporal-arrival__gate" aria-hidden="true"><i/><i/><i/></div>
    <div className="temporal-arrival__copy">
      <p className="temporal-arrival__kicker">{temporalArrival.kicker}</p>
      <h1>
        <span className="temporal-arrival__word temporal-arrival__word--welcome" aria-hidden={stage!=='welcome'}>{temporalArrival.welcome}</span>
        <span className="temporal-arrival__word temporal-arrival__word--universe" aria-hidden={stage!=='universe'}>{temporalArrival.universe}</span>
        <span className="temporal-arrival__word temporal-arrival__word--portfolio" aria-hidden={stage!=='portfolio'}>LOHITH&apos;S PORTFOLIO</span>
        <span className="visually-hidden">{stage==='welcome'?temporalArrival.welcome:stage==='universe'?temporalArrival.universe:"Lohith's Portfolio"}</span>
      </h1>
      <span className="temporal-arrival__signal">{stage==='portfolio'?'ARCHIVE ACCESS GRANTED':temporalArrival.signal}</span>
      {stage==='portfolio'&&<Link className="temporal-arrival__continue" href="#universe" onClick={onDismiss}>Enter the archive ↓</Link>}
    </div>
  </div>;
}
