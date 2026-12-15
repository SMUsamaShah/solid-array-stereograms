'use strict';
// Compare the checkerboard against direct ray-plane intersections.
// This does not infer correctness from the piece size or repeat pitch.
const assert=require('node:assert/strict'),S=require('../dist/mesh.js'),O=require('../dist/optics.js');
const size={width:900,height:550},base=S.fresh(1);
let tested=0;
for(const range of [0,10,34,45]){
 const s={...base,range,objects:[base.objects[0]]},mesh=S.construct(s.objects);
 const cam=O.camera(s,size,mesh.bounds),B=O.blank(size.width,size.height);
 O.projectMesh(mesh,cam,B);
 const counts=new Int32Array(20);
 let inlays=0,wood=0;
 for(let k=0;k<B.id.length;k++){
  const face=B.id[k],actual=face>=0&&!!(mesh.data[face+19]&S.inset);
  if(actual){
   const instance=B.instance[k];
   assert.equal(instance%64-32,0,'inlay taken from an extra patch');
   inlays++
  }else if(face>=0)wood++;
  const x=k%B.w+.5,y=Math.floor(k/B.w)+.5,v=y-cam.focusY;
  const z=v/(cam.scale*cam.slant-v*cam.kt),d=1+cam.kt*z;
  if(z<=-249.5||z>=249.5||d<=.5)continue;
  for(const eye of [-1,0,1]){
   const worldX=(x-cam.center-eye*cam.origin)*d/cam.hor+100*eye;
   const col=Math.floor((worldX+50)/50),row=Math.floor((z+250)/50);
   const dx=(worldX+50)-col*50,dz=(z+250)-row*50;
   if(col<0||col>1||dx<.5||dx>49.5||dz<.5||dz>49.5)continue;
   assert(actual,'missing portion of a complete square');
   assert.equal(Math.floor(B.instance[k]/64)-32,eye,'wrong view over a square');
   const expected=(col+row)%2?parseInt(s.objects[0].color.slice(1),16):0xecdbbd;
   assert.equal(mesh.data[face+18],expected,'checkerboard colour discontinuity');
   if(!eye)counts[row*2+col]++;
   tested++
  }
 }
 assert(counts.every(n=>n>50),'one of the twenty central squares is missing');
 assert(inlays>10000&&wood>10000);
 for(const z of [-225,-125,25,175,225]){
  const y=Math.floor(cam.project(0,0,z)[1]);
  assert(B.id.subarray(y*B.w,(y+1)*B.w).every(face=>face>=0),'gap in wooden backing')
 }
 console.log('Depth',range,'all twenty squares complete, backing continuous.')
}
// Applying a finish must preserve the geometry role of each surface.
const counts=[];
for(const finish of ['auto','gold','marble','polished']){
 const mesh=S.construct([{...base.objects[0],finish}]);
 let n=0;
 for(let i=19;i<mesh.data.length;i+=S.stride)if(mesh.data[i]&S.inset)n++;
 counts.push(n)
}
assert(counts[0]>0&&counts.every(n=>n===counts[0]));
console.log(tested,'ray-plane samples match intact checkerboard cells.');

