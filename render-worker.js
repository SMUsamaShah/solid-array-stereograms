'use strict';
importScripts('worlds.js?v=18','mesh.js?v=18','optics.js?v=18');
let revision=-1,mesh,detail,scene,object,active=null;
onmessage=e=>{
 const {id,version,settings,options,track,cancel}=e.data;
 if(cancel!==undefined){
  if(active===cancel)active=null;
  return
 }
 try{
  active=id;
  if(settings)scene=settings;
  const lod=options.fast?1:0,only=options.view==='orbit'?options.focus:-1;
  if(revision!==version||detail!==lod||object!==only){
   const objects=only>=0?scene.objects.map((o,i)=>i===only?o:{hidden:true}):scene.objects;
   mesh=Solids.construct(objects,lod);revision=version;detail=lod;object=only
  }
  // Yield between strips so a new camera or zoom can supersede old work.
  const it=Optics.bands(scene,{...options,mesh});
  const step=()=>{
   if(active!==id){postMessage({id,cancelled:true});return}
   try{
    const {value,done}=it.next();
    if(!done){
     if(track)postMessage({id,progress:value});
     setTimeout(step,0);return
    }
    const transfers=[value.rgba.buffer];
    if(value.ids)transfers.push(value.ids.buffer);
    active=null;postMessage({id,...value},transfers)
   }catch(error){active=null;postMessage({id,error:error.message})}
  };
  step()
 }catch(error){active=null;postMessage({id,error:error.message})}
};
