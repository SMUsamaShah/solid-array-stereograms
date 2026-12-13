'use strict';
importScripts('mesh.js','optics.js');
let revision=-1,mesh,detail,scene,object;
onmessage=e=>{
 const {id,version,settings,options}=e.data;
 try{
  if(settings)scene=settings;
  let lod=options.fast?1:0,only=options.view==='orbit'?options.focus:-1;
  if(revision!==version||detail!==lod||object!==only){
   const objects=only>=0?scene.objects.map((o,i)=>i===only?o:{hidden:true}):scene.objects;
   mesh=Solids.construct(objects,lod);revision=version;detail=lod;object=only
  }
  const result=Optics.render(scene,{...options,mesh});
  const transfers=[result.rgba.buffer];
  if(result.ids)transfers.push(result.ids.buffer);
  postMessage({id,...result},transfers)
 }catch(error){postMessage({id,error:error.message})}
};

