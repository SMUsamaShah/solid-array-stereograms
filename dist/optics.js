'use strict';
const Optics=(S=>{
const {clamp,stride}=S,rad=Math.PI/180;
const lerp=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};
const rgb=hex=>[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
function union(bounds){
 let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let b of bounds)if(b)for(let j=0;j<3;j++){lo[j]=Math.min(lo[j],b.lo[j]);hi[j]=Math.max(hi[j],b.hi[j])}
 if(!Number.isFinite(lo[0]))return {lo:[-50,0,-50],hi:[50,100,50]};
 return {lo,hi}
}
// The interval between copies encodes depth. In parallel view the interval
// shrinks towards us, even though the camera magnifies nearby objects.
// Connected scenery spans the whole repeat. Other models have a local
// coordinate frame, so changing the interval moves their feet on the grid
// without scaling their bodies by the same factor.
const continuous=new Set(['ground','board','palace','wing','court','stairs','trees','river','city']);
function camera(s,{width:w,height:h,view='stereo',swing=0,azimuth=32,altitude=28,zoom=1,focus=-1,panX=0,panY=0},bounds=[]){
 let orbit=view==='orbit', solo=orbit&&focus>=0&&!!bounds[focus];
 const parallel=!orbit&&!s.cross&&s.range>0;
 let x0=0,y0=0,z0=0,scale,hor,kt,focusY,span=s.span;
 let pitch=rad*(orbit?altitude:s.elev),slant=Math.sin(pitch),up=Math.cos(pitch),yaw=rad*(orbit?azimuth:0),cs=Math.cos(yaw),sn=Math.sin(yaw);
 let range=s.range/(200-s.range),Fx=w/1800,center=w*.5;
 let rake=orbit?slant/Math.max(.02,up):(s.key==='chess'?.29:.115);
 if(orbit){
  let b=solo?bounds[focus]:union(bounds);
  x0=(b.lo[0]+b.hi[0])*.5;y0=(b.lo[1]+b.hi[1])*.5;z0=(b.lo[2]+b.hi[2])*.5;
  const dx=b.hi[0]-b.lo[0],dy=b.hi[1]-b.lo[1],dz=b.hi[2]-b.lo[2];
  const footprint=Math.hypot(dx+(solo?0:200),dz);
  scale=zoom*Math.min(w*.94/Math.max(1,footprint),h*.92/Math.max(dy+.33*footprint,footprint*.63,1));
  hor=scale;kt=0;focusY=h*.5+panY*h;center+=panX*w;
 }else{
  // Use a gentler forward lens in parallel so a nearby solid still fits
  // between its neighbours as the spacing contracts.
  const lens=parallel?range*.5:range;
  kt=-2*lens/span;
  scale=s.scale*.01*Fx;
  hor=s.pitch*(1-lens)*Fx/100;focusY=s.base*Fx;
  if(parallel){
   // For the two long garden layouts, preserve the original framing at
   // the front path. This translates the image without resizing anything.
   const z=S.scenes.find(p=>p.key===s.key)?.frameZ||0;
   focusY+=scale*slant*z*(1/(1+2*range*z/span)-1/Math.max(.5,1+kt*z))
  }
 }
 // Both the repeat and the local projection share the same homogeneous
 // denominator. A linear numerator gives the requested far/near intervals
 // at -span/2 and +span/2 and preserves correspondences inside triangles.
 const unit=s.pitch*Fx/100, drop=s.range*.01*(1+kt*span*.5);
 const p0=unit*(1-drop*.5),p1=unit*(kt-drop/span);
 const layout=parallel?s.objects.map((o,i)=>{
  const b=bounds[i];
  if(!b||continuous.has(o.kind))return null;
  const width=b.hi[0]-b.lo[0];
  if(width>=100)return null;
  return {x:o.x,limit:Math.max(1,96/Math.max(.001,width))}
 }):[];
 function grid(q){
  if(!parallel)return hor;
  // Bound the interval for custom meshes far outside the camera's span.
  const d=unit*Math.max(.5,1+kt*q);
  return clamp(p0+p1*q,.32*d,1.2*d)
 }
 function spacing(q){return grid(q)*100/Math.max(.5,1+kt*q)}
 function worldX(x,q,model){
  return model?model.x+(x-model.x)*Math.min(model.limit,hor/grid(q)):x
 }
 function project(X,Y,Z,model,cycle=0){
  let x=X-x0,y=Y-y0,z=Z-z0,u=x*cs-z*sn,d=z*cs+x*sn,q=d+rake*y;
  let inv=1/Math.max(.5,1+q*kt);
  return [center+(grid(q)*(worldX(u,q,model)+cycle*100)+swing*q*Fx*.36)*inv,focusY+scale*(d*slant-y*up)*inv,q,inv]
 }
 function ground(u,v,y){
  // Invert the projection at the elevation of a dragged model.
  v-=focusY;
  const z=(v*(1+kt*rake*y)+scale*up*y)/Math.max(.02,scale*slant-v*kt);
  const Z=clamp(Math.round(z),-420,420),q=Z+rake*y;
  return [(u-center-swing*.36*Fx*q/Math.max(.5,1+kt*q))*100/spacing(q),Z]
 }
 return {w,h,orbit,solo,x0,y0,z0,scale,hor,kt,focusY,center,slant,up,cs,sn,rake,swing:swing*.36*Fx,project,
         parallel,layout,grid,spacing,worldX,ground,p0,p1}
}
function salt(x,z){
 let n=(Math.imul(x,1597334677)^Math.imul(z,3812015801))>>>0;
 n=Math.imul(n^(n>>>15),2246822519);n=Math.imul(n^(n>>>13),3266489917);
 return ((n^(n>>>16))>>>0)/4294967296
}
function noise(x,z){
 let X=Math.floor(x),Z=Math.floor(z),u=x-X,v=z-Z;
 u*=u*(3-2*u);v*=v*(3-2*v);
 return lerp(lerp(salt(X,Z),salt(X+1,Z),u),lerp(salt(X,Z+1),salt(X+1,Z+1),u),v)
}
const grain=new Float32Array(512*512);
for(let i=0;i<grain.length;i++)grain[i]=salt(i&511,i>>9)-.5;
const cloudLobes=[[.22,.088,.106,.042],[.15,.109,.128,.03],[.3,.109,.102,.029],[.36,.115,.087,.018],[.21,.127,.22,.011],[.72,.151,.12,.026],[.8,.159,.12,.021],[.65,.159,.08,.018]];
function background(s,w,h,cam,depth){
 let top=rgb(s.sky[0]),bottom=rgb(s.sky[1]),sky=s.haze>0&&!cam.orbit;
 let skyEnd=cam.orbit?1:sky?.36:.85;
 let arr=new Uint32Array(w*h);
 if(depth)return arr.fill(0xff000000);
 let pitch=cam.spacing(-s.span*.45);
 for(let y=0;y<h;y++){
  let v=y/h,t=Math.min(1,v/skyEnd);
  let R=lerp(top[0],bottom[0],t),G=lerp(top[1],bottom[1],t),B=lerp(top[2],bottom[2],t);
  let y0=y*w;
  if(!sky||v>.38){arr.fill((255<<24)|(B<<16)|(G<<8)|R,y0,y0+w);continue}
  // Periodic atmospheric light and faint cirrus behind the horizon.
  let n=Math.min(420,Math.max(2,Math.ceil(pitch)+1)),row=new Float32Array(n);
  for(let x=0;x<n;x++){
   let u=x/n,theta=u*6.2831853,si=Math.sin(theta),co=Math.cos(theta),m=0;
   for(let p=1;p<=16;p*=2)m+=noise(p*(co+v*1.8+4),p*(si+v*36+8))/p;
   let edge=.0;
   for(let [cx,cy,rx,ry] of cloudLobes){
    let du=Math.abs(u-cx);du=Math.min(du,1-du);
    edge=Math.max(edge,1.25-(du/rx)**2-((v-cy)/ry)**2)
   }
   row[x]=ease(.29,.86,edge+.76*(m-.99))*ease(.028,.065,v)*(.98-.48*ease(.091,.145,v)+.08*(m-.99))

  }
  for(let x=0;x<w;x++){
   let u=((x-w/2+swingSky(cam,w))/pitch+40)%1,a=Math.min(1,row[Math.floor(u*n)]);
   arr[y0+x]=(255<<24)|((B+(248-B)*a)<<16)|((G+(251-G)*a)<<8)|((R+(255-R)*a)|0)
  }
 }
 return arr
}
function swingSky(cam,w){return cam.swing*200}
function blank(w,h,shadow=false){
 let n=w*h;
 return {w,h,depth:new Float32Array(n).fill(-1e7),id:shadow?null:new Int32Array(n).fill(-1),u:shadow?null:new Float32Array(n),v:shadow?null:new Float32Array(n)}
}
// Constant-increment barycentric plane equations. Q is the z test;
// attribute weights are perspective corrected before interpolation.
function triangle(B,x0,y0,z0,k0,x1,y1,z1,k1,x2,y2,z2,k2,face,shadow){
 let w=B.w,h=B.h;
 let l=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),r=Math.min(w-1,Math.floor(Math.max(x0,x1,x2)-.5));
 if(l>r)return;
 let a=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),b=Math.min(h-1,Math.floor(Math.max(y0,y1,y2)-.5));
 if(a>b)return;
 let X=x1-x0,Y=y1-y0,U=x2-x0,V=y2-y0,det=X*V-U*Y;
 if(Math.abs(det)<1e-7)return;
 let inv=1/det,du=V*inv,dv=-Y*inv,eu=-U*inv,ev=X*inv;
 let u0=(l+.5-x0)*du+(a+.5-y0)*eu,v0=(l+.5-x0)*dv+(a+.5-y0)*ev;
 let dz1=z1-z0,dz2=z2-z0,dk1=k1-k0,dk2=k2-k0;
 for(let y=a;y<=b;y++,u0+=eu,v0+=ev){
  let u=u0,v=v0,i=y*w+l;
  for(let x=l;x<=r;x++,i++,u+=du,v+=dv){
   if(u<-.0000008||v<-.0000008||u+v>1.0000008)continue;
   let fu=u,fv=v;
   if(!shadow){
    let f=1/(k0+dk1*u+dk2*v);fu*=k1*f;fv*=k2*f
   }
   let z=z0+fu*dz1+fv*dz2;
   if(z<=B.depth[i])continue;
   B.depth[i]=z;
   if(!shadow){B.u[i]=fu;B.v[i]=fv;B.id[i]=face}
  }
 }
}
function sunlight(s){
 let a=s.light*rad;
 const x=-Math.sin(a)*.85,z=Math.cos(a)*.85,y=1;
 let k=1/Math.hypot(x,y,z);return {x:x*k,y:k,z:z*k,sx:x,sz:z}
}
function makeShadow(mesh,s,cam,light,quality){
 let t=mesh.data,idx=cam.solo?cam.object:-1;
 let {lo,hi}=idx>=0?mesh.bounds[idx]:union(mesh.bounds);
 let repeat=!cam.orbit,dx=light.sx,dz=light.sz;
 let x0=repeat?-50:lo[0]-Math.max(0,hi[1]*dx,lo[1]*dx)-(idx<0?102:2);
 let x1=repeat?50:hi[0]-Math.min(0,hi[1]*dx,lo[1]*dx)+(idx<0?102:2);
 let z0=lo[2]-Math.max(0,hi[1]*dz,lo[1]*dz)-2,z1=hi[2]-Math.min(0,hi[1]*dz,lo[1]*dz)+2;
 let sc=Math.min(quality*5,Math.sqrt(6800000/((x1-x0)*(z1-z0))));
 let w=Math.ceil((x1-x0)*sc);sc=w/(x1-x0);let h=Math.ceil((z1-z0)*sc);
 let B=blank(w,h,true);
 for(let i=0;i<t.length;i+=stride){
  if(idx>=0&&t[i+20]!==idx+1)continue;
  const model=cam.layout[t[i+20]-1];
  let Y=t[i+1],y=t[i+7],v=t[i+13],
   A=(cam.worldX(t[i],t[i+2]+cam.rake*Y,model)-Y*dx-x0)*sc,D=(t[i+2]-Y*dz-z0)*sc,
   E=(cam.worldX(t[i+6],t[i+8]+cam.rake*y,model)-y*dx-x0)*sc,F=(t[i+8]-y*dz-z0)*sc,
   G=(cam.worldX(t[i+12],t[i+14]+cam.rake*v,model)-v*dx-x0)*sc,H=(t[i+14]-v*dz-z0)*sc;
  let start=repeat?Math.ceil(-Math.max(A,E,G)/w):idx<0?-1:0;
  let end=repeat?Math.floor(1-Math.min(A,E,G)/w):idx<0?1:0;
  for(let n=start;n<=end;n++){
   let k=n*sc*100;
   triangle(B,A+k,D,Y,1,E+k,F,y,1,G+k,H,v,1,i,true)
  }
 }
 return {map:B.depth,w,h,x0,z0,sc,dx,dz,repeat}
}
function projectMesh(mesh,cam,buf,yOffset=0){
 let t=mesh.data,{w,h,orbit,solo,scale,hor,cs,sn,x0,y0,z0,slant,up,kt,rake,focusY,center,swing}=cam;
 let fy=focusY-yOffset;
 let xy=new Float64Array(12),j;
 for(let i=0;i<t.length;i+=stride){
  if(solo&&t[i+20]!==cam.object+1)continue;
  const model=cam.layout[t[i+20]-1];
  for(let u=i,j=0;u<i+18;u+=6){
   let x=t[u]-x0,y=t[u+1]-y0,z=t[u+2]-z0;
   let d=x*sn+z*cs,q=d+rake*y,f=1/Math.max(.5,1+kt*q);
   xy[j++]=center+(cam.worldX(x*cs-z*sn,q,model)*cam.grid(q)+q*swing)*f;xy[j++]=fy+scale*(d*slant-y*up)*f;xy[j++]=q;xy[j++]=f;
  }
  let a=xy[0],b=xy[1],d=xy[2],k=xy[3],A=xy[4],B=xy[5],D=xy[6],K=xy[7],X=xy[8],Y=xy[9],Z=xy[10],T=xy[11];
  if(orbit){
   for(let n=solo?0:-1;n<=(solo?0:1);n++){
    let dx=n*hor*100*cs,dy=n*scale*slant*100*sn,dz=n*100*sn;
    triangle(buf,a+dx,b+dy,d+dz,1,A+dx,B+dy,D+dz,1,X+dx,Y+dy,Z+dz,1,i+n+1,false)
   }
  }else{
   if(Math.max(b,B,Y)<0||Math.min(b,B,Y)>=buf.h)continue;
   let dx=k*cam.grid(d)*100,DX=K*cam.grid(D)*100,tx=T*cam.grid(Z)*100;
   let start=Math.ceil(Math.min(-a/dx,-A/DX,-X/tx)),end=Math.floor(Math.max((w-a)/dx,(w-A)/DX,(w-X)/tx));
   for(let n=start;n<=end;n++)triangle(buf,a+n*dx,b,d,k,A+n*DX,B,D,K,X+n*tx,Y,Z,T,i,false)
  }
 }
}

const taps=[[0,0],[-.57,.25],[.14,-.65],[.66,.35],[-.32,.88],[-.87,-.38],[.87,-.4],[.39,.88],[-.16,-.91],[.33,.17],[-.22,-.22],[.05,.36]];
function getShadow(sh,x,y,z,lightCos){
 let {map,w,h,sc,dx,dz,x0,z0,repeat}=sh;
 let u=(x-y*dx-x0)*sc-.5,v=(z-y*dz-z0)*sc-.5;
 if(repeat)u-=Math.floor(u/w)*w;
 let bias=.09+1.58/(sc*Math.max(.06,lightCos)),q=y+bias,block=0;
 let a=Math.round(u),b=Math.round(v);
 const sample=map[b*w+clamp(a,0,w-1)]-y;
 let radius=clamp(.68+.081*sample*sc,.82,4.4);
 for(let i=0;i<9;i++){
  let X=Math.round(u+radius*taps[i][0]),Y=Math.round(v+radius*taps[i][1]);
  if(repeat){if(X<0)X+=w;if(X>=w)X-=w}
  if(map[Y*w+X]>q)block++
 }
 return block/9
}
// Short-range contact shading, in model units rather than fixed pixels.
function ambient(buf,idx,x,y,d,step){
 const depths=buf.depth,w=buf.w;
 if(x<step*3||y<step*3||x>=w-step*3||y>=buf.h-step*3)return 1;
 let sum=0;
 for(let k=0;k<8;k++){
  let xx=k===0||k===4?0:k>4?-1:1, yy=k===2||k===6?0:k>2&&k<6?-1:1,off=(yy*w+xx)*step;
  let v1=depths[idx+off]-d,v2=depths[idx+3*off]-d;
  if(v1>.48&&v1<13)sum+=Math.min(1,(v1-.48)*.51)*(1-v1/13);
  if(v2>2.4&&v2<22)sum+=Math.min(1,(v2-2.4)*.24)*(1-v2/22)*.66
 }
 return 1-Math.min(.49,sum*.052)
}
function shade(buf,scene,cam,mesh,light,sh,opts,output,hit,yOffset,first,last){
 const {depth,id,u,v,w}=buf,t=mesh.data,{hor,kt,center,scale,slant,up,rake,cs,sn,orbit}=cam;
 const rough=!!opts.fast,depthOnly=opts.view==='depth';
 let step=clamp(Math.round(scale*1.12),1,9),sky=rgb(scene.sky[1]),haze=scene.haze/100,enableFog=!orbit&&haze>.001;
 let lx=light.x,ly=light.y,lz=light.z;
 for(let row=first;row<last;row++){
  let Y=row+yOffset,rw=w*row,base=w*Y;
  let vy=(slant-kt*(Y+.5-cam.focusY)/scale)/(up+slant*rake),vz=1-rake*vy;
  for(let X=0;X<w;X++){
   let index=rw+X,out=base+X,i=id[index];
   if(i<0)continue;
   let n=0;if(orbit){n=i%stride-1;i-=n+1}
   let object=t[i+20];
   if(hit)hit[out]=object;
   let q=depth[index];
   if(depthOnly){let d=clamp(Math.round(134+q*232/scene.span),9,255);output[out]=0xff000000|d*65793;continue}
   let a=u[index],b=v[index],c=1-a-b;
   let x=t[i]*c+t[i+6]*a+t[i+12]*b+n*100,y=t[i+1]*c+t[i+7]*a+t[i+13]*b,z=t[i+2]*c+t[i+8]*a+t[i+14]*b;
   let nx=t[i+3]*c+t[i+9]*a+t[i+15]*b,ny=t[i+4]*c+t[i+10]*a+t[i+16]*b,nz=t[i+5]*c+t[i+11]*a+t[i+17]*b;
   let vx=((X+.5-center)*kt-cam.swing)/hor,shadowX=x;
   if(cam.parallel){
    const model=cam.layout[object-1],g=cam.grid(q),U=X+.5-center;
    const d=Math.max(.5,1+kt*q),slope=g===cam.p0+cam.p1*q?cam.p1:g*kt/d;
    // Differentiate the local projection along a view ray for speculars.
    const local=model&&hor<model.limit*g,offset=local?(x-model.x)*hor:0;
    const anchor=(U*d-q*cam.swing-offset)/g;
    vx=(U*kt-cam.swing-anchor*slope)/(local?hor:g*(model?.limit??1));
    shadowX=cam.worldX(x,q,model)
   }
   let ex=vx*cs+vz*sn,ey=vy,ez=vz*cs-vx*sn;
   let f=1/Math.sqrt(ex*ex+ey*ey+ez*ez);ex*=f;ey*=f;ez*=f;
   let nf=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);if(nx*ex+ny*ey+nz*ez<0)nf=-nf;
   nx*=nf;ny*=nf;nz*=nf;
   let col=t[i+18],m=t[i+19],r=col>>16,g=col>>8&255,bl=col&255;
   let dot=nx*lx+ny*ly+nz*lz,ndv=Math.max(0,nx*ex+ny*ey+nz*ez);
   let shadow=sh&&dot>0?getShadow(sh,shadowX,y,z,dot):0;
   let sun=Math.sqrt(Math.max(.001,dot))*(1-shadow*.955);
   let ao=rough?1:ambient(buf,index,X,row,q,step);
   let tex=1;
   let k=((Math.floor(x*3.1+y*2.4)&511)+((Math.floor(z*4.5+y*3.1)&511)<<9));
   let jitter=grain[k];
   if(!rough){
    if(m===0){tex=1+jitter*.073}
    if(m===4||m===5){tex=1+jitter*.34+.17*grain[(k*3)&262143];if(m===5)sun=sun*.82+.19*(1-shadow)}
    if(m===6){tex=.95+jitter*.095;if(((x*1.73)%1+1)%1<.071)tex=.79}
    if(m===11){
     let Ytile=Math.floor(z/7),A=x+Ytile%2*5;
     tex=1+jitter*.072+.09*grain[(Math.floor(A/10)+512*Ytile)&262143];
     if(Math.abs(A%10)<.21||Math.abs(z%7)<.17)tex*=.8
    }
    if(m===7){
     // Veins that close over the repeat.
     let phi=x*.062831853;
     let v0=noise(Math.cos(phi)*2+z*.039,Math.sin(phi)*2-z*.046);
     let v1=noise(Math.cos(phi)*7-z*.094,Math.sin(phi)*7+z*.2);
     let vein=Math.abs(Math.sin(v0*8+v1*.64+z*.011));
     tex=.979+.102*(v1-.5)+jitter*.031;
     let amount=(.037/(.036+vein))**1.25;
     if(r>130)tex-=.163*amount;else{r+=44*amount;g+=49*amount;bl+=40*amount}
    }
    if(m===9)tex=1+.09*Math.sin(5*y+1.3*Math.sin(x*.12566)+z)+.075*jitter;
    if(m===8){let s=.6+jitter*.85+grain[(Math.floor(x*.65+z*.4)&511)+((Math.floor(z*2.6)&511)<<9)];
     tex=.95+s*.1;if(s>1.28){r+=97;g+=81;bl+=78}}
   }
   let fill=.396+.122*ny;
   if(m===3)fill=.5+.16*ny;
   let rim=(1-ndv)**3;
   let highlight=0,golden=m===1;
   if(m===1||m===2||m===3||m===7||m===10||m===13){
    let rx=2*ndv*nx-ex,ry=2*ndv*ny-ey,rz=2*ndv*nz-ez;
    let broad=Math.max(0,-.64*rx+.71*ry+.288*rz);
    let sharp=Math.max(0,rx*lx+ry*ly+rz*lz);
    let env=Math.max(0,.91*rx+.23*ry-.34*rz);
    highlight=(Math.pow(broad,16)*.34+Math.pow(sharp,104)*.96)*(1-shadow*.73)+Math.pow(env,13)*.25+rim*.195;
    if(m===7)highlight=highlight*.3+rim*.06;
    else if(m===3)highlight=highlight*.35+Math.max(ry,0)*.34;
    else if(m===2)highlight*=.63;
    else if(golden){highlight*=1.29;tex*=.77+.26*Math.cos(ry*7)}
    if((golden||m===10)&&ry<-.35)highlight+=.08;
   }
   let spec=213*highlight*ao,occ=ao*tex;
   let rr=r*(fill*.94+sun*.694)*occ+spec+5;
   let gg=g*(fill+sun*.614)*occ+spec*(golden?.8:.97)+6;
   let bb=bl*(fill*1.17+sun*.492)*occ+spec*(golden?.41:1)+10;
   if(m===10||m===1){
    let reflection=(1-ndv)**2*(.15+.85*Math.max(0,ny))*.53;
    rr+=reflection*100;gg+=reflection*136;bb+=reflection*163;
   }
   if(enableFog){
    let fog=ease(65,-scene.span*.43,q)*haze;
    rr+=((sky[0]*.56+71)-rr)*fog;gg+=((sky[1]*.58+72)-gg)*fog;bb+=(233-bb)*fog
   }
   output[out]=0xff000000|(Math.min(255,bb)<<16)|(Math.min(255,gg)<<8)|Math.min(255,rr)
  }
 }
}
function render(scene,options={}){
 let w=options.width||1800,h=options.height||Math.round(w*11/18);
 let opt={...options,width:w,height:h},mesh=options.mesh||S.construct(scene.objects,opt.fast?1:0),cam=camera(scene,opt,mesh.bounds);
 cam.object=opt.focus??-1;
 let light=sunlight(scene),depth=opt.view==='depth';
 let sh=opt.fast||depth?null:makeShadow(mesh,scene,cam,light,opt.thumbnail?.55:w>2100?1.63:1);
 let pixels=background(scene,w,h,cam,depth),ids=opt.hit?new Uint16Array(w*h):null;
 let band=Math.min(h,Math.ceil(2600000/w));
 for(let y=0;y<h;y+=band){
  let start=Math.max(0,y-28),end=Math.min(h,y+band+28);
  let buffer=blank(w,end-start);projectMesh(mesh,cam,buffer,start);
  shade(buffer,scene,cam,mesh,light,sh,opt,pixels,ids,start,y-start,Math.min(y+band,h)-start);
  if(opt.capture)opt.capture(buffer,mesh,cam)
 }
 return {rgba:new Uint8ClampedArray(pixels.buffer),w,h,ids,triangles:mesh.data.length/stride}
}
function period(s,Z=0,Y=0){
 let cam=camera(s,{width:1800,height:1100});return cam.project(100,Y,Z)[0]-cam.project(0,Y,Z)[0]
}
return {render,camera,period,projectMesh,blank};
})(typeof Solids==='undefined'?require('./mesh.js'):Solids);
if(typeof module!=='undefined')module.exports=Optics;

