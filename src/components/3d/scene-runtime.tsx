'use client';

import {Canvas,useFrame,useThree} from '@react-three/fiber';
import {Line,useCursor} from '@react-three/drei';
import {usePathname,useRouter} from 'next/navigation';
import {Suspense,useEffect,useMemo,useRef,useState,useCallback} from 'react';
import * as THREE from 'three';
import {sceneCenter,sceneNodes,scenePosition,type SceneNode,type ScenePosition} from '@/data/scene';

type SceneRuntimeProps={reducedMotion:boolean};

/* Signature Colors per Panel */
function nodeAccent(id:string){
  switch(id){
    case 'skills':      return '#B58CEB';
    case 'projects':    return '#F59A57';
    case 'about':       return '#47B985';
    case 'experience':  return '#42BFD0';
    case 'contact':     return '#26C3E5';
    case 'achievements':return '#E5B34F';
    case 'research':    return '#9C78E8';
    case 'leadership':  return '#E56DA9';
    default:            return '#D7ECF0';
  }
}

function routeNode(pathname:string){
  return sceneNodes.find(node=>pathname===node.href||pathname.startsWith(`${node.href}/`));
}

type Point2=readonly [number,number];
type Point3=readonly [number,number,number];

function tubeGeometry(points:readonly Point3[],radius=.01,closed=false){
  const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)),closed,'centripetal');
  return new THREE.TubeGeometry(curve,Math.max(48,points.length*6),radius,8,closed);
}

/* ─── 8 CUSTOM 3D ICONS (SCALED FOR BALANCED VIEWPORT) ────── */
function Pure3DIconMaterial({tint}:{tint:string}){
  return <meshStandardMaterial
    color="#F9FCFF"
    emissive={tint}
    emissiveIntensity={0.82}
    roughness={0.2}
    metalness={0.08}
  />;
}

// 1. Brain / Neural Network 3D
const brainLobeLeft:Point3[]=[
  [0,0.22,0.08],[-0.08,0.24,0.08],[-0.16,0.2,0.08],[-0.22,0.12,0.08],
  [-0.22,0.02,0.08],[-0.24,-0.06,0.08],[-0.2,-0.15,0.08],[-0.1,-0.21,0.08],[0,-0.2,0.08]
];
const brainLobeRight:Point3[]=brainLobeLeft.map(([x,y,z])=>[-x,y,z]);
function Brain3D({color}:{color:string}){
  const leftGeo=useMemo(()=>tubeGeometry(brainLobeLeft,0.016),[]);
  const rightGeo=useMemo(()=>tubeGeometry(brainLobeRight,0.016),[]);
  return <group>
    <mesh geometry={leftGeo}><Pure3DIconMaterial tint={color}/></mesh>
    <mesh geometry={rightGeo}><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0,0.01,0.08]}><boxGeometry args={[0.018,0.41,0.02]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[-0.1,0.09,0.09]}><torusGeometry args={[0.055,0.012,8,24,Math.PI*1.4]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[-0.1,-0.07,0.09]}><torusGeometry args={[0.055,0.012,8,24,Math.PI*1.4]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0.1,0.09,0.09]} rotation={[0,0,Math.PI*0.6]}><torusGeometry args={[0.055,0.012,8,24,Math.PI*1.4]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0.1,-0.07,0.09]} rotation={[0,0,Math.PI*0.6]}><torusGeometry args={[0.055,0.012,8,24,Math.PI*1.4]}/><Pure3DIconMaterial tint={color}/></mesh>
    {[-0.08,0.08].map(x=>[-0.12,0.02,0.14].map(y=><mesh key={`${x}-${y}`} position={[x,y,0.09]}><sphereGeometry args={[0.018,8,8]}/><Pure3DIconMaterial tint={color}/></mesh>))}
  </group>;
}

// 2. Mechanical Gear 3D
function gearShape(){
  const teeth=10,step=Math.PI*2/teeth,shape=new THREE.Shape();
  let first=true;
  for(let i=0;i<teeth;i++){
    for(const [fraction,radius] of [[0,0.15],[0.1,0.15],[0.15,0.23],[0.42,0.23],[0.47,0.15],[0.9,0.15]] as const){
      const a=(i+fraction)*step,x=Math.cos(a)*radius,y=Math.sin(a)*radius;
      if(first){shape.moveTo(x,y);first=false;}else shape.lineTo(x,y);
    }
  }
  shape.closePath();
  const hole=new THREE.Path();hole.absarc(0,0,0.072,0,Math.PI*2,true);shape.holes.push(hole);
  return new THREE.ExtrudeGeometry(shape,{depth:0.045,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:0.008,bevelThickness:0.008});
}
function Gear3D({color}:{color:string}){
  const geo=useMemo(()=>gearShape(),[]);
  return <group>
    <mesh geometry={geo} position={[0,0,0.07]}><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0,0,0.15]}><torusGeometry args={[0.088,0.014,8,48]}/><Pure3DIconMaterial tint={color}/></mesh>
  </group>;
}

// 3. Microchip / Processor 3D
function Microchip3D({color}:{color:string}){
  const pinOffsets=[-0.12,-0.04,0.04,0.12];
  return <group>
    <mesh position={[0,0,0.08]}><boxGeometry args={[0.23,0.23,0.05]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0,0,0.12]}><boxGeometry args={[0.13,0.13,0.024]}/><meshStandardMaterial color="#0A2218" emissive={color} emissiveIntensity={0.6} roughness={0.2} metalness={0.6}/></mesh>
    <mesh position={[0,0,0.14]}><boxGeometry args={[0.07,0.07,0.015]}/><Pure3DIconMaterial tint={color}/></mesh>
    {pinOffsets.flatMap(v=><group key={v}>
      <mesh position={[v,0.18,0.08]}><boxGeometry args={[0.026,0.085,0.032]}/><Pure3DIconMaterial tint={color}/></mesh>
      <mesh position={[v,-0.18,0.08]}><boxGeometry args={[0.026,0.085,0.032]}/><Pure3DIconMaterial tint={color}/></mesh>
      <mesh position={[0.18,v,0.08]}><boxGeometry args={[0.085,0.026,0.032]}/><Pure3DIconMaterial tint={color}/></mesh>
      <mesh position={[-0.18,v,0.08]}><boxGeometry args={[0.085,0.026,0.032]}/><Pure3DIconMaterial tint={color}/></mesh>
    </group>)}
  </group>;
}

// 4. Layered Architecture 3D
const diamondShape:Point2[]=[[-0.21,0],[0,0.125],[0.21,0],[0,-0.125]];
function diamondExtrude(depth=0.035){
  const shape=new THREE.Shape();
  shape.moveTo(diamondShape[0]![0],diamondShape[0]![1]);
  for(const [x,y] of diamondShape.slice(1))shape.lineTo(x,y);
  shape.closePath();
  return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:0.008,bevelThickness:0.008});
}
function Layers3D({color}:{color:string}){
  const geo=useMemo(()=>diamondExtrude(),[]);
  return <group>
    {[-0.11,0,0.11].map((y,i)=>(
      <mesh key={i} geometry={geo} position={[0,y,0.06+i*0.035]}>
        <Pure3DIconMaterial tint={color}/>
      </mesh>
    ))}
  </group>;
}

function Envelope3D({color}:{color:string}){
  const flap=useMemo(()=>tubeGeometry([[-0.2,0.11,0.13],[0,-0.045,0.16],[0.2,0.11,0.13]],0.018),[]);
  const foldL=useMemo(()=>tubeGeometry([[-0.2,-0.1,0.13],[0,-0.01,0.16]],0.014),[]);
  const foldR=useMemo(()=>tubeGeometry([[0,-0.01,0.16],[0.2,-0.1,0.13]],0.014),[]);
  return <group>
    <mesh position={[0,0,0.085]}><boxGeometry args={[0.42,0.27,0.065]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh geometry={flap}><Pure3DIconMaterial tint={color}/></mesh>
    <mesh geometry={foldL}><Pure3DIconMaterial tint={color}/></mesh>
    <mesh geometry={foldR}><Pure3DIconMaterial tint={color}/></mesh>
  </group>;
}

function Trophy3D({color}:{color:string}){
  const cup=useMemo(()=>{
    const shape=new THREE.Shape();
    shape.moveTo(-0.18,0.22);shape.lineTo(0.18,0.22);shape.lineTo(0.14,-0.02);
    shape.quadraticCurveTo(0,-0.2,-0.14,-0.02);shape.closePath();
    return new THREE.ExtrudeGeometry(shape,{depth:0.07,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:0.018,bevelThickness:0.014});
  },[]);
  const handleL=useMemo(()=>tubeGeometry([[-0.17,0.16,0.04],[-0.29,0.16,0.04],[-0.27,0.01,0.04],[-0.13,-0.035,0.04]],0.022),[]);
  const handleR=useMemo(()=>tubeGeometry([[0.17,0.16,0.04],[0.29,0.16,0.04],[0.27,0.01,0.04],[0.13,-0.035,0.04]],0.022),[]);
  return <group position={[0,0,0.08]}>
    <mesh geometry={cup}><Pure3DIconMaterial tint={color}/></mesh>
    <mesh geometry={handleL}><Pure3DIconMaterial tint={color}/></mesh><mesh geometry={handleR}><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0,-0.19,0.02]}><boxGeometry args={[0.07,0.16,0.07]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0,-0.29,0.02]}><boxGeometry args={[0.23,0.055,0.08]}/><Pure3DIconMaterial tint={color}/></mesh>
  </group>;
}

function ResearchBook3D({color}:{color:string}){
  return <group position={[0,0,0.08]}>
    <mesh position={[-0.1,0,0]} rotation={[0,-0.12,-0.04]}><boxGeometry args={[0.19,0.34,0.045]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0.1,0,0]} rotation={[0,0.12,0.04]}><boxGeometry args={[0.19,0.34,0.045]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0,0,0.035]}><boxGeometry args={[0.035,0.36,0.035]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0.16,0.12,0.12]}><torusGeometry args={[0.095,0.018,8,24]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0.225,0.045,0.12]} rotation={[0,0,-0.68]}><cylinderGeometry args={[0.014,0.014,0.13,8]}/><Pure3DIconMaterial tint={color}/></mesh>
  </group>;
}

function LeadershipGroup3D({color}:{color:string}){
  return <group position={[0,0,0.08]}>
    <mesh position={[0,0.13,0.1]}><sphereGeometry args={[0.085,16,12]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[-0.17,0.055,0.07]}><sphereGeometry args={[0.065,14,10]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0.17,0.055,0.07]}><sphereGeometry args={[0.065,14,10]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0,-0.13,0.07]}><sphereGeometry args={[0.17,16,12]} scale={[1,0.62,0.48]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[-0.18,-0.15,0.04]}><sphereGeometry args={[0.13,14,10]} scale={[1,0.58,0.45]}/><Pure3DIconMaterial tint={color}/></mesh>
    <mesh position={[0.18,-0.15,0.04]}><sphereGeometry args={[0.13,14,10]} scale={[1,0.58,0.45]}/><Pure3DIconMaterial tint={color}/></mesh>
  </group>;
}

function RenderIcon({id,color}:{id:string;color:string}){
  switch(id){
    case 'skills':      return <Brain3D color={color}/>;
    case 'projects':    return <Gear3D color={color}/>;
    case 'about':       return <Microchip3D color={color}/>;
    case 'experience':  return <Layers3D color={color}/>;
    case 'contact':     return <Envelope3D color={color}/>;
    case 'achievements':return <Trophy3D color={color}/>;
    case 'research':    return <ResearchBook3D color={color}/>;
    default:            return <LeadershipGroup3D color={color}/>;
  }
}

/* Independently editable circular glass navigation nodes. */
function FloatingGlassNode({node,position,mobile,active,hovered,reducedMotion,onHover,onLeave,onNavigate}:{node:SceneNode;position:ScenePosition;mobile:boolean;active:boolean;hovered:boolean;reducedMotion:boolean;onHover:(node:SceneNode)=>void;onLeave:()=>void;onNavigate:(node:SceneNode)=>void}){
  const groupRef=useRef<THREE.Group>(null);
  const accent=nodeAccent(node.id);
  useCursor(hovered);
  useFrame(({clock},delta)=>{
    const group=groupRef.current;
    if(!group)return;
    const target=(mobile?.82:1)*(active?1.1:1);
    group.scale.setScalar(group.scale.x+(target-group.scale.x)*Math.min(1,delta*7));
    if(!reducedMotion){
      const phase=clock.elapsedTime*0.72+node.id.length;
      group.position.y=position[1]+Math.sin(phase)*0.055;
      group.rotation.z=Math.sin(phase*.55)*0.035;
    }
  });
  return <group ref={groupRef} position={position} scale={mobile?.82:1} onPointerOver={event=>{event.stopPropagation();onHover(node);}} onPointerOut={event=>{event.stopPropagation();onLeave();}} onClick={event=>{event.stopPropagation();onNavigate(node);}}>
    <mesh rotation={[Math.PI/2,0,0]} position={[0,0,-.018]}>
      <cylinderGeometry args={[.39,.39,.105,64,1]}/>
      <meshPhysicalMaterial color={accent} emissive={accent} emissiveIntensity={active?.28:.12} transparent opacity={active?.36:.24} roughness={.055} metalness={.05} clearcoat={1} clearcoatRoughness={.025} transmission={.7} thickness={.42} ior={1.42} depthWrite={false}/>
    </mesh>
    <mesh position={[0,0,.005]}>
      <sphereGeometry args={[.37,32,20]}/>
      <meshPhysicalMaterial color={accent} emissive={accent} emissiveIntensity={active?.2:.07} transparent opacity={active?.2:.1} roughness={.04} metalness={.02} clearcoat={1} clearcoatRoughness={.025} transmission={.72} thickness={.34} ior={1.38} depthWrite={false}/>
    </mesh>
    <mesh position={[0,0,.03]}>
      <torusGeometry args={[.38,.012,10,72]}/>
      <meshStandardMaterial color="#ffffff" emissive={accent} emissiveIntensity={active?1.7:1.05} metalness={.28} roughness={.12}/>
    </mesh>
    <mesh position={[0,0,.035]}>
      <torusGeometry args={[.345,.0035,8,72]}/>
      <meshBasicMaterial color="#ffffff" transparent opacity={active?.78:.42}/>
    </mesh>
    <group scale={.76} position={[0,.035,.13]}>
      <RenderIcon id={node.id} color={accent}/>
    </group>
    <mesh position={[-.145,.19,.16]} scale={[1.6,.55,.32]}>
      <sphereGeometry args={[.055,16,12]}/>
      <meshBasicMaterial color="#ffffff" transparent opacity={active?.76:.48} depthWrite={false}/>
    </mesh>
  </group>;
}

function ConnectingLaserBeams({
  mobile,highlight,reducedMotion
}:{
  mobile:boolean;highlight:string|null;reducedMotion:boolean;
}){
  const center=sceneCenter(mobile);
  const centerVec=new THREE.Vector3(...center);

  return <group>{sceneNodes.map(node=>{
    const pos=scenePosition(node,mobile);
    const posVec=new THREE.Vector3(...pos);
    const isActive=highlight===node.id;
    const accent=nodeAccent(node.id);

    const attachOffset=new THREE.Vector3(0,0,0);
    if(node.id==='skills'||node.id==='projects'){
      attachOffset.set(0,-0.4,0);
    }else if(node.id==='research'||node.id==='leadership'){
      attachOffset.set(0,0.4,0);
    }else if(node.id==='about'||node.id==='contact'){
      attachOffset.set(0.35,0,0);
    }else{
      attachOffset.set(-0.35,0,0);
    }
    const fromPt=posVec.clone().add(attachOffset);
    const dir=fromPt.clone().sub(centerVec).normalize();
    const halfWidth=mobile?1.08:1.72;
    const halfHeight=mobile?1.52:2.02;
    const edgeDistance=Math.min(halfWidth/Math.max(Math.abs(dir.x),0.001),halfHeight/Math.max(Math.abs(dir.y),0.001))*0.96;
    const toPt=centerVec.clone().add(dir.clone().multiplyScalar(edgeDistance));
    toPt.z=0.015;

    return <group key={node.id}>
      <Line
        points={[[fromPt.x,fromPt.y,fromPt.z],[toPt.x,toPt.y,toPt.z]]}
        color={isActive?'#FFFFFF':accent}
        lineWidth={isActive?1.8:1.1}
        transparent
        opacity={isActive?.88:.62}
      />
      <Line
        points={[[fromPt.x,fromPt.y,fromPt.z],[toPt.x,toPt.y,toPt.z]]}
        color={accent}
        lineWidth={isActive?3.5:2.1}
        transparent
        opacity={isActive?.46:.22}
      />
      <LaserPulse from={fromPt} to={toPt} color={accent} speed={isActive?2.2:1.4} offset={0} reducedMotion={reducedMotion}/>
      <LaserPulse from={fromPt} to={toPt} color="#FFFFFF" speed={isActive?2.2:1.4} offset={0.5} reducedMotion={reducedMotion}/>
    </group>;
  })}</group>;
}

function LaserPulse({from,to,color,speed,offset,reducedMotion}:{from:THREE.Vector3;to:THREE.Vector3;color:string;speed:number;offset:number;reducedMotion:boolean}){
  const ref=useRef<THREE.Mesh>(null);
  useFrame(({clock})=>{
    if(!ref.current)return;
    const t=reducedMotion?0.5:(clock.getElapsedTime()*speed+offset)%1;
    ref.current.position.lerpVectors(from,to,t);
  });
  return <mesh ref={ref}>
    <sphereGeometry args={[0.032,8,8]}/>
    <meshBasicMaterial color={color}/>
  </mesh>;
}

/* ─── Camera Movement & Mouse Drag-to-Rotate ─────────────── */
function InteractiveUniverse({
  pathname,mobile,reducedMotion,onHover,onLeave,onNavigate,hovered
}:{
  pathname:string;mobile:boolean;reducedMotion:boolean;
  onHover:(node:SceneNode)=>void;onLeave:()=>void;onNavigate:(node:SceneNode)=>void;
  hovered:string|null;
}){
  const {gl}=useThree();
  const current=routeNode(pathname)?.id??null;
  const isDragging=useRef(false);
  const prevMouse=useRef({x:0,y:0});
  const rotationOffset=useRef({x:0,y:0});
  const rotationGroupRef=useRef<THREE.Group>(null);
  const velocity=useRef({x:0,y:0});
  const nodeOrbitRef=useRef<THREE.Group>(null);

  useEffect(()=>{
    const dom=gl.domElement;
    const onDown=(e:PointerEvent)=>{
      if(e.button!==0)return;
      isDragging.current=true;
      prevMouse.current={x:e.clientX,y:e.clientY};
    };
    const onMove=(e:PointerEvent)=>{
      if(!isDragging.current)return;
      const dx=e.clientX-prevMouse.current.x;
      const dy=e.clientY-prevMouse.current.y;
      prevMouse.current={x:e.clientX,y:e.clientY};
      velocity.current={x:dx*0.004,y:dy*0.004};
      rotationOffset.current.y+=velocity.current.x;
      rotationOffset.current.x=Math.max(-0.4,Math.min(0.4,rotationOffset.current.x+velocity.current.y));
    };
    const onUp=()=>{isDragging.current=false;};

    dom.addEventListener('pointerdown',onDown);
    window.addEventListener('pointermove',onMove);
    window.addEventListener('pointerup',onUp);
    return()=>{
      dom.removeEventListener('pointerdown',onDown);
      window.removeEventListener('pointermove',onMove);
      window.removeEventListener('pointerup',onUp);
    };
  },[gl]);

  useFrame(({clock},delta)=>{
    if(nodeOrbitRef.current){
      const drift=reducedMotion?0:Math.sin(clock.elapsedTime*.07)*(mobile?.025:.035);
      nodeOrbitRef.current.rotation.z=drift;
    }
    if(!isDragging.current){
      velocity.current.x*=0.94;
      velocity.current.y*=0.94;
      rotationOffset.current.y+=velocity.current.x;
      rotationOffset.current.x+=velocity.current.y;
      rotationOffset.current.x+=(0-rotationOffset.current.x)*delta*0.8;
    }
    if(rotationGroupRef.current){
      rotationGroupRef.current.rotation.x=rotationOffset.current.x;
      rotationGroupRef.current.rotation.y=rotationOffset.current.y;
    }
  });

  const center=sceneCenter(mobile);

  return <>
    <ambientLight intensity={1.5} color="#E7F0F2"/>
    <directionalLight position={[-3,5,7]} color="#FFF0E9" intensity={2.2}/>
    <pointLight position={[center[0]+3,center[1]+1,2]} color="#B9E9F2" intensity={1.4} distance={18}/>
    <pointLight position={[center[0]-3,center[1]-1,2]} color="#F1C9D8" intensity={1.2} distance={18}/>

    <group ref={rotationGroupRef} position={center}>
      <group ref={nodeOrbitRef}>
        <group position={[-center[0],-center[1],-center[2]]}>
          <ConnectingLaserBeams mobile={mobile} highlight={hovered} reducedMotion={reducedMotion}/>
          {sceneNodes.map(node=><FloatingGlassNode
            key={node.id}
            node={node}
            position={scenePosition(node,mobile)}
              mobile={mobile}
            active={hovered===node.id||current===node.id}
            hovered={hovered===node.id}
            reducedMotion={reducedMotion}
            onHover={onHover}
            onLeave={onLeave}
            onNavigate={onNavigate}
          />)}
        </group>
      </group>
    </group>
  </>;
}

/* ─── Root SceneRuntime Export ────────────────────────────── */
export function SceneRuntime({reducedMotion}:SceneRuntimeProps){
  const pathname=usePathname();
  const router=useRouter();
  const [mobile,setMobile]=useState(false);
  const [visible,setVisible]=useState(true);
  const [interactive,setInteractive]=useState(pathname==='/');
  const [hovered,setHovered]=useState<SceneNode|null>(null);

  useEffect(()=>{
    const q=window.matchMedia('(max-width: 1099px)');
    const u=()=>setMobile(q.matches);
    u();
    q.addEventListener('change',u);
    return()=>q.removeEventListener('change',u);
  },[]);

  useEffect(()=>{
    const root=document.querySelector('.scene-shell');
    if(!root)return;
    const obs=new IntersectionObserver(entries=>setVisible(entries[0]?.isIntersecting===true&&document.visibilityState==='visible'));
    obs.observe(root);
    const onVis=()=>setVisible(document.visibilityState==='visible');
    document.addEventListener('visibilitychange',onVis);
    return()=>{obs.disconnect();document.removeEventListener('visibilitychange',onVis);};
  },[]);

  useEffect(()=>{
    const update=()=>{
      setInteractive(pathname==='/'&&window.scrollY<window.innerHeight*0.82);
    };
    update();
    window.addEventListener('scroll',update,{passive:true});
    window.addEventListener('resize',update);
    return()=>{window.removeEventListener('scroll',update);window.removeEventListener('resize',update);};
  },[pathname]);

  const handleHover=useCallback((node:SceneNode)=>setHovered(node),[]);
  const handleLeave=useCallback(()=>setHovered(null),[]);
  const handleNavigate=useCallback((node:SceneNode)=>{
    setHovered(null);
    router.push(node.href);
  },[router]);

  return <>
    <Canvas
      className="scene-canvas"
      aria-hidden="true"
      camera={{position:[0,0,10.6],fov:44}}
      dpr={mobile?[1,1.15]:[1,1.5]}
      frameloop={!visible?'never':'demand'}
      gl={{alpha:true,antialias:true,powerPreference:'high-performance'}}
      fallback={<div className="scene-fallback-art"/>}
      style={{
        pointerEvents:pathname==='/'&&interactive?'auto':'none',
        opacity:pathname==='/'&&interactive?1:0
      }}
    >
      <Suspense fallback={null}>
        <InteractiveUniverse
          pathname={pathname}
          mobile={mobile}
          reducedMotion={reducedMotion}
          onHover={handleHover}
          onLeave={handleLeave}
          onNavigate={handleNavigate}
          hovered={hovered?.id??null}
        />
      </Suspense>
    </Canvas>

    {/* Accessible overlay buttons */}
    {pathname==='/'&&interactive&&<nav className="scene-accessible-nav" aria-label="3D universe sections">
      {sceneNodes.map(node=>{
        const [x,y]=mobile?node.hitMobile:node.hitDesktop;
        return <button
          className="scene-accessible-button"
          data-node-id={node.id}
          key={node.id}
          type="button"
          style={{left:`${x}%`,top:`${y}%`}}
          onMouseEnter={()=>setHovered(node)}
          onMouseLeave={()=>setHovered(null)}
          onFocus={()=>setHovered(node)}
          onBlur={()=>setHovered(null)}
          onClick={()=>handleNavigate(node)}
          aria-label={`Go to ${node.label}`}
        ><span className="scene-node-caption">{node.shortLabel}</span></button>;
      })}
    </nav>}
  </>;
}
