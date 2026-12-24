'use client';

import {useFrame,useThree} from '@react-three/fiber';
import {useEffect,useMemo,useRef} from 'react';
import * as THREE from 'three';

type TemporalJourneyWorldProps={visible:boolean;mobile:boolean;reducedMotion:boolean;progress:number;focus:number;action:string};
type V3=readonly [number,number,number];

function createWalkway(curve:THREE.CatmullRomCurve3,segments:number,width:number,depth:number){
  const positions=new Float32Array((segments+1)*12);
  const indices:number[]=[];
  for(let i=0;i<=segments;i++){
    const t=i/segments;const center=curve.getPoint(t);const tangent=curve.getTangent(t);
    const nx=-tangent.y,ny=tangent.x,length=Math.hypot(nx,ny)||1;
    const ox=nx/length*width/2,oy=ny/length*width/2;
    const offset=i*12;
    positions.set([center.x+ox,center.y+oy,center.z-depth/2,center.x-ox,center.y-oy,center.z-depth/2,center.x+ox,center.y+oy,center.z+depth/2,center.x-ox,center.y-oy,center.z+depth/2],offset);
    if(i<segments){const a=i*4,b=(i+1)*4;indices.push(a+2,a+3,b+2,a+3,b+3,b+2,a,b,a+1,a+1,b,b+1,a,a+2,b,a+2,b+2,b,a+1,b+1,a+3,b+1,b+3,a+3);}
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));geometry.setIndex(indices);geometry.computeVertexNormals();return geometry;
}

const bronze='#b58a57';
const amber='#ffad60';
const teal='#17292b';

function silhouette(points:readonly (readonly [number,number])[]){
  const shape=new THREE.Shape();
  shape.moveTo(points[0][0],points[0][1]);
  points.slice(1).forEach(([x,y])=>shape.lineTo(x,y));
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function ArchiveWindow(){
  const far=useMemo(()=>silhouette([[-1.68,-1.2],[-1.68,-.55],[-1.05,.02],[-.68,-.27],[-.17,.34],[.3,-.18],[.72,.24],[1.68,-.4],[1.68,-1.2]]),[]);
  const near=useMemo(()=>silhouette([[-1.68,-1.2],[-1.68,-.95],[-1.2,-.76],[-.78,-.92],[-.24,-.65],[.2,-.83],[.78,-.72],[1.68,-.98],[1.68,-1.2]]),[]);
  const water=useMemo(()=>silhouette([[-1.68,-1.2],[-1.68,-1.02],[-.85,-1.08],[0,-1],[.85,-1.1],[1.68,-1.02],[1.68,-1.2]]),[]);
  useEffect(()=>()=>{far.dispose();near.dispose();water.dispose();},[far,near,water]);
  return <group position={[-5.05,.72,-7.95]}>
    <mesh><circleGeometry args={[1.84,96]}/><meshBasicMaterial color="#d58f6b"/></mesh>
    <mesh position={[0,.32,.018]}><circleGeometry args={[1.42,80]}/><meshBasicMaterial color="#efb880"/></mesh>
    <mesh geometry={far} position={[0,0,.045]}><meshBasicMaterial color="#9d7763" side={THREE.DoubleSide}/></mesh>
    <mesh geometry={near} position={[0,0,.06]}><meshBasicMaterial color="#455550" side={THREE.DoubleSide}/></mesh>
    <mesh geometry={water} position={[0,0,.075]}><meshBasicMaterial color="#2a5150" side={THREE.DoubleSide}/></mesh>
    <mesh><torusGeometry args={[2.12,.18,16,96]}/><meshStandardMaterial color="#392c23" metalness={.78} roughness={.28}/></mesh>
    <mesh><torusGeometry args={[1.91,.035,10,96]}/><meshStandardMaterial color={bronze} emissive={amber} emissiveIntensity={.3} metalness={.82} roughness={.23}/></mesh>
    {[-2.15,2.15].map(x=><mesh key={x} position={[x,0,-.04]}><boxGeometry args={[.12,4.35,.22]}/><meshStandardMaterial color="#302b24" metalness={.64} roughness={.35}/></mesh>)}
    <mesh position={[0,-.05,-.02]}><boxGeometry args={[4.25,.1,.22]}/><meshStandardMaterial color="#302b24" metalness={.64} roughness={.35}/></mesh>
  </group>;
}

function JourneyPlatform({position,index,action}:{position:V3;index:number;action:string}){
  const glow=index===0&&action==='bulb-on'||index===1&&action==='cube'||index===2&&action.startsWith('workflow-');
  return <group position={position}>
    <mesh position={[0,-.22,0]}><cylinderGeometry args={[1.48,1.58,.34,96,1]}/><meshStandardMaterial color="#252725" metalness={.72} roughness={.34}/></mesh>
    <mesh position={[0,-.035,0]}><cylinderGeometry args={[1.43,1.43,.08,96]}/><meshStandardMaterial color="#30312d" metalness={.48} roughness={.48}/></mesh>
    <mesh rotation={[Math.PI/2,0,0]} position={[0,-.015,.04]}><torusGeometry args={[1.46,.045,10,96]}/><meshStandardMaterial color={bronze} emissive={amber} emissiveIntensity={glow?2.2:.72} metalness={.75} roughness={.24}/></mesh>
    <mesh rotation={[Math.PI/2,0,0]} position={[0,-.008,.045]}><torusGeometry args={[1.32,.012,8,96]}/><meshBasicMaterial color="#ffe5ad" transparent opacity={.72}/></mesh>
    <pointLight color={index===1?'#76d9e8':amber} intensity={glow?2.1:.58} distance={3.3} position={[0,.25,.2]}/>
  </group>;
}

function ProbeCable({color,offset}:{color:string;offset:number}){
  const geometry=useMemo(()=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(offset,-.29,.17),new THREE.Vector3(offset*1.7,-.43,.2),new THREE.Vector3(offset*2.1,-.58,.14),new THREE.Vector3(offset*1.55,-.68,.09),new THREE.Vector3(offset*1.25,-.58,.11),
  ]),24,.018,6,false),[offset]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry}><meshStandardMaterial color={color} roughness={.38}/></mesh>;
}

function Meter({onActivate}:{onActivate:()=>void}){
  return <group position={[-.83,.32,.28]} rotation={[0,0,-.12]}>
    <mesh onClick={event=>{event.stopPropagation();onActivate();}} onPointerOver={event=>{event.stopPropagation();document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}><boxGeometry args={[.48,.68,.16]}/><meshStandardMaterial color="#c47c3a" metalness={.48} roughness={.3}/></mesh>
    <mesh position={[0,.19,.09]}><boxGeometry args={[.34,.17,.025]}/><meshStandardMaterial color="#091616" emissive="#76d9e8" emissiveIntensity={.5} roughness={.22}/></mesh>
    <mesh position={[0,.2,.108]}><boxGeometry args={[.27,.045,.008]}/><meshBasicMaterial color="#a8e8da"/></mesh>
    <mesh position={[0,-.06,.105]}><cylinderGeometry args={[.115,.115,.06,32]}/><meshStandardMaterial color="#282a28" metalness={.5} roughness={.25}/></mesh>
    <mesh position={[0,-.06,.145]}><cylinderGeometry args={[.033,.033,.018,20]}/><meshStandardMaterial color={amber} metalness={.7} roughness={.2}/></mesh>
    <mesh position={[-.13,-.29,.17]}><sphereGeometry args={[.035,12,10]}/><meshStandardMaterial color="#c84c40"/></mesh>
    <mesh position={[.13,-.29,.17]}><sphereGeometry args={[.035,12,10]}/><meshStandardMaterial color="#272a29"/></mesh>
    <ProbeCable color="#c84c40" offset={-.13}/><ProbeCable color="#272a29" offset={.13}/>
  </group>;
}

function Transformer({onActivate}:{onActivate:()=>void}){
  return <group position={[.05,.28,.2]}>
    <mesh onClick={event=>{event.stopPropagation();onActivate();}} onPointerOver={event=>{event.stopPropagation();document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}><boxGeometry args={[.72,.48,.36]}/><meshStandardMaterial color="#252a29" metalness={.68} roughness={.32}/></mesh>
    {Array.from({length:8},(_,i)=><mesh key={i} position={[-.25+i*.072,.02,.2]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.19,.022,8,32]}/><meshStandardMaterial color="#ad6744" emissive="#8d4d31" emissiveIntensity={.24} metalness={.76} roughness={.27}/></mesh>)}
    <mesh position={[0,-.27,0]}><boxGeometry args={[.86,.06,.45]}/><meshStandardMaterial color="#b18450" metalness={.68} roughness={.3}/></mesh>
  </group>;
}

function Bulb({on,onActivate}:{on:boolean;onActivate:()=>void}){
  return <group position={[.84,.28,.3]}>
    <mesh position={[0,.17,0]} onClick={event=>{event.stopPropagation();onActivate();}} onPointerOver={event=>{event.stopPropagation();document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}><sphereGeometry args={[.17,24,18]}/><meshPhysicalMaterial color={on?'#fff2c7':'#b99b6d'} emissive={on?'#ffad60':'#5c4930'} emissiveIntensity={on?2.1:.2} roughness={.18} transmission={.15}/></mesh>
    <mesh position={[0,-.045,0]}><cylinderGeometry args={[.075,.11,.16,20]}/><meshStandardMaterial color="#8d7957" metalness={.56} roughness={.3}/></mesh>
    {on&&<pointLight position={[0,.2,.12]} color="#ffb45f" intensity={2.4} distance={2.8}/>}
  </group>;
}

function Laptop({typing,onActivate}:{typing:boolean;onActivate:()=>void}){
  return <group position={[-.25,.25,.23]}>
    <mesh position={[0,.22,-.12]} rotation={[-.12,0,0]} onClick={event=>{event.stopPropagation();onActivate();}} onPointerOver={event=>{event.stopPropagation();document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}><boxGeometry args={[.9,.62,.07]}/><meshStandardMaterial color="#242a2a" metalness={.75} roughness={.24}/></mesh>
    <mesh position={[0,.22,-.075]} rotation={[-.12,0,0]}><planeGeometry args={[.8,.5]}/><meshBasicMaterial color="#081719"/></mesh>
    {[0,1,2,3].map(row=><mesh key={row} position={[-.23+row*.15,.28,-.065]}><boxGeometry args={[.055,.014,.008]}/><meshBasicMaterial color={row%2?'#76d9e8':'#d5a66a'}/></mesh>)}
    <mesh position={[0,-.095,.08]} rotation={[-.1,0,0]}><boxGeometry args={[1.06,.09,.62]}/><meshStandardMaterial color="#5e635e" metalness={.72} roughness={.3}/></mesh>
    {typing&&<mesh position={[.32,.31,-.058]}><boxGeometry args={[.14,.016,.012]}/><meshBasicMaterial color="#f4b667"/></mesh>}
  </group>;
}

function TechnicalBooks({onActivate}:{onActivate:()=>void}){
  return <group position={[-.95,.15,.12]}>
    <mesh position={[0,0,0]} rotation={[0,0,.06]} onClick={event=>{event.stopPropagation();onActivate();}} onPointerOver={event=>{event.stopPropagation();document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}><boxGeometry args={[.62,.14,.42]}/><meshStandardMaterial color="#36423e" metalness={.2} roughness={.68}/></mesh>
    <mesh position={[.03,.13,.015]} rotation={[0,0,-.04]}><boxGeometry args={[.57,.12,.4]}/><meshStandardMaterial color="#76523a" metalness={.12} roughness={.74}/></mesh>
    <mesh position={[.02,.19,.22]}><boxGeometry args={[.38,.018,.015]}/><meshStandardMaterial color={bronze} metalness={.6} roughness={.3}/></mesh>
  </group>;
}

function HoloCube({active,reducedMotion,onActivate}:{active:boolean;reducedMotion:boolean;onActivate:()=>void}){
  const ref=useRef<THREE.Group>(null);
  useFrame(({clock},delta)=>{if(ref.current&&!reducedMotion)ref.current.rotation.y+=delta*(active?.55:.18)+Math.sin(clock.elapsedTime*.4)*.0005;});
  return <group ref={ref} position={[.93,.64,.32]} onClick={event=>{event.stopPropagation();onActivate();}} onPointerOver={event=>{event.stopPropagation();document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}>
    <mesh><boxGeometry args={[.52,.52,.52]}/><meshPhysicalMaterial color="#76d9e8" emissive="#267e89" emissiveIntensity={active?1.4:.55} transparent opacity={.22} metalness={.15} roughness={.12} transmission={.48} thickness={.32} clearcoat={1}/></mesh>
    <lineSegments><edgesGeometry args={[new THREE.BoxGeometry(.56,.56,.56)]}/><lineBasicMaterial color="#8de9ed" transparent opacity={active?.95:.7}/></lineSegments>
    <mesh><octahedronGeometry args={[.15,0]}/><meshBasicMaterial color="#d7ffff" wireframe/></mesh>
    {[-1,1].map((side)=><mesh key={side} position={[side*.28,0,0]}><sphereGeometry args={[.035,12,8]}/><meshBasicMaterial color="#b5f7f1"/></mesh>)}
  </group>;
}

function VerifiedCube({active,reducedMotion,onActivate}:{active:boolean;reducedMotion:boolean;onActivate:()=>void}){
  const ref=useRef<THREE.Group>(null);
  useFrame((_,delta)=>{if(ref.current&&!reducedMotion)ref.current.rotation.y+=delta*.16;});
  const check=useMemo(()=>new THREE.CatmullRomCurve3([new THREE.Vector3(-.18,.02,.32),new THREE.Vector3(-.04,-.13,.32),new THREE.Vector3(.2,.15,.32)]),[]);
  const checkGeo=useMemo(()=>new THREE.TubeGeometry(check,24,.025,8,false),[check]);
  useEffect(()=>()=>checkGeo.dispose(),[checkGeo]);
  return <group ref={ref} position={[0,.56,.3]} onClick={event=>{event.stopPropagation();onActivate();}} onPointerOver={event=>{event.stopPropagation();document.body.style.cursor='pointer';}} onPointerOut={()=>{document.body.style.cursor='';}}>
    <mesh><boxGeometry args={[.82,.82,.82]}/><meshPhysicalMaterial color="#76d9e8" emissive="#268b95" emissiveIntensity={active?1.3:.42} transparent opacity={.13} metalness={.2} roughness={.1} transmission={.64} thickness={.4} clearcoat={1}/></mesh>
    <lineSegments><edgesGeometry args={[new THREE.BoxGeometry(.86,.86,.86)]}/><lineBasicMaterial color="#78dce6" transparent opacity={.82}/></lineSegments>
    <mesh geometry={checkGeo}><meshBasicMaterial color="#d7ffff"/></mesh>
  </group>;
}

function DeskArtifact({reducedMotion}:{reducedMotion:boolean}){
  const armillary=useRef<THREE.Group>(null);
  const ring=useMemo(()=>new THREE.TorusGeometry(.48,.018,8,48),[]);
  useFrame(({clock},delta)=>{if(armillary.current&&!reducedMotion)armillary.current.rotation.y+=delta*.12+Math.sin(clock.elapsedTime*.3)*.0004;});
  return <group position={[4.2,-2.25,-1.15]} rotation={[0,-.12,0]}>
    <mesh position={[0,-.12,0]}><boxGeometry args={[3.6,.24,1.5]}/><meshStandardMaterial color="#493529" metalness={.2} roughness={.64}/></mesh>
    <mesh position={[-.72,.04,.12]}><boxGeometry args={[1.05,.2,.72]}/><meshStandardMaterial color="#262c2b" metalness={.3} roughness={.6}/></mesh>
    <mesh position={[-.69,.17,.15]}><boxGeometry args={[.98,.055,.68]}/><meshStandardMaterial color="#a88963" metalness={.25} roughness={.6}/></mesh>
    {[0,1,2].map(i=><mesh key={i} position={[-.82+i*.08,.22+i*.045,.16]} rotation={[0,0,.02]}><boxGeometry args={[.84,.035,.58]}/><meshStandardMaterial color={i===1?'#3b4541':'#5b4231'} roughness={.7}/></mesh>)}
    <group ref={armillary} position={[.6,.38,.16]}>{[0,.45,-.45].map((rotation,i)=><mesh key={i} rotation={[.2,rotation,.12]}><primitive object={ring} attach="geometry"/><meshStandardMaterial color={bronze} metalness={.86} roughness={.2}/></mesh>)}<mesh><sphereGeometry args={[.08,16,12]}/><meshStandardMaterial color="#d4b579" metalness={.75} roughness={.2}/></mesh></group>
    <mesh position={[1.15,.26,.1]}><cylinderGeometry args={[.22,.22,.52,32]}/><meshStandardMaterial color="#3b3730" metalness={.74} roughness={.24}/></mesh>
    <mesh position={[1.15,.29,.1]}><cylinderGeometry args={[.16,.16,.35,32]}/><meshStandardMaterial color="#ffb45e" emissive="#ff9c45" emissiveIntensity={1.55} roughness={.3}/></mesh>
    <pointLight position={[1.15,.48,.2]} color="#ffad60" intensity={2.3} distance={4}/>
  </group>;
}

export function TemporalJourneyWorld({visible,mobile,reducedMotion,progress,focus,action}:TemporalJourneyWorldProps){
  const root=useRef<THREE.Group>(null);
  const pointer=useRef(new THREE.Vector2());
  const {camera}=useThree();
  const points=useMemo<V3[]>(()=>mobile?[[0,-1.8,0],[0,.25,-1.8],[0,2.3,-3.6]]:[[-4.45,-1.35,0],[0,-.05,-1.35],[4.25,1.35,-2.7]], [mobile]);
  const route=useMemo(()=>new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),[points]);
  const road=useMemo(()=>createWalkway(route,120,.78,.26),[route]);
  const edgeCurves=useMemo(()=>[-1,1].map(side=>{
    const samples=route.getPoints(80).map((point,index)=>{
      const tangent=route.getTangent(index/80);const normal=new THREE.Vector3(-tangent.y,tangent.x,0).normalize();
      return point.addScaledVector(normal,side*.39).add(new THREE.Vector3(0,0,.19));
    });return new THREE.CatmullRomCurve3(samples);
  }),[route]);
  const edges=useMemo(()=>edgeCurves.map(curve=>new THREE.TubeGeometry(curve,120,.025,8,false)),[edgeCurves]);
  useEffect(()=>()=>{road.dispose();edges.forEach(geo=>geo.dispose());},[road,edges]);
  useEffect(()=>{
    if(!visible||mobile||reducedMotion)return;
    const move=(event:PointerEvent)=>pointer.current.set((event.clientX/window.innerWidth)*2-1,1-(event.clientY/window.innerHeight)*2);
    window.addEventListener('pointermove',move,{passive:true});
    return()=>window.removeEventListener('pointermove',move);
  },[mobile,reducedMotion,visible]);
  const pulse=useRef<THREE.Mesh>(null);
  useFrame((state,delta)=>{
    if(!visible||!root.current)return;
    const selected=points[Math.min(2,Math.max(0,focus))];
    const cameraPos=mobile?new THREE.Vector3(focus<0?0:selected[0],focus<0?.3:selected[1]+.25,focus<0?6.1:selected[2]+6.1):focus<0?new THREE.Vector3(pointer.current.x*.12,2.35+pointer.current.y*.08,8.35):new THREE.Vector3(selected[0]*.32+pointer.current.x*.08,selected[1]+1.45+pointer.current.y*.08,7.8+selected[2]);
    const target=mobile?new THREE.Vector3(0,focus<0?.2:selected[1],focus<0?-1.7:selected[2]):focus<0?new THREE.Vector3(0,.15,-1.05):new THREE.Vector3(selected[0]*.38,selected[1]+.25,selected[2]-.45);
    if(reducedMotion)camera.position.copy(cameraPos);else camera.position.lerp(cameraPos,Math.min(1,delta*2.8));
    camera.lookAt(target);
    if(pulse.current){const point=route.getPoint(THREE.MathUtils.clamp(progress,0,1));pulse.current.position.set(point.x,point.y,point.z+.22);}
    root.current.visible=true;
    if(!reducedMotion&&!mobile)root.current.rotation.y=Math.sin(state.clock.elapsedTime*.14)*.008;
  });
  const activate=(stage:number,action:string)=>window.dispatchEvent(new CustomEvent('portfolio:journey-control',{detail:{stage,action}}));
  const activeAction=action==='bulb-on'||action==='field'||action==='cube'||action.startsWith('workflow-');
  return <group ref={root} visible={visible}>
    <ambientLight color="#b7c8bc" intensity={1.2}/>
    <hemisphereLight args={['#9dc6c5','#191b19',1.1]}/>
    <directionalLight position={[-5,8,7]} color="#ffe0b2" intensity={2.4}/>
    <pointLight position={[-5,3,3]} color="#ffad60" intensity={2.2} distance={13}/>
    <pointLight position={[5,5,-4]} color="#76d9e8" intensity={1.5} distance={14}/>
    <mesh position={[0,0,-9]}><planeGeometry args={[56,32]}/><meshStandardMaterial color={teal} roughness={.94}/></mesh>
    <ArchiveWindow/>
    <mesh geometry={road}><meshStandardMaterial color="#292b28" metalness={.56} roughness={.34}/></mesh>
    {edges.map((geometry,index)=><mesh key={index} geometry={geometry}><meshStandardMaterial color={bronze} emissive={amber} emissiveIntensity={1.35} metalness={.7} roughness={.25}/></mesh>)}
    {Array.from({length:11},(_,i)=>{const t=(i+1)/12;const p=route.getPoint(t);const tangent=route.getTangent(t);return <group key={i} position={[p.x,p.y,p.z+.17]} rotation={[0,0,Math.atan2(tangent.y,tangent.x)-Math.PI/2]}><mesh><coneGeometry args={[.12,.24,3]}/><meshBasicMaterial color="#e9b97c" transparent opacity={progress>t?.92:.3}/></mesh></group>;})}
    <mesh ref={pulse}><sphereGeometry args={[.12,18,12]}/><meshStandardMaterial color="#fff0c7" emissive={amber} emissiveIntensity={2.7} toneMapped={false}/></mesh>
    {points.map((position,index)=><JourneyPlatform key={index} position={position} index={index} action={action}/>) }
    <group position={points[0]} scale={1.18}><Meter onActivate={()=>activate(0,'meter-v')}/><Transformer onActivate={()=>activate(0,'field')}/><Bulb on={action==='bulb-on'} onActivate={()=>activate(0,action==='bulb-on'?'bulb-off':'bulb-on')}/>
      <mesh position={[0,.12,.7]} rotation={[0,0,-.08]}><boxGeometry args={[.78,.06,.44]}/><meshStandardMaterial color="#27323a" metalness={.28} roughness={.62}/></mesh>
      {action==='field'&&<mesh position={[.05,.45,.31]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.65,.014,8,48]}/><meshBasicMaterial color="#76d9e8" transparent opacity={.82}/></mesh>}
    </group>
    <group position={points[1]} scale={1.18}><Laptop typing={action==='typing'} onActivate={()=>activate(1,'typing')}/><TechnicalBooks onActivate={()=>activate(1,'books')}/><HoloCube active={action==='cube'} reducedMotion={reducedMotion} onActivate={()=>activate(1,'cube')}/></group>
    <group position={points[2]} scale={1.16}><VerifiedCube active={activeAction} reducedMotion={reducedMotion} onActivate={()=>activate(2,'workflow-0')}/>
      {[-1,1].map(side=><group key={side} position={[side*.82,.55,.1]}><mesh><boxGeometry args={[.48,.33,.035]}/><meshStandardMaterial color="#142526" emissive="#12515b" emissiveIntensity={.42} metalness={.42} roughness={.28}/></mesh><mesh position={[0,.08,.025]}><boxGeometry args={[.32,.018,.01]}/><meshBasicMaterial color="#76d9e8"/></mesh>{[0,1].map(i=><mesh key={i} position={[-.1+i*.12,0,.03]}><boxGeometry args={[.06,.012,.01]}/><meshBasicMaterial color={i?'#e9a85e':'#8bdbe1'}/></mesh>)}</group>)}
      {action.startsWith('workflow-')&&Array.from({length:6},(_,i)=>{const step=Number(action.slice('workflow-'.length));const lit=Number.isFinite(step)&&step>=i;return <mesh key={i} position={[-1.12+i*.44,-.36,.22]}><sphereGeometry args={[.055,12,8]}/><meshStandardMaterial color={lit?'#ffad60':'#4b7777'} emissive={lit?'#ffad60':'#143535'} emissiveIntensity={1}/></mesh>;})}
    </group>
    {!mobile&&<group scale={.86}><DeskArtifact reducedMotion={reducedMotion}/></group>}
    {!reducedMotion&&Array.from({length:16},(_,i)=><mesh key={`dust-${i}`} position={[Math.sin(i*17)*7,Math.cos(i*9)*3.8,-1-(i%6)*.8]}><sphereGeometry args={[.018+(i%3)*.006,8,6]}/><meshBasicMaterial color="#f4dcaf" transparent opacity={.38}/></mesh>)}
  </group>;
}
