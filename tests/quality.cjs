'use strict';
const assert=require('node:assert/strict'), S=require('../dist/mesh.js'), O=require('../dist/optics.js');
const size={width:1800,height:1100};

// Sample the middle of each narrow upper-storey bar against the panes on
// either side. Avoid the entrance columns, which legitimately occlude glass.
function grilles(s,mesh,frame){
 const cam=O.camera(s,size,mesh.bounds);
 const Y=(x,y)=>{
  const j=4*(Math.floor(y)*frame.w+Math.floor(x)),p=frame.rgba;
  return .2*p[j]+.7*p[j+1]+.1*p[j+2]
 };
 const contrast=[];
 for(const repeat of [-1,0,1])for(const col of [-4,-3,-2,2,3,4])for(const side of [-1,1]){
  const [x,y]=cam.project(col*11.11111+side*2.45,18,273+8.92+.13,null,repeat);
  const bar=Math.max(Y(x,y),Y(x-.45,y),Y(x+.45,y));
  contrast.push(bar-(Y(x-2,y)+Y(x+2,y))/2)
 }
 console.log('Grand Arcade window bars',contrast.filter(v=>v>40).length,'of',contrast.length);
 assert(contrast.every(v=>v>40))
}

function checkCrop(scene,mesh,opts,frame,crop){
 const tile=O.render(scene,{...opts,mesh,crop});
 assert.equal(tile.w,crop.width);assert.equal(tile.h,crop.height);
 let changed=0;
 for(let y=0;y<tile.h;y++)for(let x=0;x<tile.w;x++){
  const src=(crop.top+y)*frame.w+crop.left+x,dst=y*tile.w+x;
  if(tile.ids[dst]!==frame.ids[src])changed++;
  for(let k=0;k<4;k++)if(tile.rgba[4*dst+k]!==frame.rgba[4*src+k])changed++;
 }
 // Floating-point edges may round in either direction after translation.
 console.log(scene.key,opts.view||'stereo','crop',tile.w,tile.h,'differing channels',changed);
 assert(changed<tile.w*tile.h*.001)
}

{
 const s=S.fresh(0),mesh=S.construct(s.objects),opts={...size,hit:true},progress=[];
 const frame=O.render(s,{...opts,mesh,progress:p=>progress.push(p)});
 assert.equal(frame.samples,4);
 assert(progress.length>1&&progress.every((p,i)=>p>0&&p<1&&(!i||p>progress[i-1])));
 grilles(s,mesh,frame);
 checkCrop(s,mesh,opts,frame,{left:627,top:762,width:567,height:261});
 checkCrop(s,mesh,opts,frame,{left:0,top:0,width:324,height:374});
 checkCrop(s,mesh,opts,frame,{left:1560,top:823,width:240,height:277})
}
{
 const s=S.fresh(1),mesh=S.construct(s.objects);
 s.cross=true;
 for(const view of ['stereo','depth','orbit']){
  const opts={width:900,view,hit:true,focus:3,samples:8};
  const frame=O.render(s,{...opts,mesh});
  assert.equal(frame.samples,view==='depth'?1:8);
  assert(frame.ids.some(v=>v>0));assert(frame.ids.every(v=>v<=s.objects.length));
  checkCrop(s,mesh,opts,frame,{left:287,top:163,width:382,height:378})
 }
 const crop={left:3560,top:3490,width:500,height:423};
 const opts={mesh,width:7200,crop};
 s.cross=false;
 const base=O.render(s,{...opts,samples:1}),fine=O.render(s,{...opts,samples:8});
 assert.equal(fine.samples,8);
 let mixed=0;
 for(let i=0;i<base.rgba.length;i+=4){
  if(Math.abs(base.rgba[i]-fine.rgba[i])>15)mixed++;
  assert.equal(fine.rgba[i+3],255)
 }
 assert(mixed>500);
 console.log('Pawn base pixels refined',mixed);
 assert.equal(O.render(s,{...opts,fast:true}).samples,1);
}
console.log('Coverage, zoom, selection and band rendering passed.');

