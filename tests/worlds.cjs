'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../mesh.js'),O=require('../optics.js');
const root=path.resolve(__dirname,'..');
const scene=(key,mode='cross')=>S.fresh(S.scenes.findIndex(o=>o.key===key),mode);
const preview=(key)=>fs.readFileSync(path.join(root,'previews',key+'.webp'));
const size={width:720,height:440};
const byKind=(key,kind)=>scene(key).objects.find(o=>o.kind===kind);
assert(byKind('chess','table')&&!byKind('chess','board'));
const bridge=S.construct([byKind('bridge','bridge')]).bounds[0];
const ratio=bridge.hi[1]/(bridge.hi[0]-bridge.lo[0]);
assert(ratio>1.4&&ratio<1.8,'Check portal proportions');
assert(preview('bridge').length>preview('rail-bridge').length*7,'Check the two bridge previews');
assert.equal(new Set(S.scenes.map(o=>o.key)).size,S.scenes.length);
for(const key in S.catalog){
 const m=S.construct([S.part(key)]);
 assert(m.data.length&&m.data.every(Number.isFinite),key);
 assert(preview(key==='bridge'?'rail-bridge':key).length>40,key)
}
function glassCount(mesh){
 let n=0;for(let i=19;i<mesh.data.length;i+=S.stride)if(mesh.data[i]===S.CRYSTAL)n++;
 return n
}
for(const kind of ['palace','pavilion','wing','jelly','sub'])assert(glassCount(S.construct([S.part(kind)]))>0,kind);
for(const key of ['paris','glass','bridge','tide','abyss','aurora']){
 const s=scene(key);
 const mesh=S.construct(s.objects);
 assert(s.objects.every(o=>S.catalog[o.kind]));
 assert(mesh.data.every(Number.isFinite),key);
 for(const mode of ['cross','parallel']){
  S.setViewing(s,mode);
  const prefix=key+(mode==='parallel'?'-parallel':'');
  assert(preview(prefix).length>preview(prefix+'-sm').length);
  const cam=O.camera({...s,range:45},size,mesh.bounds),positions=cam.placements(mesh);
  const t=mesh.data;
  for(let i=0;i<t.length;i+=S.stride*13){
   const place=positions[t[i+20]-1],x=t[i],y=t[i+1],z=t[i+2];
   const proj=n=>cam.project(x,y,z,n,place?.anchor,place?.weight);
   const a=proj(0),b=proj(1);
   assert(a.every(Number.isFinite)&&b.every(Number.isFinite));
   assert.equal(a[1],b[1]);
   assert(Math.abs(b[0]-a[0]-cam.spacing(a[2]))<1e-7)
  }
  const image=O.render({...s,range:45},{width:468,hit:true,view:'depth',mesh});
  const focus=s.objects.findIndex(o=>o.kind===S.scenes.find(p=>p.key===key).focus);
  assert(image.ids.includes(focus+1),key+' focus is hidden');
  assert(image.ids.every(id=>id<=s.objects.length));
 }
 console.log(key,mesh.data.length/S.stride,'triangles',glassCount(mesh),'glass faces')
}
// Two intersecting translucent solids must be shaded in depth order,
// independent of their position in the object list. Pick the nearer one.
const a={...S.part('cube',0,0,83,12,'#b7f6ff'),finish:'glass'};
const b={...S.part('ball',0,32,75,0,'#ff7050'),finish:'glass'};
const bare=S.part('table'),base=scene('glass');
const draw=(objects,opts)=>O.render({...base,objects},{width:432,hit:true,...opts});
const im=draw([bare,a,b]),swap=draw([bare,b,a]);
const centre=im.ids.findIndex((id,i)=>id===3&&swap.ids[i]===2);
assert(centre>=0);
assert.deepEqual(im.rgba,swap.rgba);
const flip=draw([bare,a,b],{samples:8,view:'orbit',azimuth:36});
assert(flip.ids.includes(3));
const padded=draw([bare,a,b],{samples:8});
const crop={left:112,top:110,width:213,height:91};
const tile=draw([bare,a,b],{samples:8,crop});
for(let y=0;y<crop.height;y++){
 const start=((crop.top+y)*padded.w+crop.left)*4;
 assert.deepEqual(tile.rgba.subarray(y*tile.w*4,(y+1)*tile.w*4),padded.rgba.subarray(start,start+tile.w*4))
}
console.log('Preview, stereo, glass ordering, orbit, selection and zoom checks passed.');
