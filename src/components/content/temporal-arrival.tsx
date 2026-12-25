'use client';

import {createPortal} from 'react-dom';
import {useCallback,useEffect,useRef,useState} from 'react';
import {assetPath} from '@/lib/asset-path';
import './temporal-arrival.css';

export type TemporalArrivalStage='welcome'|'portfolio';

type TemporalArrivalProps={stage:TemporalArrivalStage;onDismiss:()=>void;onComplete:()=>void};

export function TemporalArrival({stage,onDismiss,onComplete}:TemporalArrivalProps){
  const root=useRef<HTMLDivElement>(null);
  const video=useRef<HTMLVideoElement>(null);
  const onDismissRef=useRef(onDismiss);
  const completed=useRef(false);
  const [spokenLine,setSpokenLine]=useState('WELCOME');
  const [failed,setFailed]=useState(false);
  const [playbackBlocked,setPlaybackBlocked]=useState(false);
  const [portalReady,setPortalReady]=useState(false);

  useEffect(()=>{
    onDismissRef.current=onDismiss;
  },[onDismiss]);

  useEffect(()=>{
    const frame=window.requestAnimationFrame(()=>setPortalReady(true));
    return()=>window.cancelAnimationFrame(frame);
  },[]);

  const finish=useCallback(()=>{
    if(completed.current)return;
    completed.current=true;
    const media=video.current;
    if(media){
      media.pause();
      if(Number.isFinite(media.duration)&&media.duration>0)media.currentTime=Math.max(0,media.duration-.04);
    }
    setSpokenLine("LOHITH'S PORTFOLIO");
    onComplete();
  },[onComplete]);

  useEffect(()=>{
    if(!portalReady||stage!=='welcome')return;
    const media=video.current;
    if(!media)return;
    const timeout=window.setTimeout(finish,12000);
    void media.play().then(()=>setPlaybackBlocked(false)).catch(()=>setPlaybackBlocked(true));
    return()=>window.clearTimeout(timeout);
  },[finish,portalReady,stage]);

  useEffect(()=>{
    if(!portalReady||stage!=='portfolio')return;
    const media=video.current;
    if(!media)return;
    const holdFinalFrame=()=>{
      if(Number.isFinite(media.duration)&&media.duration>0)media.currentTime=Math.max(0,media.duration-.04);
      media.pause();
    };
    if(media.readyState>=1)holdFinalFrame();
    else media.addEventListener('loadedmetadata',holdFinalFrame,{once:true});
    return()=>media.removeEventListener('loadedmetadata',holdFinalFrame);
  },[portalReady,stage]);

  useEffect(()=>{
    if(stage!=='portfolio')return;
    const element=root.current;
    if(!element)return;
    const startingScroll=window.scrollY;
    let wheelDistance=0;
    let dismissed=false;
    const updateProgress=(progress:number)=>{
      if(dismissed)return;
      const normalized=Math.min(1,Math.max(0,progress));
      element.style.setProperty('--scroll-away',String(normalized));
      element.style.setProperty('--title-away',String(Math.min(1,normalized*2)));
      element.classList.toggle('is-leaving',normalized>0);
      if(normalized>=1){
        dismissed=true;
        onDismissRef.current();
      }
    };
    const syncToScroll=()=>{
      const distance=Math.max(0,window.scrollY-startingScroll);
      updateProgress(Math.max(distance,wheelDistance)/300);
    };
    const syncToWheel=(event:WheelEvent)=>{
      if(event.deltaY<=0){
        wheelDistance=0;
        syncToScroll();
        return;
      }
      wheelDistance+=event.deltaY;
      updateProgress(Math.max(window.scrollY-startingScroll,wheelDistance)/300);
    };
    window.addEventListener('scroll',syncToScroll,{passive:true});
    window.addEventListener('wheel',syncToWheel,{passive:true});
    return()=>{
      window.removeEventListener('scroll',syncToScroll);
      window.removeEventListener('wheel',syncToWheel);
    };
  },[portalReady,stage]);

  const continueOnScroll=()=>{
    const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollBy({top:300,behavior:reducedMotion?'auto':'smooth'});
  };

  const onTimeUpdate=()=>{
    const current=video.current?.currentTime??0;
    if(current>=5.65){finish();return;}
    setSpokenLine(current<2.95?'WELCOME':'TO MY UNIVERSE');
  };

  if(!portalReady)return null;

  return createPortal(<div ref={root} className={`temporal-arrival${stage==='portfolio'?' temporal-arrival--portfolio':''}${failed?' is-fallback':''}`} role="status" aria-live="polite" aria-atomic="true">
    <video ref={video} className="temporal-arrival__video" autoPlay muted playsInline preload="auto" aria-hidden="true" onTimeUpdate={onTimeUpdate} onEnded={finish} onError={(event)=>{
      if(!event.currentTarget.error)return;
      setFailed(true);
      finish();
    }}>
      <source media="(max-width: 700px)" src={assetPath('/animations/temporal-archive-mobile.mp4')} type="video/mp4"/>
      <source src={assetPath('/animations/temporal-archive-desktop.mp4')} type="video/mp4"/>
    </video>
    <div className="temporal-arrival__fallback" aria-hidden="true"/>
    {stage==='portfolio'&&<div className="temporal-arrival__copy">
      <p className="temporal-arrival__kicker">CHRONOLOGY DIVISION · PERSONAL FILE</p>
      <h1><span>LOHITH&apos;S</span><span>PORTFOLIO</span></h1>
      <p className="temporal-arrival__signal">ARCHIVE ACCESS GRANTED</p>
    </div>}
    {stage==='portfolio'&&<button className="temporal-arrival__guide" type="button" aria-label="Continue to the portfolio sections" onClick={continueOnScroll}>
      <span className="temporal-arrival__guide-copy">Scroll down</span>
      <span className="temporal-arrival__guide-mark" aria-hidden="true">↓</span>
    </button>}
    {stage==='welcome'&&playbackBlocked&&<button className="temporal-arrival__start" type="button" onClick={()=>{
      const media=video.current;
      if(!media)return;
      void media.play().then(()=>setPlaybackBlocked(false)).catch(()=>setFailed(true));
    }}>Begin the archive</button>}
    {failed&&stage==='welcome'&&<div className="temporal-arrival__copy temporal-arrival__copy--fallback">
      <p className="temporal-arrival__kicker">CHRONOLOGY DIVISION</p>
      <h1><span>WELCOME</span><span>TO MY UNIVERSE</span></h1>
      <p className="temporal-arrival__signal">PERSONAL ARCHIVE · LOHITH REDDY</p>
    </div>}
    <span className="visually-hidden">{stage==='portfolio'?"Lohith's Portfolio":spokenLine}</span>
  </div>,document.body);
}
