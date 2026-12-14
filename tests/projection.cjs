'use strict';
const assert=require('node:assert/strict'),S=require('../dist/mesh.js'),O=require('../dist/optics.js');
const size={width:1800,height:1100},base=S.fresh(1);
const close=(a,b,label)=>assert(Math.abs(a-b)<1e-7,(label||'')+' '+a+' vs '+b);
for(const range of [0,10,20,34,45]){
 const s={...base,range},mesh=S.construct(s.objects);
 const p=O.camera(s,size,mesh.bounds),c=O.camera({...s,cross:true},size,mesh.bounds);
 // Framing may translate and uniformly zoom. Its aspect ratio and lens
 // must remain the same as the normal Cross-eyed camera.
 close(p.hor/p.scale,c.hor/c.scale,'lens aspect');
 close(p.kt,c.kt,'lens depth');close(p.rake,c.rake,'camera angle');
 const alpha=Math.atan(p.rake);
 let aspect;
 for(let z=-225;z<=225;z+=25){
  const d=1+p.kt*z;
  for(const eye of [-2,-1,0,1,2]){
   // Independent rectified pinhole coordinates with a translated eye.
   const normal=([x,y,z])=>{
    const q=z+p.rake*y,d=Math.max(.5,1+p.kt*q);
    return [p.center+eye*p.origin+p.hor*(x-100*eye)/d,
     p.focusY+p.scale*(z*p.slant-y*p.up)/d]
   };
   for(const point of [[-25,0,z],[25,20,z],[0,80,z]]){
    const actual=p.project(...point,eye),expected=normal(point);
    close(actual[0],expected[0],'normal camera X');
    close(actual[1],expected[1],'normal camera Y');
    const [X,Z]=p.ground(actual[0],actual[1],point[1],eye);
    close(X,point[0],'drag X');close(Z,z,'drag Z')
   }
   // Two perpendicular, equal-length segments at one camera depth.
   // Their projected aspect cannot vary as they move through the scene.
   const a=p.project(0,0,z,eye),b=p.project(1,0,z,eye);
   const u=p.project(0,Math.cos(alpha),z-Math.sin(alpha),eye);
   const ratio=(b[0]-a[0])/(a[1]-u[1]);
   aspect??=ratio;close(ratio,aspect,'local solid proportions');
  }
  if(range&&z<225){
   assert(p.spacing(z)>p.spacing(z+25),'Parallel depth order');
   assert(c.spacing(z)<c.spacing(z+25),'Cross-eyed depth order');
   const a=p.project(0,0,z),b=p.project(50,0,z);
   const A=p.project(0,0,z+25),B=p.project(50,0,z+25);
   assert(B[0]-A[0]>b[0]-a[0],'squares grow toward viewer');
  }
 }
 console.log('Depth',range,'normal lens, solid aspect, stereo order and dragging passed.')
}
// Rasterize each isolated rook in the array and compare its silhouette
// against a single ordinary perspective camera at the matching eye.
// This checks the entire 3D model, including its crown and circular foot.
let masks=0;
for(const z of [-225,25,225])for(const range of [10,45]){
 const rook={...base.objects.find(o=>o.kind==='rook'),x:-25,z};
 const s={...base,objects:[rook],range},mesh=S.construct(s.objects),cam=O.camera(s,size,mesh.bounds);
 const array=O.blank(size.width,size.height);O.projectMesh(mesh,cam,array);
 for(const eye of [-1,0,1]){
  const reference=O.blank(size.width,size.height);
  const pinhole={...cam,parallel:false,orbit:true,solo:true,object:0,
   x0:100*eye,center:cam.center+eye*cam.origin};
  O.projectMesh(mesh,pinhole,reference);
  let changed=0,covered=0;
  for(let k=0;k<reference.id.length;k++){
   const hit=array.id[k]>=0&&Math.floor(array.instance[k]/64)-32===eye;
   const expected=reference.id[k]>=0;
   if(expected)covered++;
   if(hit!==expected)changed++
  }
  assert(covered>1000,'missing reference silhouette');
  assert(changed<3,'array differs from normal camera by '+changed+' silhouette pixels');
  masks++
 }
}
console.log(masks,'complete rook silhouettes agree with ordinary perspective cameras.');
const legacy=O.camera({...base,pair:true,perspective:50},size);
const current=O.camera(base,size);
assert.deepEqual(legacy.project(25,20,75),current.project(25,20,75));
