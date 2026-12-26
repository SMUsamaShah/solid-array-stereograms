'use strict';
// All coordinates are in model space. A repeat is 100 units wide.
// Right-handed axes: X across the street, Y up, Z towards the viewer.
const Solids=(()=>{
 const TAU=Math.PI*2,RAD=TAU/360, stride=21;
 const STONE=0,GOLD=1,STEEL=2,GLASS=3,GRASS=4,LEAF=5,SLATE=6,MARBLE=7,WATER=8,WOOD=9,PORCELAIN=10,TILE=11,PLAIN=12,PEARL=13,CRYSTAL=14,RUST=15,RIVER=16,GLOW=17;
 const clamp=(n,a,b)=>n<a?a:n>b?b:n;
 const unit=(x,y,z)=>{let h=Math.sqrt(x*x+y*y+z*z)||1;return [x/h,y/h,z/h]};
 const mul=(c,m)=>Math.min(255,(c>>16)*m)<<16|Math.min(255,(c>>8&255)*m)<<8|Math.min(255,(c&255)*m);
 const norm=(a,b,c)=>{let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],X=c[0]-a[0],Y=c[1]-a[1],Z=c[2]-a[2];return unit(y*Z-z*Y,z*X-x*Z,x*Y-y*X)};
 const nameColor=c=>parseInt(c.slice(1),16);
 let seed=47111;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=a=>a[(rand()*a.length)|0];
 class Mesh{
  constructor(lod=0){
   this.data=new Float32Array(16384*stride);this.end=0;this.lod=lod;this.id=1;
  }
  tri(a,b,c,col,mat=0,A,B,C){
   let t=this.data,i=this.end;
   if(i+stride>t.length){this.data=new Float32Array(t.length*2);this.data.set(t);t=this.data}
   if(!A)A=B=C=norm(a,b,c);
   if(!B)B=C=A;
   t[i++]=a[0];t[i++]=a[1];t[i++]=a[2];t[i++]=A[0];t[i++]=A[1];t[i++]=A[2];
   t[i++]=b[0];t[i++]=b[1];t[i++]=b[2];t[i++]=B[0];t[i++]=B[1];t[i++]=B[2];
   t[i++]=c[0];t[i++]=c[1];t[i++]=c[2];t[i++]=C[0];t[i++]=C[1];t[i++]=C[2];
   t[i++]=col;t[i++]=mat;t[i++]=this.id;this.end=i
  }
  quad(a,b,c,d,col,m=0,n=null){let N=n||norm(a,b,c);this.tri(a,b,c,col,m,N);this.tri(a,c,d,col,m,N)}
  box(x,y,z,w,h,d,c,m=0,turn=0){
   const a=Math.cos(turn)*w*.5,b=Math.sin(turn)*w*.5,k=Math.sin(turn)*d*.5,l=Math.cos(turn)*d*.5;
   let f=[x-a+k,y,z+b+l],g=[x+a+k,y,z-b+l],u=[x+a-k,y,z-b-l],v=[x-a-k,y,z+b-l];
   const up=p=>[p[0],y+h,p[2]],F=up(f),G=up(g),U=up(u),V=up(v);
   this.quad(f,g,G,F,c,m);this.quad(g,u,U,G,c,m);this.quad(u,v,V,U,c,m);this.quad(v,f,F,V,c,m);
   this.quad(F,G,U,V,c,m);this.quad(v,u,g,f,c,m)
  }
  rod(a,b,r,c,m=0,N=5,r2=r){
   let n=unit(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
   let u=Math.abs(n[1])>.99?unit(n[1],-n[0],0):unit(-n[2],0,n[0]);
   let v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];
   let p,q;
   for(let i=0;i<=N;i++){
    let co=Math.cos(TAU*i/N),si=Math.sin(TAU*i/N),x=u[0]*co+v[0]*si,y=u[1]*co+v[1]*si,z=u[2]*co+v[2]*si;
    let A=[a[0]+r*x,a[1]+r*y,a[2]+r*z],B=[b[0]+r2*x,b[1]+r2*y,b[2]+r2*z];
    if(i)this.quad(p,A,B,q,c,m);p=A;q=B
   }
  }
  // Revolve a (radius,height) contour about Y. The profile may return
  // along its interior for hollow rims and undercut mouldings.
  turn(x,z,profile,col,mat=0,n=32,smooth=false,depth=1){
   if(this.lod)n=Math.max(6,Math.ceil(n*.55));
   const dirs=profile.slice(1).map(([r,y],i)=>unit(y-profile[i][1],profile[i][0]-r,0));
   const vs=profile.map(([r,y],j)=>{
    let a=dirs[j-1]||dirs[j],b=dirs[j]||a;
    return (a[0]*b[0]+a[1]*b[1]>.5)?unit(a[0]+b[0],a[1]+b[1],0):null
   });
   let prev;
   for(let i=0;i<=n;i++){
    let a=i*TAU/n,si=Math.sin(a),co=Math.cos(a),pts=profile.map(([r,y])=>[x+si*r,y,z+co*r*depth]);
    if(i){
     let p=(i-1)*TAU/n,ps=Math.sin(p),pc=Math.cos(p);
     for(let j=0;j+1<profile.length;j++){
      let c=profile[j][2]??col,m=profile[j][3]??mat,L=smooth&&vs[j]||dirs[j],H=smooth&&vs[j+1]||dirs[j];
      let A=[ps*L[0],L[1],pc*L[0]/depth],B=[si*L[0],L[1],co*L[0]/depth],C=[si*H[0],H[1],co*H[0]/depth],D=[ps*H[0],H[1],pc*H[0]/depth];
      if(profile[j][0]>.00001)this.tri(prev[j],pts[j],pts[j+1],c,m,A,B,C);
      if(profile[j+1][0]>.00001)this.tri(prev[j],pts[j+1],prev[j+1],c,m,A,C,D)
     }
    }
    prev=pts
   }
  }
  cyl(x,y,z,r,h,c,m=0,n=16,rt=r){this.turn(x,z,[[0,y],[r,y],[rt,y+h],[0,y+h]],c,m,n)}
  ball(x,y,z,rx,ry,rz,c,m=0,n=20){
   let prof=[];for(let j=0;j<=n/2;j++){let a=TAU*j/n-Math.PI*.5;prof.push([Math.cos(a)*rx,y+Math.sin(a)*ry])}
   this.turn(x,z,prof,c,m,n,true,rz/rx)
  }
  // Barrel vault with open front and back. Intrados and arch stones
  // remain visible from oblique views.
  arch(x,y,z,r,thick,depth,c,m=STONE,n=14,lintel=0){
   let edge=(a,R,Z,out)=>[x+Math.cos(a)*R,y+(out&&lintel?lintel:Math.sin(a)*R),Z];
   let f=z+depth/2,b=z-depth/2;
   for(let i=0;i<n;i++){
    let a=Math.PI*i/n,t=Math.PI*(i+1)/n;
    let A=edge(a,r,f),B=edge(t,r,f),C=edge(t,r+thick,f,1),D=edge(a,r+thick,f,1);
    let E=edge(a,r,b),F=edge(t,r,b),G=edge(t,r+thick,b,1),H=edge(a,r+thick,b,1);
    let stone=mul(c,1-(i%3)*.027);
    this.quad(A,D,C,B,stone,m);this.quad(E,F,G,H,stone,m);
    this.quad(A,B,F,E,c,m);this.quad(D,H,G,C,c,m);
   }
  }
  transform(start,x,y,z,sx,sy,sz,angle,tilt=0,roll=0){
   let t=this.data,c=Math.cos(angle),s=Math.sin(angle),p=Math.sin(tilt),q=Math.cos(tilt),u=Math.cos(roll),v=Math.sin(roll);
   for(let i=start;i<this.end;i+=stride)for(let a=i;a<i+18;a+=6){
    let X=t[a]*sx,Y=t[a+1]*sy,Z=t[a+2]*sz;
    let A=X*u-Y*v,B=(X*v+Y*u)*q-Z*p,C=(X*v+Y*u)*p+Z*q;
    t[a]=x+A*c+C*s;t[a+1]=y+B;t[a+2]=z+C*c-A*s;
    X=t[a+3]/sx;Y=t[a+4]/sy;Z=t[a+5]/sz;
    A=X*u-Y*v;B=(X*v+Y*u)*q-Z*p;C=(X*v+Y*u)*p+Z*q;
    let k=1/(Math.sqrt(A*A+B*B+C*C)||1);
    t[a+3]=(A*c+C*s)*k;t[a+4]=B*k;t[a+5]=(C*c-A*s)*k
   }
  }
 }
 const gold=0xe7ab48,brass=0xbc873d,steel=0x344251,ivory=0xffefcb,onyx=0x1a2537;
 function chess(g,k,c,trim){
  let n=g.lod?64:128,mat=PORCELAIN,f=k==='pawn'?.8:1;
  // Profiles in millimetres, with separate brass inlays.
  const ring=(y,r,h=1.2,co=trim)=>g.turn(0,0,[[r-1.2,y],[r-.4,y],[r,y+h*.36],[r,y+h*.75],[r-.6,y+h],[r-1.25,y+h]],co,GOLD,n,true);
  const start=g.end;
  let base=[[0,.08],[22,.08],[23,.6],[24,2],[24,3.5],[23.4,4.5],[23,5],[23,6],[22,7],[22.6,8],[23,9],[22.8,10.5],[22,12],[19.5,14.4],[17.2,16],[16,17],[16.9,18],[17.7,19],[17.9,20],[17.45,21],[16,22],[15,22.4]];
  ring(4.5,23.9,1.45);ring(10,23.2,.94);ring(18,18.2,2);
  if(k==='rook'){
   g.turn(0,0,base.concat([[15,24],[14,32],[14,44],[14.8,57],[15.3,60],[16,61],[19.2,63.5],[20.7,65],[20.7,68],[20,70],[20,73],[14,73],[14,68],[0,68]]),c,mat,n,true);
   ring(64,21.1,2);ring(70.1,20.6,1);
   g.cyl(0,68,0,13.8,.45,mul(c,.72),STONE,48);
   const v=(a,r,y)=>[r*Math.sin(a),y,r*Math.cos(a)];
   for(let i=0;i<8;i++){
    for(let j=0;j<6;j++){
     let a=(i+j*.104)*TAU/8,b=a+.104*TAU/8,A=v(a,20,73),B=v(b,20,73),C=v(b,20,84),D=v(a,20,84),E=v(a,14,73),F=v(b,14,73),G=v(b,14,84),H=v(a,14,84);
     g.quad(A,B,C,D,c,mat);g.quad(E,H,G,F,c,mat);g.quad(D,C,G,H,c,mat);
     if(!j)g.quad(A,D,H,E,c,mat);if(j===5)g.quad(B,F,G,C,c,mat)
    }
   }
  }else if(k==='knight'){
   g.turn(0,0,base.concat([[15,26],[19,28],[19,30],[0,30]]),c,mat,n,true);ring(27,19.7,2.4);
   // Cross sections of a carved neck and muzzle
   let outline=[[-18,30],[-19,40],[-18,52],[-15,63],[-11,79],[-4,91],[7,96],[13,106],[15,103],[15,93],[19,89],[21,81],[32,65],[32,60],[29,56],[22,56],[13,62],[7,62],[5,65],[6,53],[11,45],[16,40],[17,30]];
   const sections=[[-12,.32],[-11,.72],[-8,.91],[-5,1],[5,1],[8,.91],[11,.72],[12,.32]];
   function at(i,j){let [z,f]=sections[j],[x,y]=outline[i];return [x*f+(1-f)*3,(y-65)*f+65,z]}
   for(let i=0;i<outline.length;i++){
    let k=(i+1)%outline.length;
    for(let j=0;j<sections.length-1;j++)g.quad(at(i,j),at(k,j),at(k,j+1),at(i,j+1),i<6?mul(c,.69):c,mat);
    for(let j of [0,7])g.tri(at(i,j),at(k,j),[3,65,12*Math.sign(j-1)],c,mat)
   }
   for(let s of [-1,1]){
    g.ball(13,82,10*s,2.9,2.7,1.4,trim,GOLD,16);g.ball(13.5,82,11.5*s,1.5,1.5,.9,0x060810,GLASS,12);
    g.ball(1,71,10*s,9,10,3.7,c,mat,20);
    g.rod([.6,51,9*s],[14,94,7.3*s],1,trim,GOLD);
    g.rod([1,68,13*s],[22,64,9*s],.91,trim,GOLD);
    g.rod([23,58,7*s],[26,72,7*s],.94,trim,GOLD);
    g.rod([26,72,7*s],[26,72,0],1,trim,GOLD);
    g.ball(29,64,7.24*s,2.2,1.3,.9,0x07080a,PLAIN,12);
    g.rod([5,64,s*9],[22,61,s*7],.7,trim,GOLD);g.rod([22,61,s*7],[28,69,s*6],.88,trim,GOLD);
    for(let j=0;j<9;j++)g.rod([-12+j*.41,46+j*4,s*7],[-23+j*.96,44+j*5,s*4],3.8,mul(c,.85),mat,6,.65)
   }
  }else{
   let h={king:86,queen:77,pawn:55,bishop:69}[k],top=k==='pawn'?16:20;
   let neck=[[13,25],[11,31],[9.5,38],[8.7,h-14],[9.1,h-8],[10,h-5],[12,h-4],[15,h-3],[17,h-2],[17,h],[15,h+1.3],[12,h+1.7],[12,h+3],[top-1,h+5],[top,h+6],[top,h+8],[top-1,h+9],[12,h+10],[11,h+11],[0,h+11]];
   g.turn(0,0,base.concat(neck),c,mat,n,true);ring(h-2,17.65,1.55);ring(h+6.6,top+.25,1.25);
   let y=h+10;
   if(k==='pawn')g.ball(0,y+14,0,17.8,17.8,17.8,c,mat,g.lod?48:96);
   if(k==='king'||k==='queen'){
    g.turn(0,0,[[0,y],[12,y],[13,y+4],[14,y+10],[17,y+16],[19,y+20],[19,y+22],[17,y+24],[13,y+24],[10,y+27],[6,y+28],[0,y+28]],c,mat,n,true);
    ring(y+3,14,1.5);ring(y+19.5,19.65,2.5);
    for(let i=0;i<12;i++){
     let a=i*TAU/12,x=Math.cos(a),z=Math.sin(a);
     g.ball(14*x,y+10.5,14*z,1.6,2.1,1.6,trim,GOLD,10);
     if(k==='queen'){g.rod([17*x,y+22,17*z],[20*x,y+35,20*z],3.1,c,mat,8,1.6);g.ball(20*x,y+35,20*z,2.5,2.5,2.5,trim,GOLD,10)}
    }
    if(k==='king'){
     g.cyl(0,y+27,0,5,4,trim,GOLD,28,4);
     g.box(0,y+29,0,5.8,21,5.8,trim,GOLD);g.box(0,y+40,0,19.5,5.9,6,trim,GOLD);
     g.box(0,y+40.5,3.2,4.5,4.6,1.2,0x9f1e19,GLASS)
    }else g.ball(0,y+30,0,6.5,6,6.5,trim,GOLD)
   }
   if(k==='bishop'){
    g.turn(0,0,[[0,y],[9,y],[14,y+5],[16,y+12],[15,y+19],[11,y+26],[4,y+34],[0,y+35]],c,mat,48,true);
    g.ball(0,y+36,0,4,4,4,trim,GOLD);g.rod([1,y+13,15.9],[11,y+25,5],1.4,0x31251f,STONE,6)
   }
  }
  if(f!==1)g.transform(start,0,0,0,f,f,f,0)
 }
 function board(g,c){
  for(let j=0;j<10;j++)for(let i=0;i<2;i++){
   let x=(i-.5)*50,z=j*50-225;
   g.box(x,-3,z,50,2.86,50,0x473121,WOOD);
   g.box(x,-1,z,49.87,1,49.87,(i+j)%2?c:0xecdbbd,MARBLE)
  }
  g.box(0,-16,0,100,13,528,0x683418,WOOD);g.box(0,-12,0,100,1.2,529,brass,GOLD);
  for(let d of [-1,1]){
   g.box(0,-5,257*d,100,5,14,0x8d4726,WOOD);
   for(let r of [251,253,261,263])g.box(0,-.6,r*d,100,.75,.55,gold,GOLD);
   for(let i=0;i<8;i++)g.box(i*12.5-44,-.1,257*d,3.25,.22,3.25,brass,GOLD,Math.PI*.25)
  }
 }

 const roof=0x496181,lime=0xffebbf,glass=0x283d52;
 function frustum(g,x,y,z,w,d,h,W,D,color,m=SLATE){
  let ring=(Y,A,B)=>[[x-A/2,Y,z-B/2],[x-A/2,Y,z+B/2],[x+A/2,Y,z+B/2],[x+A/2,Y,z-B/2]];
  let a=ring(y,w,d),b=ring(y+h,W,D);
  for(let i=0;i<4;i++){let j=(i+1)%4;g.quad(a[i],a[j],b[j],b[i],color,m)}
  g.quad(...b,color,m);g.quad(...a.reverse(),color,m)
 }
 function tower(g,c){
  // Four genuinely separated trussed legs, linked with horizontal
  // platforms, curved diagonal members and arches on all four sides.
  let sections=[[1,36,8],[12,30.8,7.7],[23,26.3,7],[33,23,6.2],[43,20,5.9],[52,17.3,5],[60,14.8,4.6],[69,12,4],[77,10.2,3.6],[86,8.2,3],[95,6.6,2.5],[105,5.4,1.9],[118,4.3,1.6],[132,3.6,1.3],[146,3.1,1.1],[161,2.75,1]];
  let dark=mul(c,.54),highlight=mul(c,1.2);
  const beam=(a,b,r,co)=>g.rod(a,b,r,co,STEEL,g.lod?3:4);
  for(let side=0;side<4;side++){
   let start=g.end;
   for(let i=0;i<sections.length-1;i++){
    let [y,a,t]=sections[i],[Y,A,T]=sections[i+1],r=.23+t*.088;
    for(let j of [-1,1])beam([a+j*t,y,a+t],[A+j*T,Y,A+T],r*1.18,c);
    beam([a-t,y,a-t],[A-T,Y,A-T],r,dark);
    beam([a+t,y,a-t],[A+T,Y,A-T],r,c);
    for(let j of [-1,1]){
     beam([a-t*j,y,a+t],[A+T*j,Y,A+T],r*.55,highlight);
     if(i<9&&!g.lod)beam([a-t*j,y,a-t],[A+T*j,Y,A-T],r*.37,dark);
     if(!g.lod||i%2===0)beam([a+t,y,a+t*j],[A+T,Y,A-T*j],r*.55,c);
     if(i<7&&!g.lod)beam([a-t,y,a+t*j],[A-T,Y,A-T*j],r*.43,dark)
    }
    beam([a-t,y,a+t],[a+t,y,a+t],r*.74,c);
    beam([a+t,y,a-t],[a+t,y,a+t],r*.74,c);
    beam([a-t,y,a-t],[a-t,y,a+t],r*.6,dark);
    beam([a-t,y,a-t],[a+t,y,a-t],r*.6,dark);
    if(y>38){
     beam([-(a-t),y,a+t],[a-t,y,a+t],r*.65,c);
     for(let j of [-1,1])beam([j*(a-t),y,a+t],[-j*(A-T),Y,A+T],r*.55,highlight)
    }
   }
   for(let s of [-1,1])for(let j=0;j<11;j++){
    let a=j/11*1.42,b=(j+1)/11*1.42;
    let arc=(A,D)=>[s*(29+D)*Math.sin(A),4+(25+D)*Math.cos(A),35-5.8*Math.cos(A)];
    beam(arc(a,0),arc(b,0),.85,c);beam(arc(a,3),arc(b,3),.48,highlight);
    beam(arc(a,0),arc(b,3),.33,dark);
    if(j<7)beam(arc(a,3),[arc(a,3)[0],33,29],.3,c)
   }
   g.box(36,0,36,18,4.8,18,0xc3a07a);g.box(36,4.8,36,17,1,17,0xffd496);
   g.transform(start,0,0,0,1,1,1,side*Math.PI/2)
  }
  for(let [y,w,h] of [[33,62,4],[69,36,3.8],[159,13,2.6],[167,10,2]]){
   g.box(0,y,0,w,h,w,c,STEEL);g.box(0,y+h*.32,0,w+.3,h*.48,w+.3,0x302f34,GLASS);
   g.box(0,y+h-.2,0,w+1,.65,w+1,highlight,STEEL);
   for(let s of [-1,1])for(let j=1;j<w;j+=3.6){
    g.box(j-w/2,y,s*w/2,.49,h+.6,.71,highlight,STEEL);
    g.box(s*w/2,y,j-w/2,.71,h+.6,.49,highlight,STEEL)
   }
  }
  g.box(0,160,0,8,10,8,dark,STEEL);
  g.cyl(0,168,0,4.8,5,c,STEEL,12,2.8);
  g.cyl(0,173,0,1.9,15,0xddba88,GOLD,8,.28);
  g.ball(0,187,0,.71,.71,.71,0xc4422c,GLASS,8)
 }
 // A pane is a single sheet. Build the wall between openings, leaving
 // space for a second line of windows and objects at different depths.
 function pane(g,x,y,z,w,h,color=0x61b9d0){
  g.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],color,CRYSTAL)
 }
 function windowWall(g,width,y,h,z,d,openings,c){
  let edge=-width/2;
  for(const [x,w] of openings.concat([[width/2,0]])){
   const right=x-w/2;
   if(right-edge>.001)g.box((edge+right)/2,y,z,right-edge,h,d,c);
   edge=x+w/2
  }
 }
 function salon(g,x,y,z,w,h,lit){
  g.box(x,y,z,w,h,.18,lit?0x975939:0x172639,PLAIN);
  for(const side of [-1,1]){
   g.box(x+side*w*.41,y,z+.48,w*.16,h,.51,lit?0x6a2833:0x253247,WOOD);
   g.box(x+side*w*.41,y+h*.4,z+.57,w*.18,.16,.65,brass,GOLD)
  }
  if(lit){
   g.cyl(x,y+h*.62,z+.89,.08,h*.38,brass,GOLD,5);
   g.ball(x,y+h*.59,z+.89,w*.16,h*.095,w*.16,0xffce74,GLOW,8)
  }
 }
 function pavilion(g,c){
  g.box(0,0,-3,51,31,37,c);
  const bays=[-18,-9,0,9,18].map(x=>[x,4.6]);
  windowWall(g,51,0,31,18.5,6,bays,c);
  for(let [y,h] of [[0,2],[15,6],[27,4]])g.box(0,y,18.5,51,h,6,c);
  for(let y of [2,18,29])g.box(0,y,0,53,1.4,45,lime);
  for(let i=-2;i<=2;i++){
   let x=i*9;
   for(let [y,h] of [[2,13],[21,6]]){
    salon(g,x,y,18.9,4.6,h,(i+y)%3===0);pane(g,x,y,21.3,4.6,h);
    g.box(x,y,21.58,.27,h,.24,lime);g.box(x,y+h*.64,21.62,4.6,.26,.22,lime)
   }
   g.cyl(x-3.6,2,23,1.25,15,lime,STONE,8,1.05);g.box(x,19,23,10,1.4,3.4,lime);
  }
  frustum(g,0,31,0,53,45,9,30,27,roof);
  g.turn(0,0,[[0,36],[20,36],[20,40],[16,41],[16,56],[20.5,57],[20,59],[16,60],[16,63],[0,63]],c,STONE,32);
  for(let j=0;j<16;j++){
   let i=g.end;
   salon(g,0,44,16.25,3.8,10,j%4===0);pane(g,0,44,18.4,3.7,10);g.box(0,48,18.7,4,.42,.45,lime);
   g.cyl(3.4,41,18.8,.92,14,lime,STONE,8,.83);
   g.transform(i,0,0,0,1,1,1,j*TAU/16)
  }
  let rib=[[18,60],[18.5,64],[17.9,69],[16.5,74],[14,78],[9,81.5],[4,83]];
  g.turn(0,0,rib,0x40697a,STEEL,40,true);
  for(let j=0;j<16;j++){
   let a=j*TAU/16;let last;
   for(let [r,y] of rib){let p=[Math.sin(a)*r,y,Math.cos(a)*r];if(last)g.rod(last,p,.49,gold,GOLD,4);last=p}
  }
  g.turn(0,0,[[0,82],[5.4,82],[5.4,84],[3,85],[3,89],[4,91],[3,92],[2,94],[.5,95],[.28,100],[0,101]],gold,GOLD,14);
  g.ball(0,95,0,1.25,1.25,1.25,gold,GOLD,10)
 }
 // Mansion roof, recessed glass and a loggia deep enough to walk through.
 function palace(g,c){
  const centres=Array.from({length:9},(_,j)=>(j-4)*100/9);
  const upper=centres.flatMap(x=>[[x-2.45,3.08],[x+2.45,3.08]]);
  windowWall(g,100,0,10,-4.5,7,centres.map(x=>[x,8]),c);
  g.box(0,10,-4.5,100,4.6,7,c);
  for(const [y,h] of [[14.6,1.65],[22.91,2.09]])g.box(0,y,.25,100,h,16.5,c);
  windowWall(g,100,16.25,6.66,.25,16.5,upper,c);
  for(let i=-4;i<=4;i++){
   let x=i*11.11111;
   pane(g,x,0,-1.05,8,10,0x64c1cc);
   if(i%3)salon(g,x,0,-5.6,8,10,Math.abs(i)===1);
   else{
    pane(g,x,0,-7.9,8,10);
    g.box(x,0,-4.5,8,.34,7,0xc5a579,TILE)
   }
   g.box(x,0,-.74,.48,10,.27,brass,GOLD);
   g.box(x,5,-.71,8,.48,.23,brass,GOLD);
   let col=x-5.55556;
   g.box(col,0,4.8,2.2,8,8.5,c);
   g.box(col,0,5.2,3.45,1.6,9,lime);
   g.cyl(col,1.6,9.1,1.02,6.4,lime,STONE,8,.84);
   g.box(col,7.45,5,3,1.1,10,lime);
   g.arch(x,8.5,4,4.47,1.08,10,c,STONE,10,6.16);
   g.arch(x,8.5,9,4.47,.78,.86,lime,STONE,10);
   g.box(x,12.25,9.58,1.08,1.75,.65,lime);
   for(let s of [-1,1]){
    let X=x+2.45*s;
    pane(g,X,16.25,8.29,3.08,6.66);
    salon(g,X,16.25,5.83,3.08,6.66,(i*2+s+9)%5===0);
    g.box(X,16.15,8.92,.32,6.7,.26,lime);
    g.box(X,20.57,8.95,3.1,.31,.18,lime);
    g.box(X,22.92,8.66,4.02,.53,1.46,lime);
    pane(g,X,16.25,-7.81,3.08,6.66);
    g.box(X,16.25,-8.04,.3,6.66,.22,lime)
   }
   g.box(col,15,8.54,1,9,1.22,lime)
  }
  // Exact coplanar end sections. Every neighbouring wing meets here.
  g.box(0,14,-.2,100,1.2,20.2,lime);g.box(0,15.3,0,100,.47,18.5,brass);g.box(0,24,0,100,1.5,19.5,lime);
  frustum(g,0,25.5,0,100,19.6,9,100,5.4,roof);
  g.box(0,34.35,0,100,.93,5.99,0x607791,STEEL);
  for(let i=-6;i<=6;i++){
   let x=i*7.65;
   for(let side of [-1,1]){
    g.box(x,26.1,side*7,3.5,4.15,4,lime);
    g.box(x,26.6,side*9.04,2.28,3.35,.1,0x172639,PLAIN);
    pane(g,x,26.6,side*9.28,2.28,3.35);
    g.box(x,26.6,side*9.36,.19,3.35,.19,brass,GOLD);
    frustum(g,x,30.2,side*7.25,4.5,4.72,2.2,.5,4.22,roof)
   }
   if(i%3===0){g.box(x+4,30,-3,2.7,8,3,c);g.box(x+4,37,-3,3.5,1,3.6,lime)}
  }
  // Projecting central entrance, open passage and clock gable.
  for(let s of [-1,1]){
   g.box(s*12,0,10,2.9,25,8,c);
   for(let a of [6.55,11.65]){
    g.cyl(s*a,1.5,14.8,.97,22,lime,STONE,10,.81);
    for(let y of [0,23.2])g.box(s*a,y,14.8,2.5,1.6,2.54,lime)
   }
  }
  windowWall(g,25,16,7,11,5.4,[[-8.8,3.55],[0,3.55],[8.8,3.55]],c);
  g.box(0,15.1,11,25,.9,5.4,c);g.box(0,23,11,25,3.1,5.4,c);
  for(let x of [-8.8,0,8.8]){
   pane(g,x,16,13.5,3.55,7);salon(g,x,16,10.86,3.55,7,x===0);
   g.box(x,16,14.06,.32,7,.26,lime);
   g.box(x,20.57,14.09,3.55,.31,.18,lime)
  }
  g.arch(0,8.25,11.45,5.3,1.15,6.5,lime,STONE,15,7.05);
  for(let y of [14.7,24.8])g.box(0,y,5,28,1.54,22,lime);
  frustum(g,0,26,1,27,29,13,17,17,0x3e526e);
  g.box(0,39,1,18,1,18,0x65748b,STEEL);
  g.tri([-14,26,15],[14,26,15],[0,35,15],c);
  for(let s of [-1,1])g.rod([14*s,26,15],[0,35,15],.82,lime,STONE,5);
  for(let [r,z,col] of [[3.27,15.38,brass],[2.79,15.67,ivory]]){
   let i=g.end;g.cyl(0,0,0,r,.47,col,STONE,22);g.transform(i,0,29.83,z,1,1,1,0,Math.PI/2)
  }
  g.rod([0,30,16.4],[.1,32,16.4],.17,glass);g.rod([0,30,16.4],[-1.5,29.2,16.4],.16,glass);
  for(let x of [-8,8])g.cyl(x,39,6,.65,5,brass,GOLD,7,.04)
 }
 function wing(g,c){
  g.box(0,0,0,10,23,100,c);
  for(let side of [-1,1]){
   let start=g.end;
   const bays=Array.from({length:14},(_,i)=>[-46.4+7.14*i,3.9]);
   windowWall(g,100,0,23,6.25,2.5,bays,c);
   for(let [y,h] of [[0,2.6],[12.2,3.8],[21.84,1.16]])g.box(0,y,6.25,100,h,2.5,c);
   for(let [x,w] of bays)for(let [y,h] of [[2.6,9.6],[16,5.84]]){
    pane(g,x,y,7.43,w,h);g.box(x,y,7.7,.24,h,.23,lime);
    salon(g,x,y,5.22,w,h,x>12&&x<24)
   }
   g.transform(start,0,0,0,1,1,1,side*TAU/4)
  }
  for(let j=0;j<14;j++){
   let z=-46.4+j*7.14;
   for(let s of [-1,1]){
    g.box(8.1*s,2,z+2.94,1.9,21,1.1,lime);
    g.box(7.6*s,25,z,3.64,3.85,3.06,lime);g.box(9.51*s,25,z,.32,3.19,2.28,glass,GLASS)
   }
  }
  for(let y of [0,13,23])g.box(0,y,0,18.6,1.6,100,lime);
  frustum(g,0,24,0,18,100,9,4.8,100,roof)
 }
 function skyline(g,c){
  for(let j=0;j<3;j++)for(let i=0;i<7;i++){
   let x=-43+i*14.29,z=j*21-22+(rand()-.5)*3,w=12+rand()*1.6,h=10+rand()*22+(j<=1&&i%3===0?13:0),d=12+6*rand();
   let wall=mul(c,.7+.39*rand());
   g.box(x,0,z,w,h,d,wall);
   let rc=pick([0x596175,0x934735,0x3e5665,0x847063]);
   frustum(g,x,h,z,w+.3,d+.5,3+rand()*3,w-3,3,rc);
   if(i%2===1)g.box(x-2,h+2,z,1.6,5,2,wall);
   let ww=w/4;
   if(!g.lod){
    g.box(x,h-.6,z,w+.64,.76,d+.7,lime);
    g.box(x,h-1.3,z,w+.32,.38,d+.3,rc);
    g.box(x+3,h+.3,z+1,1.33,6.85,2,wall);
    g.box(x+3,h+6.7,z+1,1.64,.61,2.5,0xbc724e);
    for(let s of [-1,1]){
     g.box(x+s*2.85,h+.12,z+d*.32,2.7,2.1,d*.25,wall);
     g.box(x+s*2.85,h+.4,z+d*.45,1.6,1.7,.16,glass,GLASS);
     frustum(g,x+s*2.85,h+2.22,z+d*.32,3,d*.29,1,1,d*.29,rc)
    }
   }
   for(let y=3;y<h-2;y+=5.75){
    if(g.lod)g.box(x,y,z+d*.5,w*.8,2.9,.31,glass,GLASS);
    else{
     for(let b=-1;b<=1;b++){
      g.box(x+b*ww,y,z+d*.5,1.7,2.7,.34,glass,GLASS);
      g.box(x+b*ww,y-.32,z+d*.5,2.4,.42,.81,lime)
     }
     if(i%2===1)g.box(x,y-.5,z+d*.5,w,.44,1.1,rc);
     for(let s of [-1,1])g.box(x+s*w*.5,y,z,.27,2.65,d*.6,glass,GLASS)
    }
   }
  }
 }
 function tree(g,x,y,z,h,r,col){
  g.rod([x,y,z],[x+.6,y+h*.73,z],.048*h,0x543721,WOOD,6,.021*h);
  let count=g.lod?4:19,stored=seed;
  for(let i=0;i<count;i++){
   let a=i*2.4,t=i?(.41+rand()*.46):0;
   let X=x+Math.cos(a)*r*t,Y=y+h*(i?.61+rand()*.2:.84),Z=z+Math.sin(a)*r*t;
   let D=r*(i?.29+rand()*.32:.87)*(g.lod?1.15:1),dy=h*(i?.093+rand()*.135:.21);
   let top=[X,Y+dy,Z],low=[X,Y-dy,Z],hue=mul(col,.75+rand()*.45);
   let edge=[];
   for(let j=0;j<6;j++){
    let b=a+TAU*j/6,R=D*(.83+.34*rand());
    edge.push([X+Math.cos(b)*R,Y+dy*(rand()-.5)*.66,Z+Math.sin(b)*R])
   }
   for(let j=0;j<6;j++){
    let b=edge[j],p=edge[(j+1)%6];
    g.tri(top,p,b,mul(hue,.78+rand()*.42),LEAF);g.tri(low,b,p,mul(hue,.66+rand()*.29),LEAF)
   }
  }
  seed=stored;rand()
 }
 function avenue(g,c){
  for(let i=0;i<8;i++)tree(g,-43.8+12.5*i,0,rand()*2.5-1,13+rand()*8,4.85+rand()*2,i%4===1?0xc59b37:mul(c,.83+.3*rand()))
 }
 function court(g,c){
  g.box(0,.1,0,100,.25,100,0xe4c99a,TILE);
  for(let i of [-1,1])for(let j of [-1,1]){
   let x=i*25,z=j*26;g.box(x,.38,z,26,1,27,c,GRASS);
   for(let s of [-1,1]){
    g.box(x+s*12,.6,z,1.72,2.61,27,0x45752a,GRASS);g.box(x,.6,z+s*12.7,25,2.55,1.66,0x406322,GRASS)
   }
   for(let s of [-1,1])tree(g,x+6*s,1,z,8+rand()*4,3.65,0x54732c)
  }
  g.turn(0,0,[[0,.5],[13,.5],[13,2.8],[12,3.1],[11,3.1],[11,2],[0,2]],lime,STONE,32);
  g.cyl(0,2,0,11,.31,0x2faaaa,WATER,32);
  g.turn(0,0,[[0,2],[4,2],[2,5],[1.5,6],[7,8],[7,9],[1.5,9],[1,12],[4,13],[4,14],[0,14]],0xffdfac,STONE,20);
  g.ball(0,15,0,1.7,1.7,1.7,gold,GOLD,10)
 }
 function river(g,c){
  g.box(0,-.94,0,100,1.4,58,c,WATER);
  for(let s of [1,-1]){
   g.box(0,.2,30*s,100,2.65,4.7,0xbf9e78);g.box(0,2.8,30*s,100,.56,5.2,lime)
  }
  g.box(26,.2,-2,8.6,1.5,28,0x324756);g.box(26,1.7,-2,9,1.4,28,ivory);
  g.box(26,3.1,-2,7,2.6,21,0x294250,GLASS);g.box(26,5.7,-2,8,.61,22,ivory);
  g.box(26,6,-8,2,3,2,0xb23c21)
 }

 const worlds=(typeof ParallaxWorlds==='function'?ParallaxWorlds:require('./worlds.js'))({
  TAU,RAD,rand,pick,mul,clamp,tree,frustum,pane,brass,gold,steel,ivory,onyx,
  STONE,GOLD,STEEL,GLASS,GRASS,LEAF,SLATE,MARBLE,WATER,WOOD,PORCELAIN,TILE,PLAIN,PEARL,CRYSTAL,RUST,RIVER,GLOW
 });
 const catalog={
  ...worlds.catalog,
  eiffel:['Iron tower','#956044'],palace:['Palace façade','#f9dcaf'],wing:['Courtyard wing','#f6d7a9'],pavilion:['Domed pavilion','#f3d3a6'],city:['Roofscape','#e8d1ba'],trees:['Tree avenue','#729236'],tree:['Plane tree','#548238'],court:['Parterre garden','#8dab35'],river:['River & boat','#2a929e'],ground:['Plaza','#dbbf95'],board:['Marble board','#175150'],table:['Table top','#3a2618'],water:['River valley','#1f3f49'],bridge:['Rail bridge','#80432f'],
  king:['King','#ffebc9'],queen:['Queen','#eee2c7'],knight:['Knight','#273449'],bishop:['Bishop','#f0dfc4'],rook:['Rook','#f8dfb8'],pawn:['Pawn','#223448'],
  cube:['Block','#ee8964'],ball:['Sphere','#4eadc7'],ring:['Torus','#e1af52'],pillar:['Column','#e5c49c'],arch:['Open arch','#c6985e'],cone:['Cone','#47a78c'],stairs:['Steps','#beb8b2']
 };
 const uid=()=>Math.random().toString(36).slice(2);
 function part(kind,x=0,z=0,scale=100,yaw=0,color=null,name=null,y=0,sx=100,sy=100,sz=100){
  let a=catalog[kind]||['Model','#dc9e71'];
  return {id:uid(),kind,name:name||a[0],x,y,z,scale,yaw,tilt:0,roll:0,color:color||a[1],sx,sy,sz,hidden:false,finish:'auto'}
 }
 // A through-truss rail bridge: riveted, laced steel over an open timber deck.
 function bridge(g,c){
  const far=-4000,near=320,H=91,P=140,X=31,fine=!g.lod;
  const dark=mul(c,.68),lit=mul(c,1.16),rust=0x50382e,wood=[0x5b4636,0x6d5642,0x48372b,0x776250];
  const iron=(x,y,z,w,h,d,col=c)=>g.box(x,y,z,w,h,d,col,RUST);
  const bar=(a,b,r,col=c,n=4)=>g.rod(a,b,r,col,RUST,n);
  // Long members are cut at each panel: full-length slivers are slow to fill.
  const run=(x,y,w,h,col,m=RUST)=>{for(let z=y>50?near-40:near;z>far;z-=P){const d=Math.min(P,z-far);g.box(x,y,z-d/2,w,h,d,col,m)}};
  for(let x of [-13,13]){
   run(x,3.2,4.2,.7,rust);run(x,3.9,.9,2.4,rust);run(x,6.3,2.1,1.4,0x9299a3,STEEL);
   run(x*.56,3.2,1,2.6,rust);run(x*1.4,-8,3,8,dark)
  }
  for(let z=near-6,i=0;z>far;z-=13,i++){
   g.box((rand()-.5)*1.8,0,z,45+rand()*3,3.2,7.2,wood[(rand()*4)|0],WOOD,(rand()-.5)*.025);
   if(fine&&z>-900)for(let x of [-13,13]){iron(x,3.2,z,7.4,.35,4.4,rust);for(let d of [-2.9,2.9])iron(x+d,3.5,z,.9,1,.9,dark)}
  }
  for(let s of [-1,1]){
   for(let k of [24.6,26.8])run(s*k,1,1.9,1.4,wood[1],WOOD);
   for(let y of [11,20])run(s*27.6,y,.7,.7,dark);
   for(let z=near-10;z>far;z-=P/4)iron(s*27.6,0,z,.9,20,.9,dark);
   // I-section chords, top and bottom.
   for(let y of [-7,H]){run(s*X,y,1.2,11,dark);run(s*X,y-1,3.6,1.5,c);run(s*X,y+10.5,3.6,1.5,lit)}
  }
  for(let z=near-40,bay=0;z>far;z-=P,bay^=1){
   const z2=Math.max(far,z-P);
   iron(0,-15,z,2*X,8,4,dark);
   for(let s of [-1,1]){
    const x=s*X,face=x-s*2.1;
    for(let d of [-3.6,3.6])iron(x,-5,z+d,3.4,H+6,1.1);
    if(fine&&z>-2200)for(let y=8,k=1;y<H-19;y+=10,k=-k)bar([face+s*.6,y,z-3.4*k],[face+s*.6,y+10,z+3.4*k],.38,lit,3);
    else iron(x,-5,z,1,H,6,dark);
    for(let d of [-1.1,1.1])bar([x+d,bay?H:6,z],[x+d,bay?6:H,z2],.85);
    for(let y of [2,H-12]){
     iron(x,y,z,3.9,15,22,dark);
     if(fine&&z>-800)for(let a=2.5;a<15;a+=5)for(let b=-8;b<=8;b+=4)iron(face,y+a,z+b,.7,1,1,lit)
    }
    bar([x,H-33,z],[s*17,H-15,z],.9);bar([x,H-24,z],[s*25,H-15,z],.5,dark)
   }
   // Latticed sway frame, then the lateral bracing above it.
   iron(0,H-16,z,2*X,2.2,3);iron(0,H+1,z,2*X,3,4,lit);
   for(let x=-X,k=0;x<X-1;x+=15.5,k^=1)bar([x,H-15+16*k,z],[x+15.5,H+1-16*k,z],.55,c,3);
   bar([-X,H+7,z],[X,H+7,z2],.8,dark);bar([X,H+7,z],[-X,H+7,z2],.8,dark);
   iron(0,H+6,(z+z2)/2,9,1.5,9,dark)
  }
 }
 // River with two wooded ridges. Everything here closes over the repeat.
 function valley(g,c){
  // Cut the water into short strips to keep the long perspective triangles narrow.
  for(let z=-4600;z<420;z+=100){
   const near=Math.min(z+100,420);
   g.quad([-50,-90,near],[50,-90,near],[50,-90,z],[-50,-90,z],c,RIVER)
  }
  for(let [z,base,amp,col,p] of [[-4600,184,38,0x5d7184,1.7],[-4180,55,48,0x2f4238,0]]){
   const h=x=>base+amp*(.6*Math.sin(x*TAU/100+p)+.28*Math.sin(x*TAU*3/100+2*p)+.12*Math.sin(x*TAU*7/100));
   for(let x=-50;x<50;x+=2.5){
    g.quad([x,-93,z],[x+2.5,-93,z],[x+2.5,h(x+2.5),z],[x,h(x),z],col,PLAIN);
    if(!p&&x<47)g.cyl(x+1.25,h(x+1.25)-6,z+4,1.7,13+rand()*13,0x24372c,PLAIN,6,.05)
   }
  }
 }
 function model(g,o){
  let c=nameColor(o.color);
  if(Object.hasOwn(worlds.models,o.kind))return worlds.models[o.kind](g,c);
  switch(o.kind){
   case 'eiffel':tower(g,c);break;
   case 'palace':palace(g,c);break;
   case 'wing':wing(g,c);break;
   case 'pavilion':pavilion(g,c);break;
   case 'city':skyline(g,c);break;
   case 'tree':tree(g,0,0,0,39,12,c);break;
   case 'trees':avenue(g,c);break;
   case 'court':court(g,c);break;
   case 'ground':g.box(0,-3,0,100,3,100,c,TILE);break;
   case 'river':river(g,c);break;
   case 'board':board(g,c);break;
   case 'table':g.box(0,-3,0,100,3,529,c,PLAIN);break;
   case 'water':valley(g,c);break;
   case 'bridge':bridge(g,c);break;
   case 'king':case 'queen':case 'knight':case 'bishop':case 'pawn':case 'rook':chess(g,o.kind,c,gold);break;
   case 'ball':g.ball(0,30,0,30,30,30,c,PORCELAIN,48);break;
   case 'cube':g.box(0,0,0,52,52,52,c,PLAIN);break;
   case 'cone':g.cyl(0,0,0,32,78,c,PORCELAIN,40,.2);break;
   case 'pillar':g.box(0,0,0,30,4,30,c);g.turn(0,0,[[0,4],[14,4],[14,7],[10,11],[8,11],[7,85],[13,90],[13,93],[0,93]],c,STONE,24);g.box(0,93,0,32,4,32,c);break;
   case 'arch':g.arch(0,44,0,36,9,21,c,STONE,26);for(let k of [-1,1])g.box(40.5*k,0,0,9,44,21,c);break;
   case 'stairs':for(let j=0;j<10;j++)g.box(0,0,40-j*8,100,(j+1)*4,8,c);break;
   case 'ring':{
    let p=[];for(let i=0;i<=24;i++)p.push([27+8*Math.cos(TAU*i/24),8+8*Math.sin(TAU*i/24)]);
    let start=g.end;g.turn(0,0,p,c,GOLD,50,true);g.transform(start,0,35,-8,1,1,1,0,Math.PI/2);break
   }
   case 'obj':{
    let v=o.vertices,n=o.normals;
    for(let i=0;i<v.length;i+=9){
     g.tri(v.slice(i,i+3),v.slice(i+3,i+6),v.slice(i+6,i+9),c,PLAIN,n?.slice(i,i+3),n?.slice(i+3,i+6),n?.slice(i+6,i+9))
    }
    break
   }
  }
 }
 function construct(objects,lod=0){
  let g=new Mesh(lod),bounds=[];
  for(let j=0;j<objects.length;j++){
   let o=objects[j];if(o.hidden)continue;
   seed=314135+o.kind.length*133;g.id=j+1;let start=g.end;
   model(g,o);
   let s=o.scale*.0001;
   g.transform(start,o.x,o.y,o.z,o.sx*s,o.sy*s,o.sz*s,o.yaw*RAD,o.tilt*RAD,o.roll*RAD);
   let finish=({polished:PORCELAIN,gold:GOLD,metal:STEEL,marble:MARBLE,matte:PLAIN,glass:CRYSTAL})[o.finish];
   let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(let i=start;i<g.end;i+=stride){
    if(finish!==undefined)g.data[i+19]=finish;
    for(let u=i;u<i+18;u+=6)for(let l=0;l<3;l++){let val=g.data[u+l];lo[l]=Math.min(lo[l],val);hi[l]=Math.max(hi[l],val)}
   }
   bounds[j]={lo,hi,start,end:g.end,anchorX:o.x};
  }
  return {data:g.data.subarray(0,g.end),bounds}
 }
 // Camera fitting uses the same model bounds at both levels of detail.
 // Keep six numbers per shape. Imported vertex arrays are immutable and
 // shared across undo snapshots, so they can be cached by identity.
 const shapes=new Map(),imports=new WeakMap();
 function localBox(o){
  if(o.kind!=='obj'){
   if(!shapes.has(o.kind)){
    const {lo,hi}=construct([part(o.kind)]).bounds[0];
    shapes.set(o.kind,{lo,hi})
   }
   return shapes.get(o.kind)
  }
  const v=o.vertices;
  if(!v?.length)return null;
  if(!imports.has(v)){
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(let i=0;i<v.length;i+=3)for(let j=0;j<3;j++){
    lo[j]=Math.min(lo[j],v[i+j]);hi[j]=Math.max(hi[j],v[i+j])
   }
   imports.set(v,{lo,hi})
  }
  return imports.get(v)
 }
 function depthBounds(objects,rake){
  // Include the camera origin so a scene entirely in front of or behind
  // Z=0 still has room for the distance from the camera reference plane.
  let far=0,near=0;
  for(const o of objects){
   if(o.hidden)continue;
   const box=localBox(o);
   if(!box)continue;
   // Project the box onto q = Z + rake * Y. Rotate that direction back
   // into model space in reverse order of Mesh.transform.
   const x=-Math.sin(o.yaw*RAD),z=Math.cos(o.yaw*RAD);
   const y=rake*Math.cos(o.tilt*RAD)+z*Math.sin(o.tilt*RAD);
   const c=Math.cos(o.roll*RAD),s=Math.sin(o.roll*RAD);
   const axes=[(x*c+y*s)*o.sx,(y*c-x*s)*o.sy,(z*Math.cos(o.tilt*RAD)-rake*Math.sin(o.tilt*RAD))*o.sz];
   let a=o.z+rake*o.y,b=a;
   for(let j=0;j<3;j++){
    const k=axes[j]*o.scale*.0001;
    a+=k*(k<0?box.hi:box.lo)[j];b+=k*(k<0?box.lo:box.hi)[j]
   }
   far=Math.min(far,a);near=Math.max(near,b)
  }
  return {far,near}
 }
 const scenes=[
  {title:'Paris Courtyards',key:'paris',description:'Open ironwork, the Seine and a connected palace',base:710,parallelFrame:{base:607,elev:21},scale:291,pitch:332,range:33,referenceSpan:682,elev:25,sky:['#3986bf','#ffe8bf'],light:46,haze:56,focus:'eiffel',objects:[
   ['ground',0,70,100,0,'#d5c4a8','Limestone plaza',0,100,100,710],
   ['city',-21,-249,100,0,'#e2d3c0','City skyline',0,100,99],
   ['city',14,-183,100,0,'#edceb7','Townhouses',0,100,95],
   ['trees',-4,-146,100,0,'#567c3d','Far embankment'],['trees',4,-71,100,0,'#738b2e','River walk',0,100,137,100],
   ['river',0,-109,100,0,null,'Seine'],
   ['city',-13,-49,100,0,'#f8d3ad','Riverside quarter',0,100,66,73],
   ['eiffel',8,12,94,0,'#9c6648','Eiffel Tower'],
   ['trees',-4,47,100,0,'#638331','Tuileries trees'],
   ['pavilion',-37,80,100,0,null,'Domed hall'],
   ['trees',12,108,100,0,'#729333','Palace gardens',0,100,195,105],
   ['palace',0,124,100,0,'#e8c591','Rear gallery'],
   ['court',0,197,100,0,null,'Fountain court',0,100,100,124],
   ['wing',50,198,100,0,null,'Connecting wings',0,100,100,146],
   ['palace',0,273,100,0,null,'Grand arcade'],
   ['court',0,351,100,0,'#8eac43','Front lawns',0,100,100,121],
   ['trees',2,384,100,0,'#467735','Garden walk',0,100,122,100]
  ]},
  {title:'The Grandmasters',key:'chess',description:'Turned ivory and carved obsidian on a walnut table',base:631,parallelFrame:{base:644,elev:25},scale:287,pitch:335,range:34,referenceSpan:467,elev:33,sky:['#101928','#355465'],light:31,haze:0,focus:'rook',objects:[
   ['table',0,0,100,0,'#3a2618','Walnut table'],
   ['king',-24,-125,93,-11,'#f2d6a4','Ivory kings'],
   ['knight',25,-25,90,-25,'#25354b','Midnight knights'],
   ['rook',-24,75,97,12,'#f8dfb8','Ivory rooks'],
   ['pawn',25,175,91,0,'#223448','Obsidian pawns']
  ]},
  {title:'Garden of Arches',key:'cloister',description:'A vaulted arcade, polished sphere and a walled garden',base:740,parallelFrame:{base:679,elev:22},scale:287,pitch:357,range:35,referenceSpan:450,elev:28,sky:['#488dc1','#ffe3ac'],light:27,haze:28,focus:'arch',objects:[
   ['ground',0,58,100,0,'#dbc8ab','Mosaic',0,100,100,548],['trees',2,-183,100,0,'#496329','Rear grove',0,100,310,160],['pavilion',0,-152,127],['palace',1,-104,100],['trees',0,-84,100],['court',0,-20,100],['pillar',49,-43,97],['arch',49,60,100],['tree',28,81,118],['trees',4,285,100,0,'#5a7728','Orange grove',0,100,140,100],['ball',-2,120,92,0,'#209588'],['stairs',0,231,100,0,'#e1c495','Stone steps',0,100,60,100]
  ]},
  {title:'Glasshouse',key:'glass',description:'Coloured glass in front of gilded rings',base:700,parallelFrame:{base:690,elev:24},scale:287,pitch:345,range:33,referenceSpan:520,elev:27,sky:['#0f1a2b','#4f7385'],light:35,haze:0,focus:'ball',objects:[
   ['table',0,0,100,0,'#26333d','Slate table'],
   ['ring',-5,-170,110,0,'#d8a84e','Gilded rings'],['pillar',24,-110,105,0,'#ff8fb1','Rose glass columns',0,100,100,100,'glass'],
   ['cube',-26,-35,70,30,'#ffc15e','Amber glass blocks',0,100,100,100,'glass'],['ball',14,30,85,0,'#6fe3d0','Aqua glass spheres',0,100,100,100,'glass'],
   ['ball',-22,95,35,0,'#e8553f','Coral marbles'],['cone',-12,160,85,0,'#7ab8ff','Blue glass cones',0,100,100,100,'glass']
  ]},
  {title:'Iron Crossing',key:'bridge',description:'A rail bridge running into the far haze',base:974,parallelFrame:{base:954,elev:4},scale:380,pitch:445,range:36,referenceSpan:330,elev:4,sky:['#284577','#ffc989'],light:38,haze:72,focus:'bridge',objects:[
   ['water',0,0,100,0,'#1f3f49','River valley'],['bridge',0,0,100,0,'#80432f','Rail bridge',0,90]
  ]},
  ...worlds.scenes,
  {title:'New sculpture',key:'empty',description:'A blank 3D scene for models and primitives',base:750,scale:320,pitch:325,range:32,elev:24,sky:['#1c3147','#71979e'],light:35,haze:0,focus:null,objects:[]}
 ];
 // Preserve each method's framing across switches.
 function setViewing(s,viewing){
  if(viewing===s.viewing)return;
  const ref=scenes.find(p=>p.key===s.key);
  const target=viewing==='parallel'&&ref.parallelFrame?ref.parallelFrame:ref;
  const frame=s.otherFrame||{
   pitch:s.pitch,
   base:clamp(s.base-ref.base+target.base,180,1100),
   elev:clamp(s.elev-ref.elev+target.elev,2,68)
  };
  s.otherFrame={pitch:s.pitch,base:s.base,elev:s.elev};
  s.pitch=frame.pitch;s.base=frame.base;s.elev=frame.elev;s.viewing=viewing
 }
 function fresh(i=0,viewing='cross'){
  const {title,key,base,scale,pitch,range,elev,sky,light,haze,objects}=scenes[i];
  const s={format:'solid-array-1',title,key,base,scale,pitch,range,elev,sky:sky.slice(),light,haze,viewing:'cross',objects:objects.map(a=>Object.assign(part(...a),{finish:a[11]||'auto'}))};
  setViewing(s,viewing);return s
 }
 return {stride,CRYSTAL,construct,depthBounds,scenes,fresh,setViewing,catalog,part,clamp,uid};
})();
if(typeof module!=='undefined')module.exports=Solids;

