const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)];
const paths={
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
let scene=fresh(1),selected=scene.layers.find(l=>l.kind==='palace').id,mode='stereo',lastRender,zoom=1,panX=0,panY=0,focus=false,drag=null,raf=0,finish,animationID,savetimer,tipTimer;
let past=[],future=[],latest='',beforeDialog=null;
const current=()=>scene.layers.find(l=>l.id===selected);
const say=t=>{$('toast').textContent=t;$('toast').classList.add('show');clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('toast').classList.remove('show'),2800)};
function slider(key,label,min,max,value,unit='',step=1){
 return '<label class="slider"><span class="between"><span>'+label+'</span><output></output></span><input aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'" step="'+step+'" data-key="'+key+'" data-unit="'+unit+'"></label>'
}
function slideUI(el,v=+el.value){
 el.value=v;el.style.setProperty('--p',(v-el.min)/(el.max-el.min)*100+'%');
 el.parentNode.querySelector('output').textContent=v+el.dataset.unit
}
const placeLabel=()=>{$('status').textContent=mode==='stereo'?(zoom>1?'Drag to pan · Fit to edit':(scene.viewing==='parallel'?'Look through the image':'Cross your eyes gently')+($('dots').checked?' until the dots merge.':' to see depth.')):mode==='depth'?'White is near · Black is far':'Motion preview · Return to Stereo to free-view'};
function arrange(){
 let pad=focus?0:innerWidth<=620?10:innerWidth<=860?16:parseFloat(getComputedStyle(document.querySelector('.toolbar')).paddingLeft);
 let w=Math.min(area.clientWidth-2*pad,area.clientHeight*W/H)*zoom;
 let maxX=Math.max(0,(w-area.clientWidth)/2+pad),maxY=Math.max(0,(w*H/W-area.clientHeight)/2);
 panX=limit(panX,-maxX,maxX);panY=limit(panY,-maxY,maxY);
 Object.assign($('sheet').style,{width:w+'px',left:'calc(50% + '+panX+'px)',top:'calc(50% + '+panY+'px)'});
 $('fit').textContent=zoom===1?'Fit':Math.round(zoom*100)+'%';$('more').disabled=zoom>=4;$('less').disabled=zoom<=.45;placeLabel()
}
new ResizeObserver(arrange).observe(area);
function zoomTo(z){let old=zoom;zoom=limit(z,.45,4);panX*=zoom/old;panY*=zoom/old;if(zoom<=1)panX=panY=0;arrange()}
$('more').onclick=()=>zoomTo(zoom*1.25);$('less').onclick=()=>zoomTo(zoom/1.25);$('fit').onclick=()=>zoomTo(1);
function draw(fast=false){
 let width=fast?900:W;
 if(mode==='wiggle'&&!fast){startMotion();return}
 lastRender=render(scene,art,{width,mode,hit:!fast,guides:$('dots').checked})
}
function update(fast=false){
 cancelAnimationFrame(animationID);cancelAnimationFrame(raf);clearTimeout(finish);
 raf=requestAnimationFrame(()=>draw(fast));
 if(fast)finish=setTimeout(()=>update(false),140)
}
function startMotion(){
 let index=0,sequence=[0,1,2,3,4,5,6,7,8,7,6,5,4,3,2,1],frames=[],tick=0;
 art.width=1080;art.height=660;lastRender=null;
 let ctx=art.getContext('2d');
 function next(ms){
  if(mode!=='wiggle')return;
  if(ms-tick>=63){
   let i=sequence[index++%sequence.length];
   if(!frames[i]){let f=makeCanvas(1080,660);render(scene,f,{width:1080,angle:-Math.cos(i/8*Math.PI)});frames[i]=f}
   ctx.drawImage(frames[i],0,0);tick=ms
  }
  animationID=requestAnimationFrame(next)
 }
 animationID=requestAnimationFrame(next)
}
function switchMode(v){
 mode=v;all('[data-mode]').forEach(e=>{let on=e.dataset.mode===v;e.classList.toggle('on',on);e.setAttribute('aria-pressed',on)});
 $('guides').style.visibility=mode==='stereo'?'visible':'hidden';placeLabel();update()
}
all('[data-mode]').forEach(e=>e.onclick=()=>switchMode(e.dataset.mode));
$('dots').onchange=()=>{update();placeLabel()};
function thumb(l,width=152,height=93){
 let t=buildTile(l),a=makeCanvas(width,height),d=a.getContext('2d'),g=d.createLinearGradient(0,0,0,height);
 g.addColorStop(0,'#5194c8');g.addColorStop(1,'#ffe6b5');d.fillStyle=g;d.fillRect(0,0,width,height);
 let dw=Math.max(height*t.w/t.h,width*.75);
 if(l.kind==='sea'||l.kind==='board'||l.kind==='stars')dw=width;
 let dh=dw*t.h/t.w;
 if(dh>height*1.2&&!['sea','board','stars'].includes(l.kind)){dw=dw*height/dh;dh=height}
 for(let i=-2;i<=2;i++)d.drawImage(t.canvas,(width-dw)/2+dw*i,Math.max(0,height-dh),dw,dh);
 a.className='thumb';return a
}
function list(){
 $('list').replaceChildren();$('total').textContent=scene.layers.length;
 for(let l of scene.layers.slice().reverse().sort((a,b)=>b.z-a.z)){
  let row=document.createElement('div');
  row.className='row'+(l.hidden?' off':'')+(selected===l.id?' selected':'');row.dataset.id=l.id;
  row.innerHTML='<button class="choose"><span>'+escapeText(l.name)+'</span></button><small title="Base depth">'+l.z+'</small><button data-i="eye" title="'+(l.hidden?'Show':'Hide')+' '+escapeText(l.name)+'"></button>';
  let [choose,toggle]=row.querySelectorAll('button');choose.prepend(thumb(l,106,74));choose.onclick=()=>select(l.id);
  setIcon(toggle,l.hidden?'hide':'eye');
  toggle.onclick=()=>{l.hidden=!l.hidden;list();commit();update()};$('list').append(row)
 }
 if(!scene.layers.length)$('list').innerHTML='<div class="empty">Add an object or import an image to start building.</div>';
 let sky=document.createElement('div');sky.className='row'+(!selected?' selected':'');
 sky.innerHTML='<button class="choose"><i class="thumb"></i><span>Background</span></button><button data-i="palette" title="Change sky colors">'+icon('palette')+'</button>';
 sky.querySelector('i').style.background='linear-gradient('+scene.sky.join(',')+')';sky.querySelectorAll('button').forEach(e=>e.onclick=()=>select(null));$('list').append(sky)
}
function select(id){
 selected=id;list();inspector();
 let row=$('list').querySelector('.selected'),a=$('list').getBoundingClientRect(),b=row?.getBoundingClientRect();
 if(b&&b.bottom>a.bottom)$('list').scrollTop+=b.bottom-a.bottom;if(b&&b.top<a.top)$('list').scrollTop+=b.top-a.top;
 if(innerWidth<=620&&!focus&&ins.getBoundingClientRect().top<100)window.scrollTo({top:0,behavior:'smooth'})
}
function controls(){
 $('projectName').textContent=scene.title;
 $('viewing').value=scene.viewing;
 $('viewing').onchange=()=>{scene.viewing=$('viewing').value;commit();placeLabel();update()};
 $('pitch').innerHTML=slider('pitch','Repeat width',150,480,scene.pitch,' px');
 $('range').innerHTML=slider('range','Depth range',0,42,scene.range,'%');
 bindSliders('#controls',scene);
}
function bindSliders(q,obj,done=commit){
 all(q+' input[type=range]').forEach(el=>{
  slideUI(el);
  el.oninput=()=>{
   obj[el.dataset.key]=+el.value;slideUI(el);update(true);
   if(el.dataset.key==='z'){$('list').querySelector('.selected small').textContent=obj.z}
  };
  el.onchange=()=>{if(el.dataset.key==='z')select(selected);done();update()}
 })
}
function inspector(){
 let l=current();
 if(!l){
  ins.innerHTML='<h2>Background</h2><div class="colorrow">'+scene.sky.map((v,i)=>'<label class="field">'+(i?'Horizon':'Sky')+'<input type="color" value="'+v+'"></label>').join('')+'</div><p class="muted">Use the same color for a solid backdrop.</p>';
  all('#inspector input').forEach((e,i)=>{e.oninput=()=>{scene.sky[i]=e.value;update(true)};e.onchange=()=>{list();commit()}});return
 }
 ins.innerHTML='<div class="heading"><h2>'+escapeText(l.name)+'</h2><button id="rename" title="Rename layer" data-i="edit"></button><button id="copy" title="Duplicate layer" data-i="copy"></button><button id="delete" title="Remove layer" data-i="trash"></button></div><div id="params">'+slider('z','Depth',0,100,l.z,'%')+slider('h','Height',18,1600,l.h,' px')+slider('x','Offset X',-50,50,l.x,'%')+slider('y','Top Y',-1100,1099,l.y)+'</div><div id="layerTools"><button class="outline" id="details">'+icon('settings')+'Relief & color</button><button class="outline" id="brush">'+icon('edit')+'Paint depth</button></div>';
 all('#inspector [data-i]').forEach(e=>setIcon(e,e.dataset.i));
 bindSliders('#params',l);
 $('delete').onclick=()=>{scene.layers.splice(scene.layers.indexOf(l),1);select(scene.layers.at(-1)?.id||null);commit();update()};
 $('copy').onclick=()=>addLayer({...l,id:uid(),name:l.name.slice(0,30)+' copy',x:((l.x+75)%100)-50,z:limit(l.z+4,0,100),hidden:false});
 $('rename').onclick=()=>rename(l,'name');$('details').onclick=()=>details(l);$('brush').onclick=()=>paintDepth(l)
}
function restoreUI(){controls();list();inspector();arrange();update();buttons()}
function addLayer(l){scene.layers.push(l);select(l.id);commit();update()}

window.addEventListener('pagehide',()=>{try{if(latest&&savetimer)localStorage.setItem('parallax3',latest)}catch{}});
const serialize=()=>JSON.stringify({title:scene.title,sky:scene.sky,pitch:scene.pitch,range:scene.range,viewing:scene.viewing,layers:scene.layers});
function buttons(){$('undo').disabled=!past.length;$('redo').disabled=!future.length}
function persist(){
 clearTimeout(savetimer);savetimer=setTimeout(()=>{savetimer=null;try{localStorage.setItem('parallax3',latest)}catch{say('Could not autosave. Use File to download your project.')}},200)
}
function commit(){
 let data=serialize();
 if(latest!==data){if(latest)past.push(latest);latest=data;future=[];while(past.length>1&&(past.length>50||past.length*latest.length>29000000))past.shift();persist()}
 buttons()
}
function historyMove(from,to){
 if(!from.length||modal.open)return;
 to.push(latest);latest=from.pop();scene=JSON.parse(latest);
 if(!current())selected=scene.layers.at(-1)?.id||null;
 persist();restoreUI()
}
$('undo').onclick=()=>historyMove(past,future);$('redo').onclick=()=>historyMove(future,past);
let quiet;
function wake(){
 clearTimeout(quiet);$('desk').classList.remove('quiet');
 if(focus)quiet=setTimeout(()=>$('desk').classList.add('quiet'),2250)
}
function expand(){
 focus=!focus;document.body.classList.toggle('focus',focus);
 setIcon($('expand'),focus?'collapse':'expand');
 if(focus&&document.fullscreenEnabled)document.documentElement.requestFullscreen().catch(()=>{});
 if(!focus&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 zoomTo(1);wake()
}
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&focus)expand()});
$('expand').onclick=expand;
$('desk').addEventListener('pointermove',wake);$('desk').addEventListener('pointerdown',wake);
let touches=new Map(),pinch=0;
const span=()=>{let [a,b]=Array.from(touches.values());return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)};
area.onpointerdown=e=>{
 if(e.button!==0)return;
 area.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);
 if(touches.size>=2){pinch=span()/zoom;drag=null;return}
 let rect=art.getBoundingClientRect(),u=(e.clientX-rect.left)/rect.width,v=(e.clientY-rect.top)/rect.height;
 let ix=lastRender?.ids&&u>=0&&u<1&&v>=0&&v<1?lastRender.ids[Math.floor(v*lastRender.h)*lastRender.w+Math.floor(u*lastRender.w)]:0;
 let l=scene.layers[ix-1],pan=zoom>1||focus||e.shiftKey;
 if(!pan&&lastRender?.ids)select(l?.id||null);
 if(l||pan)drag={pan,l,x:l?.x,y:l?.y,a:e.clientX,b:e.clientY,px:panX,py:panY,w:rect.width};
 area.classList.add('moving')
};
area.onpointermove=e=>{
 if(!touches.has(e.pointerId))return;
 touches.set(e.pointerId,e);
 if(touches.size>=2){if(pinch)zoomTo(span()/pinch);return}
 if(!drag)return;
 let {pan,l,x,y,a,b,px,py,w}=drag,dx=e.clientX-a,dy=e.clientY-b;
 if(pan){panX=px+dx;panY=py+dy;arrange();return}
 if(Math.abs(dx)+Math.abs(dy)<3&&!drag.moved)return;drag.moved=true;
 let xx=x+dx*W/w/separation(scene,l.z)*100;
 l.x=Math.round(((xx+50)%100+100)%100-50);l.y=limit(Math.round(y+dy*W/w),-Math.min(1100,l.h-5),1099);
 all('#params input').forEach(el=>slideUI(el,l[el.dataset.key]));update(true)
};
area.onpointerup=area.onpointercancel=area.onlostpointercapture=e=>{
 touches.delete(e.pointerId);area.classList.remove('moving');if(drag?.moved){commit();update()}drag=null
};
document.addEventListener('keydown',e=>{
 if(modal.open||e.target.tagName==='SELECT')return;
 let k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){
  if(k==='z'||k==='y'){e.preventDefault();$(e.shiftKey||k==='y'?'redo':'undo').click()}
  if(k==='s'){e.preventDefault();saveProject()}return
 }
 if(k==='f'||(k==='escape'&&focus))expand()
});
function show(title,html){
 $('dialogBody').innerHTML='<div class="between dialogTop"><h2>'+escapeText(title)+'</h2><button data-i="close" aria-label="Close" id="close">'+icon('close')+'</button></div>'+html;
 $('close').onclick=cancelDialog;
 if(!modal.open)modal.showModal();modal.scrollTop=0
}
function cancelDialog(){if(beforeDialog){scene=JSON.parse(beforeDialog);beforeDialog=null;restoreUI()}modal.close()}
modal.addEventListener('cancel',e=>{e.preventDefault();cancelDialog()});
modal.onclick=e=>{if(e.target===modal)cancelDialog()};
function setScene(s){
 scene=s;selected=scene.layers.find(l=>l.kind==='bridge'||l.kind==='palace')?.id||scene.layers.at(-1)?.id||null;
 modal.close();commit();zoomTo(1);switchMode('stereo');restoreUI();$('list').scrollTop=0
}
$('scenes').onclick=()=>{
 show('Starter scenes','<p class="hint">Choose a scene to edit. Undo brings your previous project back.</p><div id="choices"></div>');
 presets.forEach((p,i)=>{
  let b=document.createElement('button');b.className='card';
  b.innerHTML='<div><strong>'+p.title+'</strong><span class="muted">'+p.desc+'</span></div>';
  let a=makeCanvas(288,176);a.className='thumb';b.prepend(a);b.onclick=()=>setScene(fresh(i,scene.viewing));
  $('choices').append(b);render(fresh(i,scene.viewing),a,{width:288})
 })
};
$('add').onclick=()=>{
 show('Add layer','<button class="outline wide import" id="upload">'+icon('upload')+'Import an image</button><div class="library"></div>');
 $('upload').onclick=()=>importArt(false);
 for(let k of Object.keys(motifs)){
  let b=document.createElement('button'),l=newLayer(k,Math.min(99,(current()?.z??48)+5));l.y=Math.round((H-l.h)/2);l.z=Math.min(100-l.amount,l.z,85);
  b.append(thumb(l,216,124),l.name);b.onclick=()=>{modal.close();addLayer(l);if(innerWidth<=620)window.scrollTo({top:0,behavior:'smooth'})};
  document.querySelector('.library').append(b)
 }
};
function rename(o,key){
 show(key==='name'?'Rename layer':'Rename project','<form id="renameForm"><input class="textInput" aria-label="Name" id="titleEdit" maxlength="40" required><div class="actions"><button class="primary">Rename</button></div></form>');
 $('titleEdit').value=o[key];$('titleEdit').select();
 $('renameForm').onsubmit=e=>{e.preventDefault();o[key]=$('titleEdit').value.trim()||o[key];modal.close();commit();restoreUI()}
}
function details(l,retain=false){
 if(!retain)beforeDialog=serialize();
 let choices={flat:'Flat layer',slope:'Receding surface',wave:'Rounded ridge',sphere:'Dome',luma:'Image brightness'};
 if(crystal.includes(l.kind))choices.turned='Turned chess piece';
 if(l.kind==='palace')choices.pavilion='Raised pavilion';
 if(l.kind==='town'||l.kind==='terrace')choices.town='Hillside & tower';
 if(['bridge','viaduct'].includes(l.kind))choices.masonry='Pillars & arch';
 if(l.map)choices.map='Imported depth map';
 show(l.name+' · Relief & color','<canvas id="sample" width="800" height="172"></canvas><label class="field">Depth profile<div class="select"><select id="profile">'+Object.entries(choices).map(([v,n])=>'<option value="'+v+'">'+n+'</option>').join('')+'</select></div></label>'+
 '<div id="relief">'+slider('amount','Relief',-50,100,l.amount,'%')+'</div><p class="hint" id="explain"></p>'+
 slider('hue','Hue',-180,180,l.hue,'°')+(l.src?slider('width','Object width',10,100,l.width,'%')+'<div id="seam">'+slider('blend','Blend edges',0,40,l.blend,'%')+'</div>':'')+
 '<div class="actions"><button id="map" class="outline">'+icon('upload')+'Depth map</button><div class="spacer"></div><button id="apply" class="primary">Apply</button></div>');
 $('sample').style.height='auto';$('sample').style.borderRadius='7px';
 $('profile').value=l.profile;
 function sample(){
  let c=$('sample').getContext('2d'),t=buildTile(l),w=800,h=172;
  c.fillStyle='#101116';c.fillRect(0,0,w,h);
  let tw=Math.min(266,172*t.w/t.h),th=tw*t.h/t.w;
  for(let i=-1;i<=1;i++)c.drawImage(t.canvas,200+(i-.5)*tw,(h-th)/2,tw,th);
  c.fillStyle='#101116';c.fillRect(400,0,400,h);
  let tmp=makeCanvas(t.w,t.h),d=tmp.getContext('2d'),a=d.createImageData(t.w,t.h);
  for(let i=0;i<t.ink.length;i++){a.data[i*4+3]=t.ink[i]>>>24;a.data[i*4]=a.data[i*4+1]=a.data[i*4+2]=limit(l.z+l.amount*t.relief[i]+(t.delta?.[i]||0),0,100)*2.55}
  d.putImageData(a,0,0);c.drawImage(tmp,600-tw*.5,(h-th)/2,tw,th);
  c.fillStyle='#44474e';c.fillRect(399,0,2,h);
  $('relief').hidden=l.profile==='flat';
  $('explain').textContent='Left shows the repeat. Right shows depth. White comes forward. '+(l.profile==='flat'?'Every point is at the same depth.':'Relief adds to base depth, capped at 100%.')+(l.src?' Use 100% width for a continuous strip.':'');
  if($('seam'))$('seam').hidden=l.width<100||l.profile==='map';
 }
 function edit(){sample();update(true)}
 $('profile').onchange=()=>{l.profile=$('profile').value;if(l.profile==='map')l.blend=0;if(!l.amount)l.amount=12;slideUI(document.querySelector('#relief input'),l.amount);if(l.src)slideUI(document.querySelector('#seam input'),l.blend);edit()};
 all('#modal input[type=range]').forEach(el=>{slideUI(el);el.oninput=()=>{l[el.dataset.key]=+el.value;slideUI(el);edit()}});
 $('map').onclick=()=>importArt(true);
 $('apply').onclick=()=>{beforeDialog=null;modal.close();commit();restoreUI()};sample()
}
function importArt(asMap){
 let input=$('imageInput');input.value='';
 input.onchange=async()=>{
  try{
   let file=input.files[0];if(!file)return;
   let url=await new Promise((resolve,reject)=>{let reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});
   if(!validImg(url))throw Error();
   await loadImage(url);let img=images.get(url);
   if(Math.max(img.width,img.height)>1600){
    let k=1600/Math.max(img.width,img.height),a=makeCanvas(Math.max(1,img.width*k),Math.max(1,img.height*k));
    a.getContext('2d').drawImage(img,0,0,a.width,a.height);images.delete(url);url=a.toDataURL('image/png');await loadImage(url)
   }
   if(!modal.open)return;
   if(asMap){let l=current();Object.assign(l,{map:url,mapid:uid(),profile:'map',amount:18,blend:0});details(l,true);update();return}
   let l=newLayer('image',Math.min(86,(current()?.z??50)+6),0,0,250,file.name.replace(/\.[^.]+$/,'').slice(0,38));
   l.src=url;l.h=limit(Math.round(img.height/img.width*separation(scene,l.z)),18,1100);l.y=Math.round((H-l.h)/2);
   modal.close();addLayer(l);details(l)
  }catch{cancelDialog();say('Choose a valid PNG, JPEG or WebP image.')}
 };input.click()
}
function validImg(v){return typeof v==='string'&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(v)}

function download(blob,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function filename(){return scene.title.replace(/[^a-zA-Z0-9_-]+/g,'-')||'Parallax'}
function saveProject(){download(new Blob([serialize()],{type:'application/json'}),filename()+'.json');modal.close()}
$('files').onclick=()=>{
 show('Project','<p class="hint">Changes save in this browser. Download a project to keep a copy with your images and settings.</p>'+
 [['change','edit','Rename project'],['save','download','Download project (.json)'],['open','folder','Open project'],['browse','layers','Starter scenes & blank canvas']].map(([id,i,t])=>'<button style="justify-content:start;height:44px" class="wide" id="'+id+'">'+icon(i)+t+'</button>').join(''));
 $('change').onclick=()=>rename(scene,'title');$('save').onclick=saveProject;$('browse').onclick=$('scenes').onclick;
 $('open').onclick=()=>{$('projectInput').value='';$('projectInput').click()}
};
function validate(s){
 s=Object.fromEntries(['title','sky','pitch','range','viewing','layers'].map(k=>[k,s[k]]));
 s.viewing=s.viewing==='parallel'?'parallel':'cross';
 let valid=(x,lo,hi)=>Number.isFinite(x)&&x>=lo&&x<=hi;
 if(typeof s.title!=='string'||!Array.isArray(s.sky)||s.sky.length!==2||!s.sky.every(v=>/^#[0-9a-f]{6}$/i.test(v))||!valid(s.pitch,150,480)||!valid(s.range,0,42)||!Array.isArray(s.layers))throw Error();
 let used=new Set();
 for(let l of s.layers){
  if(typeof l.name!=='string'||typeof l.id!=='string'||used.has(l.id)||!/^\w+$/.test(l.id))throw Error();
  used.add(l.id);
  if(!(Object.hasOwn(motifs,l.kind)||l.kind==='image'&&validImg(l.src))||l.src&&!validImg(l.src)||l.map&&!validImg(l.map)||l.paint&&!validImg(l.paint))throw Error();
  if(!valid(l.z,0,100)||!valid(l.x,-50,50)||!valid(l.y,-1100,1099)||!valid(l.h,18,1600)||!valid(l.hue,-180,180)||!valid(l.amount,-50,100)||!valid(l.width,10,100)||!valid(l.blend,0,40)||!valid(l.seed,0,1e9)||!['map','flat','slope','wave','sphere','turned','town','masonry','pavilion','luma'].includes(l.profile))throw Error();
 }
 return s
}
$('projectInput').onchange=async e=>{
 let f=e.target.files[0];if(!f)return;
 try{
  let s=validate(JSON.parse(await f.text()));await prepare(s);rasterCache.clear();setScene(s)
 }catch{cancelDialog();say('This file could not be opened as a Parallax project.')}
};
$('export').onclick=()=>{
 show('Export image','<label class="field">Image<div class="select"><select id="kind"><option value="stereo">Stereogram</option><option value="depth">Depth map</option></select></div></label><label class="field">PNG resolution<div class="select"><select id="res"><option value="1800">1800 × 1100 px</option><option value="3600" selected>3600 × 2200 px</option><option value="900">900 × 550 px</option></select></div></label><label class="check" id="include"><input type="checkbox" id="marks"><b></b>Include focus dots</label><p class="hint">The full image is exported regardless of zoom. View it at a comfortable size for '+(scene.viewing==='parallel'?'parallel':'cross-eyed')+' viewing.</p><div class="actions"><button id="png" class="primary">'+icon('download')+'Download PNG</button></div>');
 $('marks').checked=$('dots').checked;$('kind').onchange=()=>{$('include').hidden=$('kind').value==='depth'};
 $('png').onclick=async()=>{
  let width=+$('res').value,kind=$('kind').value,marks=$('marks').checked,a=makeCanvas(width,width*H/W);
  let btn=$('png');btn.disabled=true;btn.textContent='Rendering…';
  await new Promise(r=>setTimeout(r,50));
  try{
   render(scene,a,{mode:kind,width,guides:marks,quality:width===3600?2:1});
   const blob=await new Promise(r=>a.toBlob(r,'image/png'));if(!blob)throw Error();
   download(blob,filename()+'-'+(kind==='stereo'&&scene.viewing==='parallel'?'parallel':kind)+'.png');modal.close();say('PNG ready')
  }catch{modal.close();say('Could not render. Try a smaller resolution.')}
 }
};
$('guide').onclick=()=>{
 show('How to see and build depth','<h3>Find the third dot</h3><p>Start in Stereo. Focus in front of the screen for Cross-eyed or look into the distance through the picture for Parallel. Let the two dots become three, with a single sharp one in the middle. Hold your gaze and explore the scene. If they stay too far apart, reduce zoom or repeat width. On a phone, try full screen in landscape.</p>'+
 '<h3>Build a continuous scene</h3><p>Tap a layer or drag its artwork. Depth runs from 0% at the back to 100% at the front. The list sorts itself as you change depth. In Palace Gardens, try hiding the palace to see behind it. Switch it back on and move it forward.</p>'+
 '<p>Each layer is a repeating strip. In this scene, a '+Math.round(separation(scene,100))+' px repeat on the nearest plane becomes '+Math.round(separation(scene,0))+' px on the farthest plane. The spacing tells your eyes how far away the object is. A strip whose left and right ends match becomes one continuous building.</p>'+
 '<h3>Add your own details</h3><p>Import a transparent PNG for a free-standing object. For a wall, use a tile at full width and blend the edges. In Relief & color you can give a layer a slope or rounded profile, or supply a grayscale depth map aligned to the same image. White adds the most depth. Keep relief small at first.</p>'+
 '<h3>Paint the details</h3><p>Choose Paint depth. Brush over a window, a tree or a roof to lift or recess it in every copy. Cut out a section to show the layers behind it. Strokes wrap around the left and right edges.</p><h3>Check your work</h3><p>Depth shows nearby surfaces in white. Wiggle previews the separation with motion. Reduce depth range if the scene is hard to fuse. Use Fit to drag layers and zoom in to pan. In full screen, tap to reveal controls.</p>'+
 '<p class="hint">F toggles full screen. Ctrl or ⌘ with Z undoes, Shift Z redoes, and S saves a project.</p>')
};
async function start(){
 try{let s=localStorage.getItem('parallax3');if(s){let obj=validate(JSON.parse(s));await prepare(obj);scene=obj;selected=scene.layers.find(l=>l.kind==='bridge'||l.kind==='palace')?.id||scene.layers.at(-1)?.id||null}}catch{}
 latest=serialize();switchMode('stereo');restoreUI()
}
start();

function paintDepth(l){
 show('Paint depth · '+l.name,'<p class="hint">Paint one repeat. Red lifts a surface, blue pushes it back, and green cuts through to the layer behind. Restore removes brush marks.</p>'+
  '<div class="paintTools">'+['Lift','Recess','Cut out','Restore'].map((n,i)=>'<button data-brush="'+i+'">'+n+'</button>').join('')+'</div>'+
  '<canvas id="paintSurface" aria-label="Draw depth on one repeat"></canvas><div class="paintSliders">'+slider('radius','Brush size',1,42,10,'%')+slider('force','Depth change',1,25,8,'%')+'</div>'+
  '<div class="paintFooter"><label class="check"><input type="checkbox" id="seeZ"><b></b>Depth</label><div class="spacer"></div><button id="wipe">Clear</button><button id="stepback" class="outline">Undo</button><button class="primary" id="saveInk">Apply</button></div>');
 let tile=buildTile({...l,paint:null,paintid:null}),{w,h,ink,relief}=tile;
 let surface=$('paintSurface'),d=surface.getContext('2d'),mask=makeCanvas(w,h),ctx=mask.getContext('2d',{willReadFrequently:true});
 surface.width=w;surface.height=h;surface.style.width='min(100%,'+(42*w/h)+'dvh)';
 if(l.paint)ctx.drawImage(images.get(l.paint),0,0,w,h);
 let pastInk=[],pen=0,point,prevFrame=0,changed=!!l.paint;
 const tools=all('[data-brush]'),[size,force]=all('.paintSliders input');
 function choose(i){
  pen=i;tools.forEach((b,n)=>b.classList.toggle('chosen',i===n));
  force.disabled=i>=2;force.parentElement.style.opacity=i>=2?.35:1
 }
 tools.forEach((b,i)=>b.onclick=()=>choose(i));choose(0);
 for(let e of [size,force]){slideUI(e);e.oninput=()=>slideUI(e)}
 function preview(){
  d.clearRect(0,0,w,h);
  if($('seeZ').checked){
   let a=ctx.getImageData(0,0,w,h).data,b=d.createImageData(w,h);
   for(let i=0;i<w*h;i++){
    let j=i*4,o=a[j+3]/255;
    b.data[j]=b.data[j+1]=b.data[j+2]=(l.z+relief[i]*l.amount+o*(a[j]-a[j+2])/10)*2.55;
    b.data[j+3]=(ink[i]>>>24)*(1-o*a[j+1]/255)
   }
   d.putImageData(b,0,0)
  }else{
   d.drawImage(tile.canvas,0,0);d.globalAlpha=.62;d.drawImage(mask,0,0);d.globalAlpha=1
  }
  $('stepback').disabled=!pastInk.length;
 }
 const saveStep=()=>{pastInk.push({data:ctx.getImageData(0,0,w,h),changed});if(pastInk.length>12)pastInk.shift()};
 $('seeZ').onchange=preview;
 $('stepback').onclick=()=>{let step=pastInk.pop();ctx.putImageData(step.data,0,0);changed=step.changed;preview()};
 $('wipe').onclick=()=>{saveStep();ctx.clearRect(0,0,w,h);changed=false;preview()};
 function stroke(e){
  let rect=surface.getBoundingClientRect(),x=(e.clientX-rect.left)*w/rect.width,y=(e.clientY-rect.top)*h/rect.height;
  let value=force.value*10;
  ctx.lineWidth=w*size.value/100;ctx.lineCap='round';
  ctx.strokeStyle=['rgb('+value+',0,0)','rgb(0,0,'+value+')','#00ff00','#000'][pen];
  ctx.globalCompositeOperation=pen===3?'destination-out':'source-over';
  for(let dx of [-w,0,w]){
   ctx.beginPath();ctx.moveTo((point?.x??(x-.01))+dx,point?.y??y);ctx.lineTo(x+dx,y);ctx.stroke()
  }
  ctx.globalCompositeOperation='source-over';changed=true;point={x,y};
  cancelAnimationFrame(prevFrame);prevFrame=requestAnimationFrame(()=>{if($('paintSurface')===surface)preview()})
 }
 surface.onpointerdown=e=>{if(e.button||point)return;surface.setPointerCapture(e.pointerId);saveStep();stroke(e)};
 surface.onpointermove=e=>{if(point&&surface.hasPointerCapture(e.pointerId))stroke(e)};
 surface.onpointercancel=surface.onpointerup=surface.onlostpointercapture=()=>{point=null};
 $('saveInk').onclick=async()=>{
  let url=changed?mask.toDataURL('image/png'):null;
  await loadImage(url);if(!modal.open)return;
  l.paint=url;l.paintid=changed?uid():null;
  modal.close();commit();restoreUI()
 };
 preview()
}

