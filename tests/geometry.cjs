'use strict';
const assert=require('node:assert/strict'),S=require('../dist/mesh.js'),O=require('../dist/optics.js'),IO=require('../dist/import.js');
const size={width:1800,height:1100};
for(const sceneIndex of [0,1,2]){
 let s=S.fresh(sceneIndex),mesh=S.construct(s.objects);
 assert(mesh.data.every(Number.isFinite));
 for(let cross of [false,true]){
  s.cross=cross;
  const cam=O.camera(s,size,mesh.bounds);
  let maxY=0,maxX=0;
  for(let i=0;i<mesh.data.length;i+=21)for(let j=i;j<i+18;j+=6){
   let [x,y,z]=mesh.data.subarray(j,j+3);
   let p=cam.project(x,y,z),q=cam.project(x,y,z,1);
   maxY=Math.max(maxY,Math.abs(p[1]-q[1]));
   maxX=Math.max(maxX,Math.abs(q[0]-p[0]-cam.spacing(z+y*cam.rake)))
  }
  assert.equal(maxY,0);assert(maxX<1e-8);
  assert.equal(O.period(s,-100)>O.period(s,100),!cross);
  let B=O.blank(1800,1100);
  O.projectMesh(mesh,cam,B);
  let stats=s.objects.map(o=>({kind:o.kind,name:o.name,count:0,min:1e5,max:-1e5,cover:0,paired:0,inBand:0,faces:new Set()}));
  for(let j=0;j<B.id.length;j++){
   let a=B.id[j];if(a<0)continue;
   let idx=mesh.data[a+20]-1,v=stats[idx],q=B.depth[j],d=cam.spacing(q);
   v.count++;v.min=Math.min(v.min,d);v.max=Math.max(v.max,d);
   let X=j%1800;
   // Reconstruct the surface sample from the triangle, not a flat row.
   // Its nearest neighbouring pixel can match it, or hide it behind something closer.
   if(X+Math.round(d)<1800){
    v.inBand++;
    let n=j+Math.round(d);
    if(B.id[n]!==a&&B.depth[n]-q>4)v.cover++;
    if(B.id[n]===a)v.paired++;
   }
   v.faces.add(a)
  }
  if(!cross)for(let v of stats)assert(v.count>0,'occluded preset object: '+v.name);
  for(let v of stats.filter(v=>['eiffel','rook','knight','king','palace','wing'].includes(v.kind))){
   const {name,count,min,max,paired,cover,faces}=v;
   console.log(name,cross?'cross':'parallel',count,'pixels, gap',min.toFixed(2),max.toFixed(2),'matched',paired,'newly hidden',cover,'visible triangles',faces.size);
   assert(max-min>2.2);assert(faces.size>100);assert(cover>12);assert(paired>300)
  }
 }
}
// Reproduce the 335 px report against the actual rasterised mesh. The
// central pawn must occupy the same fraction of a check at every depth.
{
 const s=S.fresh(1),mesh=S.construct(s.objects),original=mesh.data.slice();
 const index=s.objects.findIndex(o=>o.kind==='pawn'),pawn=s.objects[index];
 const near=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' differs from '+b);
 const pawnDiameter=mesh.bounds[index].hi[0]-mesh.bounds[index].lo[0];
 let lastHeight=0,lastGap=Infinity;
 for(const range of [0,10,20,34,45]){
  const scene={...s,range,pitch:335},cam=O.camera(scene,size,mesh.bounds);
  const B=O.blank(size.width,size.height);
  O.projectMesh(mesh,cam,B);
  const [cx]=cam.project(pawn.x,pawn.y,pawn.z),gap=cam.spacing(pawn.z);
  let l=B.w,r=-1,t=B.h,b=-1;
  for(let k=0;k<B.id.length;k++){
   if(B.id[k]<0||mesh.data[B.id[k]+20]!==index+1)continue;
   const x=k%B.w,y=Math.floor(k/B.w);
   if(Math.abs(x-cx)>.45*gap)continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  const width=r-l+1,height=b-t+1;
  // Include one pixel at each edge for rounding and the sloped rim.
  assert(Math.abs(width-gap*pawnDiameter/100)<2, 'pawn base width '+width+' for repeat '+gap);
  assert(height>=lastHeight&&gap<lastGap);
  console.log('Parallel depth',range,'pawn',width,'x',height,'repeat interval',gap.toFixed(1));
  lastHeight=height;lastGap=gap;
  for(const cross of [false,true]){
   const c=O.camera({...scene,cross},size,mesh.bounds);
   const far=s.span*(cross?.5:-.5);
   near(c.spacing(far),scene.pitch);
   // A parallel baseline of B units acts on the difference between
   // projected near and far scales. Cross retains its original gap formula.
   const reduction=cross?range*.01:(range/100)*(scene.perspective/100);
   near(c.spacing(-far),scene.pitch*(1-reduction));
   for(const y of [0,25])for(const z of [-125,75,175])for(const n of [-2,0,3]){
    const x=pawn.x+100*n,[u,v]=c.project(x,y,z);
    const [X,Z]=c.ground(u,v,y);
    near(X,x);near(Z,z);
    if(cross){
     // Original cross-eyed camera, including magnification and vertical placement.
     const depth=range/(200-range),d=1-2*depth*(z+.29*y)/s.span;
     near(u,900+scene.pitch*(1-depth)*x/(100*d));
     near(v,s.base+s.scale*.01*(z*c.slant-y*c.up)/d)
    }
   }
  }
 }
 assert.deepEqual(mesh.data,original);
 assert(lastHeight>210);
}

const joined=S.fresh(0);joined.objects=[S.part('palace')];
const mask=O.render(joined,{width:1800,view:'depth',hit:true});
let uninterrupted=0;
for(let y=0;y<mask.h;y++){
 if(mask.ids.subarray(y*mask.w,(y+1)*mask.w).every(x=>x===1))uninterrupted++;
}
assert(uninterrupted>12);console.log('Unbroken full-width scanlines through main gallery',uninterrupted);
const cube=IO.obj('v -1 0 -1\nv 1 0 -1\nv 1 2 -1\nv -1 2 -1\nv 0 1 2\nf -5 -4 -3 -2\nf 1 2 5\nf 2 3 5\nf 3 4 5\nf 4 1 5');
assert.equal(cube.vertices.length,54);assert.throws(()=>IO.obj('v 0 0 0\nf 1 1 5'));
const j={asset:{version:'2.0'},scenes:[{nodes:[0]}],nodes:[{mesh:0,scale:[1,2,1]}],meshes:[{primitives:[{attributes:{POSITION:0},indices:1}]}],bufferViews:[{buffer:0,byteOffset:0,byteLength:36},{buffer:0,byteOffset:36,byteLength:6}],accessors:[{type:'VEC3',componentType:5126,bufferView:0,count:3},{type:'SCALAR',componentType:5123,bufferView:1,count:3}]};
let json=JSON.stringify(j);while(json.length%4)json+=' ';
let file=Buffer.alloc(28+json.length+44);file.write('glTF');file.writeUInt32LE(2,4);file.writeUInt32LE(file.length,8);file.writeUInt32LE(json.length,12);file.write('JSON',16);file.write(json,20);
file.writeUInt32LE(44,20+json.length);file.write('BIN',24+json.length);
let at=28+json.length;
[0,0,0,1,0,0,0,1,0].forEach((n,i)=>file.writeFloatLE(n,at+i*4));
[0,1,2].forEach((n,i)=>file.writeUInt16LE(n,at+36+2*i));
let parsed=IO.glb(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength));
assert.equal(parsed.vertices.length,9);assert.equal(parsed.vertices[7],78);assert.equal(parsed.vertices[3]-parsed.vertices[0],39);
let demo=S.fresh(3);demo.objects=[Object.assign(S.part('obj'),cube)];
let test=O.render(demo,{width:720,hit:true});assert(test.ids.some(x=>x===1));
console.log('Geometry, projection, occlusion, OBJ and GLB checks passed.');

