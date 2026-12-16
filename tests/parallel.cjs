'use strict';
const assert=require('node:assert/strict');
const S=require('../mesh.js'),O=require('../optics.js');
const size={width:1800,height:1100};
const near=(a,b,eps=1e-7)=>assert(Math.abs(a-b)<eps,a+' differs from '+b);

// Check actual mesh points across several repeats, including depth within
// individual solids. A matched vertex must remain on the same scanline.
for(let i=0;i<3;i++){
 const s=S.fresh(i),mesh=S.construct(s.objects),t=mesh.data;
 const frame=[s.pitch,s.base,s.elev];
 S.setViewing(s,'parallel');
 const cam=O.camera(s,size,mesh.bounds);
 assert(cam.spacing(-100)>cam.spacing(100));
 const gaps=s.objects.map(()=>[Infinity,-Infinity]);
 for(let j=0;j<t.length;j+=S.stride){
  const limits=gaps[t[j+20]-1];
  for(let k=j;k<j+18;k+=6){
   const [x,y,z]=t.subarray(k,k+3);
   const p=cam.project(x,y,z,-1),q=cam.project(x,y,z);
   near(p[1],q[1]);near(q[0]-p[0],cam.spacing(p[2]));
   limits[0]=Math.min(limits[0],q[0]-p[0]);limits[1]=Math.max(limits[1],q[0]-p[0])
  }
 }
 for(let j=0;j<s.objects.length;j++){
  if(['eiffel','king','knight','rook','pawn','ball','wing'].includes(s.objects[j].kind)){
   assert(gaps[j][1]-gaps[j][0]>1,s.objects[j].name+' has no internal relief')
  }
 }
 const parallelFrame=[s.pitch+10,s.base-20,s.elev+2];
 [s.pitch,s.base,s.elev]=parallelFrame;
 S.setViewing(s,'cross');assert.deepEqual([s.pitch,s.base,s.elev],frame);
 S.setViewing(s,'parallel');assert.deepEqual([s.pitch,s.base,s.elev],parallelFrame);
 const orb=O.camera(s,{...size,view:'orbit'},mesh.bounds);
 assert.equal(orb.kt,0);assert.equal(orb.rise,0)
}

// Measure the marble and rook on separate raster scanlines, so a board
// using a different projection from the pieces cannot pass a camera-only test.
const s=S.fresh(1,'parallel'),board=s.objects.find(o=>o.kind==='board');
const rook=s.objects.find(o=>o.kind==='rook'),floor=S.construct([board]);
function width(buf,x,inside){
 let lo=Math.floor(x),hi=lo;
 assert(inside(buf.id[lo]),'Missing surface at '+x);
 while(lo>0&&inside(buf.id[lo-1]))lo--;
 while(hi+1<buf.w&&inside(buf.id[hi+1]))hi++;
 return hi-lo+1
}
let placements=0,biggest=0;
for(const range of [0,10,20,34,45]){
 const scene={...s,range,pitch:335};
 const cam=O.camera(scene,size,floor.bounds),B=O.blank(size.width,size.height);
 O.projectMesh(floor,cam,B);
 const row=z=>Math.floor(cam.project(0,0,z)[1]);
 for(let y=row(-249);y<row(249);y++){
  assert(B.id.subarray(y*B.w,(y+1)*B.w).every(p=>p>=0),'Crack at row '+y)
 }
 let lastArea=0,lastWidth=Infinity;
 for(let z=-225;z<=225;z+=50){
  const cy=row(z),tile={id:B.id.subarray(cy*B.w,(cy+1)*B.w),w:B.w};
  const [cx]=cam.project(-25,0,z);
  const readColor=p=>floor.data[p+18];
  const marble=width(tile,cx,p=>p>=0&&readColor(p)===readColor(tile.id[Math.floor(cx)]));
  const full=cam.project(0,0,z)[0]-cam.project(-50,0,z)[0];
  assert(marble>full*.65&&marble<full+2,JSON.stringify({range,z,marble,full}));
  const area=full*(cam.project(0,0,z+25)[1]-cam.project(0,0,z-25)[1]);
  assert(area>=lastArea-1e-6,'Front rows have less visible area');
  if(range&&lastWidth!==Infinity)assert(full>lastWidth);
  lastArea=area;lastWidth=full;
  for(const x of [-25,25]){
   const mesh=S.construct([{...rook,x,z}]);
   const [rx,ry]=cam.project(x,2.5*rook.scale/100,z);
   const line=O.blank(size.width,1);
   O.projectMesh(mesh,cam,line,Math.floor(ry));
   const diameter=mesh.bounds[0].hi[0]-mesh.bounds[0].lo[0];
   const base=width(line,rx,p=>p>=0);
   const unit=(cam.project(1,0,z)[0]-cam.project(0,0,z)[0]);
   const error=Math.abs(base-unit*diameter);
   assert(error<2,JSON.stringify({z,x,range,marble,base,error}));
   biggest=Math.max(biggest,error);placements++;
   for(const n of [-2,0,2])for(const elevation of [0,24]){
    const [u,v]=cam.project(x,elevation,z,n);
    const [X,Z]=cam.ground(u,v,elevation);
    near(X,x+n*100);near(Z,z)
   }
  }
 }
 if(!range)near(cam.spacing(-200),cam.spacing(200));
 else assert(cam.spacing(225)/cam.spacing(-225)>.9,'Strong inverse taper');
}
console.log(placements,'rook placements across all ten ranks. Max footprint error',biggest.toFixed(2),'px.');

// Check the ground under objects midway along a long triangle.
const ground=S.fresh(0,'parallel');
ground.objects=[ground.objects[0]];ground.range=45;
const camera=O.camera(ground,size),B=O.blank(size.width,size.height);
O.projectMesh(S.construct(ground.objects),camera,B);
for(const z of [-225,-140,-50,0,100,200,300]){
 const [u,v]=camera.project(25,0,z);
 near(B.depth[Math.floor(v)*B.w+Math.floor(u)],z,.6)
}
const wall=S.fresh(0,'parallel');wall.objects=[S.part('palace')];
const mask=O.render(wall,{width:900,view:'depth',hit:true});
let joined=0;
for(let y=0;y<mask.h;y++)if(mask.ids.subarray(y*mask.w,(y+1)*mask.w).every(x=>x===1))joined++;
assert(joined>10);
// The disparity gradient and the image perspective have opposite signs.
for(const range of [0,10,20,34,45]){
 const c=O.camera({...s,range},size);
 const widthAt=z=>c.project(20,0,z)[0]-c.project(0,0,z)[0];
 if(range){
  assert(c.spacing(-200)>c.spacing(200),'Far points need wider parallel separation');
  assert(widthAt(200)>widthAt(-200),'Near geometry must project larger');
 }else near(widthAt(200),widthAt(-200));
 for(const z of [-200,0,200])for(const y of [0,25]){
  const p=c.project(12,y,z),q=c.project(12,y,z,1);
  near(q[0]-p[0],c.spacing(p[2]));near(q[1],p[1]);
 }
}
console.log('Parallel checks passed. Continuous arcade scanlines at 900 px:',joined);
