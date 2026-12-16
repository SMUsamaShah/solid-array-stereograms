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
 O.encodeDepthRow(d,0,w,()=>180,500,20,2,out,0,work,()=>0x456789);
 assert(out.every(c=>c===0xff896745),'Added grain to a flat colour');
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
// Full-frame and cropped renders must agree, including antialiasing.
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
 assert(full.ids.some(x=>x>0));assert.equal(full.samples,4);
 // New and restored projects must give the same image. A plain sky scanline
 // is constant. Scan the visible pixels, independently of the hit buffer.
 const scene={...s,encoding:'depth'};
 const cam=O.camera(scene,{width:full.w,height:full.h});
 assert.equal(O.render(scene,{width:720,samples:8,crop}).samples,8);
 const pixels=new Uint32Array(full.rgba.buffer);
 assert(pixels.subarray(0,full.w).every(c=>c===pixels[0]),'Noise across the sky');
 // The stem of every king is opaque. The old depth-row copying tore
 // background-coloured gaps down the two outer copies at maximum depth.
 const king=s.objects.find(o=>o.kind==='king');
 for(let n=-2;n<=2;n++)for(let h=46;h<=112;h++){
  const [x,y]=cam.project(king.x,h,king.z,n);
  for(let dx=-4;dx<=4;dx++){
   const i=Math.floor(y)*full.w+Math.floor(x)+dx;
   assert.equal(full.ids[i],2,'Missing king surface');
   assert(full.rgba[i*4]>60,'Hole in king '+n+' at height '+h)
  }
 }
}

// Exercise the actual continuous projection across the slider. Check
// the whole width of each rank, including the joins between repeats.
{
 const scene=S.fresh(1,'parallel');scene.encoding='depth';
 const board=S.construct([scene.objects[0]]),size={width:1200,height:733};
 const rook=scene.objects.find(o=>o.kind==='rook');
 const twins=S.construct([-225,225].map(z=>({...rook,x:-25,z})));
 const near=(a,b,err=1e-7)=>assert(Math.abs(a-b)<err,a+' differs from '+b);
 for(const range of [0,10,34,45]){
  scene.range=range;
  const c=O.camera(scene,size),buf=O.blank(size.width,size.height);
  O.projectMesh(board,c,buf);
  const row=z=>c.project(0,0,z)[1];
  const gapRatio=c.spacing(scene.span/2)/c.spacing(-scene.span/2);
  const t=2-range/100;near(gapRatio,(t/(1+t))/(2/3));
  near(c.spacing(0),scene.pitch*size.width/1800);
  let area=0;
  for(let y=Math.ceil(row(-249));y<Math.floor(row(249));y++){
   const start=y*buf.w;
   assert(buf.id.subarray(start,start+buf.w).every(f=>f>=0),'Board crack at row '+y)
  }
  for(let rank=0;rank<10;rank++){
   const z=rank*50-225,y=Math.floor(row(z)),tileWidth=c.spacing(z)/2;
   const tileArea=tileWidth*(row(z+25)-row(z-25));
   assert(tileArea>=area-1e-6);area=tileArea;
   const yDepth=buf.depth[y*buf.w+Math.floor(c.center+tileWidth/2)];
   const half=c.spacing(yDepth)/2;
   for(let x=0;x<buf.w;x++){
    const col=(x+.5-c.center)/half;
    if(Math.abs(col-Math.round(col))*half<1)continue; // thin grout
    const face=buf.id[y*buf.w+x];
    const dark=(Math.floor(col)+1+rank)&1;
    assert.equal(board.data[face+18],dark?0x194c49:0xecdbbd,'Split tile on rank '+rank+' at '+x)
   }
   for(const n of [-2,0,2])for(const h of [0,30]){
    const [u,v,q]=c.project(-25,h,z,n),[x,d]=c.ground(u,v,h);
    near(x,n*100-25);near(d,z);
    const a=c.project(-10,h,z,n,-25),b=c.project(-10,h,z,n+1,-25);
    near(a[1],b[1]);near(b[0]-a[0],c.spacing(q))
   }
  }
  const models=O.blank(size.width,size.height);O.projectMesh(twins,c,models);
  const widths=[-225,225].map(z=>{
   const [x,y]=c.project(-25,2.5*rook.scale/100,z);
   const line=models.id.subarray(Math.floor(y)*models.w,(Math.floor(y)+1)*models.w);
   let lo=Math.floor(x),hi=lo;assert(line[lo]>=0);
   while(line[lo-1]>=0)lo--;
   while(line[hi+1]>=0)hi++;
   const width=hi-lo+1;
   assert(width<=c.spacing(z)/2,'Rook overflows square');
   return width
  });
  if(range)assert(widths[0]<widths[1],'Front rook must be larger');
  else near(widths[0],widths[1],2);
  // Both parallel modes use the same perspective, even though Continuous
  // fits the scene more tightly. Compare actual pixels to the Solid lens.
  const solid=O.camera(scene,{...size,encoding:'solid'});
  near(widths[1]/widths[0],solid.inverse(225)/solid.inverse(-225),.04);
  if(range===45){
   assert(widths[1]>widths[0]*1.7,'Distant rook is too large');
   console.log('Rook base widths at 1200 px, rear and front',widths)
  }
 }
}
console.log('Depth stereo, occlusion, uninterrupted ranks, king silhouettes and crop checks passed.');
