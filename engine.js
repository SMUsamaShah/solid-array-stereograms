const W=1800,H=1100, limit=(v,l,h)=>Math.min(h,Math.max(l,v));
const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
const uid=()=>Math.random().toString(36).slice(2,12);
const crystal=['king','rook','pawn','bishop'];
function newLayer(kind,z=55,y=400,x=0,h=motifs[kind]?.[2]||220,name){
 let [profile,amount]=({
  skyline:['slope',5],terrace:['town',9],palace:['pavilion',6],grove:['slope',8],plaza:['slope',19],bridge:['masonry',7],viaduct:['masonry',6],sea:['slope',45],town:['town',11],garden:['wave',4],clouds:['wave',3],
  board:['slope',86],balls:['sphere',15],balloon:['sphere',8],mountain:['slope',8],island:['slope',12],snow:['slope',12],
  rook:['turned',8],bishop:['turned',8],pawn:['turned',10],king:['turned',10],boat:['wave',4]
 })[kind]||['flat',0];
 return {id:uid(),kind,name:name||motifs[kind]?.[0]||'Image',z,x,y,h,profile,amount,hue:0,seed:45,hidden:false,width:100,blend:0}
}
const presets=[
 {title:'Sunlit Riviera',desc:'A coastal town with a continuous stone arcade',sky:['#177ec4','#ffefc1'],pitch:320,range:29,
 layers:[['clouds',3,46,-5,214,'Cloud banks'],['gulls',11,97,43,75],['mountain',13,236,35,245,'Distant peaks'],['sea',20,458,0,663,'Turquoise sea'],['town',28,302,0,321,'Hillside village'],['boat',57,587,28,146],['bridge',77,710,0,399],['garden',94,976,50,153,'Flower garden']]},
 {title:'Palace Gardens',desc:'A joined palace façade with gardens and distant rooftops',sky:['#3476b9','#ffdeb4'],pitch:331,range:31,
 layers:[['clouds',2,22,26,190],['gulls',8,70,-18,87],['mountain',10,165,-14,225],['skyline',20,235,27,236,'Distant city'],['grove',33,391,0,172],['dome',45,199,-14,377],['terrace',47,384,17,287,'Rooftops'],['grove',58,552,18,168],['plaza',80,878,0,304],['palace',74,626,0,252],['pine',86,770,-42,161],['garden',96,1001,-5,152]]},
 {title:'Royal Gambit',desc:'Sculpted chess pieces on a receding board',sky:['#100f21','#c18059'],pitch:335,range:27,
 layers:[['stars',2,5,0,430],['board',8,358,0,747],['king',26,99,0,411],['bishop',43,315,45,335],['rook',59,523,-9,268],['pawn',77,722,39,225]]},
 {title:'Alpine Crossing',desc:'Balloons, snowfields and a lake viaduct',sky:['#3066a9','#ffd99a'],pitch:307,range:26,
 layers:[['clouds',2,65,37,190],['snow',10,270,-10,363],['sea',24,555,0,550],['island',25,366,15,256],['balloon',47,82,-8,262],['viaduct',68,639,-5,267],['pine',85,827,14,277],['garden',94,960,0,167]]},
 {title:'New scene',desc:'Start with an empty sky',sky:['#347fb9','#d6ebef'],pitch:320,range:26,layers:[]}
];
const fresh=(i,viewing='cross')=>({...presets[i],viewing,sky:[...presets[i].sky],layers:presets[i].layers.map(a=>newLayer(...a))});
const rasterCache=new Map(),images=new Map();
function loadImage(url){
 if(!url||images.has(url))return Promise.resolve();
 let img=new Image();img.src=url;
 return img.decode().then(()=>images.set(url,img))
}
function prepare(scene){return Promise.all(scene.layers.flatMap(l=>[loadImage(l.src),loadImage(l.map),loadImage(l.paint)]))}
function buildTile(l,res=1){
 const {kind:k,seed,profile:p,hue}=l;
 let key=[k,seed,p,hue,res,l.width,l.blend,l.src?l.id:'',p==='map'?l.mapid:'',l.paintid||''].join('/');
 let old=rasterCache.get(key);if(old)return old;
 let im=images.get(l.src);
 let w=Math.round(600*res),h=Math.round((im?limit(im.height/im.width*420,160,1100):motifs[k][1])*1.42*res);
 let canvas=makeCanvas(w,h),c=canvas.getContext('2d',{willReadFrequently:true});
 if(k==='image'){
  let ww=w*l.width/100,xx=(w-ww)/2;
  c.drawImage(im,xx,0,ww,h);
  // Equal-power edge blending on a circular shift when requested.
  if(l.blend>0&&l.width===100){
   let b=Math.round(w*l.blend/100),raw=c.getImageData(0,0,w,h),src=raw.data;
   let out=c.createImageData(w-b,h),dst=out.data;
   for(let j=0;j<h;j++)for(let i=0;i<w-b;i++){
    let s=4*(j*w+i),d=4*(j*(w-b)+i),u=Math.min(1,i/b),f=u*u*(3-2*u);
    for(let t=0;t<4;t++)dst[d+t]=f===1?src[s+t]:src[s+t]*f+src[s+t+(w-b)*4]*(1-f)
   }
   let tmp=makeCanvas(w-b,h);tmp.getContext('2d').putImageData(out,0,0);c.clearRect(0,0,w,h);c.drawImage(tmp,0,0,w,h)
  }
 }else{
  c.scale(w/400,h/motifs[k][1]);painter(c,seed)(k);c.resetTransform()
 }
 if(hue){
  let dst=makeCanvas(w,h),ctx=dst.getContext('2d',{willReadFrequently:true});ctx.filter='hue-rotate('+hue+'deg)';ctx.drawImage(canvas,0,0);canvas=dst;c=ctx
 }
 let rgba=c.getImageData(0,0,w,h).data,ink=new Uint32Array(rgba.buffer),relief=new Float32Array(w*h);
 if(p==='map'&&images.has(l.map)){
  let d=makeCanvas(w,h).getContext('2d');d.drawImage(images.get(l.map),w*(1-l.width/100)/2,0,w*l.width/100,h);
  let a=d.getImageData(0,0,w,h).data;for(let i=0;i<ink.length;i++)relief[i]=a[i*4+1]/255
 }else if(p!=='flat'){
  for(let j=0;j<h;j++){
   let v=j/h,row=j*w,rad=.5;
   if(p==='turned'){
    let a=0;while(a<w/2&&rgba[(row+a)*4+3]<200)a++;
    rad=Math.max(.05,.5-a/w)
   }
   for(let i=0;i<w;i++){
    let u=i/w,dx=(u-.5)*2,dy=(v-.5)*2,q=0;
    switch(p){
     case 'slope':q=v;break;
     case 'wave':q=.5+.5*Math.cos(2*Math.PI*(u-.43));break;
     case 'sphere':q=Math.sqrt(Math.max(0,1-(dx*l.width**-1*100)**2-dy*dy));break;
     case 'turned':q=Math.sqrt(Math.max(0,rad*rad-dx*dx/4))/.35;break;
     case 'town':q=.24+.64*Math.max(0,(v-.41)/.59)+Math.max(0,.17-Math.abs(u-.39)*1.25)+.035*Math.sin(u*6.28*6)**2;break;
     case 'pavilion':q=(.25+.56*Math.min(1,Math.max(0,(.24-Math.abs(u-.5))*13))+.1*Math.cos(16*Math.PI*u));break;
     case 'masonry':{
      let d=Math.min(u,1-u),y=v*motifs[k][1]-(k==='bridge'?70:0);
      let rim=y<=274?Math.hypot((u-.5)*400,y-274):Math.abs(u-.5)*400;
      q=.25+.55*Math.max(0,1-d*8)-.25*Math.min(1,Math.max(0,(151-rim)/27))+.18*(y>55&&y<94?1:0)+.16*v;break}
     case 'luma':q=(rgba[(row+i)*4]*.299+rgba[(row+i)*4+1]*.587+rgba[(row+i)*4+2]*.114)/255;break
    }
    relief[row+i]=q
   }
  }
 }
 let delta=null;
 if(l.paint&&images.has(l.paint)){
  let d=makeCanvas(w,h).getContext('2d');d.drawImage(images.get(l.paint),0,0,w,h);
  let a=d.getImageData(0,0,w,h).data;delta=new Float32Array(ink.length);
  let mask=c.createImageData(w,h);
  for(let i=0;i<ink.length;i++){
   let j=4*i,opacity=a[j+3]/255;
   delta[i]=opacity*(a[j]-a[j+2])/10;
   rgba[j+3]*=1-opacity*a[j+1]/255
  }
  mask.data.set(rgba);c.putImageData(mask,0,0);
 }
 let tile={w,h,canvas,ink,relief,delta};
 if(rasterCache.size>=24)rasterCache.delete(rasterCache.keys().next().value);
 if(res===1)rasterCache.set(key,tile);
 return tile
}
// Use the same end separation ratio as the solid camera for parallel viewing.
function separation(s,z){
 if(s.viewing==='parallel')return s.pitch*(1-s.range/(600-2*s.range)*z/100);
 return s.pitch*(1-s.range*.01*(1-z/100))
}
function drawGuides(ctx,s,w,displayWidth=w){
 let x=w/2,d=separation(s,6)*w/W/2,b=w*Math.max(1/300,2.35/displayWidth);
 ctx.save();
 for(let a of [x-d,x+d]){ctx.beginPath();ctx.arc(a,w*.018,b,0,Math.PI*2);ctx.fillStyle='#111726';ctx.fill();ctx.strokeStyle='#ffffff';ctx.lineWidth=b*.38;ctx.stroke()}
 ctx.restore()
}
// Parameterize each surface by periodic coordinate u. Project period n at
// x = center + (n+u)*separation(z). Adjacent projections differ by exactly
// separation(z) even on curved surfaces. Nearer samples win at folds.
function render(s,canvas,{width=1800,mode='stereo',angle=0,guides=false,hit=false,quality=1}={}){
 let w=width,h=Math.round(w*H/W),sc=w/W;
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 let c=canvas.getContext('2d',{willReadFrequently:true}),g=c.createLinearGradient(0,0,0,h*(s.layers.some(l=>['town','terrace'].includes(l.kind))?.49:.85));
 g.addColorStop(0,s.sky[0]);g.addColorStop(1,s.sky[1]);c.fillStyle=g;c.fillRect(0,0,w,h);
 const pic=c.getImageData(0,0,w,h),pack=new Uint32Array(pic.data.buffer),buf=new Float32Array(w*h).fill(-1),ids=hit?new Uint16Array(w*h):null;
 const pitch=s.pitch*sc,parallel=s.viewing==='parallel';
 const gain=parallel?-pitch*s.range/(600-2*s.range)/100:pitch*s.range/10000;
 const far=parallel?pitch:pitch*(1-s.range/100),minPitch=Math.min(far,far+gain*100);
 let count=Math.ceil((w*.5+sc*38)/minPitch)+2;
 let ordered=s.layers.map((l,i)=>[l,i]).filter(([l])=>!l.hidden).sort((a,b)=>a[0].z-b[0].z);
 for(let [l,index] of ordered){
  let tile=buildTile(l,quality),{w:m,h:rows,ink,relief,delta}=tile;
  let left=new Float64Array(m+1),step=new Float64Array(m+1),zz=new Float64Array(m+1);
  let lo=Math.max(0,Math.round(l.y*sc)),hi=Math.min(h,Math.round((l.y+l.h)*sc)),offset=l.x/100-.5;
  let amp=l.amount,base=l.z;
  for(let j=lo;j<hi;j++){
   let start=limit(Math.floor(((j+.5)/sc-l.y)*rows/l.h),0,rows-1)*m,idx=j*w;
   for(let i=0;i<=m;i++){
    let ix=start+(i===m?0:i),z=Math.min(100,Math.max(0,base+amp*relief[ix]+(delta?delta[ix]:0)));
    zz[i]=z;step[i]=far+gain*z;left[i]=w*.5+(offset+i/m)*step[i]+angle*sc*z*.32
   }
   for(let n=-count;n<=count;n++){
    if(n!==0&&Math.abs(n+offset+.5)>(w*.5+sc*38)/minPitch+.5)continue;
    let x0=left[0]+n*step[0],a=Math.round(x0);
    for(let i=0;i<m;i++){
     let x1=left[i+1]+n*step[i+1],b=Math.round(x1);
     if(b>a&&b>0&&a<w){
      let col=ink[start+i],alpha=col>>>24;
      if(alpha>0){
       let slope=(zz[i+1]-zz[i])/(x1-x0);
       for(let x=Math.max(0,a),to=Math.min(b,w);x<to;x++){
        let t=idx+x,z=zz[i]+(x+.5-x0)*slope;
        if(z+.00001<buf[t])continue;
        if(alpha===255)pack[t]=col;
        else{
         let k=4*t,f=alpha/255;
         for(let u=0;u<3;u++)pic.data[k+u]=pic.data[k+u]*(1-f)+((col>>>(8*u))&255)*f
        }
        if(alpha>105){buf[t]=z;if(ids)ids[t]=index+1}
       }
      }
     }
     a=b;x0=x1
    }
   }
  }
 }
 if(mode==='depth'){
  for(let i=0;i<buf.length;i++){let v=Math.round(Math.max(0,buf[i])*2.55);pack[i]=0xff000000|v*65793}
 }
 c.putImageData(pic,0,0);
 if(guides&&mode==='stereo')drawGuides(c,s,w,hit?(canvas.clientWidth||w):w);
 return {ids,w,h}
}

