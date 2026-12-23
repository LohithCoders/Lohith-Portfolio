'use client';

import {useFrame,useThree} from '@react-three/fiber';
import {useEffect,useMemo,useRef} from 'react';
import * as THREE from 'three';

type JourneyWorldProps={progress:number;mobile:boolean;reducedMotion:boolean};

const gates=[
  {position:[0,0,-2.8] as const,color:'#75aeb3',scale:.72},
  {position:[-.55,.28,-6.2] as const,color:'#c98570',scale:.63},
  {position:[.58,-.24,-9.7] as const,color:'#9a88ad',scale:.55},
  {position:[-.25,.22,-13.1] as const,color:'#c8ad7f',scale:.48},
];

const spires=[
  {x:-3.7,z:-1.5,height:3.2,color:'#6e9ca1'},{x:3.65,z:-2.6,height:4.1,color:'#b47c6b'},
  {x:-4.1,z:-5.1,height:4.5,color:'#8d7e9c'},{x:4.05,z:-6.4,height:3.3,color:'#6e9ca1'},
  {x:-3.8,z:-9.1,height:3.6,color:'#b47c6b'},{x:3.8,z:-10.2,height:4.6,color:'#8d7e9c'},
  {x:-4,z:-13.2,height:4.2,color:'#6e9ca1'},{x:4.1,z:-14.3,height:3.4,color:'#b47c6b'},
];

function CitySpire({x,z,height,color}:{x:number;z:number;height:number;color:string}){
  const geometry=useMemo(()=>new THREE.CylinderGeometry(.34,.72,height,6,1,false),[height]);
  const edges=useMemo(()=>new THREE.EdgesGeometry(geometry),[geometry]);
  useEffect(()=>()=>{geometry.dispose();edges.dispose();},[edges,geometry]);
  return <group position={[x,-.35,z]}>
    <mesh geometry={geometry}>
      <meshPhysicalMaterial color="#26383a" emissive={color} emissiveIntensity={.28} transparent opacity={.56} metalness={.36} roughness={.3} clearcoat={.72} clearcoatRoughness={.2} depthWrite={false}/>
    </mesh>
    <lineSegments geometry={edges}>
      <lineBasicMaterial color={color} transparent opacity={.86}/>
    </lineSegments>
    <mesh position={[0,height*.12,.51]}><boxGeometry args={[.12,.62,.028]}/><meshBasicMaterial color={color} transparent opacity={.94}/></mesh>
    <mesh position={[.2,-height*.2,.42]}><boxGeometry args={[.1,.38,.025]}/><meshBasicMaterial color="#e2d2b1" transparent opacity={.74}/></mesh>
    <mesh position={[0,height*.5,0]}><octahedronGeometry args={[.11,0]}/><meshBasicMaterial color={color}/></mesh>
  </group>;
}

function PassageGate({position,color,scale,reducedMotion}:{position:readonly[number,number,number];color:string;scale:number;reducedMotion:boolean}){
  const group=useRef<THREE.Group>(null);
  useFrame(({clock})=>{
    if(!group.current||reducedMotion)return;
    group.current.rotation.z=Math.sin(clock.elapsedTime*.18+position[2])*.035;
  });
  return <group ref={group} position={position} scale={scale}>
    <mesh rotation={[0,0,.18]} scale={[1.12,.84,1]}>
      <torusGeometry args={[1.52,.052,12,112]}/>
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={.88} metalness={.42} roughness={.24} transparent opacity={.94}/>
    </mesh>
    <mesh rotation={[0,0,-.18]} scale={[1.12,.84,1]}>
      <torusGeometry args={[1.34,.018,8,112]}/>
      <meshBasicMaterial color="#fff6e8" transparent opacity={.92}/>
    </mesh>
    <mesh rotation={[0,0,.48]} scale={[1.12,.84,1]}>
      <torusGeometry args={[1.66,.014,8,112,Math.PI*1.28]}/>
      <meshBasicMaterial color="#f0c8ad" transparent opacity={.86}/>
    </mesh>
    <mesh position={[0,0,.035]}>
      <sphereGeometry args={[.09,16,12]}/>
      <meshStandardMaterial color="#fff5dc" emissive={color} emissiveIntensity={1.2} roughness={.2}/>
    </mesh>
    <pointLight color={color} intensity={.95} distance={6}/>
  </group>;
}

function WorldParticles({mobile}:{mobile:boolean}){
  const geometry=useMemo(()=>{
    const count=mobile?20:36;
    const positions=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      const angle=i*2.399963;
      const depth=-((i*1.73)%15)-1;
      const radius=1.9+(i%5)*.42;
      positions[i*3]=Math.cos(angle)*radius;
      positions[i*3+1]=Math.sin(angle)*radius*.68;
      positions[i*3+2]=depth;
    }
    const result=new THREE.BufferGeometry();
    result.setAttribute('position',new THREE.BufferAttribute(positions,3));
    return result;
  },[mobile]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <points geometry={geometry}>
    <pointsMaterial color="#d7e9df" size={mobile?.025:.032} transparent opacity={.58} sizeAttenuation depthWrite={false}/>
  </points>;
}

export function JourneyWorld({progress,mobile,reducedMotion}:JourneyWorldProps){
  const world=useRef<THREE.Group>(null);
  const {camera}=useThree();
  const eased=useRef(0);
  const curve=useMemo(()=>new THREE.CatmullRomCurve3([
    new THREE.Vector3(0,0,1),new THREE.Vector3(-.42,.12,-2),new THREE.Vector3(.48,-.1,-5),new THREE.Vector3(-.35,.18,-9),new THREE.Vector3(.1,0,-15),
  ]),[]);
  const pathGeometry=useMemo(()=>new THREE.TubeGeometry(curve,100,.012,7,false),[curve]);
  useEffect(()=>()=>pathGeometry.dispose(),[pathGeometry]);

  useFrame(({clock},delta)=>{
    const target=THREE.MathUtils.smoothstep(progress,.015,.55);
    eased.current=reducedMotion?target:THREE.MathUtils.damp(eased.current,target,3.6,delta);
    const journey=eased.current;
    const z=10.6-journey*14.2;
    const x=reducedMotion?0:Math.sin(journey*Math.PI*2)*.62;
    const journeyCenter=mobile?3.1*(1-journey):0;
    const y=journeyCenter+(reducedMotion?0:Math.sin(journey*Math.PI)*.28);
    camera.position.set(x,y,z);
    camera.lookAt(x*.18,journeyCenter+Math.sin(journey*Math.PI)*.16,z-7.8);
    if(world.current){
      world.current.visible=journey>.015;
      world.current.scale.setScalar(THREE.MathUtils.smoothstep(journey,.02,.18));
      if(!reducedMotion)world.current.rotation.z=Math.sin(clock.elapsedTime*.08)*.012;
    }
  });

  return <group ref={world}>
    <mesh geometry={pathGeometry} position={[0,0,0]}>
      <meshBasicMaterial color="#b9d9cf" transparent opacity={.42} depthWrite={false}/>
    </mesh>
    {gates.slice(0,mobile?3:4).map(gate=><PassageGate key={gate.position[2]} {...gate} reducedMotion={reducedMotion}/>) }
    {spires.map(spire=><CitySpire key={`${spire.x}-${spire.z}`} {...spire}/>) }
    <WorldParticles mobile={mobile}/>
  </group>;
}
