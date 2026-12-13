const S=require('../dist/mesh.js'),O=require('../dist/optics.js'),sharp=require('sharp');
async function preview(s,name,opts,w,h,asJPEG=false){
 let {rgba,width,height}=O.render(s,opts);
 let img=sharp(Buffer.from(rgba.buffer),{raw:{width:opts.width,height:opts.height||Math.round(opts.width*11/18),channels:4}}).resize(w,h);
 await img.webp({quality:asJPEG?96:87}).toFile('dist/previews/'+name+'.webp');
}
(async()=>{
 for(let i=0;i<4;i++){
  let s=S.fresh(i);
  if(i<3)await preview(s,s.key,{width:3600},1800,1100,true);
  await preview(s,s.key+'-sm',{width:630},360,220);
 }
 for(let key in S.catalog){
  let s=S.fresh(1);s.sky=['#263345','#536374'];s.objects=[S.part(key)];
  await preview(s,key,{width:396,height:256,view:'orbit',azimuth:key==='knight'?12:27,altitude:26,zoom:1.13,focus:0,thumbnail:true},224,145);
 }
})();
