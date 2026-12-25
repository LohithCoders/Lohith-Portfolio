'use client';

import {useCallback, useEffect, useRef, useState, type RefObject} from 'react';
import {cinematicInk, cinematicScenes, cinematicSelection, cinematicTransfer} from '@/data/cinematic';
import {TemporalArrival, type TemporalArrivalStage} from '@/components/content/temporal-arrival';
import {boilPlugin} from 'tegaki/core';
import {TegakiRenderer} from 'tegaki';
import caveat from 'tegaki/fonts/caveat';
import {assetPath} from '@/lib/asset-path';
import './cinematic.css';

const boundaries = [0, 1, 2, 3, 4, 5];
const clamp = (n: number) => Math.min(1, Math.max(0, n));
const sceneDurations = [5.2, 4.8, 9.5, 5.4, 5];
const inkMotion = [boilPlugin({drawings: 3, fps: 24, amount: .002, detail: .2, width: .02})];
const sceneMarkup = cinematicScenes.map(([name, html]) => ({
  name,
  html: html.replaceAll('src="', `src="${assetPath('/cinematic/')}`),
}));

function TransferSequence({running, transferRef}: {
  running: boolean;
  transferRef: RefObject<HTMLDivElement | null>;
}) {
  return <div ref={transferRef} className={`transfer-sequence${running?' is-running':''}`} aria-label={cinematicTransfer.heading}>
    <div className="transfer-rings" aria-hidden="true"><i/><i/><i/></div>
    <div className="transfer-console">
      <div className="transfer-heading"><span>{cinematicTransfer.heading}</span><span>ESA / TRANSIT</span></div>
      <svg className="transfer-diagram" viewBox="0 0 720 320" role="img" aria-label="A traveler crosses a temporal gateway into the destination timeline">
        <defs>
          <linearGradient id="transfer-gateway" x1="0" x2="1"><stop stopColor="#f4a652"/><stop offset="1" stopColor="#8dd8e5"/></linearGradient>
          <linearGradient id="transfer-floor"><stop stopColor="#704520"/><stop offset="1" stopColor="#315a65"/></linearGradient>
          <pattern id="transfer-grid" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#cf9d61" strokeOpacity=".18"/></pattern>
        </defs>
        <rect width="720" height="320" fill="url(#transfer-grid)"/>
        <path d="M20 257H700 M20 276H700 M20 300H700 M80 257L22 320 M190 257L145 320 M300 257L285 320 M420 257L435 320 M530 257L575 320 M640 257L702 320" stroke="url(#transfer-floor)" fill="none" strokeWidth="2"/>
        <path d="M45 180H265 M455 180H675" stroke="url(#transfer-gateway)" strokeDasharray="5 8" opacity=".65"/>
        <g className="transfer-portal" fill="none" stroke="url(#transfer-gateway)">
          <path d="M310 255V57L354 37H410V255L365 272Z" fill="#315b682e" strokeWidth="4"/>
          <path d="M320 250V63L359 47H397V250L362 262Z" strokeWidth="2"/>
          <path className="portal-scan" d="M321 78L397 62" strokeWidth="3"/>
        </g>
        <g transform="translate(125 132)"><g className="transfer-traveler" fill="#f4d29a" stroke="#ffe9bb" strokeWidth="2" strokeLinejoin="round">
          <g className="traveler-body"><circle cx="0" cy="0" r="13"/><path d="M-14 20Q0 13 14 20L12 73H-12Z"/></g>
          <path className="traveler-arm" d="M-14 22L-25 64 -16 67 -7 32Z"/>
          <path className="traveler-arm" d="M14 22L25 64 16 67 7 32Z"/>
          <path className="traveler-leg-left" d="M-12 70L-18 119 -8 124 1 81Z"/>
          <path className="traveler-leg-right" d="M1 70L-1 82 10 124 22 121 12 70Z"/>
        </g></g>
        <path className="transfer-beam" d="M55 180H670" stroke="url(#transfer-gateway)" strokeWidth="3"/>
      </svg>
      <div className="transfer-endpoints"><span>{cinematicTransfer.origin}</span><span>{cinematicTransfer.destination}</span></div>
      <div className="transfer-meter"><i/></div>
      <div className="transfer-status"><span className="transfer-pending">{cinematicTransfer.status}</span><span className="transfer-crossing">{cinematicTransfer.crossing}</span><span className="transfer-reconstructing">{cinematicTransfer.reconstructing}</span><span className="transfer-arrived">{cinematicTransfer.arrival}</span></div>
    </div>
  </div>;
}

export function ReplayIntroButton() {
  return <button type="button" className="cinematic-replay" onClick={() => window.dispatchEvent(new Event('cinematic-replay'))}>Replay cinematic intro</button>;
}

export function CinematicIntro() {
  const host = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const transfer = useRef<HTMLDivElement>(null);
  const [sound, setSound] = useState(false);
  const [introActive, setIntroActive] = useState(true);
  const [transferring, setTransferring] = useState(false);
  const [departing, setDeparting] = useState(false);
  const [temporalWarning, setTemporalWarning] = useState(false);
  const [arrivalStage, setArrivalStage] = useState<TemporalArrivalStage | null>(null);
  const [activeScene, setActiveScene] = useState(0);
  const activeRef = useRef(true);
  const audio = useRef<Record<string, HTMLAudioElement>>({});
  const soundRef = useRef(false);
  const skipRef = useRef<() => void>(() => {});
  const cancelAutoMovementRef = useRef<() => void>(() => {});
  const departureTimers = useRef<number[]>([]);
  const arrivalTimers = useRef<number[]>([]);
  const arrivalStageRef = useRef<TemporalArrivalStage | null>(null);
  const arrivalSeenRef = useRef(false);

  const continueToPortfolio = useCallback(() => {
    cancelAutoMovementRef.current();
    const content = document.getElementById('universe') ?? document.getElementById('content');
    const target = content ? content.getBoundingClientRect().top + window.scrollY : window.scrollY;
    window.scrollTo({top:target + 2, behavior:'instant'});
    activeRef.current = false;
    setIntroActive(false);
    soundRef.current = false;
    setSound(false);
    Object.values(audio.current).forEach(player => {player.pause(); player.currentTime = 0;});
    window.dispatchEvent(new CustomEvent('cinematic-state', {detail:{active:false,sound:false}}));
  }, []);

  const clearArrivalTimers = useCallback(() => {
    arrivalTimers.current.forEach(timer => window.clearTimeout(timer));
    arrivalTimers.current = [];
  }, []);

  const beginArrival = useCallback(() => {
    if (arrivalStageRef.current || arrivalSeenRef.current) return;
    clearArrivalTimers();
    arrivalSeenRef.current = true;
    arrivalStageRef.current = 'welcome';
    setArrivalStage('welcome');
  }, [clearArrivalTimers]);

  const completeArrival = useCallback(() => {
    if (arrivalStageRef.current === 'portfolio') return;
    arrivalStageRef.current = 'portfolio';
    setArrivalStage('portfolio');
    continueToPortfolio();
  }, [continueToPortfolio]);

  useEffect(() => () => {
    departureTimers.current.forEach(timer => window.clearTimeout(timer));
    arrivalTimers.current.forEach(timer => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    const files = {clock: 'original-clock-loop.wav', rise: 'pixabay-riser.mp3', whoosh: 'pixabay-whoosh.mp3', reveal: 'extraordinary-reveal.wav'};
    for (const [key, file] of Object.entries(files)) {
      const player = new Audio(assetPath(`/cinematic/audio/${file}`));
      player.volume = key === 'clock' ? .16 : key === 'reveal' ? .32 : .24;
      player.loop = key === 'clock';
      player.preload = 'auto';
      audio.current[key] = player;
    }
    const players = audio.current;
    return () => { Object.values(players).forEach(player => { player.pause(); player.removeAttribute('src'); player.load(); }); audio.current = {}; };
  }, []);

  useEffect(() => {
    const root = host.current;
    const frame = stage.current;
    if (!root || !frame) return;
    const cinema = frame.querySelector<HTMLElement>('#cinema');
    const scenes = [...frame.querySelectorAll<HTMLElement>('.scene')];
    const poster = frame.querySelector<HTMLElement>('.case-file');
    const notice = frame.querySelector<HTMLElement>('.hire-notice');
    const corridor = frame.querySelector<HTMLElement>('.corridor-scene');
    const titleScene = frame.querySelector<HTMLElement>('.title-scene');
    if (!cinema || !poster || !notice || !corridor || !titleScene) return;
    const mask = document.createElement('canvas');
    mask.width = 112; mask.height = 140;
    const ctx = mask.getContext('2d');
    const pixels = ctx?.createImageData(mask.width, mask.height);
    const noise = new Float32Array(mask.width * mask.height);
    const hash = (x: number, y: number) => {const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v);};
    const smooth = (x: number, y: number) => {const a = Math.floor(x), b = Math.floor(y), u = x-a, v = y-b, s = u*u*(3-2*u), t = v*v*(3-2*v); return (hash(a,b)*(1-s)+hash(a+1,b)*s)*(1-t)+(hash(a,b+1)*(1-s)+hash(a+1,b+1)*s)*t;};
    for (let y=0; y<mask.height; y++) for (let x=0; x<mask.width; x++) noise[y*mask.width+x] = .66*smooth(x/12,y/12)+.25*smooth(x/4,y/4)+.09*hash(x,y);
    const maskCache = new Map<number, string>();
    let lastMask = -1, lastScene = -1, raf = 0, autoScrollRaf = 0, autoTimer: number | undefined, sceneStartedAt = performance.now(), sceneElapsed = 0, transferRunning = false, manualScene = -1, scheduledScene = -1;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let wasInsideCinematic = root.getBoundingClientRect().bottom > 1;
    let hasLeftCinematicAfterArrival = false;
    const restorePortfolioTitle = () => {
      if (!arrivalSeenRef.current || arrivalStageRef.current) return;
      arrivalStageRef.current = 'portfolio';
      setArrivalStage('portfolio');
    };
    const align = () => {corridor.style.setProperty('--notice-width', `${notice.offsetWidth}px`); corridor.style.setProperty('--notice-height', `${notice.offsetHeight}px`);};
    const observer = new ResizeObserver(align); observer.observe(notice); align();
    const cancelAutoMovement = () => {
      if (autoScrollRaf) window.cancelAnimationFrame(autoScrollRaf);
      if (autoTimer !== undefined) window.clearTimeout(autoTimer);
      autoScrollRaf = 0;
      autoTimer = undefined;
    };
    cancelAutoMovementRef.current = cancelAutoMovement;
    const scrollTo = (target: number, duration: number, onComplete?: () => void) => {
      cancelAutoMovement();
      const start = window.scrollY;
      const beganAt = performance.now();
      const move = (now: number) => {
        const progress = clamp((now - beganAt) / (duration * 1000));
        const eased = progress < .5 ? 4 * progress * progress * progress : 1 - Math.pow(-2 * progress + 2, 3) / 2;
        window.scrollTo({top: start + (target - start) * eased, behavior: 'instant'});
        request();
        if (progress < 1) autoScrollRaf = window.requestAnimationFrame(move);
        else {autoScrollRaf = 0; onComplete?.();}
      };
      autoScrollRaf = window.requestAnimationFrame(move);
    };
    const geometry = () => {
      const rect = root.getBoundingClientRect();
      const span = Math.max(1, root.offsetHeight - window.innerHeight);
      const transferSpan = Math.min(window.innerHeight * .95, span * .25);
      const introSpan = Math.max(1, span - transferSpan);
      return {documentTop: rect.top + window.scrollY, introSpan, transferSpan};
    };
    const scrollToPoint = (point: number, duration: number) => {
      const {documentTop, introSpan} = geometry();
      scrollTo(documentTop + introSpan * point / 5, duration);
    };
    const interruptAuto = () => {
      manualScene = lastScene;
      cancelAutoMovement();
      setTemporalWarning(false);
    };
    const sync = () => {
      raf = 0;
      const scrollPosition = window.scrollY;
      const rect = root.getBoundingClientRect(), span = Math.max(1, root.offsetHeight - window.innerHeight);
      if (motion.matches) {
        if (arrivalSeenRef.current && scrollPosition <= root.offsetTop + 1) restorePortfolioTitle();
        return;
      }
      const transferSpan = Math.min(window.innerHeight*.95, span*.25);
      const introSpan = Math.max(1, span-transferSpan);
      const p = clamp(-rect.top/introSpan), point = p*5;
      const transit = clamp((-rect.top-introSpan)/transferSpan);
      const isIntro = rect.bottom > 1;
      const returnedToCinematic = isIntro && !wasInsideCinematic && hasLeftCinematicAfterArrival;
      if (arrivalSeenRef.current && returnedToCinematic) restorePortfolioTitle();
      if (arrivalSeenRef.current && !isIntro) hasLeftCinematicAfterArrival = true;
      wasInsideCinematic = isIntro;
      const running = transit>.015;
      if (running !== transferRunning) {
        transferRunning=running; setTransferring(running);
        if (soundRef.current) {
          if (running) {
            Object.values(audio.current).forEach(player => {player.pause(); player.currentTime=0;});
            void audio.current.whoosh?.play().catch(() => {});
          } else if (isIntro) void audio.current.clock?.play().catch(() => {});
        }
      }
      if (transfer.current) {
        transfer.current.style.opacity=transit>0?'1':'0';
        transfer.current.style.visibility=transit>0?'visible':'hidden';
        transfer.current.style.pointerEvents=transit>.10?'auto':'none';
      }
      cinema.style.pointerEvents=transit>0?'none':'auto';
      cinema.inert=transit>0;
      if (isIntro !== activeRef.current) {
        activeRef.current = isIntro; setIntroActive(isIntro);
        window.dispatchEvent(new CustomEvent('cinematic-state', {detail:{active:isIntro, sound:soundRef.current}}));
        if (!isIntro) {
          soundRef.current = false; setSound(false);
          Object.values(audio.current).forEach(player => {player.pause(); player.currentTime=0;});
        }
      }
      let current = 4;
      for (let i=0; i<5; i++) if (point < boundaries[i+1]) {current=i; break;}
      if (current !== lastScene) {
        if (manualScene === lastScene) manualScene = -1;
        lastScene = current;
        setActiveScene(current);
        scheduledScene = -1;
        sceneStartedAt = performance.now();
        sceneElapsed = 0;
        if (soundRef.current && current > 0) {
          const effect = audio.current[current === 2 ? 'reveal' : current === 1 ? 'rise' : 'whoosh'];
          if (effect) {effect.currentTime = 0; void effect.play().catch(() => {});}
        }
      }
      if (!isIntro && current === 4 && !arrivalStageRef.current && !arrivalSeenRef.current) beginArrival();
      sceneElapsed = clamp((performance.now() - sceneStartedAt) / (sceneDurations[current] * 1000));
      const scaled = current + clamp((point-boundaries[current])/(boundaries[current+1]-boundaries[current]));
      scenes.forEach((scene, i) => {
        const scrollLocal = clamp(scaled-i);
        const local = i === current ? Math.max(scrollLocal, sceneElapsed) : scrollLocal;
        const travel = local*local*(3-2*local);
        const blend = i===2 ? clamp((scrollLocal-.92)/.08) : i===4 ? 0 : clamp((scrollLocal-.68)/.32);
        scene.style.setProperty('--local', String(local)); scene.style.setProperty('--travel', String(travel));
        scene.style.setProperty('--scene-reveal', String(i === current ? sceneElapsed : 0));
        scene.style.opacity = String(i===current ? 1-blend : i===current+1 ? blend : 0);
        scene.classList.toggle('on', i===current); scene.setAttribute('aria-hidden', String(i!==current));
        scene.classList.toggle('final-glitch', i===3 && sceneElapsed >= .78 && sceneElapsed < .98);
      });
      const posterLocal = Math.max(clamp(scaled-2), current === 2 ? sceneElapsed : 0);
      const local = posterLocal, scan = clamp((local-.24)/.38);
      poster.style.setProperty('--scan-progress', String(scan));
      poster.style.setProperty('--scan-visible', String(scan>0 && scan<1 ? Math.min(1,scan*12,(1-scan)*12) : 0));
      const dissolveLocal = clamp(scaled - 2);
      const disposal = current === 2 ? clamp((sceneElapsed-.88)/.12) : 0;
      const manualDispose = local >= .62 ? clamp((dissolveLocal-.95)/.05) : 0;
      const amount = Math.round(Math.max(disposal, manualDispose)*24);
      const skillsReady = current === 2 && local >= .62;
      titleScene.classList.toggle('skills-ready', skillsReady);
      titleScene.classList.toggle('disposing', current === 2 && sceneElapsed >= .88);
      const brief = titleScene.querySelector<HTMLElement>('.variant-brief');
      if (brief) brief.setAttribute('aria-hidden', String(!skillsReady || (current === 2 && sceneElapsed >= .99)));
      if (amount !== lastMask && ctx && pixels) {
        lastMask = amount;
        if (!amount) poster.style.maskImage = 'none';
        else {
          let image = maskCache.get(amount);
          if (!image) {
            const threshold = amount/24*1.18-.09;
            for (let i=0;i<noise.length;i++) {const j=i*4;pixels.data[j]=pixels.data[j+1]=pixels.data[j+2]=255;pixels.data[j+3]=Math.round(255*clamp((noise[i]-threshold)*22+.5));}
            ctx.putImageData(pixels,0,0); image=mask.toDataURL(); maskCache.set(amount,image);
          }
          poster.style.maskImage = `url(${image})`;
        }
      }
      frame.style.pointerEvents = isIntro ? 'auto' : 'none';
      frame.style.visibility = isIntro ? 'visible' : 'hidden';
      root.style.setProperty('--intro-progress', `${clamp(-rect.top/span)*100}%`);
      const count = frame.querySelector('#scene-count'); if (count) count.textContent = `0${current+1} OF 05`;
      const replay = frame.querySelector<HTMLElement>('#intro-replay'); if (replay) replay.hidden = p<.98;
      if (current < 4 && sceneElapsed >= 1 && scheduledScene !== current && manualScene !== current) {
        scheduledScene = current;
        scrollToPoint(current + 1.03, current === 2 ? 1.45 : 1.2);
      }
      if (current === 4 && sceneElapsed >= 1 && scheduledScene !== 4 && manualScene !== 4) {
        scheduledScene = 4;
        setTemporalWarning(true);
        autoTimer = window.setTimeout(() => {
          autoTimer = undefined;
          if (lastScene !== 4 || manualScene === 4) {setTemporalWarning(false); return;}
          setTemporalWarning(false);
          const {documentTop, introSpan, transferSpan} = geometry();
          scrollTo(documentTop + introSpan + transferSpan * .94, 1.15, () => {
            if (manualScene === 4) return;
            autoTimer = window.setTimeout(() => {
              autoTimer = undefined;
              setDeparting(true);
              departureTimers.current = [window.setTimeout(() => {
                setDeparting(false);
                departureTimers.current = [];
                beginArrival();
              }, 1480)];
            }, 1700);
          });
        }, 1800);
      }
      if (sceneElapsed < 1) request();
    };
    const request = () => {if (!raf) raf = window.requestAnimationFrame(sync);};
    skipRef.current = () => {
      clearArrivalTimers();
      arrivalStageRef.current = null;
      setArrivalStage(null);
      cancelAutoMovement();
      const content = document.getElementById('content');
      const target = content ? content.getBoundingClientRect().top + window.scrollY : window.scrollY + root.getBoundingClientRect().bottom;
      window.scrollTo({top:target, behavior:'instant'});
      window.requestAnimationFrame(() => document.getElementById('content')?.focus({preventScroll:true}));
    };
    const replay = () => {
      clearArrivalTimers();
      arrivalStageRef.current = null;
      setArrivalStage(null);
      window.scrollTo({top:window.scrollY+root.getBoundingClientRect().top, behavior:motion.matches?'instant':'smooth'});
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) interruptAuto();
    };
    window.addEventListener('wheel',interruptAuto,{passive:true});
    window.addEventListener('touchstart',interruptAuto,{passive:true});
    window.addEventListener('keydown',onKeyDown);
    window.addEventListener('scroll',request,{passive:true}); window.addEventListener('resize',request); window.addEventListener('cinematic-replay',replay);
    let reducedMotionTimer: number | undefined;
    if (motion.matches) {
      activeRef.current = false;
      reducedMotionTimer = window.setTimeout(() => {
        setIntroActive(false);
        beginArrival();
      }, 0);
    } else sync();
    return () => {if (reducedMotionTimer !== undefined) window.clearTimeout(reducedMotionTimer);cancelAutoMovement(); observer.disconnect(); window.cancelAnimationFrame(raf);window.removeEventListener('wheel',interruptAuto);window.removeEventListener('touchstart',interruptAuto);window.removeEventListener('keydown',onKeyDown);window.removeEventListener('scroll',request);window.removeEventListener('resize',request);window.removeEventListener('cinematic-replay',replay);};
  }, [beginArrival, clearArrivalTimers]);

  const skip = () => skipRef.current();
  const toggleSound = () => {
    const enabled = !soundRef.current; soundRef.current=enabled; setSound(enabled);
    if (enabled) {void audio.current.clock?.play().catch(() => {});}
    else Object.values(audio.current).forEach(player => {player.pause(); player.currentTime=0;});
  };

  return <div className={`cinematic-host${introActive?' is-intro-active':''}`} ref={host}>
    <div className="cinematic-stage" ref={stage}>
      <div id="cinema" aria-label="Cinematic introduction">
        <div className="hud"><span>LR / CINEMATIC INTRO</span><button type="button" id="intro-replay" hidden onClick={() => window.dispatchEvent(new Event('cinematic-replay'))}>REPLAY</button></div>
        {sceneMarkup.map(({name,html},i) => <div key={name} className={`scene ${name}${i===0?' on':''}`} style={{opacity:i===0?1:0}} aria-hidden={i!==0}>
          {i===0 ? <div className="archive">
            <div className="archive-kicker">{cinematicInk.kicker}</div>
            <div className="timeline-track" aria-hidden="true"><i/><i/><i/><i/><i/></div>
            <div className="archive-title ink-opening">
              {cinematicInk.opening.map((line, index) => <TegakiRenderer key={line} font={caveat} plugins={inkMotion} time={{mode:'uncontrolled', duration:1.7, delay:index * 1.78, playing:activeScene===0}}>{line}</TegakiRenderer>)}
            </div>
            <div className="archive-meta">{cinematicInk.subject}</div>
          </div> : <>
            <div className="scene-art" dangerouslySetInnerHTML={{__html:html}} />
            {i===2 && <aside className="variant-brief" aria-hidden="true" aria-label="Variant selection and key skills">
              <span className="variant-brief__status">{cinematicSelection.status}</span>
              <strong>{cinematicSelection.role}</strong>
              <span className="variant-brief__label">{cinematicSelection.label}</span>
              <ul>{cinematicSelection.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>
            </aside>}
            {i===4 && <div className="walk-title"><span>{cinematicInk.chapter}</span>
              <div className="ink-origin"><TegakiRenderer font={caveat} plugins={inkMotion} time={{mode:'uncontrolled',duration:1.8,playing:activeScene===4}}>{cinematicInk.origin}</TegakiRenderer></div>
            </div>}
          </>}
        </div>)}
        <div className="scroll-cue" aria-label="Cinematic sequence progress"><span id="scene-count">01 / 05</span></div><div className="intro-progress" />
      </div>
      <TransferSequence running={transferring} transferRef={transfer}/>
      <button type="button" className="cinematic-skip" onClick={skip}>Skip intro ↗</button>
    </div>
    <div className={`temporal-warning${temporalWarning?' is-active':''}`} aria-hidden={!temporalWarning}><span>TEMPORAL WARNING VARIANT TRANSFER</span></div>
    <div className={`timeline-departure${departing?' is-active':''}`} aria-hidden="true"><span>VARIANT TRANSFER TIMELINE UNLOCKED</span><i/></div>
    {arrivalStage && <TemporalArrival stage={arrivalStage} onComplete={completeArrival} onDismiss={() => {arrivalStageRef.current=null;setArrivalStage(null);clearArrivalTimers();}}/>}
    {introActive && !transferring && <button type="button" className="sound-orb" aria-label={sound?'Mute sound':'Enable sound'} aria-pressed={sound} onClick={toggleSound}>
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9v6h4l5 4V5L7 9H3Z"/>{sound?<path d="M15 8a6 6 0 0 1 0 8 M18 5a10 10 0 0 1 0 14"/>:<path d="m16 9 5 6 m0-6-5 6"/>}</svg>
    </button>}
  </div>;
}
