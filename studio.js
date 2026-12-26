'use strict';
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const paths={
 camera:'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
 cube:'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10',
 flip:'M18 7h2v-5M20 7a9 9 0 1 0 1 8M15 7h4',
 
 chevron:'M6 9l6 6 6-6',
 undo:'M8 4L3 9l5 5 M3 9h11a6 6 0 0 1 0 12h-4',redo:'M16 4l5 5-5 5m5-5H10a6 6 0 0 0 0 12h4',
 folder:'M3 18V6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM9.3 9a2.8 2.8 0 1 1 4 2.6Q12 12.5 12 14m0 3h.01',
 download:'M12 3v12m-5-5 5 5 5-5M4 15v4q0 2 2 2h12q2 0 2-2v-4',upload:'M12 16V3m-5 5 5-5 5 5M4 15v4q0 2 2 2h12q2 0 2-2v-4',
 eye:'M2 12Q6 4.5 12 4.5T22 12Q18 19.5 12 19.5T2 12ZM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 1 1 6.8 0Z',
 hide:'M3 3l18 18M9 5.2q7-3 13 6.8-1 2-3 4M5 7Q3 9 2 12q5 9 14 7M9 9q-2.5 7 6 6',
 depth:'M2 19l6-12 5 7 3-5 6 10H2ZM14 5h.1',wave:'M2 12h3l3-8 5 16 4-12 2 4h3',
 expand:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',collapse:'M4 9h5V4m6 0v5h5M9 20v-5H4m11 5v-5h5',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
 layers:'M12 3 2 8l10 5 10-5-10-5Zm-10 9 10 5 10-5M2 16l10 5 10-5',
 copy:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2ZM15 5q0-2-2-2H5Q3 3 3 5v8q0 2 2 2',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 14h12l1-14m-9 4v6m4-6v6',settings:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
 close:'M5 5l14 14M19 5 5 19',edit:'M3 21l5-1L21 7l-4-4L4 16l-1 5Zm11-15 4 4',palette:'M12 3a9 9 0 1 0 0 18c5 0-1-6 4-6h2c6 0 4-12-6-12ZM7 11v.4m4-4v.4m5 1v.4'
};
const icon=name=>'<svg class="ii" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
function setIcon(e,k){e.innerHTML=icon(k);if(e.title)e.setAttribute('aria-label',e.title)}
all('[data-i]').forEach(e=>setIcon(e,e.dataset.i));
$('export').setAttribute('aria-label','Export stereogram');
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const art=$('art'),area=$('area'),modal=$('modal'),ins=$('inspector');
const {clamp:limit,uid,catalog,scenes,part,fresh}=Solids;
const W=1800,H=1100,MAX_DEPTH=Optics.MAX_DEPTH,makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
let scene=fresh(0),selected=scene.objects.find(o=>o.kind==='eiffel').id;
let mode='stereo',zoom=1,panX=0,panY=0,focus=false,drag=null,tipTimer,lastRender;
let orbit={azimuth:34,altitude:26,zoom:1,panX:0,panY:0},isolated=true;
let latest='',past=[],future=[];
const current=()=>scene.objects.find(o=>o.id===selected);
const say=t=>{$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('toast').classList.remove('show'),2800)};
function slider(key,label,min,max,value,unit='',step=1){
 return '<label class="slider"><span class="between"><span>'+label+'</span><output></output></span><input aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'" step="'+step+'" data-key="'+key+'" data-unit="'+unit+'"></label>'
}
function slideUI(el,v=+el.value){
 el.value=v;el.style.setProperty('--p',(v-el.min)/(el.max-el.min)*100+'%');
 el.parentNode.querySelector('output').textContent=v+el.dataset.unit
}
function arrange(){
 let pad=focus?0:innerWidth<=620?10:innerWidth<=860?16:parseFloat(getComputedStyle(document.querySelector('.toolbar')).paddingLeft);
 let w=Math.min(area.clientWidth-2*pad,area.clientHeight*W/H)*(mode==="orbit"?1:zoom);
 let maxX=Math.max(0,(w-area.clientWidth)/2+pad),maxY=Math.max(0,(w*H/W-area.clientHeight)/2);
 panX=limit(panX,-maxX,maxX);panY=limit(panY,-maxY,maxY);
 Object.assign($('sheet').style,{width:w+'px',left:'calc(50% + '+panX+'px)',top:'calc(50% + '+panY+'px)'});
 let ratio=mode==='orbit'?orbit.zoom:zoom; $('fit').textContent=ratio===1?'Fit':Math.round(ratio*100)+'%';$('more').disabled=ratio>=4;$('less').disabled=ratio<=.45;placeLabel();dots();scheduleDetail()
}
new ResizeObserver(arrange).observe(area);
function placeLabel(){
 $('status').textContent=mode==='orbit'?('Drag to orbit '+(isolated&&current()?current().name:'the scene')):mode==='depth'?'White is near · Black is far':mode==='wiggle'?'Moving view · Switch to Stereo to free-view':zoom>1?'Drag to pan · Fit to edit':(scene.viewing==='parallel'?'Look through the image':'Cross your eyes gently')+($('dots').checked?' until the dots merge.':' to see depth.')
}
function guideGap(s){
 const camera=Optics.camera(s,{width:W,height:H});
 return camera.spacing(-camera.span*.34)/W
}
function dots(){
 let e=$('marksOverlay');
 e.hidden=mode!=='stereo'||!$('dots').checked;
 e.style.setProperty('--dots',(guideGap(scene)*100)+'%');
 e.style.setProperty('--dot',limit($('sheet').clientWidth/142,5,14)+'px')
}
function resetOrbit(){
 orbit={azimuth:isolated?28:55,altitude:isolated?24:34,zoom:1,panX:0,panY:0}
}
function zoomTo(value){
 let r=limit(value,.45,4);
 if(mode==='orbit'){orbit.zoom=r;update(true)}
 else {panX*=r/zoom;panY*=r/zoom;zoom=r;if(zoom<=1)panX=panY=0}
 arrange()
}
const ratio=()=>mode==='orbit'?orbit.zoom:zoom;
$('less').onclick=()=>zoomTo(ratio()/1.25);$('more').onclick=()=>zoomTo(ratio()*1.25);
$('fit').onclick=()=>{resetOrbit();zoomTo(1)};
$('dots').onchange=()=>{dots();placeLabel()};
// Render final frames independently of a coalescing preview queue. A slow
// export never blocks pointer input. Stale final frames cannot win.
let seq=0,version=0,finished=0,shown=0,settle,busyTimer,playId=0;
class Channel{
 constructor(){
  this.worker=null;this.task=null;this.waiting=null;this.rev=-1;
  try{
   this.worker=new Worker('render-worker.js?v=20');
   this.worker.onmessage=e=>this.complete(e.data);
   this.worker.onerror=e=>{
    e.preventDefault();this.worker?.terminate();this.worker=null;
    if(this.task)this.local(this.task)
   }
  }catch{}
 }
 run(settings,options,done,rev,progress){
  if(options.view!=='orbit')options={...options,fit:Optics.depthFit(settings)};
  let job={id:++seq,settings,options,done,version:rev,progress};
  if(this.task){
   this.waiting=job;
   if(!this.task.options.fast&&!this.task.cancelled){
    this.task.cancelled=true;
    this.worker?.postMessage({cancel:this.task.id})
   }
   return
  }
  this.begin(job)
 }
 begin(job){
  this.task=job;
  if(!this.worker){this.local(job);return}
  this.worker.postMessage({id:job.id,settings:this.rev===job.version?null:job.settings,options:job.options,version:job.version,track:!!job.progress});
  this.rev=job.version
 }
 local(job){
  const it=Optics.bands(job.settings,job.options);
  const next=()=>{
   if(job.cancelled){this.complete({id:job.id});return}
   try{
    const result=it.next();
    if(result.done)this.complete({id:job.id,...result.value});
    else{job.progress?.(result.value);setTimeout(next,0)}
   }catch(e){this.complete({id:job.id,error:e.message})}
  };
  setTimeout(next,0)
 }
 complete(data){
  const j=this.task;
  if(!j||data.id!==j.id)return;
  if(data.progress!==undefined){if(!j.cancelled)j.progress?.(data.progress);return}
  this.task=null;
  if(this.waiting){let next=this.waiting;this.waiting=null;this.begin(next)}
  if(!j.cancelled)j.done(data)
 }
 dispose(){
  this.waiting=null;if(this.task)this.task.cancelled=true;
  this.worker?.terminate();this.worker=null;this.task=null
 }
}
const draft=new Channel(),finalFrame=new Channel();
let detailChannel;
function showPixels(result,canvas=art){
 if(result.error){say(result.error);return false}
 if(canvas.width!==result.w)canvas.width=result.w;
 if(canvas.height!==result.h)canvas.height=result.h;
 canvas.getContext('2d').putImageData(new ImageData(result.rgba,result.w,result.h),0,0);
 if(canvas===art)$('starter').hidden=true;
 return true
}
function clearBusy(){
 clearTimeout(busyTimer);$('busy').hidden=true
}
function motion(token){
 let frames=[],phase=0,tick=0;
 function fill(i){
  if(version!==token||i>10)return;
  draft.run(scene,{width:936,view:'wiggle',swing:Math.sin((i/10-.5)*Math.PI)*1.15,fast:true},data=>{
   if(token!==version)return;
   if(data.error){say('Could not generate motion preview');return}
   let c=makeCanvas(data.w,data.h);showPixels(data,c);frames.push(c);
   if(i===0){
    clearBusy();art.width=data.w;art.height=data.h;$('starter').hidden=true;drawLoop(0)
   }
   fill(i+1)
  },token)
 }
 function drawLoop(t){
  if(token!==version)return;
  if(t-tick>=63||!tick){
   let pos=phase>10?20-phase:phase;
   art.getContext('2d').drawImage(frames[Math.min(pos,frames.length-1)],0,0);
   if(pos<frames.length)phase=(phase+1)%20;tick=t
  }
  playId=requestAnimationFrame(drawLoop)
 }
 fill(0)
}
function viewOptions(quick){
 return {width:quick?(mode==='orbit'?774:756):1800,view:mode,hit:mode!=='wiggle',fast:quick,
  ...orbit,focus:mode==='orbit'&&isolated?scene.objects.indexOf(current()):-1}
}
// During a pan the previous tile travels with the sheet. Once motion
// stops, shade only the visible crop at the new sampling density. The
// full image and its selection buffer remain available beneath the crop.
const detailView=$('detailView');
let detailTicket=0,detailTimer;
function frameLabel(){
 if(!lastRender)return;
 const aa=lastRender.samples>1?lastRender.samples+'× AA · ':'';
 $('size').textContent=aa+lastRender.triangles.toLocaleString('en-GB')+' triangles'
}
function clearDetail(){
 clearTimeout(detailTimer);detailTimer=null;detailTicket++;detailView.hidden=true;
 if(detailView.width>1){detailView.width=1;detailView.height=1}
}
function scheduleDetail(){
 if(mode==='orbit'||mode==='wiggle'||zoom<=1){
  clearDetail();if(finished===version&&mode!=='wiggle')frameLabel()
  return
 }
 if(!lastRender||finished!==version)return;
 clearTimeout(detailTimer);
 const ticket=++detailTicket;
 detailTimer=setTimeout(()=>{
  detailTimer=null;
  if(ticket!==detailTicket||finished!==version)return;
  const sheet=art.getBoundingClientRect(),box=area.getBoundingClientRect();
  if(!sheet.width||!box.width||!box.height)return;
  const vw=Math.min(box.width,sheet.width),vh=Math.min(box.height,sheet.height);
  const density=Math.min(Math.max(1.55,devicePixelRatio*1.15),Math.sqrt(1850000/(vw*vh)));
  const width=Math.min(7200,Math.ceil(sheet.width*density/18)*18),height=width*11/18;
  if(width<=W){clearDetail();frameLabel();return}
  const scale=width/sheet.width,bleed=32;
  const left=Math.max(0,Math.floor((box.left-sheet.left)*scale)-bleed);
  const top=Math.max(0,Math.floor((box.top-sheet.top)*scale)-bleed);
  const right=Math.min(width,Math.ceil((box.right-sheet.left)*scale)+bleed);
  const bottom=Math.min(height,Math.ceil((box.bottom-sheet.top)*scale)+bleed);
  const crop={left,top,width:right-left,height:bottom-top};
  if(crop.width<=0||crop.height<=0)return;
  const options={...viewOptions(false),width,height,crop,hit:false};
  $('size').textContent='Refining zoom…';
  finalFrame.run(scene,options,result=>{
   if(ticket!==detailTicket)return;
   frameLabel();
   if(result.error){say('Showing the regular preview at this zoom.');return}
   if(!showPixels(result,detailView))return;
   Object.assign(detailView.style,{left:100*left/width+'%',top:100*top/height+'%',
    width:100*crop.width/width+'%',height:100*crop.height/height+'%'});
   detailView.hidden=false
  },version)
 },150)
}
function update(quick=false,keepImage=false){
 let token=++version;
 clearDetail();
 clearTimeout(settle);cancelAnimationFrame(playId);clearBusy();
 dots();placeLabel();
 if(!quick&&!keepImage)busyTimer=setTimeout(()=>{$('busy').hidden=false},370);
 if(mode==='wiggle'&&!quick){lastRender=null;motion(token);return}
 let pinned=mode;
 function frame(isDraft){
  let ch=isDraft?draft:finalFrame;
  ch.run(scene,viewOptions(isDraft),res=>{
   if(token<shown||pinned!==mode||token<=finished||(!isDraft&&version!==token))return;
   if(!isDraft){finished=token;clearBusy()}
   if(res.error){if(!isDraft)say('Render failed. Try a smaller model.');return}
   if(showPixels(res)){
    shown=token;lastRender=res;
    if(isDraft)$('size').textContent='Preview';
    else{frameLabel();scheduleDetail()}
   }
  },token)
 }
 if(!keepImage)frame(true);
 if(quick){settle=setTimeout(()=>{if(mode==='wiggle')update();else frame(false)},200)}else frame(false)
}
function modes(){
 all('[data-mode]').forEach(b=>{let on=mode===b.dataset.mode;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)});
 $('guides').hidden=mode!=='stereo';$('orbitScope').hidden=mode!=='orbit';
 $('one').disabled=!current()||current().hidden;
 if($('one').disabled)isolated=false;
 $('one').classList.toggle('on',isolated);$('whole').classList.toggle('on',!isolated);
 $('range').querySelector('input').disabled=mode==='orbit';$('pitch').querySelector('input').disabled=mode==='orbit';
 $('viewing').disabled=mode==='orbit';
 $('controls').classList.toggle('orbiting',mode==='orbit');
 if(current()&&ins.dataset.isolated!==String(mode==='orbit'&&isolated))inspector();
 arrange()
}
function switchMode(value){
 if(mode===value)return;
 mode=value;lastRender=null;zoom=1;panX=0;panY=0;
 if(value==='orbit'){isolated=!!current()&&!current().hidden;resetOrbit()}
 modes();update()
}
all('[data-mode]').forEach(b=>b.onclick=()=>switchMode(b.dataset.mode));
$('one').onclick=()=>{isolated=true;resetOrbit();modes();update()};
$('whole').onclick=()=>{isolated=false;resetOrbit();modes();update()};
function bindSliders(sel,obj,preview,finish){
 all(sel+' input[type=range]').forEach(input=>{
  slideUI(input);
  input.oninput=()=>{let k=input.dataset.key;obj[k]=+input.value;slideUI(input);preview?.(k)};
  input.onchange=()=>finish?.(input.dataset.key)
 })
}
function controls(){
 $('projectName').textContent=scene.title;
 $('viewing').value=scene.viewing;
 $('viewing').onchange=()=>{
  Solids.setViewing(scene,$('viewing').value);
  $('starter').hidden=true;
  commit();controls();update()
 };
 $('pitch').innerHTML=slider('pitch','Repeat width',165,455,scene.pitch,' px');
 $('range').innerHTML=slider('range','Depth range',0,MAX_DEPTH,scene.range,'%');
 bindSliders('#controls',scene,()=>update(true),()=>{commit();update()})
}
function thumbnail(kind){
 return Object.hasOwn(catalog,kind)?'<img alt="" class="thumb" src="previews/'+(kind==='bridge'?'rail-bridge':kind)+'.webp?v=18">':'<span class="thumb objIcon">'+icon('cube')+'</span>'
}
function list(){
 let items=$('list'),old=items.scrollTop;items.replaceChildren();$('total').textContent=scene.objects.length;
 for(let l of scene.objects.slice().reverse().sort((a,b)=>b.z-a.z)){
  let row=document.createElement('div');
  row.className='row'+(l.hidden?' off':'')+(selected===l.id?' selected':'');
  row.innerHTML='<button class="choose">'+thumbnail(l.kind)+'<span>'+escapeText(l.name)+'</span></button><small title="Z position">'+l.z+'</small><button data-i="eye"></button>';
  let [choose,toggle]=row.querySelectorAll('button');
  choose.onclick=()=>select(l.id);choose.setAttribute('aria-pressed',l.id===selected);
  toggle.title=(l.hidden?'Show ':'Hide ')+l.name;setIcon(toggle,l.hidden?'hide':'eye');
  toggle.onclick=()=>{l.hidden=!l.hidden;list();modes();commit();update()};
  items.append(row)
 }
 items.scrollTop=old
}
function reveal(){
 let l=$('list'),row=l.querySelector('.selected');
 if(!row||innerWidth<=860)return;
 let a=l.getBoundingClientRect(),b=row.getBoundingClientRect();
 if(b.bottom>a.bottom)l.scrollTop+=b.bottom-a.bottom+6;
 if(b.top<a.top)l.scrollTop+=b.top-a.top-7
}
function select(id){
 selected=id;list();inspector();reveal();
 if(mode==='orbit'){
  if(isolated)resetOrbit();modes();update()
 }
 if(innerWidth<=620&&!focus&&window.scrollY>80)window.scrollTo({top:0,behavior:'smooth'})
}
function inspector(){
 let l=current(),solo=mode==='orbit'&&isolated;
 ins.dataset.isolated=String(solo);
 if(!l){
  ins.innerHTML='<div id="emptyPanel"><h2>Start with a 3D object</h2><p>Choose a built-in mesh or load your own OBJ or GLB. Each model repeats across the scene.</p><button class="outline wide" id="firstObject">'+icon('plus')+'Add an object</button></div>';
  $('firstObject').onclick=()=>openCatalog();return
 }
 ins.innerHTML='<div class="heading"><h2>'+escapeText(l.name)+'</h2><button id="rename" title="Rename object" data-i="edit"></button><button id="copy" title="Duplicate object" data-i="copy"></button><button id="delete" title="Remove object" data-i="trash"></button></div>'+
 '<div id="params">'+slider('z','Depth (Z)',-420,420,l.z)+slider('scale','Scale',8,250,l.scale,'%')+slider('yaw','Turn',-180,180,l.yaw,'°')+slider('x','X position',-50,50,l.x)+slider('y','Height (Y)',-150,230,l.y)+'</div>'+
 '<button class="outline wide" id="transform">'+icon('settings')+'Shape & finish<span class="swatch" style="background:'+l.color+'"></span></button>';
 all('#inspector [data-i]').forEach(e=>setIcon(e,e.dataset.i));
 if(solo)$('params').innerHTML=slider('yaw','Turn',-180,180,l.yaw,'°')+slider('tilt','Tilt',-180,180,l.tilt,'°')+slider('roll','Roll',-180,180,l.roll,'°')+slider('sx','Width',10,320,l.sx,'%')+slider('sy','Height',10,320,l.sy,'%');
 else document.querySelector('#params .slider').insertAdjacentHTML('beforeend','<div class="ends"><span>Far</span><span>Near</span></div>');
 bindSliders('#params',l,k=>{
  if(k==='z')document.querySelector('#list .selected small').textContent=l.z;
  update(true)
 },k=>{commit();if(k==='z'){list();reveal()}update()});
 $('delete').onclick=()=>{scene.objects.splice(scene.objects.indexOf(l),1);selected=scene.objects.at(-1)?.id||null;commit();refresh()};
 $('copy').onclick=()=>addObject({...l,id:uid(),name:l.name.slice(0,31)+' copy',x:wrap(l.x+35),z:limit(l.z+28,-420,420),hidden:false});
 $('rename').onclick=()=>rename(l,'name');$('transform').onclick=()=>editForm(l)
}
function refresh(keepImage=false){controls();list();inspector();modes();buttons();reveal();update(false,keepImage)}
const wrap=x=>Math.round(((x+50)%100+100)%100-50);
function addObject(l){
 if(mode==='orbit'&&isolated)resetOrbit();
 scene.objects.push(l);selected=l.id;commit();modal.close();refresh();
 if(innerWidth<=860)window.scrollTo({top:0,behavior:'smooth'})
}
function activate(s){
 scene=s;selected=scene.objects.find(o=>o.kind===scenes.find(p=>p.key===scene.key)?.focus)?.id||scene.objects.at(-1)?.id||null;
 zoom=1;panX=0;panY=0;mode='stereo';lastRender=null;
}
const preview=(key,viewing,small=false)=>'previews/'+key+(viewing==='parallel'&&key!=='empty'?'-parallel':'')+(small?'-sm':'')+'.webp?v=18';
function chooseScene(i){
 activate(fresh(i,scene.viewing));modal.close();commit();
 $('starter').hidden=scene.key==='empty';
 if(!$('starter').hidden){$('starter').src=preview(scene.key,scene.viewing);$('starter').alt=scene.title}
 refresh(!$('starter').hidden);
 if(innerWidth<=860)window.scrollTo({top:0,behavior:'smooth'})
}

// Mesh arrays are immutable and shared by history snapshots.
const snapshot=s=>({...s,sky:[...s.sky],objects:s.objects.map(o=>({...o}))});
const fileDB=new Promise(resolve=>{
 let req;
 try{req=indexedDB.open('parallax-solid-1',1)}catch{resolve(null);return}
 req.onupgradeneeded=()=>req.result.createObjectStore('draft');
 req.onsuccess=()=>resolve(req.result);req.onerror=req.onblocked=()=>resolve(null)
});
async function readStored(){
 const db=await fileDB;
 if(!db)return null;
 return new Promise(resolve=>{
  let r=db.transaction('draft').objectStore('draft').get('current');
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>resolve(null)
 })
}
async function storeDraft(s){
 try{
  let db=await fileDB;if(!db)throw Error();
  let t=db.transaction('draft','readwrite');t.objectStore('draft').put(s,'current');
  t.onabort=()=>say('Autosave failed. Download a project from File.')
 }catch{say('Autosave unavailable. Use File to keep a copy.')}
}
function commit(){
 if(latest)past.push(latest);if(past.length>45)past.shift();
 latest=snapshot(scene);future=[];buttons();storeDraft(latest)
}
function buttons(){$('undo').disabled=!past.length;$('redo').disabled=!future.length}
function historyMove(from,to){
 if(modal.open||!from.length)return;
 to.push(latest);latest=from.pop();
 let keep=selected;
 scene=snapshot(latest);
 selected=scene.objects.find(o=>o.id===keep)?.id||scene.objects.at(-1)?.id||null;
 storeDraft(latest);refresh()
}
$('undo').onclick=()=>historyMove(past,future);$('redo').onclick=()=>historyMove(future,past);
let quiet;
function wake(){
 clearTimeout(quiet);$('desk').classList.remove('quiet');
 if(focus)quiet=setTimeout(()=>$('desk').classList.add('quiet'),2300)
}
function expand(){
 focus=!focus;document.body.classList.toggle('focus',focus);setIcon($('expand'),focus?'collapse':'expand');
 if(focus&&document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{});
 if(!focus&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 zoom=1;panX=0;panY=0;arrange();wake()
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&focus)expand()});
$('expand').onclick=expand;
$('desk').addEventListener('pointermove',wake);$('desk').addEventListener('pointerdown',wake);
let touches=new Map(),pinch=0;
const span=()=>{let [a,b]=Array.from(touches.values());return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
area.onpointerdown=e=>{
 if(e.button!==0)return;
 area.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);
 if(touches.size>=2){pinch=span()/ratio();if(drag?.moved&&drag.l)commit();drag=null;return}
 let rect=art.getBoundingClientRect(),u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height;
 let ix=lastRender?.ids&&u>=0&&u<1&&v>=0&&v<1?lastRender.ids[Math.floor(v*lastRender.h)*lastRender.w+Math.floor(u*lastRender.w)]:0;
 drag={a:e.clientX,b:e.clientY,w:rect.width,h:rect.height,px:panX,py:panY};
 if(mode==='orbit'){
  Object.assign(drag,{orbit:{...orbit},pan:e.shiftKey})
 }else if(zoom<=1&&!focus&&!e.shiftKey&&ix&&mode!=='wiggle'){
  let l=scene.objects[ix-1];if(l){
   select(l.id);
   let cam=Optics.camera(scene,{width:W,height:H});
   let P=cam.project(l.x,l.y,l.z),gap=cam.spacing(P[2]),cycle=Math.round((W*u-P[0])/gap);
   Object.assign(drag,{l,U:P[0]+gap*cycle,V:P[1]})
  }
 }
 area.classList.add('moving')
};
area.onpointermove=e=>{
 if(!touches.has(e.pointerId))return;
 touches.set(e.pointerId,e);
 if(touches.size>=2){if(pinch)zoomTo(span()/pinch);return}
 if(!drag)return;
 let {a,b,px,py,l,w,h,orbit:o}=drag,dx=e.clientX-a,dy=e.clientY-b;
 if(Math.abs(dx)+Math.abs(dy)<3&&!drag.moved)return;drag.moved=true;
 if(o){
  if(drag.pan){orbit.panX=o.panX+dx/w;orbit.panY=o.panY+dy/h}
  else{orbit.azimuth=o.azimuth-dx/w*330;orbit.altitude=limit(o.altitude+dy/h*115,-78,82)}
  update(true)
 }else if(!l){panX=px+dx;panY=py+dy;arrange()}
 else{
  // Moving an outermost object changes the camera fit. Solve for its
  // target screen row with the new fit, including on the first drag.
  const u=drag.U+dx*W/w,v=drag.V+dy*H/h;
  let lo=-420,hi=420;
  while(lo<hi){
   const mid=Math.floor((lo+hi)/2);
   l.z=mid+.5;
   const cam=Optics.camera(scene,{width:W,height:H});
   if(cam.project(0,l.y,l.z)[1]<v)lo=mid+1;else hi=mid
  }
  l.z=lo;
  const cam=Optics.camera(scene,{width:W,height:H});
  l.x=wrap((u-cam.center)*100/cam.spacing(l.z+cam.rake*l.y));
  all('#params input').forEach(el=>slideUI(el,l[el.dataset.key]));
  document.querySelector('#list .selected small').textContent=l.z;update(true)
 }
};
area.onpointerup=area.onpointercancel=area.onlostpointercapture=e=>{
 touches.delete(e.pointerId);area.classList.remove('moving');
 if(drag?.moved&&drag.l){commit();list();reveal();update()}drag=null
};
area.onwheel=e=>{
 if(!e.ctrlKey&&mode!=='orbit'&&!focus)return;
 e.preventDefault();zoomTo(ratio()*Math.exp(-e.deltaY*.0015))
};
document.addEventListener('keydown',e=>{
 if(modal.open||e.target.tagName==='SELECT')return;
 let k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){
  if(k==='z'||k==='y'){e.preventDefault();$(e.shiftKey||k==='y'?'redo':'undo').click()}
  if(k==='s'){e.preventDefault();saveProject()}return
 }
 if(k==='f'||(k==='escape'&&focus))expand();
 if(k==='o')switchMode(mode==='orbit'?'stereo':'orbit')
});
function show(title,html){
 $('dialogBody').innerHTML='<div class="between dialogTop"><h2>'+escapeText(title)+'</h2><button data-i="close" aria-label="Close" id="close">'+icon('close')+'</button></div>'+html;
 $('close').onclick=cancelDialog;
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function cancelDialog(){modal.close()}
modal.addEventListener('cancel',e=>{e.preventDefault();cancelDialog()});
modal.onclick=e=>{if(e.target===modal)cancelDialog()};
const classic='<a class="flavor" href="layers.html">'+icon('layers')+'Open the original 2D layer editor</a>';
$('scenes').onclick=()=>{
 show('3D scenes','<p class="hint">Choose a new scene. Undo returns to your current one.</p><div id="choices"></div>'+classic);
 const featured=['tide','abyss','aurora'];
 const order=[...featured.map(key=>scenes.find(p=>p.key===key)),...scenes.filter(p=>!featured.includes(p.key))];
 order.forEach(p=>{
  let b=document.createElement('button');b.className='card';
  if(p.key===scene.key)b.setAttribute('aria-current','true');
  b.innerHTML='<img class="thumb" alt="" src="'+preview(p.key,scene.viewing,true)+'"><div><strong>'+p.title+'</strong><span class="muted">'+p.description+'</span></div>';
  b.onclick=()=>chooseScene(scenes.indexOf(p));$('choices').append(b)
 })
};
function proposed(kind){
 let l=current(),x=l?wrap(l.x+32):0,z=l?limit(l.z+33,-315,310):0;
 if(['ground','board','court','river','lagoon','quay','bed','reef','snowpeak','ruins','shores','skyway','clouds'].includes(kind))return part(kind,0,0);
 if(kind==='wing'||kind==='arch'||kind==='palace')x=0;
 return part(kind,x,z)
}
function openCatalog(){
 show('Add a 3D object','<button class="outline wide import" id="upload">'+icon('upload')+'Import OBJ or GLB</button><p class="hint">Local mesh geometry only. Use uncompressed models up to 100,000 triangles. Apply a finish in the editor.</p><input id="findModel" class="textInput" type="search" autocomplete="off" aria-label="Search objects" placeholder="Search objects or scenes"><div class="library"></div><p id="noMatches" hidden>No matching objects.</p>');
 $('upload').onclick=()=>{$('meshInput').value='';$('meshInput').click()};
 const library=modal.querySelector('.library');
 for(let [kind,[name]] of Object.entries(catalog)){
  let b=document.createElement('button');b.innerHTML=thumbnail(kind)+name;
  const presets=scenes.filter(p=>p.objects.some(o=>o[0]===kind));
  b.dataset.terms=[name,kind,...presets.map(p=>p.title),...presets.flatMap(p=>p.objects.filter(o=>o[0]===kind).map(o=>o[6]))].join(' ').toLowerCase();
  b.onclick=()=>addObject(proposed(kind));library.append(b)
 }
 $('findModel').oninput=e=>{
  let count=0,query=e.target.value.toLowerCase().trim();
  for(let b of library.children){b.hidden=!b.dataset.terms.includes(query);if(!b.hidden)count++}
  $('noMatches').hidden=count!==0
 }
}
$('add').onclick=openCatalog;
$('meshInput').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;
 try{
  let geo;
  if(/\.obj$/i.test(f.name))geo=GeometryIO.obj(await f.text());
  else if(/\.glb$/i.test(f.name))geo=GeometryIO.glb(await f.arrayBuffer());
  else throw Error('Select a .glb or .obj file.');
  let l=Object.assign(proposed('obj'),geo,{name:f.name.replace(/\.[^.]+$/,'').slice(0,40)||'Imported mesh'});
  if(!modal.open)return;isolated=true;mode='orbit';resetOrbit();zoom=1;panX=panY=0;addObject(l);
  say('Imported '+(geo.vertices.length/9).toLocaleString()+' triangles')
 }catch(e){show('Unable to import model','<p>'+escapeText(e.message||'Please use an OBJ or GLB mesh.')+'</p><button class="primary" id="retry">Try another file</button>');$('retry').onclick=openCatalog}
};
function rename(o,key){
 show(key==='name'?'Rename model':'Rename project','<form id="renameForm"><input class="textInput" aria-label="Name" id="titleEdit" maxlength="40" required><div class="actions"><button class="primary">Rename</button></div></form>');
 $('titleEdit').value=o[key];$('titleEdit').select();
 $('renameForm').onsubmit=e=>{e.preventDefault();o[key]=$('titleEdit').value.trim()||o[key];modal.close();commit();list();controls();inspector();placeLabel()}
}

let detailVersion=1e6;
function editForm(object=null){
 let copy=snapshot(scene),l=copy.objects[scene.objects.indexOf(object)],one=!!l;
 if(one)l.hidden=false;
 show(one?'Shape & finish':'Camera & lighting',
 '<canvas id="modelLook" aria-label="Live '+(one?'model':'scene')+' preview"></canvas>'+
 '<p class="small-note">'+(one?'Drag to inspect the mesh. This does not rotate it in the scene.':'Preview of the full stereogram')+'</p>'+
 (one?'<div class="paintSelect"><label class="field">Base color<input type="color" id="baseColor" value="'+l.color+'"></label><label class="field">Material<div class="select"><select id="finish"><option value="auto">Original</option><option value="polished">Polished</option><option value="matte">Matte</option><option value="marble">Marble</option><option value="metal">Metal</option><option value="gold">Gilded</option><option value="glass">Glass</option></select></div></label></div>':'')+
 '<div class="picker">'+(one?slider('sx','Width',10,320,l.sx,'%')+slider('sy','Height',10,320,l.sy,'%')+slider('sz','Thickness',10,900,l.sz,'%')+slider('yaw','Turn',-180,180,l.yaw,'°')+slider('tilt','Tilt',-180,180,l.tilt,'°')+slider('roll','Roll',-180,180,l.roll,'°'):
 slider('elev','View angle',2,68,copy.elev,'°')+slider('base','Horizon',180,1100,copy.base)+slider('scale','Vertical scale',100,500,copy.scale,'%')+slider('light','Sun angle',-85,85,copy.light,'°')+slider('haze','Haze',0,85,copy.haze,'%')+
 '<label class="field">Sky<input type="color" id="sky0" value="'+copy.sky[0]+'"></label><label class="field">Horizon color<input type="color" id="sky1" value="'+copy.sky[1]+'"></label>')+'</div>'+
 '<div class="actions"><button id="revert" class="outline">Reset</button><div class="spacer"></div><button id="cancel">Cancel</button><button id="apply" class="primary">Apply</button></div>');
 let canvas=$('modelLook'),az=28,alt=23,point,timer,rev=0;
 canvas.style.aspectRatio=one?'18/8':'18/11';
 function display(draft=true){
  let token=++detailVersion;rev=token;
  clearTimeout(timer);
  detailChannel??=new Channel();
  const fine=one&&!draft;
  let opts={width:fine?864:432,height:one?(fine?384:192):264,view:one?'orbit':'stereo',azimuth:az,altitude:alt,focus:one?copy.objects.indexOf(l):-1,fast:!fine};
  detailChannel.run(copy,opts,res=>{if($('modelLook')===canvas&&modal.open)showPixels(res,canvas)},token);
  if(one&&draft)timer=setTimeout(()=>{if(token===rev&&modal.open&&$('modelLook')===canvas)display(false)},170)
 }
 function init(){
  if(one){
   $('finish').value=l.finish;$('baseColor').value=l.color;
   $('finish').onchange=e=>{l.finish=e.target.value;display()};
   $('baseColor').oninput=e=>{l.color=e.target.value;display()};
   canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);point={x:e.clientX,y:e.clientY,az,alt}};
   canvas.onpointermove=e=>{if(!point)return;az=point.az-(e.clientX-point.x)*.9;alt=limit(point.alt+(e.clientY-point.y)*.5,-78,82);display()};
   canvas.onpointerup=canvas.onlostpointercapture=()=>{point=null}
  }else for(let i of [0,1]){
   let el=$('sky'+i);el.value=copy.sky[i];el.oninput=()=>{copy.sky[i]=el.value;display()}
  }
  all('#modal input[type=range]').forEach(el=>slideUI(el,(l||copy)[el.dataset.key]));
  bindSliders('#modal',l||copy,()=>display());
  display(false)
 }
 $('revert').onclick=()=>{
  if(one)Object.assign(l,{sx:100,sy:100,sz:100,tilt:0,roll:0,yaw:0,finish:'auto',color:catalog[l.kind]?.[1]||'#dc9e71'});
  else{
   const defaults=fresh(scenes.findIndex(s=>s.key===copy.key),copy.viewing);
   for(let k of ['base','scale','light','haze','sky','elev'])copy[k]=defaults[k]
  }
  init()
 };
 $('apply').onclick=()=>{if(one)l.hidden=object.hidden;scene=copy;modal.close();commit();refresh()};
 $('cancel').onclick=cancelDialog;init()
}
$('camera').onclick=()=>editForm();
function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function filename(){return scene.title.replace(/[^a-zA-Z0-9_-]+/g,'-')||'Parallax'}
function saveProject(){download(new Blob([JSON.stringify(scene)],{type:'application/json'}),filename()+'.json');modal.close()}
$('files').onclick=()=>{
 show('Project','<p class="hint">Your current 3D scene saves in this browser. Download a copy to keep a version or move it between devices. Imported geometry is included.</p>'+
 [['change','edit','Rename project'],['save','download','Download project (.json)'],['open','folder','Open 3D project'],['browse','cube','Starter scenes & blank canvas']].map(([id,i,t])=>'<button class="row-action" id="'+id+'">'+icon(i)+t+'</button>').join('')+classic);
 $('change').onclick=()=>rename(scene,'title');$('save').onclick=saveProject;$('browse').onclick=$('scenes').onclick;
 $('open').onclick=()=>{$('projectInput').value='';$('projectInput').click()}
};
function validate(s){
 s=Object.fromEntries(['format','title','key','base','scale','pitch','range','elev','sky','light','haze','viewing','otherFrame','objects'].map(k=>[k,s[k]]));
 const valid=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
 s.viewing=s.viewing==='parallel'?'parallel':'cross';
 const alt=s.otherFrame;
 s.otherFrame=valid(alt?.pitch,165,455)&&valid(alt?.base,180,1100)&&valid(alt?.elev,2,68)?{pitch:alt.pitch,base:alt.base,elev:alt.elev}:undefined;
 const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 if(s.format!=='solid-array-1'||!scenes.some(a=>a.key===s.key)||typeof s.title!=='string'||!Array.isArray(s.sky)||s.sky.length!==2||!s.sky.every(color)||!Array.isArray(s.objects))throw Error();
 for(let [k,min,max] of [['pitch',165,455],['range',0,MAX_DEPTH],['base',180,1100],['scale',100,500],['elev',2,68],['haze',0,85],['light',-85,85]])if(!valid(s[k],min,max))throw Error();
 let ids=new Set();
 for(let l of s.objects){
  if(typeof l.name!=='string'||typeof l.id!=='string'||ids.has(l.id)||!/^\w+$/.test(l.id)||!color(l.color)||!(l.kind==='obj'||Object.hasOwn(catalog,l.kind))||!['auto','polished','marble','metal','matte','gold','glass'].includes(l.finish))throw Error();
  ids.add(l.id);
  for(let [k,min,max] of [['z',-420,420],['x',-50,50],['y',-150,230],['scale',8,250],['sx',10,320],['sy',10,320],['sz',10,900],['yaw',-180,180],['roll',-180,180],['tilt',-180,180]])if(!valid(l[k],min,max))throw Error();
  if(l.kind==='obj'&&(!Array.isArray(l.vertices)||l.vertices.length>900000||l.vertices.length%9||!l.vertices.every(n=>valid(n,-100,100))||l.normals&&(!Array.isArray(l.normals)||l.normals.length!==l.vertices.length||!l.normals.every(n=>valid(n,-1,1)))))throw Error()
 }
 return s
}
$('projectInput').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;
 try{
  let data=JSON.parse(await f.text());
  if(data.layers){show('Layer project','<p>This project belongs to the original editor. Open it from File there.</p>'+classic);return}
  activate(validate(data));modal.close();commit();refresh()
 }catch{cancelDialog();say('Choose a Parallax 3D project file.')}
};
function drawDots(canvas,s){
 let d=canvas.getContext('2d'),w=canvas.width;
 for(let j of [-1,1]){
  d.beginPath();d.arc(w/2+j*guideGap(s)*w/2,w*.018,w/288,0,Math.PI*2);
  d.fillStyle='#141a22';d.strokeStyle='white';d.lineWidth=w/750;d.fill();d.stroke()
 }
}
let exportWorker;
modal.addEventListener('close',()=>{
 exportWorker?.dispose();exportWorker=null
});
$('export').onclick=()=>{
 show('Export image','<label class="field">Image<div class="select"><select id="kind"><option value="stereo">Stereogram</option><option value="depth">Depth map</option><option value="orbit">3D inspection view</option></select></div></label><label class="field">PNG resolution<div class="select"><select id="res"><option value="900">900 × 550 px</option><option value="1800">1800 × 1100 px</option><option value="3600" selected>3600 × 2200 px</option><option value="5400">5400 × 3300 px</option></select></div></label><label class="field" id="aaField">Anti-aliasing<div class="select"><select id="aa"><option value="4">4× · Smooth</option><option value="8">8× · Fine detail</option></select></div></label><label class="check" id="include"><input type="checkbox" id="marks"><b></b>Include focus dots</label><p class="hint" id="exportHint"></p><div class="actions"><button id="png" class="primary">'+icon('download')+'Download PNG</button></div>');
 $('marks').checked=$('dots').checked;$('kind').value=mode==='depth'?'depth':'stereo';
 $('kind').onchange=()=>{
  $('include').hidden=$('kind').value!=='stereo';
  $('aaField').hidden=$('kind').value==='depth';
  $('exportHint').textContent=$('kind').value==='orbit'?'Renders the current orbit camera.':$('kind').value==='depth'?'Exports the visible 3D surfaces as grayscale depth.':scene.viewing==='parallel'?'Exports the full parallel stereogram. View it small enough to merge the dots while looking through the picture.':'Exports the full cross-eyed stereogram regardless of zoom. Adjust display size when viewing.'
 };
 $('kind').onchange();
 $('png').onclick=()=>{
  let width=+$('res').value,kind=$('kind').value,marks=$('marks').checked;
  let btn=$('png');btn.disabled=true;btn.textContent='Rendering…';
  for(const id of ['kind','res','aa','marks'])$(id).disabled=true;
  let jobScene=snapshot(scene),name=filename(),o={...viewOptions(false),width,view:kind,hit:false,samples:+$('aa').value};
  if(kind==='orbit')o.focus=isolated?scene.objects.indexOf(current()):-1;
  exportWorker??=new Channel();
  exportWorker.run(jobScene,o,async data=>{
   if($('png')!==btn||!modal.open)return;
   try{
    btn.textContent='Encoding PNG…';
    let c=makeCanvas(width,width*H/W);
    if(!showPixels(data,c))throw Error();
    if(marks&&kind==='stereo')drawDots(c,jobScene);
    let blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!blob)throw Error();
    if($('png')!==btn||!modal.open)return;
    download(blob,name+'-'+(kind==='stereo'&&jobScene.viewing==='parallel'?'parallel':kind)+'.png');modal.close();say('PNG ready')
   }catch{modal.close();say('Could not render. Try a smaller resolution.')}
  },++detailVersion,progress=>{
   if($('png')===btn&&modal.open)btn.textContent='Rendering '+Math.round(progress*100)+'%'
  })
 }
};
$('guide').onclick=()=>{
 show('Viewing and building in 3D','<h3>Find the third dot</h3><p>Choose Stereo and show the focus dots. For <strong>Cross-eyed</strong>, focus in front of the picture. For <strong>Parallel</strong>, relax your gaze as if looking through the screen at something far away. Let the two dots become three, then bring the middle one into focus. If the dots stay too far apart, zoom out.</p>'+
 '<p>In Parallel, nearby pieces look larger. A full-width table joins across repeats. Anything narrower stays a separate, complete copy in ordinary perspective.</p>' +
 '<p>Each method remembers its own repeat width, angle and horizon. In Parallel, the repeat width is measured at the middle of the scene. Closer details repeat a little more tightly. Start with low depth and increase it once the image comes into focus.</p>'+
 '<h3>Look around a model</h3><p>Tap a tower or a chess piece. Select Orbit 3D and drag to turn it. Object shows the selected mesh. Scene shows three neighbouring sections together. Choose Stereo to return.</p>'+
 '<h3>How the solid array works</h3><p>The 3D world repeats every 100 units along X. Each point on a mesh projects a little differently in every repeat. Your eyes pair neighbouring views. Surfaces that are hidden behind a column in one view can appear through an arch in the next.</p>'+
 '<p>At ground level, corresponding points in neighbouring repeats are '+Math.round(Optics.period(scene,-140))+' pixels apart at Z = −140 and '+Math.round(Optics.period(scene,140))+' pixels apart at Z = 140 in an 1800 px export.</p>'+
 '<h3>Build a scene</h3><p>Add a mesh or import an OBJ or uncompressed GLB. Drag on the stereogram to move an object along the ground. Height moves it up. Positive Z brings it closer. Shape & finish adjusts the three physical dimensions and materials.</p>'+
 '<p>For a continuous wall, set the façade to its original width and rotation. Its ends line up with the next copy. Position a second façade behind it and add a connecting wing to form a courtyard.</p>'+
 '<h3>Glass</h3><p>Open Shape &amp; finish to turn a whole object into tinted glass. For models with glass details, such as the palace or submersible, choose Original to keep just the windows transparent. The depth map shows the nearest surface, including glass.</p>'+
 '<h3>See fine details</h3><p>Pause after zooming or panning to let the visible area sharpen. Stereo and Orbit use 4× anti-aliasing after you finish editing. Choose 8× in Export for the finest edges. Higher resolutions and more samples take longer.</p>'+
 '<h3>Fine-tune</h3><p>Depth shows the nearest visible surface in each pixel. Wiggle shifts the viewpoint. Camera & light changes the viewing angle, framing and shadows. The camera adapts to the depth of visible objects as you edit. Use Depth range to adjust the stereo effect. If you see double, reduce Depth range.</p>'+
 '<p class="hint">F toggles full screen. O switches between Orbit and Stereo. Ctrl or ⌘ with Z undoes, Shift Z redoes and S saves a copy.</p>'+classic)
};
async function start(){
 const params=new URLSearchParams(location.search);
 const preset=scenes.findIndex(p=>p.key===params.get('scene'));
 let restored=false,custom=false;
 if(preset>=0){
  const view=params.get('view'),range=params.get('range');
  const demo=fresh(preset,view==='parallel'||view==='depth'?'parallel':'cross');
  if(/^\d{1,2}$/.test(range)&&Number(range)<=MAX_DEPTH){
   demo.range=Number(range);custom=demo.range!==scenes[preset].range
  }
  activate(demo);try{history.replaceState(null,'',location.pathname)}catch{}
 }
 else try{let data=await readStored();if(data){activate(validate(data));restored=true}}catch{}
 if(restored||custom||scene.key==='empty')$('starter').hidden=true;
 else{$('starter').src=preview(scene.key,scene.viewing);$('starter').alt=scene.title}
 latest=snapshot(scene);refresh(!$('starter').hidden)
}
start();

