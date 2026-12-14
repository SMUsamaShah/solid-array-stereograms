'use strict';
// This checks relative placement, not preservation of model proportions.
// See PROJECTION.md for the unresolved distortion in Parallel.
// Drag the same rook from the back row to the front. Measure independent
// scanlines of the actual board and piece so this fails if the rasterizer
// applies a different transform to either one, even if camera.project is OK.
const assert=require('node:assert/strict');
const S=require('../dist/mesh.js'), O=require('../dist/optics.js');
const size={width:1800,height:1100};
const s=S.fresh(1),board=s.objects.find(o=>o.kind==='board');
const rook=s.objects.find(o=>o.kind==='rook');
const floor=S.construct([board]);
function runWidth(buf,x,belongs){
 let left=Math.floor(x),right=left;
 assert(belongs(buf.id[left]),'Missing surface at '+x);
 while(left>0&&belongs(buf.id[left-1]))left--;
 while(right+1<buf.w&&belongs(buf.id[right+1]))right++;
 return right-left+1
}
let total=0;
for(const x of [-25,25])for(let z=-225;z<=225;z+=50){
 const objects=[board,{...rook,x,z}],mesh=S.construct(objects);
 const {lo,hi}=mesh.bounds[1],diameter=hi[0]-lo[0];
 // A turned 48-unit base at 97% with a small tessellation tolerance.
 assert(Math.abs(diameter-48*.97)<.01);
 for(const perspective of [10,25,40,50])for(const range of [0,10,20,34,45]){
  const scene={...s,objects,perspective,range,pitch:335};
  const cam=O.camera(scene,size,mesh.bounds);
  const [cx,cy]=cam.project(x,0,z);
  const [rx,ry]=cam.project(x,2.5*rook.scale/100,z);
  // Read the marble boundaries under the centre, without the rook.
  const tile=O.blank(size.width,1),foot=O.blank(size.width,1);
  O.projectMesh(floor,cam,tile,Math.floor(cy));
  const color=floor.data[tile.id[Math.floor(cx)]+18];
  const check=runWidth(tile,cx,i=>i>=0&&floor.data[i+18]===color);
  // Now read the widest ring in the assembled scene. This is where
  // a separate piece projection used to give 56% and 111% at the ends.
  O.projectMesh(mesh,cam,foot,Math.floor(ry));
  const width=runWidth(foot,rx,i=>i>=0&&mesh.data[i+20]===2);
  const label=JSON.stringify({x,z,perspective,range,width,check});
  assert(Math.abs(check-cam.spacing(z)*.5)<1.6,label);
  assert(Math.abs(width-check*diameter/50)<2,label);
  const [X,Z]=cam.ground(cx,cy,0);
  assert(Math.abs(X-x)<1e-7&&Z===z,label);
  if(x===-25&&perspective===40&&range===45)console.log('Z',z,'rook',width,'marble',check);
  total++
 }
}
console.log(total,'rendered rook placements fit the same proportion of their square.');
