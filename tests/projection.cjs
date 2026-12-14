'use strict';
const assert=require('node:assert/strict'),S=require('../dist/mesh.js'),O=require('../dist/optics.js');
const size={width:1800,height:1100},chess=S.fresh(1),mesh=S.construct(chess.objects);
function close(a,b){assert(Math.abs(a-b)<1e-7,a+' vs '+b)}
function checks(cam){
 const rows=[];
 for(let z=-250;z<250;z+=50){
  const [u0,v0]=cam.project(0,0,z),[u1,v1]=cam.project(0,0,z+50);
  const w0=cam.project(50,0,z)[0]-u0,w1=cam.project(50,0,z+50)[0]-u1;
  const w=(w0+w1)/2,h=v1-v0;
  rows.push({w,h,area:w*h});
 }
 return rows
}
for(const perspective of [10,25,40,50])for(const range of [0,10,34,45]){
 const s={...chess,perspective,range};
 const array=O.camera(s,size,mesh.bounds);
 const pair=O.camera({...s,pair:true},size,mesh.bounds);
 const [left,right]=pair.eyes;
 const base=O.camera({...s,range:0},size,mesh.bounds);
 const ar=checks(array),lr=checks(left),rr=checks(right);
 for(let i=0;i<10;i++){
  if(i){
   assert(ar[i].area>ar[i-1].area&&ar[i].h>ar[i-1].h,'inverted panel in array');
   assert(lr[i].w>lr[i-1].w&&lr[i].h>lr[i-1].h,'inverted panel in pair')
  }
  close(lr[i].w,rr[i].w);close(lr[i].h,rr[i].h);
  close(ar[i].h,lr[i].h)
 }
 if(perspective===40&&range===45){
  assert(ar[9].area>2*ar[0].area);
  for(const [name,rows] of [['Array',ar],['Pair',lr]])console.log(name,'back to front',rows.map(row=>Math.round(row.area)).join(' '))
 }
 // A change in stereo baseline changes the array pitch. A model and
 // its support must occupy the same fraction of that pitch. Each eye
 // in the separate pair keeps the absolute pinhole magnification.
 const zeroPair=O.camera({...s,pair:true,range:0},size,mesh.bounds);
 for(let z=-200;z<=200;z+=25){
  const a=array.project(25,0,z),f=base.project(25,0,z);
  const width=c=>c.project(35,0,z)[0]-c.project(25,0,z)[0];
  close(width(array)/array.spacing(z),width(base)/base.spacing(z));
  close(width(left),width(zeroPair.eyes[0]));
  close(width(right),width(zeroPair.eyes[1]));
  close(a[1],f[1]);
  const l=left.project(25,0,z),r=right.project(25,0,z);
  close(l[1],r[1]);close(l[1],a[1]);
  close((l[0]+r[0])/2,pair.project(25,0,z)[0]);
  close(r[0]-l[0],pair.eyeGap(z));
  close(pair.eyeGap(z)-900,array.eyeGap(z)-array.eyeGap(0));
  if(z&&range){
   assert((r[0]-l[0]-900)*z<0);
   assert((array.spacing(z)-array.spacing(0))*z<0)
  }
 }
 for(const cam of [left,right])for(const o of chess.objects)for(const n of [-1,0,1]){
  const x=o.x+100*n,[u,v]=cam.project(x,12,o.z);
  const [X,Z]=cam.ground(u,v,12);
  close(X,x);close(Z,o.z)
 }
}
// Check the rasterized views too. Resolve actual left-eye surface samples
// to the nearest matching pixel on the right. Some become newly occluded.
for(const i of [0,1,2]){
 const scene={...S.fresh(i),pair:true,range:45},m=S.construct(scene.objects);
 const camera=O.camera(scene,size,m.bounds),B=O.blank(1800,1100);
 O.projectMesh(m,camera,B);
 let count=0,covered=0,matched=0,near=0,far=0;
 for(let y=0;y<B.h;y++)for(let x=0;x<900;x++){
  const k=y*B.w+x;
  if(B.id[k]<0)continue;
  const d=Math.round(camera.eyeGap(B.depth[k]));
  if(x+d<900||x+d>=B.w)continue;
  count++;
  if(B.id[k]===B.id[k+d]){
   matched++;
   if(d<899)near++;
   if(d>901)far++;
  }else if(B.depth[k+d]-B.depth[k]>5)covered++
 }
 console.log(scene.key,'matching triangles',matched,'of',count,'new occlusions',covered);
 assert(matched>count*.45&&near>1000&&far>1000&&covered>100);
}
console.log('Parallel perspective, eye order, vertical alignment, selection and occlusion passed.')
