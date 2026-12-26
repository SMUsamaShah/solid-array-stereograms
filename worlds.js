'use strict';
// Each asset has its own local pivot and is available in the object palette.
// Continuous structures run exactly from x = -50 to +50 in model space.
function ParallaxWorlds({TAU,RAD,rand,pick,mul,clamp,tree,frustum,pane,brass,gold,steel,ivory,onyx,
 STONE,GOLD,STEEL,GLASS,GRASS,LEAF,SLATE,MARBLE,WATER,WOOD,PORCELAIN,TILE,PLAIN,PEARL,CRYSTAL,GLOW}){
 const {sin,cos,PI}=Math,scenes=[],catalog={},models={};
 const asset=(id,title,color,model)=>{catalog[id]=[title,color];models[id]=model};
 const sides=[-1,1],sea=18,foam=19,coral=20;
 function placed(g,x,y,z,angle,make,tilt=0,roll=0,s=1){
  const start=g.end;make();g.transform(start,x,y,z,s,s,s,angle,tilt,roll)
 }
 function rock(g,x,y,z,w,h,d,c){
  const rings=[[0,1],[.64,.89],[1,.55]],n=8;
  let last;
  for(let [v,r] of rings){
   let loop=[];
   for(let i=0;i<n;i++){
    const a=i*TAU/n,q=r*(.85+.3*rand());
    loop.push([x+w*q*cos(a),y+h*(v+rand()*.15),z+d*q*sin(a)])
   }
   for(let i=0;i<n;i++){
    let j=(i+1)%n;
    if(last)g.quad(last[i],loop[i],loop[j],last[j],mul(c,.73+rand()*.43));
    if(v===1)g.tri(loop[i],[x,y+h*1.15,z],loop[j],mul(c,1.12))
   }
   last=loop
  }
 }
 function pine(g,x,y,z,h,c){
  g.rod([x,y,z],[x,y+h*.93,z],.046*h,0x4e3540,WOOD,6,.013*h);
  for(let i=0;i<4;i++){
   const r=h*(.245-.041*i);
   g.cyl(x,y+h*(.15+.17*i),z,r,h*.38,mul(c,.82+i*.11),LEAF,7,.05)
  }
 }
 // Lantern Tide
 const red=0xd63223,ink=0x222038,saffron=0xffad37;
 function lantern(g,x,y,z,r){
  g.turn(x,z,[[0,y-1.27*r],[r*.49,y-1.27*r],[r*.49,y-r,saffron,GLOW],[r*.88,y-.72*r],[r,y-.2*r],
   [r,y+.2*r],[r*.88,y+.72*r],[r*.49,y+r,ink,STEEL],[r*.49,y+1.28*r],[0,y+1.28*r]],saffron,GLOW,12,true);
  g.cyl(x,y-r*1.28,z,r*.49,r*.29,ink,STEEL,10);
  if(!g.lod)for(let j=-1;j<=1;j++)g.cyl(x,y+r*j*.42,z,(j?.978:1.006)*r,.064*r,0xdc4922,WOOD,12)
 }
 asset('lagoon','Tidal inlet','#146877',(g,c)=>{
  for(let z=-345;z<315;z+=40)g.quad([-50,0,z+40],[50,0,z+40],[50,0,z],[-50,0,z],c,sea)
 });
 asset('dawn','Sun disc','#fff1b4',(g,c)=>g.ball(0,0,0,23,23,22,c,GLOW,48));
 asset('snowpeak','Snow ridge','#514871',(g,c)=>{
  // Folded slopes, an irregular snow line and a long fluted summit.
  const n=40;
  for(let i=0;i<n;i++){
   const slope=t=>{
    const x=t*100/n-50,f=1-Math.abs(x)/50;
    const h=9+48*Math.min(1,(f/.87)**1.48)+sin(x*.53)+.54*sin(.8*x),z=4*sin(x*.33)+cos(x*.52)*2;
    return [[x,-4,19+z],[x,h*.47,11+z],[x,h*.74+3*sin(x*1.7),z],[x,h,-12]]
   };
   const a=slope(i),b=slope(i+1);
   for(let j=0;j<3;j++){
    const v=Math.abs(i-20)<8&&j===2?0xfff4eb:mul(c,(.78+.13*j)*(.93+.22*rand()));
    g.tri(a[j],b[j],b[j+1],v);g.tri(a[j],b[j+1],a[j+1],mul(v,.83))
   }
  }
 });
 asset('shores','Pine islands','#33485a',(g,c)=>{
  for(let i=0;i<14;i++){
   const x=i*100/14-49,h=7+6*sin(x*.115)+rand()*3;
   rock(g,x,-3,0,9,h+3,12,c);
   for(let k=-1;k<2;k++)pine(g,x+k*2.6,h-2,rand()*6,6+rand()*14,pick([0x143539,0x214045,0x204e50]))
  }
 });
 // Sweep each eave upward at its corners. Join the ribs at the hip.
 function eaves(g,y,w,h,c){
  for(let side=0;side<4;side++)placed(g,0,y,0,side*PI/2,()=>{
   function edge(t,d){
    const r=w*(1-.64*d);
    return [t*r,h*d*d+Math.abs(t)**4*w*.16*(1-d),r]
   }
   for(let i=-8;i<8;i++){
    let t=i/8,u=t+.125;
    for(let j=0;j<4;j++){
     let a=edge(t,j/4),b=edge(u,j/4),p=edge(t,(j+1)/4),q=edge(u,(j+1)/4);
     g.tri(a,b,p,c,SLATE);g.tri(p,b,q,mul(c,1.07),SLATE);
     if(i===-8||!g.lod)g.rod(a,p,i===-8?.37:.12,i===-8?gold:0x738298,i===-8?GOLD:STEEL,4);
     if(!j){
      g.rod(a,b,.49,0x17172c,STEEL,6);g.rod([a[0],a[1]-.57,w],[b[0],b[1]-.57,w],.21,gold,GOLD,5)
     }
    }
   }
   for(let i=-4;i<=4;i++)g.rod([i*w/6,-2,w*.55],[i*w/6,0,w*.88],.43,red,WOOD)
  })
 }
 asset('pagoda','Five-storey pagoda','#c23928',(g,c)=>{
  rock(g,0,-3,0,30,9,25,0x52495b);
  frustum(g,0,2,0,41,39,8,32,30,0x8e7e82,STONE);
  for(let i=0;i<5;i++){
   const y=10+i*16,w=14-1.35*i;
   g.box(0,y,0,2*w,14,2*w,0x371e36,WOOD);
   g.box(0,y+.5,0,2*w+7,1.48,2*w+7,c,WOOD);
   for(let a=0;a<4;a++)placed(g,0,y,0,a*PI/2,()=>{
    for(let j=-2;j<=2;j++){
     const x=j*w*.48;
     g.box(x,1,w+.25,.95,13,.96,c,WOOD);
     g.cyl(x,1,w+3,.24,4,c,WOOD,6);g.ball(x,5.1,w+3,.42,.6,.42,gold,GOLD,6);
     if(j===2)continue;
     const p=x+w*.24;
     g.box(p,3,w+.11,w*.34,6,.16,(j+i)%3?0xffb354:0xe97438,GLOW);
     g.box(p,3,w+.27,.24,6,.2,ink);
     for(const l of [5,7])g.box(p,l,w+.22,w*.37,.23,.24,ink)
    }
    for(const k of [2.7,4.3])g.box(0,k,w+3,2*w+.5,.37,.48,c);
    g.box(0,10,w+.6,2*w+4,1.2,1.75,c,WOOD);
    for(let j of sides)lantern(g,j*(w+2),9,w+2,1.1)
   });
   eaves(g,y+13,w+7,i===4?10:6,0x30374e)
  }
  g.cyl(0,96,0,.85,20,brass,GOLD,10,.24);
  for(let k=0;k<8;k++)g.cyl(0,96+k*1.85,0,3.1-k*.27,1,gold,GOLD,12,.61);
  g.ball(0,114,0,1,2,1,gold,GOLD,8)
 });
 asset('blossom','Flowering cherry','#fd8ea6',(g,c)=>{
  rock(g,0,-3,0,22,7,16,0x46374b);
  const wood=0x492539;
  g.rod([-1,1,0],[2,18,0],2.1,wood,WOOD,8,1.25);
  for(let i=0;i<10;i++){
   const x=sin(i*2.4)*(i?10+rand()*9:0),y=33-Math.abs(x)*.6+5*rand(),z=cos(i*2.4)*9;
   const a=[x*.72,y*.68,z*.6];
   g.rod([1,10+i*.61,0],a,.96,wood,WOOD,6,.56);
   g.rod(a,[x,y,z],.57,wood,WOOD,6,.16);
   for(let j=0;j<8;j++){
    const t=j*2.4,r=rand()*5.9;
    g.ball(x+cos(t)*r,y+rand()*5,z+sin(t)*r,3.8+rand()*2,3.6,4.2,mul(c,.76+rand()*.59),LEAF,8)
   }
  }
 });
 asset('torii','Floating torii','#e7371c',(g,c)=>{
  for(let s of sides){
   let x=s*18;
   g.cyl(x,-2,0,2.52,49,c,WOOD,24,1.84);
   for(const [y,r,h,v] of [[0,2.74,7,ink],[7,2.63,.5,gold],[36,2.26,1,ink],[45,2.34,.83,brass]])g.cyl(x,y,0,r,h,v,v===gold?GOLD:WOOD,24);
   for(let j of sides){
    g.cyl(x,0,j*7,1.23,13,c,WOOD,12);g.cyl(x,0,j*7,1.31,3,ink,STEEL,12);
    g.box(x,11,0,1.65,2.2,18,c,WOOD)
   }
   g.rod([x*.68,36,0],[x*.68,30,0],.16,ink);lantern(g,x*.68,29,0,1.77)
  }
  g.box(0,35,0,53,3,2.8,c,WOOD);g.box(0,37,0,5,10,2.9,c);
  g.box(0,38,1.6,4.5,7,.75,gold,GOLD);g.box(0,38.43,2.02,3.7,6.2,.31,ink);
  for(let i=0;i<3;i++)g.ball(0,39.67+i*1.9,2.32,.48,.65,.19,gold,GOLD,8);
  for(let i=-15;i<15;i++)for(const [y,r,h,v] of [[46,3,2.5,c],[48.5,3.7,.5,gold],[49,4.9,2.65,ink]]){
   let a=i*2,b=a+2,F=(x,d,t)=>[x,y+(x/30)**4*4.15+t,d*r];
   for(let d of sides)g.quad(F(a,d,0),F(b,d,0),F(b,d,h),F(a,d,h),v,WOOD);
   g.quad(F(a,1,h),F(b,1,h),F(b,-1,h),F(a,-1,h),v,WOOD);
   g.quad(F(a,1,0),F(a,-1,0),F(b,-1,0),F(b,1,0),v,WOOD);
   if(i===-15||i===14){let x=i<0?a:b;g.quad(F(x,1,0),F(x,-1,0),F(x,-1,h),F(x,1,h),gold,GOLD)}
  }
 });
 asset('lights','Floating lanterns','#ff9242',(g,c)=>{
  for(let i=0;i<8;i++){
   const x=rand()*76-38,z=rand()*40-20;
   g.box(x,.08,z,3.6,.42,3.6,ink,WOOD);
   g.box(x,.5,z,2.75,3.5,2.75,i%2?c:0xffca5c,GLOW);
   g.box(x,4,z,2.85,.17,2.85,red,WOOD);
   for(let s of sides)for(let t of sides)g.box(x+s*1.37,.51,z+t*1.37,.14,3.49,.14,red,WOOD);
   for(let j=0;j<8;j++)g.box(x+rand()*2-1,.08,z+2+j*1.1,1.9*rand()+.27,.03,.12+rand()*.43,j<4?c:0xc37c5f,GLOW)
  }
 });
 asset('quay','Lantern promenade','#b3261d',(g,c)=>{
  for(let i=-10;i<10;i++)g.box(i*5+2.5,1,0,4.94,2,18,mul(0x6b3731,.74+rand()*.47),WOOD);
  for(let z of [-7,7]){
   for(let y of [5.2,7.3,10.2])g.box(0,y,z,100,.85,1.05,c,WOOD);
   for(let i=-4;i<4;i++){
    const x=i*12.5,tall=i%4===2||i===-2;
    g.box(x,-1,z,1.65,12.5,1.65,c,WOOD);
    g.cyl(x,11.45,z,1,1,ink,STEEL,8);g.ball(x,12.6,z,.8,1,.8,gold,GOLD,8);
    if(z<0&&tall){
     g.cyl(x,3,z,1,22,c,WOOD,10);g.box(x,24,z,10,1,1,ink,WOOD);
     for(let j of sides)lantern(g,x+j*3.5,20.55,z,2.46)
    }
   }
  }
 });
 scenes.push({title:'Lantern Tide',key:'tide',description:'A floating torii, flowering cherries and a five-storey pagoda',base:641,parallelFrame:{base:633,elev:21},scale:315,pitch:390,range:32,referenceSpan:660,elev:25,sky:['#562c6a','#ffbe71'],light:36,haze:34,focus:'torii',objects:[
  ['lagoon',0,0],['dawn',29,-390,80,0,null,'Setting sun',18],['snowpeak',0,-327],
  ['shores',-15,-236,100,0,null,'Distant pines',0,100,118],['pagoda',-21,-119,101,13],
  ['blossom',13,-104,106,8],['shores',7,-57],['blossom',-38,12,84,-13],['torii',4,110,100,0],
  ['blossom',-39,141,69,36,'#ffb2b6','Near blossoms'],['lights',4,30,72],['lights',-35,195,95],['quay',0,240,100,0,null,'Lantern promenade',0,100,145,135]
 ]});


 // The Coral Vault
 const dark=0x14253b,aqua=0x50e7eb;
 const axial=(g,x,y,z,profile,c,m,n=28)=>placed(g,x,y,z,0,()=>g.turn(0,0,profile,c,m,n,true),0,-PI/2);
 function porthole(g,x,y,z,r){
  placed(g,x,y,z,0,()=>{
   g.turn(0,0,[[0,0],[r,0],[r,.55],[r*.88,1],[r*.74,1],[r*.7,.54],[0,.54]],brass,GOLD,20);
   g.cyl(0,.56,0,r*.69,.21,0x15324d,GLASS,18);
   g.ball(0,.86,0,r*.69,.25,r*.69,0x56e8eb,CRYSTAL,12);
   for(let j=0;j<8;j++)g.cyl(r*.83*cos(j*PI/4),.96,r*.83*sin(j*PI/4),.11,.19,gold,GOLD,5)
  },PI/2)
 }
 asset('sub','Submersible','#ffaf0f',(g,c)=>{
  // Pressure hull, propeller guard, ballast skids and a glass observation pod.
  const y=20;
  axial(g,0,y,0,[[0,-31],[4,-30],[9,-26],[12.8,-19],[14,-10],[14,8],[13.2,12],[0,12]],c,PORCELAIN,44);
  for(let [x,r,w] of [[-27,8,1.6],[-21,12,1.4],[-11,14,1.2],[9,14,2],[12,13.7,1]]){
   axial(g,x,y,0,[[r-.6,-w],[r+.37,-w],[r+.64,0],[r+.37,w],[r-.85,w]],dark,STEEL,36);
   axial(g,x,y,0,[[r+.35,-.34],[r+.84,-.28],[r+.86,.28],[r+.4,.34]],gold,GOLD,36)
  }
  for(let s of sides){
   placed(g,0,y,0,s===1?0:PI,()=>{
    porthole(g,s*-5,1,13.74,3.8);porthole(g,s*4,1,13.74,3.8);
    for(let j=-4;j<=4;j++)g.ball(s*j*1.95,-5,13,.28,.28,.34,gold,GOLD,6)
   });
   g.rod([-22,2,8*s],[17,2,s*8],.9,steel,STEEL,8);
   g.rod([17,2,s*8],[21,4,s*8],.91,gold,GOLD,8);
   for(let x of [-13,9])g.rod([x,2,s*8],[x,12,s*7],1.06,dark,STEEL,8);
   axial(g,0,10,s*12,[[0,-18],[2,-17],[2.38,-15],[2.38,11],[2,13],[0,14]],c,PORCELAIN,18);
   for(let x of [-12,8])axial(g,x,10,s*12,[[2.2,-.63],[2.6,-.63],[2.6,.63],[2.2,.63]],dark,STEEL,16);
   axial(g,13,10,12*s,[[0,0],[2.5,0],[2.3,1],[0,1]],steel,STEEL,18);
   g.ball(14,10,12*s,.58,1.77,1.77,0xfff8c8,GLOW,12)
  }
  g.cyl(-3,33,0,7,2.5,dark,STEEL);g.cyl(-3,35.5,0,6.4,1.3,c,PORCELAIN);
  g.cyl(-3,36,0,1.3,7,brass,GOLD,12);g.cyl(-3,38,0,1.46,2,dark,STEEL);
  axial(g,-3,43,0,[[0,-1.5],[2,-.7],[2,4],[2.4,4.5],[2.4,6],[0,6]],c,PORCELAIN,14);
  g.ball(3.1,43,0,.5,1.84,1.84,0x42ddff,GLASS,12);
  for(let x of [-20,-16])g.rod([x,29,0],[x,38,0],.25,steel,STEEL);
  g.ball(-20,38,0,.72,.72,.72,0xff4b36,GLOW,10);
  axial(g,-34,y,0,[[0,-3],[1.4,-3],[1.4,5],[0,5]],steel,STEEL,12);
  axial(g,-35,y,0,[[9,-1.34],[10,-1.34],[10,1.34],[9,1.34],[9,-1.34]],gold,GOLD,30);
  for(let j=0;j<4;j++)placed(g,-35,y,0,0,()=>{
   g.rod([0,0,0],[0,9,0],.38,steel,STEEL);g.ball(0,4,1,.7,3.98,1.52,gold,GOLD,12)
  },j*PI/2+.37);
  axial(g,12,y,0,[[0,.2],[12.7,.2],[12.7,1.4],[0,1.4]],dark,STEEL);
  g.ball(13.5,y,0,.4,11.5,11.5,0x194159,GLASS,24);
  g.box(17,13,0,6,1.8,7,0x934b35,WOOD);g.box(15,14,0,1.9,9,6.7,0x91412a,WOOD);
  g.box(22.2,14,0,2.2,5.5,11,steel,STEEL);
  for(let i=-2;i<3;i++)g.ball(22.8,19.6,i*2,.81,.5,.5,i%2?0xff5840:aqua,GLOW,8);
  g.rod([19,13,3.9],[20,21,4],.4,gold,GOLD);g.ball(20,21,4,1,1,1,red,PORCELAIN,10);
  const hood=[];
  for(let i=0;i<=14;i++)hood.push([12.6*cos(i*PI/28),12.98+14*sin(i*PI/28)]);
  axial(g,0,y,0,hood,0x60ecfa,CRYSTAL,44);
  for(let a=0;a<16;a++)g.ball(13.14,y+13.36*sin(a*PI/8),13.36*cos(a*PI/8),.5,.5,.5,ivory,STEEL,8);
  for(let x of [-18,-15,-12])g.box(x,16,12.8,.75,6,.5,dark,STEEL)
 });
 asset('jelly','Moon jelly','#ea8bff',(g,c)=>{
  g.turn(0,0,[[0,49.5],[4,49],[8,47.6],[11.2,44.7],[13,41],[13.8,37],[13.3,35],[12.2,36],[10,38],[0,39]],c,CRYSTAL,36,true);
  g.ball(0,40,0,6.5,3.6,6.5,c,CRYSTAL,22);
  for(let j=0;j<14;j++){
   let a=j*TAU/14,x=cos(a),z=sin(a),l=18+16*rand();
   const r=j%2?9.6:5.5;
   let prev=[x*r,38,z*r];
   for(let i=1;i<=17;i++){
    const v=i/17,p=[x*r*(1-v*.56)+sin(a+v*11)*2.3+v*5,38-l*v,z*r+1.5*cos(v*16+a)];
    g.rod(prev,p,(.15+(j%3?.24:.77))*(1-v*.88),j%3?c:0xffc2ca,j%3?GLOW:CRYSTAL,4);prev=p
   }
   prev=[0,49.66,0];
   for(let i=1;i<=8;i++){
    const b=i*PI/16,p=[13.8*x*sin(b),36.7+12.94*cos(b),13.8*z*sin(b)];
    g.rod(prev,p,.121,c,GLOW,4);prev=p
   }
   g.ball(x*12.77,35,z*12.77,.91,.92,.91,0xffd2f7,GLOW,8)
  }
 });
 function swimmer(g,c){
  // Six elliptical sections, with two enamel-white bars and forked tail.
  axial(g,0,0,0,[[0,-4],[.6,-3.8],[1.24,-2.4,ivory],[1.8,-1,c],[2,1.6,ivory],[1.76,2.24,c],[.68,4],[0,4.3]],c,PORCELAIN,12);
  for(let s of sides){
   g.tri([-3.15,0,0],[-6.31,2.53*s,.75],[-5,0,0],c);
   g.tri([-2,1.33*s,0],[-1,3*s,0],[2,1.23*s,0],c);
   g.ball(2.7,.41,s*1.38,.42,.42,.42,0x11162c,GLASS,8);
   g.tri([1,0,s*1.65],[-2,-1,s*3],[-1,0,s*1.66],c)
  }
 }
 asset('shoal','Reef fish','#ff8024',(g,c)=>{
  for(let i=0;i<10;i++)placed(g,((i*23)%70)-32,sin(i*2.51)*8+rand()*6+9,rand()*21-10,(rand()-.5)*.68,()=>swimmer(g,i%4===2?0xffda42:c),0,sin(i)*.19,.67+rand()*.54)
 });
 asset('bubbles','Bubble trail','#80ecff',(g,c)=>{
  for(let i=0;i<26;i++){
   const x=sin(i*.24)*3+rand()*9,y=i*2.74,z=rand()*4,r=.41+rand()**2*1.83;
   g.ball(x,y,z,r,r,r,c,CRYSTAL,12);
   g.ball(x-r*.48,y+r*.56,z+r*.63,r*.2,r*.17,r*.15,ivory,GLOW,6)
  }
 });
 function frond(g,x,y,z,h,c){
  let a=[x,y,z],b=[x,y,z],phase=rand()*6.28,bend=(rand()-.5)*h*.64;
  for(let j=1;j<13;j++){
   const u=j/12,l=x+u*bend+sin(u*9+phase)*h*.08,w=sin(u*PI)**.7*1.82,Z=z+sin(u*12+phase)*h*.06;
   const p=[l-w,y+u*h,Z],q=[l+w,y+u*h,Z+sin(u*6)*1.84];
   g.tri(a,b,p,c,LEAF);g.tri(b,q,p,c,LEAF);a=p;b=q
  }
 }
 function fan(g,x,y,z,c){
  const branch=(p,a,l,r,n)=>{
   const q=[p[0]+l*sin(a),p[1]+l*cos(a),p[2]+l*(rand()-.5)*.74];
   g.rod(p,q,r,c,coral,5,r*.74);
   if(!n){g.ball(...q,r*.86,r*.86,r*.86,0xffc18c,GLOW,6);return}
   branch(q,a*.73+.27+rand()*.51,l*.79,r*.7,n-1);
   branch(q,a*.66-.32-rand()*.48,l*.74,r*.7,n-1)
  };
  for(let j=-1;j<=1;j++)branch([x,y,z],j*.9,6,1.28,g.lod?2:4)
 }
 asset('reef','Coral garden','#fa5665',(g,c)=>{
  for(let j=0;j<8;j++){
   const x=j*12.5-43,h=rand()*7+3+sin(j*1.6)*2.8;
   rock(g,x,-2,0,10,h+3,8,0x334365);
   for(let i=0;i<7;i++)frond(g,x-5+i*1.7,h-2,-4,11+rand()**2*33,pick([0x135665,0x149d80,0x23af89]));
   if(j%3===0)fan(g,x,h,3,j===3?0xff962f:c);
   else for(let i=0;i<6;i++){
    const X=x+rand()*9-5,z=rand()*6+3,y=h-3,r=rand()*1.31+.82,H=rand()*8+6,col=j%2?0xc463cb:0xff7044;
    g.turn(X,z,[[r*.61,y],[r,y+H-1],[r*1.21,y+H,0xffdea1],[r*.74,y+H,0x4c214c],[r*.45,y+H-4],[0,y+H-5]],col,coral,9,true)
   }
  }
 });
 asset('ruins','Sunken arcade','#367581',(g,c)=>{
  for(let x of sides.map(s=>s*44.5)){
   g.box(x,0,0,11,6,19,c);g.box(x,6,0,9,3,17,mul(c,1.35));
   g.cyl(x,7,0,4.1,55,c,STONE,16,3.52);
   for(let i=0;i<10;i++)g.cyl(x+3.69*cos(i*PI/5),8,3.69*sin(i*PI/5),.55,53,mul(c,1.33),STONE,6);
   for(let y of [11,50,58])g.cyl(x,y,0,4.95,2.13,brass,GOLD,12);
   g.box(x,61,0,11,3,16,c)
  }
  g.arch(0,64,0,39,9,15,c,STONE,32);g.arch(0,64,7.3,39,1.38,1.35,brass,GOLD,32);
  for(let j=0;j<23;j++){
   const a=(j+.5)*PI/23,x=43.5*cos(a),y=64+43.5*sin(a);
   g.ball(x,y,7.7,1.78,1.78,.87,gold,GOLD,8);g.ball(x,y,8.62,.82,.82,.37,aqua,GLOW,8);
   if(j%4)frond(g,x,y+2,0,5+rand()*11,0x248275)
  }
  for(let j=0;j<9;j++)rock(g,rand()*95-47,-1,rand()*9-3,5+rand()*5,5+rand()*11,7,0x254a69)
 });
 asset('outcrop','Sea stack','#ec494b',(g,c)=>{
  rock(g,0,-2,1,19,13,13,0x283858);rock(g,5,6,-4,10,18,8,0x344067);
  rock(g,-12,1,8,13,7,9,0x364063);
  for(let i=0;i<16;i++)frond(g,rand()*24-12,6,rand()*14-7,rand()*29+12,pick([0x286088,0x288583,0x386ca5]));
  fan(g,4,23,-6,c);fan(g,-7,12,4,0xf69a37);
  for(let j=0;j<9;j++){
   const x=rand()*10-17,y=rand()*4+6;
   g.turn(x,12+rand()*5,[[.5,y],[1.84,y+6],[1.6,y+7,ivory],[1.11,y+7,0x42253b],[.72,y+4],[0,y+3]],0xe87f96,coral,10)
  }
 });
 asset('bed','Rippled sand','#4098a0',(g,c)=>{
  const at=(i,j)=>[i*5-50,-1.2+.57*sin(i*PI/5+j*.74)+.45*cos(j*3+i*PI/2),j*10-385];
  for(let i=0;i<20;i++)for(let j=0;j<72;j++)g.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),c,STONE);
  for(let j=0;j<54;j++)rock(g,rand()*94-47,-2,rand()*595-310,rand()*3+1,rand()*5,4,0x36657d)
 });
 scenes.push({title:'The Coral Vault',key:'abyss',description:'A glass diving pod, moon jellies and a flooded colonnade',base:753,parallelFrame:{base:740,elev:18},scale:320,pitch:387,range:34,referenceSpan:640,elev:22,sky:['#23c4d3','#031434'],light:-32,haze:73,focus:'sub',objects:[
  ['bed',0,0,100,0,'#357583'],['ruins',23,-304,100,0,'#377183','Lost arcade',0,100,97],
  ['reef',0,-265],['jelly',-22,-181,129,-15,'#65e2ff','Far jelly',76],
  ['shoal',9,-162,77,165,'#ffa632','Gold shoal',98],
  ['ruins',-9,-120,100,0,null,'Vault of tides'],['reef',13,-74],['shoal',4,-68,62,12,'#ed6431','Clownfish',39],
  ['jelly',35,0,124,0,'#ee8afc','Moon jelly',74],['bubbles',-41,50,100,0,null,'Oxygen trail',62],
  ['sub',-6,55,100,-32,null,'Bathyscaphe',46],['outcrop',32,101,100,12],['shoal',-8,155,101,165,null,'Reef fish',33],
  ['bubbles',36,163,91,0,null,'Diver bubbles',12],['reef',0,232,100,0,'#ff514d','Near reef',0,100,124]
 ]});


 // Port Aurora
 const teak=0x75402b,canvas=0xffecca,bronze=0x945027;
 asset('airship','Steam airship','#ba3025',(g,c)=>{
  // Silk gores, a metal nose cone, six hoops and a suspended cabin.
  const curve=[[-35,.84],[-30,6.1],[-24,10.3],[-16,13.7],[-7,15.8],[5,16.5],[14,15.4],[22,12.7],[27,9],[30,5],[31,1.3]];
  const v=(j,a,r=0)=>[curve[j][0],31+(curve[j][1]+r)*cos(a),(curve[j][1]+r)*sin(a)];
  const n=32;
  for(let k=0;k<n;k++){
   let a=k*TAU/n,b=(k+1)*TAU/n;
   for(let j=0;j<curve.length-1;j++){
    let co=k%8<4?c:canvas;
    if(j===0||j===9)co=brass;
    if(j===1||j===8)co=0x193744;
    g.quad(v(j,a),v(j+1,a),v(j+1,b),v(j,b),mul(co,1-.05*(k%2)),j===0||j===9?GOLD:PLAIN);
    if(k%4===0)g.rod(v(j,a,.16),v(j+1,a,.16),.16,brass,GOLD,4)
   }
   for(const j of [1,2,4,6,8,9])g.rod(v(j,a,.19),v(j,b,.19),.31,j===4||j===6?0x684630:gold,GOLD,6)
  }
  g.ball(31,31,0,1.51,1.51,1.51,gold,GOLD,12);
  for(let j=0;j<4;j++)placed(g,-28,31,0,0,()=>{
   const pts=[[-8,2],[-9,13],[-5,13],[9,8],[11,4]];
   for(let s of sides){
    const p=pts.map(([x,y])=>[x,y,s*.53]);
    for(let i=1;i<4;i++)g.tri(p[0],p[i],p[i+1],c,WOOD);
    for(let i=0;i<4;i++)g.rod(p[i],p[i+1],.32,gold,GOLD,4);
    g.rod([-6,5,s*.59],[-6,13,s*.59],.52,canvas,WOOD)
   }
  },j*PI/2);
  for(let s of sides){
   for(let j of [2,3,4,5,6,7]){
    const p=v(j,PI-s*1.05);g.rod(p,[p[0]*.56,10,4.9*s],.17,teak,WOOD,4);
    if(j%2===0)g.ball(...p,.61,.61,.61,gold,GOLD,8)
   }
  }
  frustum(g,0,1,0,18,6,4,27,10,teak,WOOD);
  g.box(0,5,0,26,4.85,9,0x254453,GLASS);g.box(0,10,0,29,1.34,11,0x1b4850,STEEL);
  for(let y of [4.5,9.61])g.box(0,y,0,27,.61,10.4,gold,GOLD);
  for(let s of sides)for(let j=-3;j<=3;j++){
   g.box(3.72*j,5.23,4.61*s,2.87,3.69,.17,0xffc04f,GLOW);
   pane(g,3.72*j,5.19,4.88*s,3,3.85,0x5be7de);
   g.box(3.72*j,5.13,4.96*s,.15,4,.14,brass,GOLD)
  }
  for(let s of sides){
   axial(g,-6,9,s*9,[[0,-7],[2,-6],[2.36,-5],[2.36,5],[1.5,7],[0,7]],0x277077,STEEL,18);
   g.rod([0,7,0],[0,9,s*9],.52,gold,GOLD);
   for(let j=0;j<3;j++)placed(g,-13,9,s*9,0,()=>g.ball(0,3,0,.32,3.23,.69,bronze,GOLD,10),j*TAU/3+.5)
  }
  g.ball(6,1,0,1,1,1,gold,GOLD,10);g.rod([14,7,0],[19,13,0],.2,brass,GOLD);
  g.tri([19,13,0],[18,11,0],[12,11.1,0],c)
 });
 asset('balloon','Striped balloon','#f06527',(g,c)=>{
  const prof=[[8,2.2],[11,3.2],[16,7.8],[20,10.5],[25,11.6],[30,11.08],[33,9.7],[35,7],[36.5,3.4],[37,0]];
  const point=(j,a)=>[prof[j][1]*sin(a),prof[j][0],prof[j][1]*cos(a)];
  for(let i=0;i<24;i++)for(let j=0;j<prof.length-1;j++){
   let a=i*PI/12,b=a+PI/12;
   g.quad(point(j,a),point(j,b),point(j+1,b),point(j+1,a),j===0||j===6?0x944322:i%4<2?c:canvas,PLAIN);
   if(i%2===0)g.rod(point(j,a),point(j+1,a),.071,bronze,WOOD,3)
  }
  for(let x of sides)for(let z of sides)g.rod([x*2,2,z*1.6],[x*2.4,11,z*2.4],.083,dark,WOOD);
  frustum(g,0,0,0,3.4,2.7,3,4.7,3.6,teak,WOOD);
  g.box(0,2.75,0,5,.61,4,bronze,GOLD);g.ball(0,7.2,0,.84,1.34,.84,0xff9b19,GLOW,8)
 });
 function island(g,c){
  const n=26;
  let prev;
  const irregular=Array.from({length:n},()=>.85+rand()*.21);
  for(const [r,h,col,mat] of [[.01,-48,0x31334e,STONE],[11,-36,0x3c3c52,STONE],[22,-21,0x695263,STONE],[29,-8,0x95716a,STONE],[31,-3,c,GRASS],[29,0,c,GRASS],[.01,0,c,GRASS]]){
   let row=[];
   for(let i=0;i<n;i++){
    const a=i*TAU/n;
    row.push([cos(a)*r*irregular[i],h+(h<0?rand()*r*.17:0),sin(a)*r*irregular[i]*.79])
   }
   if(prev)for(let i=0;i<n;i++){
    let j=(i+1)%n;
    g.tri(prev[i],row[i],row[j],mul(col,.82+rand()*.42),mat);
    g.tri(row[j],prev[j],prev[i],mul(col,.68+rand()*.44),mat)
   }
   prev=row
  }
  for(let j=0;j<17;j++){
   const a=j*TAU/17,r=19+rand()*6,x=r*cos(a),z=r*.77*sin(a),h=rand()*22+15;
   let co=pick([0x5b464d,0x5f4c54,0x534257,0x715d5c]);
   g.cyl(x,-h,z,.23,h-1,co,STONE,6,4.45);g.ball(x,-2,z,4.8,3.17,4.8,c,GRASS,8);
   for(let i=0;i<4;i++){
    let p=[x*1.16+i*.57,-2,z*1.17];
    const l=rand()*13+2;
    for(let k=1;k<=l;k++){
     let q=[p[0]+sin(k)*.48,-2-k,p[2]+.44*cos(k)];
     g.rod(p,q,.165,0x2a5040,LEAF,3);
     if(!g.lod)g.tri(p,q,[q[0]+(k%2?-.95:.95),q[1]-.41,q[2]+.47],mul(c,.66),LEAF);p=q
    }
   }
  }
 }
 asset('islet','Floating islet','#8abb45',(g,c)=>{
  island(g,c);
  // A stream rolls over the edge, splitting into several falls.
  g.box(0,.1,11,7,.36,21,0x64c8e7,WATER);
  for(let j=-5;j<=5;j++){
   const end=44+rand()*36,x=j*.61;
   const co=pick([0x62cee6,0x9bdcf5,0xe3fff8,0x73bfde]);
   let a=[x,.64,19];
   for(let i=1;i<=9;i++){
    const v=i/9,b=[x+sin(j*1.7)*v*.8,.6-v*v*end,19+v*9];
    g.rod(a,b,.43*(1-v*.56),co,GLOW,4);a=b
   }
  }
  for(let i=0;i<14;i++){
   let a=i*TAU/14,r=17+rand()*6;
   pine(g,cos(a)*r,0,sin(a)*r*.76,7+rand()*16,pick([0x315444,0x24725d,0x518240]))
  }
 });
 asset('windmill','Windmill isle','#99bb44',(g,c)=>{
  island(g,c);
  for(let i=0;i<14;i++){
   let a=i*TAU/14;
   if(sin(a)>.3)continue;
   pine(g,cos(a)*20.5,0,sin(a)*14,16+rand()*13,pick([0x234743,0x296550,0x498457]))
  }
  g.cyl(-2,-.15,3,10,2.45,0x845f48,STONE,16);
  g.cyl(-2,2,3,9,33,canvas,STONE,24,6);
  g.turn(-2,3,[[0,33],[8,33],[8.87,35],[5,39],[1,46],[0,46]],0xb33617,WOOD,20);
  g.cyl(-2,45,3,.29,7,brass,GOLD,8);
  g.tri([-2,52,3],[-2,49,3],[5,50,3],red);
  for(let i=0;i<8;i++)placed(g,-2,0,3,i*PI/4,()=>{
   for(let y of [6,18,27]){
    let z=9.02-.09*(y-2);
    g.box(0,y,z,2.11,3.62,.61,0x24354a,GLASS);g.box(0,y,z+.35,.21,3.7,.21,brass);
    g.box(0,y-.23,z,3,.39,1.83,teak,WOOD)
   }
   g.box(0,11,9.54,8,.86,3.7,teak,WOOD);g.box(0,14,11,9,.38,.42,teak,WOOD);
   for(let j=-1;j<=1;j++)g.box(j*2.81,11,11,.31,3,.4,teak,WOOD)
  });
  g.rod([-2,30,6],[-2,30,17],.83,steel,STEEL);
  for(let j=0;j<4;j++)placed(g,-2,30,16,0,()=>{
   g.box(0,0,0,.86,23,.88,teak,WOOD);g.box(2.81,7,0,5.44,15.82,.41,ivory,PLAIN);
   g.box(5.55,7,0,.37,16.5,.77,bronze,WOOD);
   for(let k=0;k<9;k++)g.box(2.83,7+k*1.95,0,6.12,.23,.8,teak,WOOD)
  },0,.61+j*PI/2);
  g.ball(-2,30,16.6,2.4,2.4,1.64,brass,GOLD,16);
  for(let x of [-18,15]){
   g.box(x,0,3,9,7,9,ivory);frustum(g,x,7,3,11,11,4,.15,8,0xb13f22,WOOD);
   g.box(x,0,7.6,2.3,4.5,.3,teak,WOOD);g.box(x+2,8,3,1.61,3.77,1.61,0x92402a,STONE)
  }
  for(let j=0;j<28;j++){
   const a=j*TAU/28;
   tree(g,cos(a)*21,-.45,sin(a)*15.37,rand()*2+1.35,1.26,pick([c,0xffb537,0xe47848]))
  }
 });
 asset('skyway','Rope footbridge','#a06537',(g,c)=>{
  const height=x=>18*(Math.abs(x)/50)**2-18;
  for(let j=-25;j<25;j++)g.box(2*j+1,height(j*2+1),0,1.97,.64,7,mul(c,.74+.52*rand()),WOOD);
  for(let s of sides){
   for(let x=-50;x<=50;x+=5){
    if(x<50)for(let y of [0,2.4,4.7])g.rod([x,height(x)+y,s*3.25],[x+5,height(x+5)+y,s*3.25],y?.17:.37,teak,WOOD,6);
    g.cyl(x,height(x),s*3.25,.23,5,teak,WOOD,6)
   }
  }
 });
 asset('clouds','Cumulus bank','#fff1d5',(g,c)=>{
  for(let i=0;i<16;i++){
   const r=rand()*13+8,x=rand()*96-48,y=rand()*17,z=rand()*35-17;
   g.ball(x,y,z,r*1.42,r*.84,r,c,foam,16);
   for(let j=0;j<4;j++)g.ball(x+sin(j*2.4)*r,y+cos(j*2.4)*r*.62,z+r*.51,r*.69,r*.58,r*.68,c,foam,10)
  }
 });
 asset('swifts','Swallows','#253450',(g,c)=>{
  for(let j=0;j<6;j++)placed(g,(j*33%71)-30,rand()*10+sin(j)*6,rand()*19-8,j*.28,()=>{
   g.ball(0,0,0,.71,.61,1.94,c,PLAIN,8);
   for(let s of sides){
    const elbow=[s*2.86,.67,.4];
    g.tri([0,.27,1.46],[0,0,-1],elbow,c);g.tri(elbow,[0,0,-1],[s*6.73,sin(j)*2,-1.74],c);
    g.tri([0,0,0],[s*1.44,0,-3.9],[0,.31,-1.66],c)
   }
  },-.26,j*.57,.66+rand()*.6)
 });
 scenes.push({title:'Port Aurora',key:'aurora',description:'Brass airships and rope bridges between windmill islands',base:672,parallelFrame:{base:660,elev:18},scale:345,pitch:419,range:31,referenceSpan:660,elev:22,sky:['#196eb1','#f9efd7'],light:35,haze:66,focus:'airship',objects:[
  ['clouds',15,-322,103,0,null,'Far cloud banks',-15],['islet',20,-265,82,17,null,'Distant crags',15],
  ['balloon',38,-254,67,0,'#ed4333','Far balloon',42],['clouds',-33,-202,92,0,null,'Mist',-60],
  ['windmill',19,-134,59,-14,null,'Distant mill',5],['skyway',-30,-134,100,0,null,'Mountain crossing',5],
  ['islet',-47,-69,64,-25,null,'High garden',-14],['airship',-6,-10,102,-19,null,'The Aurora',95],
  ['swifts',8,15,77,0,null,'High swallows',79],['clouds',12,30,120,0,null,'Cloud sea',-106],
  ['windmill',-22,94,102,12,null,'Windmill island',4],['skyway',28,92,100,0,null,'Suspension walk',4],
  ['balloon',23,170,117,0,'#148b99','Teal balloon',44],['swifts',22,256,93,0,null,'Near swallows',32],
  ['clouds',9,285,119,0,null,'Rolling clouds',-58]
 ]});

 return {scenes,models,catalog}
}
if(typeof module!=='undefined')module.exports=ParallaxWorlds;
