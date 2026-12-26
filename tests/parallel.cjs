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
 assert.deepEqual([s.pitch,s.base,s.elev],frame);
 const cam=O.camera(s,size,mesh.bounds);
 const positions=cam.placements(mesh);
 assert(cam.spacing(-100)>cam.spacing(100));
 const gaps=s.objects.map(()=>[Infinity,-Infinity]);
 for(let j=0;j<t.length;j+=S.stride){
  const limits=gaps[t[j+20]-1];
  for(let k=j;k<j+18;k+=6){
   const [x,y,z]=t.subarray(k,k+3);
   const {anchor,weight}=positions[t[j+20]-1];
   const p=cam.project(x,y,z,-1,anchor,weight),q=cam.project(x,y,z,0,anchor,weight);
   near(p[1],q[1]);near(q[0]-p[0],cam.spacing(p[2]));
   limits[0]=Math.min(limits[0],q[0]-p[0]);limits[1]=Math.max(limits[1],q[0]-p[0])
  }
 }
 for(let j=0;j<s.objects.length;j++){
  if(['eiffel','king','knight','rook','pawn','ball','wing'].includes(s.objects[j].kind)){
   assert(gaps[j][1]-gaps[j][0]>1,s.objects[j].name+' has no internal relief')
  }
 }
 const edited=[s.pitch+10,s.base-20,s.elev+2];
 [s.pitch,s.base,s.elev]=edited;
 S.setViewing(s,'cross');assert.deepEqual([s.pitch,s.base,s.elev],edited);
 S.setViewing(s,'parallel');assert.deepEqual([s.pitch,s.base,s.elev],edited);
 const orb=O.camera(s,{...size,view:'orbit'},mesh.bounds);
 assert.equal(orb.kt,0);assert.equal(orb.rise,0)
}

// A narrow strip keeps ordinary perspective; a full-width one fills a repeat.
const s=S.fresh(1,'parallel');
for(const range of [0,34,45]){
 const c=O.camera({...s,range},size);
 const half=(width,z)=>{
  const [p]=c.placements({bounds:[{lo:[0],hi:[width],anchorX:0}]});
  return c.project(width/2,0,z,0,p.anchor,p.weight)[0]-c.project(0,0,z)[0]
 };
 for(const z of [-200,0,200]){near(half(100,z),c.spacing(z)/2);assert(half(60,z)<c.spacing(z)/2,'Narrow copies overlap')}
 assert(half(60,200)>half(60,-200),'Near must be wider than far');
}
// Glass changes the pixels behind it and can still be picked.
const room=S.fresh(1,'parallel'),ball=S.part('ball');
room.objects=[S.part('table'),{...ball,finish:'glass'}];
const clear=O.render(room,{width:450,hit:true}),bare=O.render({...room,objects:[room.objects[0]]},{width:450});
const hit=clear.ids.indexOf(2);
assert(hit>=0&&clear.rgba[hit*4+1]!==bare.rgba[hit*4+1],'Glass is invisible');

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
 const widthAt=z=>c.project(20,0,z,0,0)[0]-c.project(0,0,z)[0];
 if(range)assert(c.spacing(-200)>c.spacing(200),'Far points need wider parallel separation');
 else near(c.spacing(-200),c.spacing(200));
 assert(widthAt(200)>widthAt(-200),'Near geometry must project larger even at zero stereo depth');
 for(const z of [-200,0,200])for(const y of [0,25]){
  const p=c.project(12,y,z),q=c.project(12,y,z,1);
  near(q[0]-p[0],c.spacing(p[2]));near(q[1],p[1]);
 }
}
console.log('Parallel checks passed. Joined arcade scanlines at 900 px:',joined);
