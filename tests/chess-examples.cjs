'use strict';
// Run from the repository root with sharp installed.
const S=require('../mesh.js'),O=require('../optics.js'),sharp=require('sharp');

async function example(s,name,options={}){
 const {rgba,w,h}=O.render(s,{width:1200,samples:8,...options});
 await sharp(Buffer.from(rgba.buffer),{raw:{width:w,height:h,channels:4}})
  .removeAlpha().png({compressionLevel:9}).toFile('examples/'+name+'.png')
}

(async()=>{
 const s=S.fresh(1,'parallel');
 s.encoding='depth';s.range=45;
 await example(s,'chess-depth-texture');
 const board=s.objects.find(o=>o.kind==='board'),rook=s.objects.find(o=>o.kind==='rook');
 const rooks=[-225,225].map(z=>({...rook,id:S.uid(),x:-25,z}));
 await example({...s,objects:[board,...rooks]},'chess-rooks-45');
 // Keep the original horizon and pitch. Extend the frame downward so
 // both edges of the translated board are visible, then trim empty sky.
 const objects=[{...board,scale:71,x:-35,z:79}];
 for(const encoding of ['solid','depth']){
  const frame={width:900,height:650,crop:{left:0,top:230,width:900,height:420}};
  await example({...s,objects,encoding},'chess-board-71-'+(encoding==='solid'?'solid':'continuous'),frame)
 }
})().catch(error=>{console.error(error);process.exitCode=1});
