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

// Preserve starter framing. The entire mesh must stay in the continuous
// part of the projection even at maximum depth, in both viewing modes.
for(const [i,p] of S.scenes.entries()){
 const s=S.fresh(i);
 if(!s.objects.length)continue;
 const fit=O.depthFit(s);
 assert.equal(fit.span,p.referenceSpan);
 for(const mode of ['cross','parallel']){
  S.setViewing(s,mode);
  assert.deepEqual(O.depthFit(s),fit);
  const {near,far}=S.depthBounds(s.objects,O.camera(s,size).rake);
  let last=-1;
  for(let range=0;range<=O.MAX_DEPTH;range++){
   const c=O.camera({...s,range},size);
   assert(c.limit>=near-1e-6,p.key+' near surface clipped');
   const difference=(c.spacing(near)-c.spacing(far))*(mode==='cross'?1:-1);
   assert(difference>last,p.key+' lost depth at '+range+'% in '+mode);
   last=difference
  }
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
console.log('Automatic depth fitting, edits, imports, slider response and floor contact passed.');
