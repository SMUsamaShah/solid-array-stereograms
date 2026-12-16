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
 const parallelFrame=[s.pitch+10,s.base-20,s.elev+2];
 [s.pitch,s.base,s.elev]=parallelFrame;
 S.setViewing(s,'cross');assert.deepEqual([s.pitch,s.base,s.elev],frame);
 S.setViewing(s,'parallel');assert.deepEqual([s.pitch,s.base,s.elev],parallelFrame);
 const orb=O.camera(s,{...size,view:'orbit'},mesh.bounds);
 assert.equal(orb.kt,0);assert.equal(orb.rise,0)
}

// Measure both a full-width mesh and an isolated one in the raster. Two
// tiles must fill a repeat, while a free rook grows with the local lens.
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
 let lastArea=0,lastUnit=0;
 for(let z=-225;z<=225;z+=50){
  const cy=row(z),tile={id:B.id.subarray(cy*B.w,(cy+1)*B.w),w:B.w};
  const [cx]=cam.project(-25,0,z);
  const readColor=p=>floor.data[p+18];
  const marble=width(tile,cx,p=>p>=0&&readColor(p)===readColor(tile.id[Math.floor(cx)]));
  near(marble,cam.spacing(z)/2,1.6);
  const area=cam.spacing(z)/2*(cam.project(0,0,z+25)[1]-cam.project(0,0,z-25)[1]);
  assert(area>=lastArea-1e-6,'Front rows have less visible area');
  const unit=cam.project(1,0,z,0,0)[0]-cam.project(0,0,z)[0];
  if(range)assert(unit>lastUnit);
  lastArea=area;lastUnit=unit;
  for(const x of [-25,25]){
   const mesh=S.construct([{...rook,x,z}]);
   const [rx,ry]=cam.project(x,2.5*rook.scale/100,z);
   const line=O.blank(size.width,1);
   O.projectMesh(mesh,cam,line,Math.floor(ry));
   const diameter=mesh.bounds[0].hi[0]-mesh.bounds[0].lo[0];
   const base=width(line,rx,p=>p>=0);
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

// A 71% board at X=-35 straddles the old fixed clipping boundary. Check
// every visible copy, including partial copies at the edge of the image.
// A taller film includes the near edge even when it falls below the editor.
const film={width:1200,height:900};
const vertices=[];
for(let i=0;i<floor.data.length;i+=S.stride){
 for(let k=i;k<i+18;k+=6)vertices.push(...floor.data.subarray(k,k+3))
}
for(const encoding of ['solid','depth']){
 const scene={...s,encoding,range:45,pitch:335};
 const c=O.camera(scene,film);
 for(const x of [-49,-35,0,49]){
  const obj={...board,x,z:79,scale:71},mesh=S.construct([obj]);
  const [p]=c.placements(mesh);
  const line=O.blank(film.width,1);
  let previous=0;
  for(let rank=0;rank<10;rank++){
   const z=obj.z+.71*(rank*50-225);
   const [mid,y]=c.project(x,0,z);
   const radius=c.project(x+35.5,0,z,0,p.anchor,p.weight)[0]-mid;
   assert(radius>previous&&radius<c.spacing(z)/2);
   previous=radius;
   line.id.fill(-1);line.depth.fill(-1e7);
   O.projectMesh(mesh,c,line,Math.floor(y));
   for(let u=0;u<line.w;u++){
    const gap=c.spacing(z),dx=u+.5-mid-Math.round((u+.5-mid)/gap)*gap;
    const face=line.id[u];
    if(Math.abs(dx)>radius+1.5&&face>=0){
     // The vertical wooden side can extend beyond the top silhouette.
     near(Math.abs(mesh.data[face+3]),1);
     near(Math.abs(mesh.data[face]-x),35.5,.1);
    }else if(Math.abs(dx)<radius-1.5){
     assert(face>=0,'Hole in a scaled board');
     if(Math.abs(dx)<1.5)continue; // grout
     const dark=(rank+(dx>0?1:0))&1;
     assert.equal(mesh.data[face+18],dark?0x194c49:0xecdbbd,'Cut or duplicated square')
    }
   }
  }
 }
 // Rebuild the same vertices as a generic imported object. Rotation
 // and translation must produce identical depth and coverage masks.
 for(const yaw of [0,5,30]){
  const obj={...board,x:-35,z:79,scale:71,yaw};
  const raster=part=>{
   const buf=O.blank(520,390);
   O.projectMesh(S.construct([part]),O.camera(scene,{width:520,height:390}),buf);
   return buf
  };
  const a=raster(obj),b=raster({...obj,kind:'obj',vertices});
  assert(a.id.some(face=>face>=0));
  assert(a.id.every((face,i)=>face===b.id[i]));
  assert(a.depth.every((z,i)=>z===b.depth[i]))
 }
 for(const z of [-420,-225,0,225,420]){
  let lastWidth=0;
  for(let width=1;width<=100;width++){
   const [p]=c.placements({bounds:[{lo:[0],hi:[width],anchorX:0}]});
   const projected=c.project(width,0,z,0,p.anchor,p.weight)[0]-c.center;
   assert(projected>=lastWidth-1e-7&&projected<=c.spacing(z)+1e-7);
   lastWidth=projected
  }
  near(lastWidth,c.spacing(z));
  const [u,v]=c.project(-35,0,z,2);
  const [x,d]=c.ground(u,v,0);
  near(x,165);near(d,z)
 }
}
console.log('Scaled, moved, rotated and imported meshes passed in both parallel views.');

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
