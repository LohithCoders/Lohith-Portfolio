/**
 * generate-glb.mjs
 * Generates an accurate, editable GLB 3D model for the AI Intelligence Core.
 * Synchronized with the balanced 680x680 proportions.
 *
 * Output: public/models/ai-intelligence-core.glb
 */

import {writeFileSync,mkdirSync} from 'fs';
import {resolve,dirname} from 'path';
import {fileURLToPath} from 'url';

const __dirname=dirname(fileURLToPath(import.meta.url));

function buildGLTF(){
  const gltf={
    asset:{version:'2.0',generator:'Antigravity AI Intelligence Core GLB Exporter'},
    scene:0,
    scenes:[{name:'AI_Intelligence_Core',nodes:[0]}],
    nodes:[],
    meshes:[],
    materials:[],
    accessors:[],
    bufferViews:[],
    buffers:[{byteLength:0}],
  };

  const buffers=[];
  let byteOffset=0;

  function pushBuffer(data){
    buffers.push(data);
    const bv={buffer:0,byteOffset,byteLength:data.byteLength};
    gltf.bufferViews.push(bv);
    byteOffset+=data.byteLength;
    const pad=data.byteLength%4;
    if(pad){const p=new Uint8Array(4-pad);buffers.push(p.buffer);byteOffset+=4-pad;}
    return gltf.bufferViews.length-1;
  }

  function addPositionAccessor(positions){
    const bvIdx=pushBuffer(positions.buffer);
    let minX=Infinity,minY=Infinity,minZ=Infinity,maxX=-Infinity,maxY=-Infinity,maxZ=-Infinity;
    for(let i=0;i<positions.length;i+=3){
      minX=Math.min(minX,positions[i]);minY=Math.min(minY,positions[i+1]);minZ=Math.min(minZ,positions[i+2]);
      maxX=Math.max(maxX,positions[i]);maxY=Math.max(maxY,positions[i+1]);maxZ=Math.max(maxZ,positions[i+2]);
    }
    gltf.accessors.push({bufferView:bvIdx,componentType:5126,count:positions.length/3,type:'VEC3',min:[minX,minY,minZ],max:[maxX,maxY,maxZ]});
    return gltf.accessors.length-1;
  }

  function addMaterial(name,color,emissive=[0,0,0],roughness=0.1,metalness=0.3,alpha=1){
    gltf.materials.push({
      name,
      pbrMetallicRoughness:{baseColorFactor:[...color,alpha],metallicFactor:metalness,roughnessFactor:roughness},
      emissiveFactor:emissive,
      alphaMode:alpha<1?'BLEND':'OPAQUE'
    });
    return gltf.materials.length-1;
  }

  function addMesh(name,positions,matIdx){
    const accIdx=addPositionAccessor(new Float32Array(positions));
    gltf.meshes.push({name,primitives:[{attributes:{POSITION:accIdx},material:matIdx,mode:4}]});
    return gltf.meshes.length-1;
  }

  function addNode(name,meshIdx,translation=[0,0,0],children=[]){
    const node={name,translation};
    if(meshIdx!==null)node.mesh=meshIdx;
    if(children.length)node.children=children;
    gltf.nodes.push(node);
    return gltf.nodes.length-1;
  }

  // 1. Central Crystalline Orb
  const phi=(1+Math.sqrt(5))/2;
  const rawVerts=[];
  function addPerms(x,y,z){
    const signs=[-1,1];
    const perms=[[x,y,z],[y,z,x],[z,x,y]];
    for(const [a,b,c] of perms){
      for(const sa of (a===0?[1]:signs)){
        for(const sb of (b===0?[1]:signs)){
          for(const sc of (c===0?[1]:signs)){
            rawVerts.push([sa*a,sb*b,sc*c]);
          }
        }
      }
    }
  }
  addPerms(0,1,3*phi);
  addPerms(1,2+phi,2*phi);
  addPerms(phi,2,2*phi+1);

  const radius=0.88;
  const orbVerts=[];
  for(const v of rawVerts){
    if(!orbVerts.some(u=>Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2])<1e-4)){
      const len=Math.hypot(v[0],v[1],v[2]);
      orbVerts.push([v[0]/len*radius,v[1]/len*radius,v[2]/len*radius]);
    }
  }

  const orbPositions=[];
  for(let i=0;i<orbVerts.length;i++){
    const v1=orbVerts[i];
    const v2=orbVerts[(i+1)%orbVerts.length];
    const v3=orbVerts[(i+2)%orbVerts.length];
    orbPositions.push(0,0,0, v1[0],v1[1],v1[2], v2[0],v2[1],v2[2]);
    orbPositions.push(v1[0],v1[1],v1[2], v2[0],v2[1],v2[2], v3[0],v3[1],v3[2]);
  }

  const childNodes=[];

  const orbMat=addMaterial('CrystallineOrb_Mat',[0.08,0.1,0.22],[0.15,0.1,0.35],0.05,0.2,0.9);
  const orbMesh=addMesh('CrystallineOrb',orbPositions,orbMat);
  childNodes.push(addNode('CrystallineOrb',orbMesh,[0,0,0]));

  // 2. Orbital Rings
  function torusPositions(r,tube,tubeSeg=8,radSeg=24){
    const pos=[];
    for(let j=0;j<radSeg;j++){for(let i=0;i<tubeSeg;i++){
      const u1=i/tubeSeg*Math.PI*2,u2=(i+1)/tubeSeg*Math.PI*2;
      const v1=j/radSeg*Math.PI*2,v2=(j+1)/radSeg*Math.PI*2;
      const p1=[(r+tube*Math.cos(v1))*Math.cos(u1),tube*Math.sin(v1),(r+tube*Math.cos(v1))*Math.sin(u1)];
      const p2=[(r+tube*Math.cos(v2))*Math.cos(u1),tube*Math.sin(v2),(r+tube*Math.cos(v2))*Math.sin(u1)];
      const p3=[(r+tube*Math.cos(v1))*Math.cos(u2),tube*Math.sin(v1),(r+tube*Math.cos(v1))*Math.sin(u2)];
      const p4=[(r+tube*Math.cos(v2))*Math.cos(u2),tube*Math.sin(v2),(r+tube*Math.cos(v2))*Math.sin(u2)];
      pos.push(...p1,...p2,...p3, ...p2,...p4,...p3);
    }}
    return pos;
  }

  const ringDefs=[
    {name:'Ring_Equatorial_Violet',r:1.34,tube:0.028,color:[0.75,0.52,1],em:[0.65,0.35,1],roughness:0.1,metalness:0.4},
    {name:'Ring_Chrome_Vertical',r:1.28,tube:0.034,color:[1,1,1],em:[0.58,0.64,0.72],roughness:0.06,metalness:0.88},
  ];
  ringDefs.forEach(({name,r,tube,color,em,roughness,metalness})=>{
    const mat=addMaterial(name+'_Mat',color,em,roughness,metalness);
    const mesh=addMesh(name,torusPositions(r,tube),mat);
    childNodes.push(addNode(name,mesh,[0,0,0]));
  });

  // 3. Hexagonal Glass Panels (8)
  function hexPrismPositions(r=0.38,depth=0.085){
    const pos=[];
    for(let i=0;i<6;i++){
      const a1=(i*60+90)*Math.PI/180,a2=((i+1)*60+90)*Math.PI/180;
      const x1=Math.cos(a1)*r,y1=Math.sin(a1)*r,x2=Math.cos(a2)*r,y2=Math.sin(a2)*r;
      pos.push(0,0,depth/2, x1,y1,depth/2, x2,y2,depth/2);
      pos.push(0,0,-depth/2, x2,y2,-depth/2, x1,y1,-depth/2);
      pos.push(x1,y1,-depth/2, x1,y1,depth/2, x2,y2,-depth/2);
      pos.push(x2,y2,-depth/2, x1,y1,depth/2, x2,y2,depth/2);
    }
    return pos;
  }

  const panels=[
    {id:'skills',name:'Brain_Panel',color:[0.75,0.52,1],em:[0.75,0.52,1],pos:[-1.25,2.05,0.08]},
    {id:'projects',name:'Gear_Panel',color:[0.98,0.45,0.08],em:[0.98,0.45,0.08],pos:[1.25,2.05,0.08]},
    {id:'about',name:'Microchip_Panel',color:[0.06,0.72,0.5],em:[0.06,0.72,0.5],pos:[-2.55,0.85,0.05]},
    {id:'experience',name:'Layers_Panel',color:[0.02,0.71,0.83],em:[0.02,0.71,0.83],pos:[2.55,0.85,0.05]},
    {id:'contact',name:'Lightning_Panel',color:[0.22,0.74,0.97],em:[0.22,0.74,0.97],pos:[-2.55,-0.65,0.05]},
    {id:'achievements',name:'Infinity_Panel',color:[0.96,0.62,0.04],em:[0.96,0.62,0.04],pos:[2.55,-0.65,0.05]},
    {id:'research',name:'Code_Panel',color:[0.54,0.36,0.96],em:[0.54,0.36,0.96],pos:[-1.05,-1.85,0.1]},
    {id:'leadership',name:'Growth_Panel',color:[0.92,0.28,0.6],em:[0.92,0.28,0.6],pos:[1.05,-1.85,0.1]},
  ];

  panels.forEach(({name,color,em,pos})=>{
    const mat=addMaterial(name+'_Mat',color,em,0.08,0.2,0.65);
    const mesh=addMesh(name,hexPrismPositions(),mat);
    childNodes.push(addNode(name,mesh,pos));
  });

  // 4. Holographic Platform Rings
  const platformChildren=[];
  [0.85,1.12,1.42,1.72,2.02,2.32].forEach((r,i)=>{
    const col=i%2===0?[0.22,0.74,0.97]:[0.65,0.33,0.96];
    const mat=addMaterial(`Platform_Ring_${i}_Mat`,col,col,0.2,0.5,0.5);
    const mesh=addMesh(`Platform_Ring_${i}`,torusPositions(r,0.009),mat);
    platformChildren.push(addNode(`Platform_Ring_${i}`,mesh,[0,0,0]));
  });
  childNodes.push(addNode('HolographicPlatform',null,[0,-1.95,-0.4],platformChildren));

  // Root Node
  gltf.nodes.push({name:'AI_Intelligence_Core',children:childNodes});
  gltf.scenes[0].nodes=[gltf.nodes.length-1];

  const combined=Buffer.concat(buffers.map(b=>Buffer.from(b)));
  gltf.buffers[0].byteLength=combined.byteLength;

  return {gltf,binaryBuffer:combined};
}

function encodeGLB(gltf,binaryBuffer){
  const jsonStr=JSON.stringify(gltf);
  const jsonPadded=jsonStr.padEnd(Math.ceil(jsonStr.length/4)*4,' ');
  const jsonBuf=Buffer.from(jsonPadded,'utf8');
  const binPad=binaryBuffer.length%4?binaryBuffer.length+(4-binaryBuffer.length%4):binaryBuffer.length;
  const binBuf=Buffer.alloc(binPad,0);
  binaryBuffer.copy(binBuf);

  const totalLength=12+8+jsonBuf.length+8+binBuf.length;
  const glb=Buffer.alloc(totalLength);
  let off=0;
  glb.writeUInt32LE(0x46546C67,off);off+=4;
  glb.writeUInt32LE(2,off);off+=4;
  glb.writeUInt32LE(totalLength,off);off+=4;
  glb.writeUInt32LE(jsonBuf.length,off);off+=4;
  glb.writeUInt32LE(0x4E4F534A,off);off+=4;
  jsonBuf.copy(glb,off);off+=jsonBuf.length;
  glb.writeUInt32LE(binBuf.length,off);off+=4;
  glb.writeUInt32LE(0x004E4942,off);off+=4;
  binBuf.copy(glb,off);
  return glb;
}

const {gltf,binaryBuffer}=buildGLTF();
const glb=encodeGLB(gltf,binaryBuffer);

const outDir=resolve(__dirname,'../public/models');
mkdirSync(outDir,{recursive:true});
const outPath=resolve(outDir,'ai-intelligence-core.glb');
writeFileSync(outPath,glb);
console.log(`✓ GLB written → ${outPath} (${(glb.byteLength/1024).toFixed(1)} KB)`);
