'use client';

import Link from 'next/link';
import Image from 'next/image';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,BookOpen,Check,Lightbulb,Radio,ScanLine,Workflow} from 'lucide-react';
import {navigation,profile} from '@/data/profile';
import {projects} from '@/data/projects';
import {skills} from '@/data/skills';
import {assetPath} from '@/lib/asset-path';

type JourneyAction='overview'|'meter-v'|'meter-ohm'|'meter-continuity'|'field'|'bulb-on'|'bulb-off'|'blueprint'|'typing'|'terminal'|'cube'|'books'|'architecture'|'technologies'|'details'|`workflow-${number}`;
const chapterCopy=[
  {title:'Learning the foundations',route:'about',description:'',detail:'Electrical engineering gave the journey its first language: circuits, components and the systems that connect them.'},
  {title:'Building intelligent systems',route:'skills',description:'',detail:'Computer science opened the path from physical systems into software, programming and intelligent tools.'},
  {title:'Turning ideas into prototypes',route:'projects',description:'',detail:'TestPilot AI explores an agent-assisted testing workflow. Repository integrations and test execution are simulated in the browser.'},
];
const workflowStages=['Repository analysis','Test planning','Test generation','Test execution','Failure analysis','Reporting'];
const dispatchJourney=(stage:number,action:JourneyAction)=>window.dispatchEvent(new CustomEvent('portfolio:journey-control',{detail:{stage,action}}));

export function JourneyChapters(){
  const [active,setActive]=useState(0);
  const [action,setAction]=useState<JourneyAction>('overview');
  const [meter,setMeter]=useState(0);
  const [workflowStep,setWorkflowStep]=useState(-1);
  const [terminalOpen,setTerminalOpen]=useState(false);
  const [info,setInfo]=useState(false);
  const workflowTimer=useRef<number|undefined>(undefined);
  const chapters=chapterCopy.map((chapter,index)=>({...chapter,description:index===0?`${profile.education[1]?.qualification} · ${profile.education[1]?.institution}`:index===1?`${profile.education[0]?.qualification} · ${profile.education[0]?.institution}`:projects.find(project=>project.id==='testpilot-ai')?.description??chapter.detail}));
  useEffect(()=>{
    dispatchJourney(0,'overview');
    const onControl=(event:Event)=>{
      const detail=(event as CustomEvent<{stage:number;action:string}>).detail;
      if(!detail)return;
      if(detail.stage>=0&&detail.stage<chapterCopy.length)setActive(detail.stage);
      setAction(detail.action as JourneyAction);
      if(detail.action==='terminal')setTerminalOpen(true);
      if(detail.action==='overview'){setTerminalOpen(false);setInfo(false);}
      if(detail.action==='blueprint')setInfo(true);
      if(detail.action.startsWith('workflow-'))setWorkflowStep(Number(detail.action.slice('workflow-'.length)));
    };
    window.addEventListener('portfolio:journey-control',onControl);
    const section=document.getElementById('journey');
    if(!section){window.removeEventListener('portfolio:journey-control',onControl);return;}
    const entries=Array.from(section.querySelectorAll<HTMLElement>('.journey-archive-stage'));
    const observer=new IntersectionObserver(changes=>{
      const top=changes.filter(change=>change.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];
      const index=entries.indexOf(top?.target as HTMLElement);
      if(index>=0){setActive(index);dispatchJourney(index,'overview');}
    },{rootMargin:'-36% 0px -42% 0px',threshold:[.05,.3,.55]});
    entries.forEach(entry=>observer.observe(entry));
    return()=>{observer.disconnect();window.removeEventListener('portfolio:journey-control',onControl);};
  },[]);
  useEffect(()=>()=>{if(workflowTimer.current!==undefined)window.clearInterval(workflowTimer.current);},[]);
  const choose=(index:number,nextAction:JourneyAction='overview')=>{setActive(index);setAction(nextAction);dispatchJourney(index,nextAction);};
  const returnToOverview=()=>{setAction('overview');setTerminalOpen(false);setInfo(false);if(workflowTimer.current!==undefined)window.clearInterval(workflowTimer.current);workflowTimer.current=undefined;dispatchJourney(-1,'overview');};
  const destination=(route:string)=>navigation.find(item=>item.id===route);
  const cycleMeter=()=>{const next=(meter+1)%3;setMeter(next);choose(0,(['meter-v','meter-ohm','meter-continuity'] as const)[next]);};
  const runWorkflow=()=>{
    if(workflowTimer.current!==undefined)window.clearInterval(workflowTimer.current);
    setWorkflowStep(0);choose(2,'workflow-0');
    let next=1;
    workflowTimer.current=window.setInterval(()=>{
      if(next>=workflowStages.length){if(workflowTimer.current!==undefined)window.clearInterval(workflowTimer.current);workflowTimer.current=undefined;return;}
      const step=next++;setWorkflowStep(step);dispatchJourney(2,`workflow-${step}`);
    },520);
  };
  const actionLabel=action==='bulb-on'?'Bulb illuminated':action==='field'?'Transformer field active':action==='blueprint'?'Circuit traces revealed':action==='terminal'?'Skills terminal open':action.startsWith('workflow-')?`Illustrative workflow · ${workflowStages[Math.max(0,workflowStep)]}`:action==='meter-v'?'Illustrative meter · 12.4 V':action==='meter-ohm'?'Illustrative meter · 220 Ω':action==='meter-continuity'?'Illustrative continuity · connected':'Select a workstation object to inspect it.';
  const testPilot=projects.find(project=>project.id==='testpilot-ai');

  return <section className="content-section journey-chapters" id="journey" aria-label="The Journey">
    <div className="journey-archive-render" aria-hidden="true"><Image src={assetPath('/images/journey-archive-fallback.png')} alt="" fill sizes="100vw"/></div>
    <header className="journey-archive-heading">
      <p className="eyebrow">THE JOURNEY <span aria-hidden="true"/></p>
      <h2>From learning to <em>building.</em></h2>
    </header>
    <div className="journey-archive-layout">
      <div className="journey-archive-stages" aria-label="Journey milestones">
        {chapters.map((chapter,index)=>{
          const link=destination(chapter.route);
          return <article className={`journey-archive-stage journey-archive-stage--${index+1}${active===index?' is-active':''}`} key={chapter.route}>
            <button className="journey-archive-marker" type="button" aria-pressed={active===index} aria-label={`Focus milestone ${index+1}: ${chapter.title}`} onClick={()=>choose(index)}><span>{String(index+1).padStart(2,'0')}</span></button>
            <div className="journey-archive-copy" id={`journey-detail-${index}`}>
              <h3>{chapter.title}</h3>
              <p>{chapter.description}</p>
              <Link className="journey-archive-link" href={link?.href??'/about'}>Explore {link?.label??'About'} <ArrowUpRight size={15} aria-hidden="true"/></Link>
            </div>
          </article>;
        })}
      </div>
      <details className="journey-archive-tools">
        <summary className="journey-archive-tools-toggle">Inspect workstation <span aria-hidden="true">⌄</span></summary>
        <div className="journey-archive-tools-panel" role="group" aria-label="Interactive workstation controls">
        <div className="journey-archive-status" role="status" aria-live="polite"><span className="journey-status-light"/>{actionLabel}{(active!==0||action!=='overview')&&<button className="journey-overview-control" type="button" onClick={returnToOverview}>Return to overview</button>}</div>
        <div className="journey-tool-row" aria-label="Electrical engineering workstation" hidden={active!==0}>
          <button type="button" onClick={cycleMeter}><Radio size={15}/> Meter · {['V','Ω','Continuity'][meter]}</button>
          <button type="button" aria-pressed={action==='bulb-on'} onClick={()=>choose(0,action==='bulb-on'?'bulb-off':'bulb-on')}><Lightbulb size={15}/>{action==='bulb-on'?'Switch bulb off':'Switch bulb on'}</button>
          <button type="button" aria-pressed={action==='field'} onClick={()=>choose(0,action==='field'?'overview':'field')}><ScanLine size={15}/>Transformer field</button>
          <button type="button" aria-pressed={info} onClick={()=>{setInfo(value=>!value);choose(0,'blueprint');}}><BookOpen size={15}/> Blueprint notes</button>
        </div>
        <div className="journey-tool-row journey-tool-row--computer" aria-label="Computer science workstation" hidden={active!==1}>
          <button type="button" onClick={()=>choose(1,action==='typing'?'overview':'typing')}>Laptop · {action==='typing'?'pause typing':'inspect code'}</button>
          <button type="button" aria-pressed={terminalOpen} onClick={()=>{const open=!terminalOpen;setTerminalOpen(open);choose(1,open?'terminal':'overview');}}>Skills terminal</button>
          <button type="button" onClick={()=>choose(1,action==='cube'?'overview':'cube')}>Skill ecosystem cube</button>
          <button type="button" onClick={()=>choose(1,'books')}>Learning notes</button>
        </div>
        <div className="journey-tool-row journey-tool-row--ai" aria-label="Agentic AI workstation" hidden={active!==2}>
          <button type="button" onClick={runWorkflow}><Workflow size={15}/> {workflowStep<0||workflowStep===workflowStages.length-1?'Run illustrative workflow':'Replay workflow'}</button>
          <button type="button" onClick={()=>choose(2,'architecture')}>Architecture</button>
          <button type="button" onClick={()=>choose(2,'technologies')}>Technologies</button>
          <button type="button" onClick={()=>choose(2,'details')}>Project details</button>
        </div>
        {(terminalOpen||action==='terminal')&&<div className="journey-info-panel" role="region" aria-label="Technical skills terminal"><button type="button" aria-label="Close skills terminal" onClick={()=>{setTerminalOpen(false);choose(1);}}>×</button><p>SKILLS TERMINAL · EXPLORING</p><div>{skills.filter(skill=>['python','javascript','typescript','react','nextjs','langchain','langgraph','n8n'].includes(skill.id)).map(skill=><span key={skill.id}>{skill.name}</span>)}</div></div>}
        {info&&<div className="journey-info-panel" role="region" aria-label="Electrical engineering foundations"><button type="button" aria-label="Close blueprint notes" onClick={()=>{setInfo(false);choose(0);}}>×</button><p>FOUNDATION RECORD</p><span>{profile.education[1]?.qualification} · {profile.education[1]?.institution}</span></div>}
        {action.startsWith('workflow-')&&<ol className="journey-workflow" aria-label="Illustrative TestPilot AI workflow">{workflowStages.map((stage,index)=><li className={index<=workflowStep?'is-complete':''} key={stage}><Check size={13}/>{stage}</li>)}</ol>}
        {['architecture','technologies','details','books'].includes(action)&&<div className="journey-info-panel" role="region" aria-live="polite" aria-label="Journey archive notes"><p>{action==='architecture'?'TESTPILOT · ARCHITECTURE':action==='technologies'?'TESTPILOT · TECHNOLOGIES':action==='books'?'LEARNING RECORD':'TESTPILOT · PROJECT DETAILS'}</p><span>{action==='architecture'?'Agent-assisted testing prototype. Browser integrations and test execution are simulated.':action==='technologies'?testPilot?.techIds.map(id=>skills.find(skill=>skill.id===id)?.name).filter(Boolean).join(' · '):action==='books'?`${profile.education[0]?.qualification} · ${profile.education[1]?.qualification}`:testPilot?.description}</span></div>}
        <p className="journey-archive-note">TestPilot AI workflow is an illustrative browser demonstration; repository integrations and test execution are simulated.</p>
        </div>
      </details>
    </div>
  </section>;
}
