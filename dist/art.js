// Each motif occupies one 400-unit period. Edge-crossing marks wrap at x=0.
const motifs={
  clouds:['Cumulus',265,190],gulls:['Seagulls',119,80],mountain:['Coastal peaks',320,235],
  town:['Hill town',487,335],sea:['Shimmering sea',860,620],boat:['Sailboats',222,155],
  bridge:['Stone arcade',490,340],garden:['Wildflowers',174,110],pine:['Cypress trees',277,175],
  island:['Pine forest',388,270],snow:['Snow peaks',500,348],balloon:['Hot air balloons',295,184],
  viaduct:['Viaduct',400,262],skyline:['City skyline',390,250],terrace:['Old quarter',487,300],palace:['Grand palace',355,250],plaza:['Courtyard',420,280],grove:['Tree grove',191,117],dome:['Bell tower',310,225],rail:['Balustrade',125,90],
  board:['Chessboard',700,620],king:['Kings',510,395],bishop:['Bishops',414,305],rook:['Rooks',339,242],pawn:['Pawns',284,208],
  balls:['Glass orbs',340,243],stars:['Stars',450,320]
};
function painter(c,seed){
 let r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), rand=(a,b)=>a+(b-a)*r(),pick=a=>a[Math.floor(a.length*r())];
 function gradient(x,y,X,Y,...a){let g=c.createLinearGradient(x,y,X,Y);a.forEach((col,i)=>g.addColorStop(i/(a.length-1),col));return g}
 const vert=(a,b,...cl)=>gradient(0,a,0,b,...cl),hor=(a,b,...cl)=>gradient(a,0,b,0,...cl);
 function box(x,y,w,h,f){c.fillStyle=f;c.fillRect(x,y,w,h)}
 function paint(f,l,w=1){if(f){c.fillStyle=f;c.fill()}if(l){c.strokeStyle=l;c.lineWidth=w;c.stroke()}}
 function poly(a,f,l,w){c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);if(f)c.closePath();paint(f,l,w)}
 function dot(x,y,w,h,f,a=0){c.beginPath();c.ellipse(x,y,w,h,a,0,2*Math.PI);paint(f)}
 function seg(x,y,X,Y,l,w=1){poly([x,y,X,Y],null,l,w)}
 function wrap(fn){let ss=seed;for(let k of [-400,400,0]){seed=ss;c.save();c.translate(k,0);fn();c.restore()}}
 function at(x,y,s,fn){c.save();c.translate(x,y);c.scale(s,s);fn();c.restore()}
 function arch(x,y,w,h,f){c.beginPath();c.moveTo(x,y+h);c.arc(x+w/2,y+w/2,w/2,Math.PI,2*Math.PI);c.lineTo(x+w,y+h);c.closePath();paint(f)}
 function bushes(x,y,w,h,shade=0,n=80){
  let greens=[['#062c36','#004946','#147052','#699536','#bcc750'],['#132d3d','#094853','#136765','#3f8c64','#9cba58'],['#132637','#0a3b37','#186041','#548534','#9db941']][shade];
  dot(x,y,w*.9,h*.83,greens[0]);
  for(let i=0;i<n;i++){
   let a=r()*6.283,t=Math.sqrt(r()),X=Math.cos(a)*t,Y=Math.sin(a)*t,b=rand(.05,.25);
   dot(x+X*w,y+Y*h,b*w,b*h,pick(greens.slice(0,3)));
   dot(x+(X-b*.3)*w,y+(Y-b*.3)*h,b*w*.72,b*h*.8,greens[Math.min(4,Math.max(1,Math.floor(2.05-X-Y+r()*1.4)))]);
  }
 }
 function tree(x,y,h,w=h*.12){
  box(x-1.8,y-h*.55,3.6,h*.56,'#46302c');
  let l=0;
  for(let i=0;i<28;i++){let t=i/28,b=w*(.17+.83*Math.sin(Math.pow(t,1.32)*Math.PI)**.58),Y=y-h+h*t*.93;l=rand(-.1,.1)*b;
   dot(x+l,Y,b,h*.085,'#09383a'); dot(x+l-b*.37,Y,b*.55,h*.06,pick(['#17604b','#206748','#0b4f42']));
   dot(x+l-b*.82,Y-h*.022,b*.24,h*.031,pick(['#8fa53d','#497d37','#2f743d']))}
 }
 function flowers(x,y,w,h,n,cols=['#982748','#dc3153','#ff524d','#ff9471','#fff0aa']){
  for(let i=0;i<n;i++){
   let a=r()*6.28,t=r()**.55,u=Math.cos(a)*t,v=Math.sin(a)*t,b=rand(.8,3.9);
   dot(x+w*u,y+h*v,b,b*.82,cols[Math.floor(Math.max(0,Math.min(4,1.2+rand(-1,2)-v*1.7)))],a);
  }
 }
 function cloud(x,y,s){at(x,y,s,()=>{
  const lobes=[[0,0,46],[-38,11,36],[-56,21,28],[-89,28,16],[34,-11,57],[77,9,38],[110,26,22],[120,31,15],[2,22,32]];
  for(let i=0;i<3;i++){
   let co=['#aed6ec','#e5f3f6','#fffcf0'][i];
   for(let [X,Y,b] of lobes){
    dot(X-i*3,Y-i*4,b*1.12,b*(.85-i*.06),co);
    for(let j=0;j<10;j++){let a=rand(-3,.25),k=b*rand(.08,.31);dot(X-i*3+Math.cos(a)*b,Y-i*4+Math.sin(a)*b*(.7-i*.055),k,k*.81,co)}
   }
   dot(10-i*7,36-i*6,129-i*9,14,co);
  }
  for(let i=0;i<34;i++){let X=rand(-155,168);dot(X,rand(33,54),rand(5,34),rand(.3,2.3),pick(['#d2e8ef','#fcfaf0','#aed6ec']))}
 })}
 function peaks(snow){
  for(let j=0;j<3;j++){
   let pts=[],y0=100+j*72,ht=snow?1.28:.85;
   for(let x=0;x<=400;x+=4){let a=x/400*Math.PI*2;pts.push(x,ht*(y0+Math.sin(a+j*1.92)*43+Math.cos(3*a+j)*15+Math.sin(7*a)*7+(x===0||x===400?0:rand(-7,7))))}
   let colors=snow?['#91bbd5','#5882af','#315889']:['#88c4d6','#5a9ebe','#327ca2'];
   poly(pts.concat([400,600,0,600]),vert(y0,360+j*45,colors[j],snow?'#94c7cf':'#a7d3ce'));
   for(let i=2;i<pts.length;i+=2){
    let x=pts[i],y=pts[i+1],l=rand(9,130);
    poly([x-4,pts[i-1],x,y,x+rand(6,30),y+l,x-5,y+l*.45],pick(['#17457822','#f2faf51a','#cfeef117']));
    if(snow&&j<2){let m=Math.max(0,200+j*54-y)*rand(.35,.95);
     poly([x-4,pts[i-1],x,y,x+5,y+m*.45,x+14,y+m,x-4,y+m*.54],pts[i-1]>y?'#fff9e3':'#cde2eb')}
   }
  }
 }
 function home(x,y,w,h,wall,sh,roof=1){
  let t=y-h;
  box(x,t,w,h,wall);box(x+w*.71,t,w*.29,h,sh);box(x,t,w,5,'#723b3b50');
  if(roof){let m=rand(6,14);
   poly([x-3,t+1,x+w*.26,t-m,x+w*.69,t-m,x+w*.76,t+1],pick(['#f37d3b','#eb562c','#d44b2b','#fba04b']));
   poly([x+w*.69,t-m,x+w+3,t+1,x+w*.76,t+1],'#9b392b');box(x-2,t,w+5,2,'#9a4531');
   box(x+w*.31,t-m-6,5,7,wall);box(x+w*.31,t-m-6,5,2,'#ba5129')
  }else{box(x-2,t-3,w+4,4,'#ffeabb');box(x-2,t,w+4,1,'#874435')}
  let n=Math.max(1,Math.round(w/15));
  for(let i=0;i<n;i++)for(let Y=t+10;Y<y-6;Y+=18){
   let X=x+(i+.5)*w/n,b=w/n*.36;
   box(X-b*.5-1,Y-1,b+2,10,'#ffe8ad');box(X-b*.5,Y,b,9,pick(['#163e4d','#524858','#245461','#3c383f']));
   if(r()<.5){box(X-b,Y,b*.48,9,'#35827e');box(X+b*.52,Y,b*.45,9,'#286463')}
   if(r()<.34){box(X-b,Y+6,b*2,5,'#302d3c');box(X-b-1,Y+10,b*2+2,2,'#ffe5ad');if(r()<.45)flowers(X,Y+5,6,2,4)}
  }
 }
 function tower(x,y,s){at(x,y,s,()=>{
  let cream='#fff2c9',side='#d48753';
  box(-29,89,58,192,cream);box(9,89,20,192,side);
  for(let Y of [114,146,207]){box(-34,Y,68,7,'#ad5634');box(-35,Y,70,4,cream);box(11,Y,24,4,'#f19e50')}
  for(let i of [-22,-7,12]){arch(i,160,11,33,'#482f39');box(i-2,190,15,3,'#e8a15a')}
  box(-33,64,66,44,cream);box(12,65,21,44,'#d78f62');
  for(let i of [-26,-8,16]){arch(i,73,13,31,'#713930');arch(i+1,76,11,26,'#233441')}
  dot(-8,132,11,11,'#b06440');dot(-8,132,9,9,cream);poly([-8,124,-8,132,-3,134],null,'#293441',1.7);
  arch(-34,22,68,43,hor(-34,34,'#fc8c32','#ffcb49','#e9521c','#a73326'));
  for(let a of [-1,-.6,0,.6,1]){c.beginPath();c.moveTo(0,22);c.quadraticCurveTo(a*36,31,a*34,62);paint(null,'#ffdb7a',1.8)}
  box(-37,60,74,6,'#ffedbb');box(-38,65,76,3,'#922e20');box(-6,12,12,12,'#fff0c6');dot(0,11,7,5,'#cf4f26');seg(0,0,0,10,'#664243',2);dot(0,2,3,3,'#ffad2e')
 })}
 function village(withTower=true){
  let paints=[['#fff1c9','#c58a69'],['#fff6d9','#df9c6b'],['#ffce74','#c36a3e'],['#f4986c','#b24c35'],['#fadab1','#be7360'],['#f5b55e','#c6663f'],['#ffefc7','#cc9f86']];
  wrap(()=>{
   poly([0,217,86,189,164,135,231,176,330,299,400,217,400,470,0,470],'#165952');
   for(let i=0;i<40;i++){let x=r()*400; bushes(x,240-52*Math.cos((x-145)*.0157)+rand(-22,29),46,48,1,25)}
   for(let i=0;i<13;i++){let x=r()*400;tree(x,248-37*Math.cos((x-150)*.0157),rand(65,139))}
   if(withTower)tower(157,14,1.06);
   for(let j=0;j<4;j++){
    for(let i=0;i<8;i++){
      let x=i*50+rand(-10,4)+j%2*21,y=270+46*j-Math.cos((x-120)*.0157)*(56-j*10)+rand(-19,24);
      if(withTower&&!j&&x>94&&x<180)continue;
      home(x,y+32,rand(46,74),rand(58,106),...pick(paints),r()<.87);
      if(r()<.4)bushes(x,y,28,19,2,25);
    }
    let x=[48,240,322,71][j];tree(x,270+j*51,115+j*10);tree(x+18,270+j*51,82+j*8)
   }
   for(let i=0;i<26;i++){let x=r()*400,y=rand(419,451);bushes(x,y,rand(16,40),rand(17,28),i%3,30);if(i%3===0)flowers(x,y,22,10,18)}
   box(-1,454,402,31,'#b88961');box(-1,450,402,7,'#ffdd9b');box(-1,478,402,9,'#124758');
   for(let x=2;x<400;x+=21){arch(x,461,9,16,'#443233');box(x+1,463,1,12,'#ffe295')}
   for(let i=0;i<70;i++)box(r()*400,458+r()*18,rand(2,11),2,'#fff5c455');
  })
 }
 function sea(){
  box(0,0,400,870,vert(0,800,'#307394','#118ea2','#27b4b7','#138894','#0c5368'));
  wrap(()=>{for(let i=0;i<840;i++){let x=r()*400,y=r()*860,w=rand(1,26)*(1+y/640);
   poly([x,y,x+w,y-r()*2,x+w*.72,y+rand(1,4),x-w*.09,y+2],pick(['#fff7db75','#78f2ec68','#8ee7e979','#11456543','#0d6c9955','#f5ffff48']))}
   for(let i=0;i<85;i++){let x=r()*400,y=r()*850;box(x,y,rand(3,14),1.6,'#fffce6')}
  })
 }
 function sail(x,y,s){at(x,y,s,()=>{
  dot(0,0,72,6,'#085471');for(let i=0;i<26;i++){let Y=r()*47;box(rand(-41,32),Y,rand(4,22),rand(1,3),pick(['#fffbdd90','#ffd59082','#0a436d90']))}
  poly([-61,-25,64,-25,43,-3,-42,-4],'#232f4b');box(-53,-20,106,6,'#ed5b30');box(-26,-35,54,9,'#ffd58b');
  seg(0,-171,0,-24,'#313e4b',3);poly([3,-152,61,-32,3,-40],'#fff9d9');poly([-5,-155,-15,-108,-57,-42,-5,-45],'#fdf4de');
  poly([-5,-155,-15,-108,-57,-42,-21,-70],'#eeb773');poly([3,-152,32,-64,61,-32],'#df925a');
  poly([1,-171,34,-162,1,-155],'#f05127');seg(-63,-24,67,-24,'#fff5cd',3)
 })}

 function railing(y){
  box(0,y+2,400,6,'#9a5038');box(0,y,400,4,'#ffe6ae');
  for(let x=0;x<400;x+=16){box(x,y+7,7,22,'#a76449');box(x,y+7,4,22,'#ffe6ab');dot(x+2,y+19,5,6,'#ffc886');box(x-1,y+24,9,5,'#ffdfa3')}
  box(0,y+29,400,6,'#fff1c5')
 }
 function bridge(simple){
  let y=simple?0:70;
  if(!simple)wrap(()=>{tree(15,133,116); tree(37,133,85);bushes(0,128,49,24,2);flowers(24,120,39,13,28);
   let a=333;box(a,57,4,80,'#132c38');box(a-4,108,12,25,'#22323a');poly([a-7,55,a-12,27,a,13,a+12,27,a+7,55],'#183046');poly([a-5,49,a-9,29,a+8,29,a+5,49],'#ffde86');box(a-1,28,2,23,'#a75833');dot(a,12,2,4,'#1d3341')
  });
  c.save();c.translate(0,y);railing(29);
  let stone=vert(80,410,'#f7b664','#f5c588','#c17853','#895852');
  box(-1,65,402,380,stone);
  for(let j=0;j<26;j++){let x=j%2?-21:0;while(x<400){let w=rand(24,65);
    box(x,65+j*14,w-1,12,pick(['#ffffff25','#ffe39a65','#9b42201c','#b9623b22','#ffe3a445']));x+=w}}
  for(let i=0;i<2300;i++)box(r()*400,70+r()*340,rand(1,5),rand(.6,2.5),pick(['#9c49302b','#fff8cf59']));
  arch(26,100,348,360,vert(97,434,'#723d36','#c3886d'));
  for(let i=0;i<29;i++){
   let a=i*Math.PI/29,b=(i+.96)*Math.PI/29;
   let rad=(t,m)=>[200-m*Math.cos(t),274-m*Math.sin(t)];
   poly([...rad(a,148),...rad(a,173),...rad(b,173),...rad(b,148)],pick(['#ffe3a6','#ffce7c','#edac69','#fff1be','#e3a163']))
  }
  arch(50,124,300,333,vert(112,410,'#352840','#713d3a','#bd7353','#773c38'));
  for(let j=0;j<11;j++)box(50,274+j*14,300,1,'#e9aa784d');
  c.save();c.globalCompositeOperation='destination-out';arch(76,149,272,315,'black');c.restore();
  for(let [Y,h,f] of [[60,8,'#fff2c4'],[68,8,'#ac5335'],[76,10,'#f19548'],[86,5,'#ffe3a5'],[91,4,'#ba653b']])box(-1,Y,402,h,f);
  for(let i=0;i<400;i+=12)box(i,74,7,8,'#ffd079');
  poly([181,97,219,97,212,143,188,143],'#a45735');poly([178,94,216,94,209,137,186,137],'#fff1bf');
  wrap(()=>{
   box(-29,61,58,400,'#ad5a3e');box(-27,61,44,400,'#ffd788');
   for(let i=0;i<18;i++)box(-26,76+i*20,55,2,'#d1844e');
   for(let Y of [22,52,96,268,350]){
    box(-36,Y,72,13,'#97503a');box(-36,Y,54,9,'#faac5c');box(-38,Y,76,4,'#ffe9b1')
   }
   if(!simple){
    for(let i=0;i<16;i++){let x=rand(-73,79),h=rand(15,102)*(1-Math.abs(x)/107);
     for(let k=0;k<h;k+=16){bushes(x+Math.sin(k*.13)*6,54+k,18-k*.135,17,2,16);flowers(x,52+k,15-k*.1,15,11,['#911541','#cc1953','#f83662','#ff7d8a','#ffe0af'])}}
   }
  });
  c.restore();
 }
 function garden(){wrap(()=>{
  for(let i=0;i<29;i++){let x=r()*400,y=110+28*Math.cos(x*.015708)+rand(-24,27);bushes(x,y,55,47,2,53);box(x-23,y,46,130,'#113d2b')}
  for(let i=0;i<28;i++){let x=r()*400,y=105+24*Math.cos(x*.015708)+rand(-32,33);
   bushes(x,y,34,34,i%3,44);flowers(x,y,26,25,33)}
  for(let i=0;i<90;i++){let x=r()*400,y=rand(86,181),s=rand(2,7);dot(x,y,s,s*2.4,pick(['#cfd54f','#6e9b28','#246640','#143b34']),rand(-1.4,1.4))}
 })}
 function balloon(){
  at(217,111,1,()=>{
   box(-21,134,42,34,'#874328');box(-23,134,46,8,'#e2ac49');
   for(let x of [-19,19])seg(x,144,x*1.8,86,'#3d2825',2)
   for(let i=0;i<6;i++){let b=114-i*19;
    c.beginPath();c.moveTo(0,-108);c.bezierCurveTo(b*1.48,-108,b*1.08,31,b*.31,104);c.lineTo(-b*.31,104);c.bezierCurveTo(-b*1.08,31,-b*1.48,-108,0,-108);
    paint(i%2?vert(-90,110,'#fff9d8','#ffe9b0','#b57c5f'):vert(-90,110,'#ff9e46','#f23b19','#ac1634'))
   }
  })
 }
 function chess(k,H){
  const light=hor(68,332,'#675048','#b58e64','#fbdea5','#fffce8','#fbe6b4','#c79360','#975f37','#553526','#b3865e'),
   dark=hor(68,332,'#16192d','#434456','#66687b','#292d44','#0e1120','#151829','#394157');
  let f=k==='pawn'||k==='king'?light:dark;
  let y=H-22;
  dot(197,y+3,182,18,'#120e2085');
  let lathe=(Y,w,h,col=f)=>{box(200-w,Y,2*w,h,col);dot(200,Y+h,w,w*.125,col);dot(200,Y,w,w*.125,col);dot(200,Y-1,w*.97,w*.105,k==='pawn'||k==='king'?'#fff4c7aa':'#abadcb68')};
  c.beginPath();c.moveTo(80,y-47);c.quadraticCurveTo(180,y-108,148,127);c.lineTo(252,127);c.quadraticCurveTo(220,y-108,320,y-47);c.closePath();paint(f);
  lathe(y-27,140,20);lathe(y-44,130,11);lathe(y-60,111,7);
  lathe(130,79,14);lathe(153,62,5);
  if(k==='rook'){lathe(51,105,67);for(let i=0;i<5;i++)box(95+i*44,23,34,36,f);lathe(102,110,18)}
  else if(k==='king'){
   poly([154,128,106,56,294,56,246,128],f);lathe(54,93,12);box(191,5,18,52,f);box(175,16,50,14,f);lathe(102,70,9)
  }else{
   let g=c.createRadialGradient(177,48,5,191,80,78);
   (k==='pawn'?['#fff','#ffedc7','#d6a36e','#643b29','#e8b475']:['#bec5e5','#646782','#24213a','#0c0c1e','#5e5975']).forEach((a,i)=>g.addColorStop(i/4,a));
   dot(200,76,69,69,g);
   if(k==='bishop'){dot(200,14,14,14,f);seg(205,82,247,28,'#050719',11)}
  }
 }
 function board(){
  for(let j=0;j<10;j++){
   let a=j*70;
   box(0,a,400,70,'#423a44');box((j%2)*200,a,200,70,'#ecca98');
   box(0,a,400,2,'#f9e1bc63');box(199,a,2,70,'#211a3066');
   for(let i=0;i<120;i++)box(r()*400,a+r()*69,rand(3,34),1,'#4122391c')
  }
  box(0,0,400,700,vert(0,700,'#21163197','#a3512d00','#a651240f'))
 }
 function palace(){
  let gold='#e9b675',cream='#fff0c8',blue='#263753',shade='#995539';
  // One joined bay with a raised central pavilion and slate dormers.
  box(-1,116,402,241,'#f2c993');
  box(-1,61,402,58,vert(61,120,'#273553','#50738b'));
  box(-1,56,402,7,'#b67855');
  for(let i=0;i<400;i+=10){
   seg(i,65,i-1,117,'#1f364e',1.8);seg(i+2,65,i+1,117,'#c4dee554',1)
  }
  for(let y=70;y<118;y+=7)box(-1,y,402,1,'#7b9299');
  let ledge=(x,y,w)=>{box(x,y,w,13,shade);box(x,y+3,w,6,gold);box(x-1,y,w+2,4,cream)};
  let window=(x,y,w,h)=>{
   arch(x-w/2-3,y-4,w+6,h+7,'#c18457');arch(x-w/2-2,y-2,w+4,h+5,cream);
   arch(x-w/2,y,w,h,vert(y,y+h,'#101f36','#43708a'));
   box(x-1,y,2,h,'#d9b487');
   for(let j=y+10;j<y+h;j+=11)box(x-w/2,j,w,1.6,'#d9b487');
   box(x-w/2-4,y+h,w+8,5,shade);box(x-w/2-4,y+h,w+8,2.4,cream)
  };
  for(let x=25;x<400;x+=50){
   arch(x-15,75,30,38,'#bb8351');poly([x-21,83,x,66,x+21,83],cream);window(x,82,15,24);
   for(let y of [136,213,284]){window(x,y,20,47);box(x+19,y-5,11,56,cream);box(x+27,y-5,4,56,'#b98053')}
  }
  for(let y of [114,192,264,340])ledge(0,y,400);
  for(let x=0;x<400;x+=8)box(x,124,4,5,'#cc8953');
  box(120,111,164,244,'#a4613c');box(123,115,152,244,'#ffe4af');
  poly([110,78,147,21,253,21,290,78],vert(25,84,'#233454','#396079'));
  for(let i=0;i<12;i++)seg(149+i*9,25,118+i*15,71,'#b1ded34d',2);
  ledge(145,16,110);box(203,0,2,17,shade);dot(204,4,4,4,'#ffbf45');
  poly([106,107,200,45,294,107],shade);poly([104,99,200,39,296,99],cream);
  poly([126,94,200,49,274,94],gold);
  dot(200,76,24,24,shade);dot(200,76,20,20,cream);
  for(let i=0;i<12;i++)dot(200+16*Math.cos(i*.524),76+16*Math.sin(i*.524),1.6,1.6,blue);
  poly([199,61,200,77,209,81],null,blue,3);
  ledge(106,99,188);ledge(112,113,176);
  for(let x of [155,200,245]){
   window(x,149,23,69);arch(x-18,271,36,88,blue);arch(x-14,276,29,88,'#142839');box(x-2,291,3,64,'#ad7745');
   for(let i=-11;i<16;i+=6)box(x+i,230,3,17,'#81402f')
  }
  for(let x of [132,177,222,267]){
   box(x-10,122,22,125,'#a05636');box(x-11,122,18,126,hor(x-12,x+7,'#efc481',cream,'#dfa467'));
   ledge(x-13,124,24);ledge(x-13,237,24)
  }
  ledge(111,251,178);
  for(let j=0;j<7;j++)for(let x of [121,176,220,265])box(x-4,273+j*12,19,10,'#edd197');
  wrap(()=>{for(let x of [3,96,310,390]){bushes(x,345,20,21,1,29);flowers(x,339,16,9,12)}})
 }
 function plaza(){
  box(0,0,400,500,vert(0,440,'#d1a064','#ffddac'));
  for(let y=0;y<480;y+=18)box(0,y,400,2,'#9c674754');
  for(let x=0;x<400;x+=25)box(x,0,2,490,'#91655244');
  for(let x of [0,239]){
   box(x,50,161,224,'#44693a');box(x,50,161,212,'#92b139');box(x,47,161,9,'#3d7029');
   for(let i=0;i<290;i++)box(rand(x,x+161),rand(58,247),rand(1,5),rand(1,4),pick(['#d9d83c','#358138','#6da438']))
  }
  wrap(()=>{for(let i=0;i<16;i++){let x=(i*20+250)%400;bushes(x,65,16,14,2,14);flowers(x,61,14,7,9)}
   for(let x of [135,265]){tree(x,164,78);bushes(x,162,19,14);tree(x,233,61);bushes(x,232,15,10)}
  })
 }
 function copses(){
  wrap(()=>{for(let i=0;i<44;i++){let x=r()*400,y=rand(51,152);
   box(x-2,y,4,21,'#482f2c');bushes(x,y,rand(12,24),rand(15,32),i%3,27);if(i%7===0)tree(x,y+21,rand(40,84))}
  })
 }

 return function(k){
  switch(k){
   case 'town':village();break;
   case 'terrace':village(false);break;
   case 'skyline':
    wrap(()=>{
     for(let j=0;j<5;j++){
      for(let i=0;i<11;i++){
       let x=i*36+rand(-2,6),w=rand(32,51),h=rand(75,142)+(!j&&i%4===1?94:0),y=252+j*43;
       let f=pick(['#e5c5ae','#ece0ce','#ffe6bd','#f9f2e1','#ffc89d']);
       box(x,y-h,w,h,f);box(x+w*.7,y-h,w*.31,h,'#8a7374');
       box(x-1,y-h-4,w+2,5,'#674f4b');
       if(r()<.48)box(x+6,y-h-10,w*.5,6,'#d7b48e');
       for(let Y=y-h+6;Y<y;Y+=11){
        for(let X=x+3;X<x+w-4;X+=7)box(X,Y,4.5,6,pick(['#395468','#775757','#54637b']));
       }
      }
     }
    });
    c.globalCompositeOperation='source-atop';box(0,0,400,390,vert(0,360,'#91c8e68c','#a5cee175','#c9dbcf20'));c.globalCompositeOperation='source-over';
    break;
   case 'sea':sea();break;
   case 'bridge':case 'viaduct':bridge(k==='viaduct');break;
   case 'rail':railing(0);railing(35);box(0,69,400,60,'#ffce94');box(0,84,400,16,'#986045');break;
   case 'palace':palace();break;
   case 'grove':copses();break;
   case 'plaza':plaza();break;
   case 'dome':tower(175,7,1.06);break;
   case 'garden':garden();break;
   case 'boat':sail(166,173,1);sail(307,107,.47);break;
   case 'clouds':wrap(()=>{cloud(131,101,.93);cloud(328,174,.54);cloud(43,213,.22)});break;
   case 'pine':tree(165,268,243);tree(228,273,168);tree(114,273,120);bushes(211,258,87,18);break;
   case 'island':wrap(()=>{for(let j=0;j<4;j++)for(let x=0;x<400;x+=16){let y=254+40*j-Math.sin(x*.015708)*56,h=rand(63,206);box(x,y-12,19,250,'#0d3e3d');
    for(let t=0;t<6;t++){let b=7+3*t;poly([x,y-h+t*.13*h,x-b,y-h+t*.13*h+h*.35,x+b,y-h+t*.13*h+h*.35],['#327378','#1a595b','#0e4846','#0b3734'][j]);seg(x,y-h+t*.13*h,x-b,y-h+t*.13*h+h*.35,'#86ae6f99',2)}
   }});break;
   case 'snow':case 'mountain':peaks(k==='snow');break;
   case 'gulls':for(let [x,y,s] of [[82,38,1],[138,74,.6],[304,91,.55]])at(x,y,s,()=>{c.beginPath();c.moveTo(-24,-10);c.quadraticCurveTo(-8,-10,0,0);c.quadraticCurveTo(8,-14,25,-18);c.quadraticCurveTo(8,-16,0,-7);c.closePath();paint('#173754')});break;
   case 'balloon':balloon();break;
   case 'board':board();break;
   case 'stars':for(let i=0;i<100;i++){let x=r()*400,y=r()*450;dot(x,y,rand(.5,2),1.5,'#fff4d8');if(i%9===3){seg(x-5,y,x+5,y,'#fff');seg(x,y-5,x,y+5,'#fff')}}break;
   case 'balls':{
    let g=c.createRadialGradient(140,98,5,191,157,159);['#ffffff','#8bf7e2','#35bbd2','#313c94','#161058','#38d7c7'].forEach((a,i)=>g.addColorStop(i/5,a));dot(200,165,150,150,g);dot(138,82,31,15,'#ffffffaa',-.58);break}
   default:chess(k,motifs[k][1]);
  }
 }
}

