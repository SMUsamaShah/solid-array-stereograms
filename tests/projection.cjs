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
 const base=O.camera({...s,range:0},size,mesh.bounds);
 const ar=checks(array);
 for(let i=0;i<10;i++){
  if(i){
   assert(ar[i].area>ar[i-1].area&&ar[i].h>ar[i-1].h,'inverted panel in array');
  }
 }
 if(perspective===40&&range===45){
  assert(ar[9].area>2*ar[0].area);
  for(const [name,rows] of [['Array',ar]])console.log(name,'back to front',rows.map(row=>Math.round(row.area)).join(' '))
 }
 // Check array spacing and vertical framing. These checks do not
 // establish that projected solids have natural proportions.
 for(let z=-200;z<=200;z+=25){
  const a=array.project(25,0,z),f=base.project(25,0,z);
  const width=c=>c.project(35,0,z)[0]-c.project(25,0,z)[0];
  close(width(array)/array.spacing(z),width(base)/base.spacing(z));
  close(a[1],f[1]);
  if(z&&range){
   assert((array.spacing(z)-array.spacing(0))*z<0)
  }
 }
 for(const o of chess.objects)for(const n of [-1,0,1]){
  const x=o.x+100*n,[u,v]=array.project(x,12,o.z);
  const [X,Z]=array.ground(u,v,12);
  close(X,x);close(Z,o.z)
 }
}
// Removed pair settings in older saved files must not revive that view.
const old=O.camera({...chess,pair:true},size,mesh.bounds);
const current=O.camera(chess,size,mesh.bounds);
for(const x of [-50,0,50])for(const z of [-225,0,225]){
 assert.deepEqual(old.project(x,12,z),current.project(x,12,z))
}
console.log('Array spacing, vertical framing, selection and legacy settings passed.')
