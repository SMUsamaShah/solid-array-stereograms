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
// At a virtual distance t behind the screen (in viewing distances),
// similar triangles give t/(1+t) eye spacings. Set the far plane at t=2
// and advance by the selected depth. Fit the ratio of the end separations
// with the same signed perspective equation as the crossed view.
function parallelRange(percent){
 const t=2-percent/100,far=2/3,near=t/(1+t);
 return (far-near)/(far+near)
}
function camera(s,{width:w,height:h,view='stereo',swing=0,azimuth=32,altitude=28,zoom=1,focus=-1,panX=0,panY=0,natural=false},bounds=[]){
 let orbit=view==='orbit', solo=orbit&&focus>=0&&!!bounds[focus];
 const parallel=!orbit&&s.viewing==='parallel';
 let x0=0,y0=0,z0=0,scale,hor,kt,focusY,span=s.span;
 let pitch=rad*(orbit?altitude:s.elev),slant=Math.sin(pitch),up=Math.cos(pitch),yaw=rad*(orbit?azimuth:0),cs=Math.cos(yaw),sn=Math.sin(yaw);
 let range=parallel?parallelRange(s.range):s.range/(200-s.range),Fx=w/1800,center=w*.5;
 let rake=orbit?slant/Math.max(.02,up):(s.key==='chess'?.29:.115);
 if(orbit){
  let b=solo?bounds[focus]:union(bounds);
  x0=(b.lo[0]+b.hi[0])*.5;y0=(b.lo[1]+b.hi[1])*.5;z0=(b.lo[2]+b.hi[2])*.5;
  const dx=b.hi[0]-b.lo[0],dy=b.hi[1]-b.lo[1],dz=b.hi[2]-b.lo[2];
  const footprint=Math.hypot(dx+(solo?0:200),dz);
  scale=zoom*Math.min(w*.94/Math.max(1,footprint),h*.92/Math.max(dy+.33*footprint,footprint*.63,1));
  hor=scale;kt=0;focusY=h*.5+panY*h;center+=panX*w;
 }else{
  // Parallel viewing reverses the disparity gradient. Its image-space
  // perspective is still forward-facing, independently of that gradient.
  kt=(parallel?2:-2)*range/span;
  hor=s.pitch*(parallel?1:1-range)*Fx/100;
  scale=parallel?hor*s.scale/(S.scenes.find(p=>p.key===s.key)?.scale||s.scale):s.scale*.01*Fx;
  focusY=s.base*Fx
 }
 // Keep the projection of a solid independent of the separation between
 // corresponding points in adjacent repeats. Cross-eyed rendering retains
 // its original projection exactly.
 const projectionKt=parallel?-2*(s.range/(200-s.range))/span:kt;
 const rise=0;
 function floor(z){return z}
 function stereoGap(q){return hor*100/Math.max(.5,1+kt*q)}
 function spacing(q){return natural&&parallel?hor*100/Math.max(.5,1+projectionKt*q):stereoGap(q)}
 function project(X,Y,Z,cycle=0){
  let x=X-x0,y=Y-y0,z=Z-z0,u=x*cs-z*sn,d=z*cs+x*sn,q=d+rake*y;
  let inv=1/Math.max(.5,1+projectionKt*q);
  return [center+(hor*u+swing*q*Fx*.36)*inv+cycle*spacing(q),focusY+scale*(d*slant-y*up)*inv,q,inv]
 }
 function ground(u,v,y){
  // Invert the projected ground plane, then unwrap the nearest repeat.
  v-=focusY;
  const z=(v*(1+projectionKt*rake*y)+scale*up*y)/Math.max(.02,scale*slant-v*projectionKt);
  const Z=clamp(Math.round(z),-420,420),q=Z+rake*y;
  const f=1/Math.max(.5,1+projectionKt*q);
  const raw=(u-center-swing*.36*Fx*q*f)/(hor*f);
  const worldPeriod=spacing(q)/(hor*f),n=Math.round(raw/worldPeriod);
  return [raw-n*worldPeriod+n*100,Z]
 }
 return {w,h,orbit,solo,x0,y0,z0,scale,hor,kt,projectionKt,parallel:parallel&&!natural,focusY,center,slant,up,cs,sn,rake,swing:swing*.36*Fx,project,
         spacing,stereoGap,ground,rise,floor}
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
function background(s,w,h,cam,depth,left,topY){
 let top=rgb(s.sky[0]),bottom=rgb(s.sky[1]),sky=s.haze>0&&!cam.orbit;
 let skyEnd=cam.orbit?1:sky?.36:.85;
 let arr=new Uint32Array(w*h);
 if(depth)return arr.fill(0xff000000);
 let pitch=cam.spacing(-s.span*.45);
 for(let y=0;y<h;y++){
  let v=(y+topY)/cam.h,t=Math.min(1,v/skyEnd);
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
   let u=((left+x-cam.w/2+swingSky(cam))/pitch+40)%1,a=Math.min(1,row[Math.floor(u*n)]);
   arr[y0+x]=(255<<24)|((B+(248-B)*a)<<16)|((G+(251-G)*a)<<8)|((R+(255-R)*a)|0)
  }
 }
 return arr
}
function swingSky(cam){return cam.swing*200}
// Stratified subpixel positions. Each sample uses a different X and Y,
// so a narrow upright can contribute even if it misses the pixel centre.
// The first pair is symmetric for centroid shading on a single surface.
const patterns={
 1:[[.5,.5]],
 4:[[3/8,1/8],[5/8,7/8],[1/8,5/8],[7/8,3/8]],
 8:[[9/16,5/16],[7/16,11/16],[13/16,9/16],[5/16,3/16],
    [3/16,13/16],[1/16,7/16],[11/16,15/16],[15/16,1/16]]
};
function blank(w,h,shadow=false,samples=1){
 let pattern=patterns[samples],plane=w*h,n=plane*pattern.length;
 return {w,h,pattern,plane,depth:new Float32Array(n).fill(-1e7),id:shadow?null:new Int32Array(n).fill(-1),u:shadow?null:new Float32Array(n),v:shadow?null:new Float32Array(n)}
}
// Constant-increment barycentric plane equations. Q is the z test;
// attribute weights are perspective corrected before interpolation.
function triangle(B,x0,y0,z0,k0,x1,y1,z1,k1,x2,y2,z2,k2,face,shadow,basis,clip){
 const {w,h,pattern,plane}=B;
 const xmin=Math.min(x0,x1,x2),xmax=Math.max(x0,x1,x2);
 const ymin=Math.min(y0,y1,y2),ymax=Math.max(y0,y1,y2);
 if(xmax<0||xmin>=w||ymax<0||ymin>=h)return;
 let X=x1-x0,Y=y1-y0,U=x2-x0,V=y2-y0,det=X*V-U*Y;
 if(Math.abs(det)<1e-7)return;
 let inv=1/det,du=V*inv,dv=-Y*inv,eu=-U*inv,ev=X*inv;
 let dz1=z1-z0,dz2=z2-z0,dk1=k1-k0,dk2=k2-k0;
 for(let sample=0;sample<pattern.length;sample++){
  const px=pattern[sample][0],py=pattern[sample][1];
  const l=Math.max(0,Math.ceil(xmin-px)),r=Math.min(w-1,Math.floor(xmax-px));
  const a=Math.max(0,Math.ceil(ymin-py)),b=Math.min(h-1,Math.floor(ymax-py));
  if(l>r||a>b)continue;
  let u0=(l+px-x0)*du+(a+py-y0)*eu,v0=(l+px-x0)*dv+(a+py-y0)*ev;
  for(let y=a;y<=b;y++,u0+=eu,v0+=ev){
   let u=u0,v=v0,i=sample*plane+y*w+l;
   for(let x=l;x<=r;x++,i++,u+=du,v+=dv){
    if(u<-.0000008||v<-.0000008||u+v>1.0000008)continue;
    let fu=u,fv=v;
    if(!shadow){
     let f=1/(k0+dk1*u+dk2*v);fu*=k1*f;fv*=k2*f
    }
    let z=z0+fu*dz1+fv*dz2;
    if(clip){
     const gap=clip.period/Math.max(.5,1+clip.kt*z);
     const center=clip.center+clip.swing*z/Math.max(.5,1+clip.projectionKt*z)+clip.n*gap;
     if(Math.abs(x+px-center)>gap*.5)continue
    }
    if(z<=B.depth[i])continue;
    B.depth[i]=z;
    if(!shadow){
     if(basis){
      // Retain the original triangle's barycentrics for surface shading.
      const fw=1-fu-fv;
      B.u[i]=fw*basis[0][3]+fu*basis[1][3]+fv*basis[2][3];
      B.v[i]=fw*basis[0][4]+fu*basis[1][4]+fv*basis[2][4]
     }else{B.u[i]=fu;B.v[i]=fv}
     B.id[i]=face
    }
   }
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
  let Y=t[i+1],y=t[i+7],v=t[i+13],
   A=(t[i]-Y*dx-x0)*sc,D=(t[i+2]-Y*dz-z0)*sc,
   E=(t[i+6]-y*dx-x0)*sc,F=(t[i+8]-y*dz-z0)*sc,
   G=(t[i+12]-v*dx-x0)*sc,H=(t[i+14]-v*dz-z0)*sc;
  let start=repeat?Math.ceil(-Math.max(A,E,G)/w):idx<0?-1:0;
  let end=repeat?Math.floor(1-Math.min(A,E,G)/w):idx<0?1:0;
  for(let n=start;n<=end;n++){
   let k=n*sc*100;
   triangle(B,A+k,D,Y,1,E+k,F,y,1,G+k,H,v,1,i,true)
  }
 }
 return {map:B.depth,w,h,x0,z0,sc,dx,dz,repeat}
}
// Long faces need intermediate samples of the vertical projection.
// Adjacent triangles bisect shared edges identically. Reuse these cuts
// across render bands and retain the original normals, material and ID.
function splitFaces(mesh,cam){
 if(!cam.parallel||!cam.kt)return null;
 const t=mesh.data,cuts=new Map();
 // Bound subdivision for large imported models with a common edge limit.
 let total=0;
 const depth=p=>p[2]+cam.rake*p[1];
 for(let i=0;i<t.length;i+=stride){
  const a=t[i+2]+cam.rake*t[i+1],b=t[i+8]+cam.rake*t[i+7],c=t[i+14]+cam.rake*t[i+13];
  total+=(Math.max(a,b,c)-Math.min(a,b,c))**2
 }
 const step=Math.max(8,Math.sqrt(total/100000));
 const point=(i,u,v)=>[t[i],t[i+1],t[i+2],u,v];
 function split(a,b,c,list){
  const ab=Math.abs(depth(a)-depth(b)),bc=Math.abs(depth(b)-depth(c)),ca=Math.abs(depth(c)-depth(a));
  if(Math.max(ab,bc,ca)<=step){list.push([a,b,c]);return}
  if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a];
  else if(ca>ab&&ca>bc)[a,b,c]=[c,a,b];
  const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,(a[3]+b[3])/2,(a[4]+b[4])/2];
  split(a,mid,c,list);split(mid,b,c,list)
 }
 for(let i=0;i<t.length;i+=stride){
  const a=t[i+2]+cam.rake*t[i+1],b=t[i+8]+cam.rake*t[i+7],c=t[i+14]+cam.rake*t[i+13];
  if(Math.max(a,b,c)-Math.min(a,b,c)<=step)continue;
  const list=[];
  split(point(i,0,0),point(i+6,1,0),point(i+12,0,1),list);
  cuts.set(i,list)
 }
 return cuts
}
function projectMesh(mesh,cam,buf,yOffset=0,xOffset=0,cuts=splitFaces(mesh,cam)){
 let t=mesh.data,{orbit,solo,scale,hor,cs,sn,x0,y0,z0,slant,up,kt,projectionKt,rake,focusY,swing}=cam;
 const w=buf.w,center=cam.center-xOffset;
 let fy=focusY-yOffset;
 let xy=new Float64Array(12);
 for(let i=0;i<t.length;i+=stride){
  if(solo&&t[i+20]!==cam.object+1)continue;
  const pieces=cuts?.get(i);
  for(let part=0;part<(pieces?.length||1);part++){
   const basis=pieces?.[part];
   for(let corner=0,j=0;corner<3;corner++){
    const p=basis?basis[corner]:t,u=basis?0:i+corner*6;
    let x=p[u]-x0,y=p[u+1]-y0,z=p[u+2]-z0;
    let d=x*sn+z*cs,q=d+rake*y,f=1/Math.max(.5,1+projectionKt*q);
    xy[j++]=center+((x*cs-z*sn)*hor+q*swing)*f;xy[j++]=fy+scale*(cam.floor(d)*slant-y*up)*f;xy[j++]=q;xy[j++]=f;
   }
   let a=xy[0],b=xy[1],d=xy[2],k=xy[3],A=xy[4],B=xy[5],D=xy[6],K=xy[7],X=xy[8],Y=xy[9],Z=xy[10],T=xy[11];
   if(orbit){
    for(let n=solo?0:-1;n<=(solo?0:1);n++){
     let dx=n*hor*100*cs,dy=n*scale*slant*100*sn,dz=n*100*sn;
     triangle(buf,a+dx,b+dy,d+dz,1,A+dx,B+dy,D+dz,1,X+dx,Y+dy,Z+dz,1,i+n+1,false)
    }
   }else{
    if(Math.max(b,B,Y)<0||Math.min(b,B,Y)>=buf.h)continue;
    let dx=cam.spacing(d),DX=cam.spacing(D),tx=cam.spacing(Z);
    if(cam.parallel&&mesh.bounds[t[i+20]-1]?.kind==='board'){
     // The board is continuous. Extend its tiles across each repeat cell
     // before clipping to that cell, so independent perspective cannot
     // leave gaps or coplanar overlaps between the wooden bases.
     for(const shift of [-100,0,100]){
      const aa=a+shift*hor*k,bb=A+shift*hor*K,cc=X+shift*hor*T;
      let start=Math.ceil(Math.min(-aa/dx,-bb/DX,-cc/tx))-1;
      let end=Math.floor(Math.max((w-aa)/dx,(w-bb)/DX,(w-cc)/tx))+1;
      for(let n=start;n<=end;n++){
       const clip={center,period:hor*100,kt,projectionKt,swing,n};
       triangle(buf,aa+n*dx,b,d,k,bb+n*DX,B,D,K,cc+n*tx,Y,Z,T,i,false,basis,clip)
      }
     }
    }else{
     let start=Math.ceil(Math.min(-a/dx,-A/DX,-X/tx)),end=Math.floor(Math.max((w-a)/dx,(w-A)/DX,(w-X)/tx));
     for(let n=start;n<=end;n++)triangle(buf,a+n*dx,b,d,k,A+n*DX,B,D,K,X+n*tx,Y,Z,T,i,false,basis)
    }
   }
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
// Resolve partial coverage in linear light. An sRGB average would darken
// bright slivers such as the brass inlays and white window mullions.
const linear=new Uint16Array(256),encoded=new Uint8Array(65536);
for(let i=0;i<linear.length;i++){
 const x=i/255;
 linear[i]=Math.round(65535*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4))
}
for(let i=0;i<encoded.length;i++){
 const x=i/65535;
 encoded[i]=Math.round(255*(x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055))
}
function aoStep(cam){return clamp(Math.round(cam.scale*1.12),1,9)}
function shade(buf,scene,cam,mesh,light,sh,opts,output,hit,x0,y0,first,last,region){
 const {depth,id,u,v,w,pattern,plane}=buf,t=mesh.data,{hor,kt,center,scale,slant,up,rake,cs,sn,orbit}=cam;
 const rough=!!opts.fast,depthOnly=opts.view==='depth',samples=pattern.length;
 let step=aoStep(cam),sky=rgb(scene.sky[1]),haze=scene.haze/100,enableFog=!orbit&&haze>.001;
 let lx=light.x,ly=light.y,lz=light.z;
 function surface(index,pair,column,row,X,Y){
   let i=id[index],n=0;if(orbit){n=i%stride-1;i-=n+1}
   const q=(depth[index]+depth[pair])*.5;
   if(depthOnly){const value=clamp(Math.round(134+q*232/scene.span),9,255);return 0xff000000|value*65793}
   const a=(u[index]+u[pair])*.5,b=(v[index]+v[pair])*.5,c=1-a-b;
   let x=t[i]*c+t[i+6]*a+t[i+12]*b+n*100,y=t[i+1]*c+t[i+7]*a+t[i+13]*b,z=t[i+2]*c+t[i+8]*a+t[i+14]*b;
   // Differentiate the same vertical map for the reflection ray.
   const p=cam.rise*z;
   const slope=cam.rise?slant*(p<.5?2/((1-p)*(1-p))-1:2+4*p):slant;
   const vy=(slope-kt*(Y-cam.focusY)/scale)/(up+slope*rake),vz=1-rake*vy;
   let nx=t[i+3]*c+t[i+9]*a+t[i+15]*b,ny=t[i+4]*c+t[i+10]*a+t[i+16]*b,nz=t[i+5]*c+t[i+11]*a+t[i+17]*b;
   let vx=((X-center)*cam.projectionKt-cam.swing)/hor;
   let ex=vx*cs+vz*sn,ey=vy,ez=vz*cs-vx*sn;
   let f=1/Math.sqrt(ex*ex+ey*ey+ez*ez);ex*=f;ey*=f;ez*=f;
   let nf=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);if(nx*ex+ny*ey+nz*ez<0)nf=-nf;
   nx*=nf;ny*=nf;nz*=nf;
   let col=t[i+18],m=t[i+19],r=col>>16,g=col>>8&255,bl=col&255;
   let dot=nx*lx+ny*ly+nz*lz,ndv=Math.max(0,nx*ex+ny*ey+nz*ez);
   let shadow=sh&&dot>0?getShadow(sh,x,y,z,dot):0;
   let sun=Math.sqrt(Math.max(.001,dot))*(1-shadow*.955);
   let ao=rough?1:ambient(buf,index,column,row,depth[index],step);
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
    if(golden||m===10)highlight+=.08*ease(-.23,-.47,ry);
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
   return 0xff000000|(Math.min(255,bb)<<16)|(Math.min(255,gg)<<8)|Math.min(255,rr)
 }
 const left=region.left-x0,end=left+region.width;
 for(let row=first;row<last;row++){
  const Y=row+y0;
  let index=row*w+left,out=(Y-region.top)*region.width;
  for(let col=left;col<end;col++,index++,out++){
   const X=col+x0,face=id[index];
   if(hit&&face>=0)hit[out]=t[(orbit?face-face%stride:face)+20];
   // Full coverage by one triangle only needs one shading evaluation.
   // Silhouettes, small features and interior edges retain all samples.
   let same=true;
   for(let j=1;j<samples;j++)if(id[index+j*plane]!==face){same=false;break}
   if(same){
    if(face>=0)output[out]=surface(index,samples===1?index:index+plane,col,row,X+.5,Y+.5);
    continue
   }
   let r=0,g=0,b=0;
   for(let j=0;j<samples;j++){
    const p=index+j*plane,offset=pattern[j];
    const color=id[p]<0?output[out]:surface(p,p,col,row,X+offset[0],Y+offset[1]);
    r+=linear[color&255];g+=linear[(color>>>8)&255];b+=linear[(color>>>16)&255]
   }
   output[out]=0xff000000|(encoded[Math.round(b/samples)]<<16)|(encoded[Math.round(g/samples)]<<8)|encoded[Math.round(r/samples)]
  }
 }
}
// Encode a cyclopean depth scanline as equal-colour stereo constraints.
 // Each visible sample links the two screen positions seen by the eyes.
 // At an occlusion, the nearer surface owns each endpoint.
function encodeDepthRow(depth,offset,width,gap,span,y,grain,output,outputOffset,work,colorAt){
 const {left,right,ownerL,ownerR,parent,root,q,sample}=work;
 ownerL.fill(-1);ownerR.fill(-1);
 for(let x=0;x<width;x++){
  const z=depth[offset+x];
  q[x]=z< -1e6?-span*.45:z;
  const d=Math.max(1,Math.round(gap(clamp(q[x],-span*.5,span*.5))));
  const l=x-Math.floor(d*.5),r=l+d;
  left[x]=l;right[x]=r;parent[x]=x;
  if(l<0||r>=width)continue;
  if(ownerL[l]<0||q[x]>q[ownerL[l]])ownerL[l]=x;
  if(ownerR[r]<0||q[x]>q[ownerR[r]])ownerR[r]=x
 }
 for(let x=0;x<width;x++){
  const l=left[x],r=right[x];
  if(l>=0&&r<width&&ownerL[l]===x&&ownerR[r]===x)parent[r]=l
 }
 for(let x=0;x<width;x++)root[x]=parent[x]===x?x:root[parent[x]];
 if(colorAt){
  sample.fill(-1);
  for(let x=0;x<width;x++){
   const l=left[x],r=right[x];
   if(l<0||r>=width||ownerL[l]!==x||ownerR[r]!==x)continue;
   const g=root[l],old=sample[g];
   // Use the most central visible surface sample for this colour group.
   if(old<0||Math.abs(x-width*.5)<Math.abs(old-width*.5))sample[g]=x
  }
 }
 for(let x=0;x<width;x++){
  const g=root[x],n=salt(Math.floor(g/grain),Math.floor(y/grain));
  if(colorAt){
   const col=colorAt(sample[g]<0?g:sample[g]),ink=n<.5?24:231;
   const r=Math.round(((col>>16)&255)*.72+ink*.28);
   const v=Math.round(((col>>8)&255)*.72+ink*.28);
   const b=Math.round((col&255)*.72+ink*.28);
   output[outputOffset+x]=(0xff000000|(b<<16)|(v<<8)|r)>>>0
  }else{
   const c=n<.5?35:225;
   output[outputOffset+x]=(0xff000000|(c<<16)|(c<<8)|c)>>>0
  }
 }
}
function depthWork(width){
 const a=()=>new Int32Array(width);
 return {left:a(),right:a(),ownerL:a(),ownerR:a(),parent:a(),root:a(),sample:a(),q:new Float64Array(width)}
}
function* depthStereo(scene,opt){
 const width=opt.width||1800,height=opt.height||Math.round(width*11/18);
 const region=opt.crop||{left:0,top:0,width,height};
 const {left,top,width:w,height:h}=region;
 if(left<0||top<0||w<1||h<1||left+w>width||top+h>height)throw Error('Invalid render region');
 const mesh=opt.mesh||S.construct(scene.objects,opt.fast?1:0);
 // Rasterize a continuous, naturally projected scene before encoding depth.
 const cam=camera(scene,{...opt,width,height,natural:true},mesh.bounds);
 const pixels=new Uint32Array(w*h),ids=opt.hit?new Uint16Array(w*h):null;
 const grain=Math.max(1,Math.round(width/600)),work=depthWork(width);
 const line=new Uint32Array(width),sky0=rgb(scene.sky[0]),sky1=rgb(scene.sky[1]);
 const light=sunlight(scene),t=mesh.data;
 const band=Math.min(h,Math.max(1,Math.floor(1500000/width)));
 const buf=blank(width,band);
 for(let row=0;row<h;row+=band){
  const count=Math.min(band,h-row),y=top+row;
  buf.h=count;buf.depth.fill(-1e7);buf.id.fill(-1);
  projectMesh(mesh,cam,buf,y,0,null);
  for(let j=0;j<count;j++){
   const offset=j*width;
   const v=Math.min(1,(y+j)/height/.85);
   const sky=(Math.round(lerp(sky0[0],sky1[0],v))<<16)|(Math.round(lerp(sky0[1],sky1[1],v))<<8)|Math.round(lerp(sky0[2],sky1[2],v));
   const colorAt=x=>{
    const face=buf.id[offset+x];if(face<0)return sky;
    const col=t[face+18],nx=t[face+3],ny=t[face+4],nz=t[face+5];
    const shade=.53+.26*Math.max(0,nx*light.x+ny*light.y+nz*light.z)+.12*Math.max(0,ny);
    return (Math.round(((col>>16)&255)*shade)<<16)|(Math.round(((col>>8)&255)*shade)<<8)|Math.round((col&255)*shade)
   };
   encodeDepthRow(buf.depth,offset,width,cam.stereoGap,scene.span,y+j,grain,line,0,work,colorAt);
   pixels.set(line.subarray(left,left+w),(row+j)*w);
   if(ids)for(let x=0;x<w;x++){
    const face=buf.id[offset+left+x];
    if(face>=0)ids[(row+j)*w+x]=mesh.data[face+20]
   }
  }
  if(row+count<h)yield (row+count)/h
 }
 return {rgba:new Uint8ClampedArray(pixels.buffer),w,h,ids,samples:1,triangles:mesh.data.length/stride}
}
function* bands(scene,options={}){
 if(options.encoding==='depth'&&scene.viewing==='parallel'){
  if(!options.view||options.view==='stereo')return yield* depthStereo(scene,options);
  if(options.view==='depth')options={...options,natural:true}
 }
 // Use full-film coordinates for the camera, lighting and sky. Only the
 // raster buffer is cropped, keeping adjacent zoom views in registration.
 const width=options.width||1800,height=options.height||Math.round(width*11/18);
 const region=options.crop||{left:0,top:0,width,height};
 const {left,top,width:w,height:h}=region;
 if(left<0||top<0||w<1||h<1||left+w>width||top+h>height)throw Error('Invalid render region');
 const opt={...options,width,height},mesh=options.mesh||S.construct(scene.objects,opt.fast?1:0),cam=camera(scene,opt,mesh.bounds);
 cam.object=opt.focus??-1;
 const light=sunlight(scene),depth=opt.view==='depth';
 const samples=opt.fast||depth||opt.thumbnail||opt.capture?1:opt.samples===8?8:opt.samples===1?1:4;
 const sh=opt.fast||depth?null:makeShadow(mesh,scene,cam,light,opt.thumbnail?.55:width>2100?1.63:1.28);
 const pixels=background(scene,w,h,cam,depth,left,top),ids=opt.hit?new Uint16Array(w*h):null;
 // Retain the neighbourhood needed by the contact shader on all four
 // sides. Reuse the same bounded set of sample planes across bands.
 const pad=opt.fast||depth?0:3*aoStep(cam);
 const x0=Math.max(0,left-pad),bw=Math.min(width,left+w+pad)-x0;
 const band=Math.min(h,Math.max(32,Math.floor(2000000/(bw*samples))));
 const buffer=blank(bw,Math.min(height,band+2*pad),false,samples);
 const cuts=splitFaces(mesh,cam);
 for(let y=top;y<top+h;y+=band){
  const start=Math.max(0,y-pad),stop=Math.min(y+band,top+h);
  buffer.h=Math.min(height,stop+pad)-start;
  if(y!==top){buffer.depth.fill(-1e7);buffer.id.fill(-1)}
  projectMesh(mesh,cam,buffer,start,x0,cuts);
  shade(buffer,scene,cam,mesh,light,sh,opt,pixels,ids,x0,start,y-start,stop-start,region);
  if(opt.capture)opt.capture(buffer,mesh,cam);
  if(stop<top+h)yield (stop-top)/h
 }
 return {rgba:new Uint8ClampedArray(pixels.buffer),w,h,ids,samples,triangles:mesh.data.length/stride}
}
function render(scene,options={}){
 const it=bands(scene,options);
 let r=it.next();
 while(!r.done){options.progress?.(r.value);r=it.next()}
 return r.value
}
function period(s,Z=0,Y=0){
 let cam=camera(s,{width:1800,height:1100});return cam.project(100,Y,Z)[0]-cam.project(0,Y,Z)[0]
}
return {render,bands,camera,period,projectMesh,blank,encodeDepthRow,depthWork};
})(typeof Solids==='undefined'?require('./mesh.js'):Solids);
if(typeof module!=='undefined')module.exports=Optics;

