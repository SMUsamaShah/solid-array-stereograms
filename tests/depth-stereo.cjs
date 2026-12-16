'use strict';
const assert=require('node:assert/strict');
const S=require('../mesh.js'),O=require('../optics.js');

// A constant-depth surface must produce exactly the requested stereo gap.
for(const z of [-200,0,200]){
 const w=900,depth=new Float32Array(w).fill(z),out=new Uint32Array(w);
 const gap=q=>200/(1+.00025*q);
 O.encodeDepthRow(depth,0,w,gap,500,30,1,out,0,O.depthWork(w));
 const d=Math.round(gap(z));let matches=0;
 for(let x=d;x<w-d;x++)if(out[x]===out[x+d])matches++;
 assert.equal(matches,w-2*d);
}
// Colouring must preserve every accepted stereo correspondence.
{
 const w=900,d=new Float32Array(w).fill(30),out=new Uint32Array(w),work=O.depthWork(w);
 O.encodeDepthRow(d,0,w,()=>180,500,20,2,out,0,work,x=>(x*7231)&0xffffff);
 for(let x=90;x<w-90;x++)assert.equal(out[work.left[x]],out[work.right[x]]);
}
// A nearer surface wins when screen endpoints compete at a depth edge.
{
 const w=900,d=new Float32Array(w).fill(-150),out=new Uint32Array(w);
 d.fill(150,350,550);
 const gap=q=>180/(1+.0005*q),work=O.depthWork(w);
 O.encodeDepthRow(d,0,w,gap,500,0,1,out,0,work);
 let linked=0;
 for(let x=350;x<550;x++){
  const l=work.left[x],r=work.right[x];
  if(work.ownerL[l]===x&&work.ownerR[r]===x){assert.equal(out[l],out[r]);linked++}
 }
 assert(linked>100);
}
// Natural projection keeps the board continuous, while stereo gaps reverse.
{
 const s=S.fresh(1,'parallel');s.range=45;
 const cam=O.camera(s,{width:900,height:550,natural:true});
 const a=cam.project(0,0,-200),b=cam.project(100,0,-200);
 const c=cam.project(0,0,200),d=cam.project(100,0,200);
 assert(d[0]-c[0]>b[0]-a[0]);
 assert(cam.stereoGap(a[2])>cam.stereoGap(c[2]));
 assert(Math.abs(b[0]-a[0]-cam.spacing(a[2]))<1e-7);
 const board=S.construct([s.objects[0]]),buf=O.blank(900,550);
 O.projectMesh(board,cam,buf);
 for(let z=-220;z<=220;z+=20){
  const y=Math.floor(cam.project(0,0,z)[1]);
  assert(buf.id.subarray(y*900,(y+1)*900).every(v=>v>=0),'Board gap at '+z)
 }
}
// Full-frame and cropped renders must agree, including the dot pattern.
{
 const s=S.fresh(1,'parallel');s.range=45;
 const full=O.render(s,{width:720,encoding:'depth',hit:true});
 const crop={left:113,top:167,width:301,height:183};
 const part=O.render(s,{width:720,encoding:'depth',hit:true,crop});
 for(let y=0;y<crop.height;y++){
  const start=(y+crop.top)*full.w+crop.left;
  assert.deepEqual(part.rgba.subarray(y*crop.width*4,(y+1)*crop.width*4),full.rgba.subarray(start*4,(start+crop.width)*4));
  assert.deepEqual(part.ids.subarray(y*crop.width,(y+1)*crop.width),full.ids.subarray(start,start+crop.width))
 }
 assert(full.ids.some(x=>x>0));
}
console.log('Depth stereo constraints, occlusion, perspective, and crop checks passed.');
