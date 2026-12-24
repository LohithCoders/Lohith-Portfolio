'use client';

import {Component, useEffect, useMemo, useRef, type ReactNode} from 'react';
import {useFrame, useThree} from '@react-three/fiber';
import {useAnimations, useGLTF} from '@react-three/drei';
import * as THREE from 'three';
import {assetPath} from '@/lib/asset-path';

const modelUrl=assetPath('/models/miss-minutes.glb');
const requestedClips={idle:'Idle',greeting:'Wave'} as const;
type Spot={x:number;y:number};

function findClearSpot(width:number,height:number,canvas:DOMRect):Spot|null{
  const modelHeight=Math.min(height*.31,274),modelWidth=Math.min(width*.18,modelHeight*.52,148);
  const obstacles=[...document.querySelectorAll<HTMLElement>('.orbiting-link,.orbit-motion-toggle,.mobile-navigation-toggle,.mobile-navigation-panel.is-open,.site-header,.theme-toggle,.hero-identity,.hero-thread,.miss-minutes-controls')]
    .filter(element=>{const style=getComputedStyle(element);return style.display!=='none'&&style.visibility!=='hidden'&&Number(style.opacity||1)>.25;})
    .map(element=>element.getBoundingClientRect());
  const candidates=[[.86,.38],[.9,.54],[.9,.7],[.79,.38],[.74,.69],[.14,.56],[.27,.72]] as const;
  let best:Spot|null=null,bestCost=Number.POSITIVE_INFINITY,bestOverlap=1;
  candidates.forEach(([xRatio,yRatio],index)=>{
    const centerX=canvas.left+xRatio*width,centerY=canvas.top+yRatio*height;
    const safeCenterX=Math.max(canvas.left+modelWidth/2,Math.min(canvas.right-modelWidth/2,centerX));
    const safeCenterY=Math.max(canvas.top+modelHeight/2,Math.min(Math.min(canvas.bottom,window.innerHeight)-modelHeight/2,centerY));
    const left=safeCenterX-modelWidth/2;
    const top=safeCenterY-modelHeight/2;
    const box={left,top,right:left+modelWidth,bottom:top+modelHeight};
    const overlap=obstacles.reduce((sum,obstacle)=>sum+Math.max(0,Math.min(box.right,obstacle.right)-Math.max(box.left,obstacle.left))*Math.max(0,Math.min(box.bottom,obstacle.bottom)-Math.max(box.top,obstacle.top))/Math.max(1,modelWidth*modelHeight),0);
    const cost=overlap*1000+index*3;
    if(cost<bestCost){bestCost=cost;bestOverlap=overlap;best={x:safeCenterX-canvas.left,y:safeCenterY-canvas.top};}
  });
  return bestOverlap<.1?best:null;
}

function CompanionModel({enabled,paused,reducedMotion,greetedRef}:{enabled:boolean;paused:boolean;reducedMotion:boolean;greetedRef:{current:boolean}}){
  const gltf=useGLTF(modelUrl);
  const {actions,mixer}=useAnimations(gltf.animations,gltf.scene);
  const group=useRef<THREE.Group>(null);
  const target=useRef<THREE.Vector3|null>(null);
  const fade=useRef(0);
  const travel=useRef(0);
  const {camera,size,gl}=useThree();
  const dimensions=useMemo(()=>{
    gltf.scene.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(gltf.scene);
    const vector=bounds.getSize(new THREE.Vector3());
    return {height:Math.max(vector.y,.01),width:Math.max(vector.x,.01),center:bounds.getCenter(new THREE.Vector3()).toArray() as [number,number,number]};
  },[gltf.scene]);

  useEffect(()=>{
    const canvas=gl.domElement;
    const update=()=>{
      const spot=findClearSpot(size.width,size.height,canvas.getBoundingClientRect());
      if(!spot){target.current=null;return;}
      const depth=Math.abs(camera.position.z);
      const halfHeight=camera instanceof THREE.PerspectiveCamera?Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*depth:4;
      const halfWidth=halfHeight*size.width/Math.max(size.height,1);
      const x=(spot.x/size.width-.5)*2*halfWidth;
      const y=(.5-spot.y/size.height)*2*halfHeight;
      target.current=new THREE.Vector3(x,y,0);
    };
    update();
    const observer=new ResizeObserver(update);
    document.querySelectorAll('.orbiting-navigation,.mobile-navigation-dock,.site-header').forEach(element=>observer.observe(element));
    window.addEventListener('resize',update);
    window.addEventListener('scroll',update,{passive:true});
    const timer=window.setInterval(update,650);
    return()=>{observer.disconnect();window.clearInterval(timer);window.removeEventListener('resize',update);window.removeEventListener('scroll',update);};
  },[camera,gl,size.height,size.width]);

  useEffect(()=>{
    Object.values(actions).forEach(action=>{if(action)action.paused=paused||reducedMotion||!enabled;});
  },[actions,enabled,paused,reducedMotion]);

  useEffect(()=>{
    if(!enabled||reducedMotion)return;
    const idle=actions[requestedClips.idle];
    const greeting=actions[requestedClips.greeting];
    const finished=(event:THREE.Event&{action:THREE.AnimationAction})=>{
      if(event.action!==greeting||!idle)return;
      greeting?.fadeOut(.28);
      idle.reset().setLoop(THREE.LoopRepeat,Infinity).fadeIn(.36).play();
    };
    idle?.reset().setLoop(THREE.LoopRepeat,Infinity).setEffectiveWeight(greetedRef.current||!greeting?1:0).play();
    if(!greetedRef.current&&greeting){
      greeting.reset().setLoop(THREE.LoopOnce,1).setEffectiveWeight(1).fadeIn(.2).play();
      greetedRef.current=true;
      mixer.addEventListener('finished',finished);
    }
    return()=>{mixer.removeEventListener('finished',finished);Object.values(actions).forEach(action=>action?.stop());};
  },[actions,enabled,greetedRef,mixer,reducedMotion]);

  const halfHeight=camera instanceof THREE.PerspectiveCamera?Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*Math.abs(camera.position.z):4;
  const halfWidth=halfHeight*size.width/Math.max(size.height,1);
  const scale=Math.min(.31*halfHeight*2/dimensions.height,.18*halfWidth*2/dimensions.width,.75);
  useFrame((_,delta)=>{
    const object=group.current;
    if(!object)return;
    const desired=enabled&&target.current?1:0;
    fade.current=reducedMotion?desired:THREE.MathUtils.damp(fade.current,desired,5,delta);
    const goal=target.current;
    if(goal&&fade.current>0){
      const distance=object.position.distanceTo(goal);
      if(reducedMotion)object.position.copy(goal);
      else object.position.lerp(goal,1-Math.exp(-Math.max(delta,0)*5));
      travel.current=distance>.035?Math.sign(goal.x-object.position.x||1):0;
      object.rotation.z=THREE.MathUtils.damp(object.rotation.z,travel.current*.12,4,delta);
    }else if(!goal){fade.current=0;}
    object.visible=fade.current>.006;
    object.scale.setScalar(scale*fade.current);
    if(reducedMotion)object.rotation.z=0;
  });

  return <group ref={group} visible={false}><group position={[-dimensions.center[0],-dimensions.center[1],-dimensions.center[2]]}><primitive object={gltf.scene} dispose={null}/></group></group>;
}

type BoundaryProps={children:ReactNode;onError:()=>void};
type BoundaryState={failed:boolean};
class CompanionBoundary extends Component<BoundaryProps,BoundaryState>{
  state:BoundaryState={failed:false};
  static getDerivedStateFromError():BoundaryState{return {failed:true};}
  componentDidCatch(){this.props.onError();}
  render(){return this.state.failed?null:this.props.children;}
}

export function MissMinutesCompanion({enabled,paused,reducedMotion,greetedRef,onError}:{enabled:boolean;paused:boolean;reducedMotion:boolean;greetedRef:{current:boolean};onError:()=>void}){
  return <CompanionBoundary onError={onError}><CompanionModel enabled={enabled} paused={paused} reducedMotion={reducedMotion} greetedRef={greetedRef}/></CompanionBoundary>;
}
