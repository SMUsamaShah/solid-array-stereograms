'use strict';
// Local, geometry-only importer. It never resolves URLs, materials or external files.
const GeometryIO=(()=>{
 const bad=t=>{throw new Error(t||'The model contains invalid geometry.')};
 const check=n=>{if(!Number.isFinite(n))bad();return n};
 const bounded=v=>{if(v.length>900000)bad('Use a mesh with at most 100,000 triangles per model for this renderer.')};
 function fit(vertices,normals){
  bounded(vertices);
  if(!vertices.length)bad('The file contains no triangle surfaces.');
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<vertices.length;i++){
   let j=i%3,p=check(vertices[i]);lo[j]=Math.min(lo[j],p);hi[j]=Math.max(hi[j],p)
  }
  let ext=hi.map((v,j)=>v-lo[j]),center=hi.map((v,j)=>j===1?lo[j]:v/2+lo[j]/2);
  const scale=78/Math.max(...ext);
  if(!Number.isFinite(scale)||scale===0)bad();
  for(let i=0;i<vertices.length;i++)vertices[i]=Math.round((vertices[i]-center[i%3])*scale*1e4)/1e4;
  if(normals.length===vertices.length){
   for(let i=0;i<normals.length;i+=3){
    let h=Math.hypot(normals[i],normals[i+1],normals[i+2]);
    if(!h||!Number.isFinite(h))return {vertices};
    for(let j=i;j<i+3;j++)normals[j]=Math.round(normals[j]/h*1e4)/1e4
   }
   return {vertices,normals}
  }
  return {vertices}
 }
 function obj(text){
  let pts=[],ns=[],v=[],n=[];
  const get=(arr,k)=>arr[k<0?arr.length+k:k-1]||bad();
  for(let s of text.split(/\r?\n/)){
   let [cmd,...args]=s.split('#')[0].trim().split(/\s+/);
   if(cmd==='v'||cmd==='vn'){
    if(args.length<3)bad();
    (cmd==='v'?pts:ns).push(args.slice(0,3).map(k=>check(Number(k))))
   }else if(cmd==='f'){
    let face=args.map(x=>x.split('/'));
    for(let i=1;i<face.length-1;i++){
     for(let p of [face[0],face[i],face[i+1]]){
      v.push(...get(pts,+p[0]));if(p[2])n.push(...get(ns,+p[2]))
     }
     bounded(v)
    }
   }
  }
  return fit(v,n)
 }
 const eye=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
 function mat(node){
  if(node.matrix)return node.matrix;
  let [x,y,z,w]=node.rotation||[0,0,0,1],[sx,sy,sz]=node.scale||[1,1,1],[dx,dy,dz]=node.translation||[0,0,0];
  return [(1-2*y*y-2*z*z)*sx,2*(x*y+z*w)*sx,2*(x*z-y*w)*sx,0,2*(x*y-z*w)*sy,(1-2*x*x-2*z*z)*sy,2*(y*z+x*w)*sy,0,2*(x*z+y*w)*sz,2*(y*z-x*w)*sz,(1-2*x*x-2*y*y)*sz,0,dx,dy,dz,1]
 }
 const mult=(a,b)=>eye.map((_,i)=>{let x=i%4,y=i-x;return a[x]*b[y]+a[x+4]*b[y+1]+a[x+8]*b[y+2]+a[x+12]*b[y+3]});
 function glb(buffer){
  const d=new DataView(buffer),u=i=>d.getUint32(i,true);
  if(u(0)!==0x46546c67||u(4)!==2||u(16)!==0x4e4f534a)bad('Choose a binary glTF 2.0 file.');
  let a=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,u(12)))),start=28+u(12);
  let v=[],n=[],visited=new Set();
  if(u(start-4)!==0x004e4942)bad('This file needs an embedded geometry buffer.');
  function accessor(i,dimension){
   let x=a.accessors[i],b=a.bufferViews[x.bufferView];
   if(!b||x.sparse||b.buffer!==0||b.extensions?.EXT_meshopt_compression||x.type!==(dimension===1?'SCALAR':'VEC3'))bad('Export an uncompressed GLB with embedded meshes.');
   let cfg=({5126:['getFloat32',4,1],5125:['getUint32',4,1],5123:['getUint16',2,65535],5121:['getUint8',1,255],5122:['getInt16',2,32767],5120:['getInt8',1,127]})[x.componentType];
   if(!cfg)bad();
   let [method,size,f]=cfg,offset=start+(x.byteOffset||0)+(b.byteOffset||0),step=b.byteStride||size*dimension;
   return {count:x.count,read:(idx,j=0)=>{if(idx>=x.count||idx<0)bad();return d[method](offset+step*idx+j*size,true)/(x.normalized?f:1)}}
  }
  function walk(i,parent){
   if(visited.has(i))return;visited.add(i);
   let node=a.nodes[i],m=mult(parent,mat(node));
   if(node.mesh!==undefined)for(let prim of a.meshes[node.mesh].primitives){
    if(prim.extensions?.KHR_draco_mesh_compression)bad('Export the GLB without Draco compression.');
    if((prim.mode??4)!==4)continue;
    let P=accessor(prim.attributes.POSITION,3),N=prim.attributes.NORMAL!==undefined?accessor(prim.attributes.NORMAL,3):null;
    let I=prim.indices!==undefined?accessor(prim.indices,1):null;
    let count=I?I.count:P.count;
    if(!Number.isInteger(count)||count%3||count<0)bad();
    for(let j=0;j<count;j++){
     let k=I?I.read(j):j,X=P.read(k),Y=P.read(k,1),Z=P.read(k,2);
     for(let q=0;q<3;q++)v.push(m[q]*X+m[q+4]*Y+m[q+8]*Z+m[q+12]);
     if(N){
      let x=N.read(k),y=N.read(k,1),z=N.read(k,2);
      for(let q=0;q<3;q++){
       let b=(q+1)%3,c=(q+2)%3;
       n.push(x*(m[b+4]*m[c+8]-m[b+8]*m[c+4])+y*(m[b+8]*m[c]-m[b]*m[c+8])+z*(m[b]*m[c+4]-m[b+4]*m[c]))
      }
     }
     bounded(v)
    }
   }
   for(let j of node.children||[])walk(j,m)
  }
  let roots=a.scenes?.[a.scene||0]?.nodes||a.nodes.map((_,i)=>i);
  for(let i of roots)walk(i,eye);
  return fit(v,n)
 }
 return {obj,glb}
})();
if(typeof module!=='undefined')module.exports=GeometryIO;

