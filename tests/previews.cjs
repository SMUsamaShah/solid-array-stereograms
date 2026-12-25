const S=require('../mesh.js'),O=require('../optics.js'),sharp=require('sharp');
// Optional arguments are scene keys, or 'models' for the object palette.
const only=new Set(process.argv.slice(2));
async function preview(s,name,opts,w,h,full=false){
 let {rgba}=O.render(s,opts);
 let img=sharp(Buffer.from(rgba.buffer),{raw:{width:opts.width,height:opts.height||Math.round(opts.width*11/18),channels:4}}).resize(w,h);
 await img.webp({quality:full?96:87,smartSubsample:full}).toFile('previews/'+name+'.webp');
}
(async()=>{
 for(let i=0;i<S.scenes.length;i++){
  let s=S.fresh(i);
  if(only.size&&!only.has(s.key))continue;
  console.log(s.key);
  if(s.key!=='empty')await preview(s,s.key,{width:1800},1800,1100,true);
  await preview(s,s.key+'-sm',{width:630},360,220);
  if(s.key!=='empty'){
   const p=S.fresh(i,'parallel');
   await preview(p,p.key+'-parallel',{width:1800},1800,1100,true);
   await preview(p,p.key+'-parallel-sm',{width:630},360,220)
  }
 }
 if(only.size&&!only.has('models'))return;
 for(let key in S.catalog){
  let s=S.fresh(1);s.sky=['#263345','#536374'];s.objects=[S.part(key)];
  await preview(s,key==='bridge'?'rail-bridge':key,{width:396,height:256,view:'orbit',azimuth:key==='knight'?12:27,altitude:26,zoom:key==='bridge'||key==='water'?7:1.13,focus:0,thumbnail:true},224,145);
 }
})();
