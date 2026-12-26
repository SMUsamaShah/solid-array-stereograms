'use strict';
const assert=require('node:assert/strict');
const S=require('../mesh.js'),O=require('../optics.js'),IO=require('../import.js');
const size={width:900,height:550};
const scene=key=>S.fresh(S.scenes.findIndex(p=>p.key===key));
const span=s=>O.camera(s,size).span;

// The fit is derived from current geometry. A saved manual value can't
// override it, and undoing a change restores exactly the old camera.
{
 const s=scene('empty'),blank=span(s);
 assert(!Object.hasOwn(s,'span'));
 assert(Number.isFinite(blank)&&blank>0);
 const a=S.part('cube'),b=S.part('rook',4,-180);
 s.objects.push(a);
 const one=span(s);
 assert(one>blank);
 assert.equal(span({...s,span:1200}),one);
 s.objects.push(b);
 const both=span(s);
 assert(both>one);
 b.hidden=true;assert.equal(span(s),one);
 b.hidden=false;b.z=-310;assert(span(s)>both);
 b.z=-180;b.sz=250;assert(span(s)>both);
 b.sz=100;b.x=28;b.color='#123456';assert.equal(span(s),both);
 s.objects.reverse();assert.equal(span(s),both);
 s.objects.shift();assert.equal(span(s),one);
 a.hidden=true;assert.equal(span(s),blank)
}

// Check the fitted box against actual transformed imported vertices.
{
 const geometry=IO.obj('v -1 0 -1\nv 1 0 -1\nv 1 2 1\nv -1 2 1\nf 1 2 3\nf 1 3 4');
 const o={...S.part('obj',17,0,177,38),...geometry,tilt:-53,roll:32,sx:80,sy:205,sz:178};
 const t=S.construct([o]).data;
 for(const rake of [.115,.29]){
  const {near,far}=S.depthBounds([o],rake);
  for(let i=0;i<t.length;i+=S.stride)for(let j=i;j<i+18;j+=6){
   const q=t[j+2]+rake*t[j+1];
   assert(q>=far-.001&&q<=near+.001)
  }
 }
 const s=scene('empty');s.objects=[o];
 const old=span(s);o.z=330;assert(span(s)>old)
}

// The lens and angle stay fixed. On either side of zero disparity,
// switching methods must reverse the same displacement at every depth.
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' differs from '+b);
for(const [i,p] of S.scenes.entries()){
 const s=S.fresh(i);
 if(!s.objects.length)s.objects.push(S.part('rook',12,80));
 const fit=O.depthFit(s);
 if(p.referenceSpan)assert.equal(fit.span,p.referenceSpan);
 const ref=O.camera(s,size),pitch=s.pitch*size.width/1800;
 const {near,far}=S.depthBounds(s.objects,ref.rake);
 const other=S.fresh(i,'parallel');
 for(const k of ['base','elev','scale','pitch'])assert.equal(other[k],s[k]);
 let last=-1;
 for(let range=0;range<=O.MAX_DEPTH;range++){
  const [cross,parallel]=['cross','parallel'].map(viewing=>{
   S.setViewing(s,viewing);
   const c=O.camera({...s,range},size);
   assert(c.limit>=near-1e-6,p.key+' near surface clipped');
   for(const k of ['hor','scale','focusY','slant','projectionKt'])close(c[k],ref[k]);
   close(c.spacing(0),pitch);
   return c
  });
  for(const z of [near,near*.5,far*.5,far]){
   const a=cross.spacing(z),b=parallel.spacing(z);
   close(a+b,2*pitch);
   if(!range)close(a,b);
   assert(a>0&&b>0);
   for(const c of [cross,parallel]){
    // The central solid has a fixed projection. A continuous surface
    // instead joins exactly at the boundary of two adjacent repeats.
    const pt=c.project(17,0,z,0,0,1),base=ref.project(17,0,z,0,0,1);
    close(pt[0],base[0]);close(pt[1],base[1]);
    close(c.project(50,0,z,0,0,0)[0],c.project(-50,0,z,1,0,0)[0])
   }
  }
  const delta=cross.spacing(near)-cross.spacing(far);
  assert(delta>last,p.key+' lost depth at '+range+'%');
  close(delta,parallel.spacing(far)-parallel.spacing(near));
  if(range>1)close(delta/range,last/(range-1));
  last=delta
 }
}

// Compare the actual centre portal, rails and distant opening, excluding
// neighbouring copies. A lens change moves this crop even with a fixed base.
{
 const s=scene('bridge'),mesh=S.construct(s.objects);
 const opts={width:720,height:440,mesh,hit:true,view:'depth',
             crop:{left:308,top:165,width:104,height:275}};
 const ref=O.render({...s,range:0},opts);
 assert(ref.ids.filter(id=>s.objects[id-1]?.kind==='bridge').length>15000);
 for(const viewing of ['cross','parallel'])for(const range of [0,45,90]){
  const frame=O.render({...s,viewing,range},opts);
  assert.deepEqual(frame.ids,ref.ids);
  assert.deepEqual(frame.rgba,ref.rgba)
 }
}

// A clamped corner of the tabletop used to hide the pawn base. Check
// the depth written by the actual floor triangles under each piece.
for(const mode of ['cross','parallel']){
 const s=scene('chess');S.setViewing(s,mode);
 const mesh=S.construct([s.objects[0]]),buf=O.blank(size.width,size.height);
 for(const range of [45,57,70,90]){
  const c=O.camera({...s,range},size);
  buf.depth.fill(-1e7);
  O.projectMesh(mesh,c,buf);
  for(const {x,z} of s.objects.slice(1)){
   const [u,v]=c.project(x,0,z);
   assert(v>=0&&v<size.height);
   const ground=buf.depth[Math.floor(v)*buf.w+Math.floor(u)];
   assert(Math.abs(ground-z)<1.6,'Incorrect table depth at '+z+' in '+mode)
  }
  assert(Math.abs(c.spacing(158)-c.spacing(195))>1,'Missing pawn relief')
 }
}
console.log('Depth fitting, edits, imports, mirrored spacing, bridge camera and floor contact passed.');
