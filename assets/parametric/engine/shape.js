"use strict";

// Coordinates are Y-up, with the foreground in +Z. Pigments are in display space.
const TAU = Math.PI * 2;
const UP = [0, 1, 0];
const ORIGIN = [0, 0, 0];
const { cos, sin, exp, abs, sqrt, hypot, floor, max, min, pow } = Math;
const mat = Object.freeze({
  earth: 0, rock: 1, wood: 2, leaf: 3, grass: 4, paper: 5, tile: 6,
  limestone: 7, basalt: 8, sand: 9, strata: 10, snow: 11, pool: 12,
  lantern: 13, bloom: 14, bird: 15, cloth: 16, foam: 17, glint: 18,
  birch: 19, plaster: 20, mist: 21, stonework: 22, water: 23, trunk: 24, graniteFloor:25, carving:26, frond:27, shore:28, cascade:29, rapid:30, botanical:31, foliage:32, bark:33, needle:34,
  feather:35, lens:36, scales:37, plume:38, horn:39, track:40, fan:41, fur:42, skin:43, dragonWing:44, beeWing:45,
  // 46–48 reserved for the section cut. The last two join the room pass.
  flame:49, vapour:50
});
const palette = new Map();
function rgb(value) {
  if (typeof value !== "string") return value;
  if (!palette.has(value)) {
    const num = parseInt(value.replace("#", ""), 16);
    palette.set(value, [(num >> 16) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255]);
  }
  return palette.get(value);
}
function tint(a, b, t) {
  const p=rgb(a), q=rgb(b);
  return [mix(p[0],q[0],t), mix(p[1],q[1],t), mix(p[2],q[2],t)];
}
const tone = (c,s) => scale(rgb(c),s);
const blend3 = (a,b,t) => a.map((v,i)=>mix(v,b[i],t));
const shift = (p,x,y,z) => [p[0]+x,p[1]+y,p[2]+z];
const polar = (p,theta,rise,width,depth=width) => shift(p,width*cos(theta),rise,depth*sin(theta));
const spinY = (p,a) => [p[0]*cos(a)+p[2]*sin(a),p[1],p[2]*cos(a)-p[0]*sin(a)];
const gauss = (x,z,cx,cz,sx,sz) => exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2));
const fnNoise = (x,z,seed=76) => noise2(x,z,seed)*2-1;
const sgnPow = (x,power)=> Math.sign(x)*pow(abs(x),power);

const STRIDE=12;
class Mesh {
  constructor(size=512) {
    this.data=new Float32Array(size*STRIDE);
    this.count=0;
  }
  grow() {
    const larger=new Float32Array(this.data.length*2);
    larger.set(this.data);
    this.data=larger;
  }
  vertex(p,n,c,m,flex=0,aux=0) {
    const i=this.count*STRIDE;
    if (i>=this.data.length) this.grow();
    const b=this.data;
    b[i]=p[0]; b[i+1]=p[1]; b[i+2]=p[2];
    b[i+3]=n[0]; b[i+4]=n[1]; b[i+5]=n[2];
    b[i+6]=c[0]; b[i+7]=c[1]; b[i+8]=c[2];
    b[i+9]=m; b[i+10]=flex; b[i+11]=aux;
    this.count++;
  }
  tri(a,b,c,color,m=mat.rock,flex=0,n=null) {
    const normal=n || normalize(cross(subtract(b,a),subtract(c,a)));
    const col=rgb(color);
    this.vertex(a,normal,col,m,flex);
    this.vertex(b,normal,col,m,flex);
    this.vertex(c,normal,col,m,flex);
  }
  quad(a,b,c,d,color,m,flex=0,n=null) {
    this.tri(a,b,c,color,m,flex,n);
    this.tri(a,c,d,color,m,flex,n);
  }
  point(i) {
    const j=i*STRIDE, b=this.data;
    return [b[j], b[j+1], b[j+2]];
  }
  trim(){
    this.data=this.data.slice(0,this.count*STRIDE);
    return this;
  }
}

// The CPU keeps the authored triangles for ray picking. Collapse identical
// XYZN, paint, material, wind and UV tuples for the GPU without changing face
// order, even in translucent passes. A collision just costs another vertex.
function staticVertices(mesh) {
  if(mesh.dynamic || mesh.count<600)return null;
  const words=new Uint32Array(mesh.data.buffer,mesh.data.byteOffset,mesh.count*STRIDE);
  const recent=new Int32Array(32768).fill(-1);
  const order=new Uint32Array(mesh.count);
  let vertices=0;
  for(let j=0,i=0;j<mesh.count;j++,i+=STRIDE){
    let slot= Math.imul(words[i],10007)^Math.imul(words[i+1],65993)^Math.imul(words[i+2],139837);
    slot=(slot^(slot>>>16))&32767;
    const prev=recent[slot];
    if(prev>=0){
      let k=0;
      while(k<STRIDE && words[i+k]===words[prev*STRIDE+k])k++;
      if(k===STRIDE&&mesh.sprays){
        const s=mesh.sprays;
        for(let t=0;t<4;t++)if(s[4*j+t]!==s[4*prev+t]){k=0;break;}
      }
      if(k===STRIDE){order[j]=order[prev];continue;}
    }
    recent[slot]=j;
    order[j]=vertices++;
  }
  if(vertices>mesh.count*.852)return null;
  const compact=new Float32Array(vertices*STRIDE);
  const bits=new Uint32Array(compact.buffer);
  for(let j=0,i=0,k=0;j<mesh.count;j++,i+=STRIDE){
    if(order[j]*STRIDE!==k)continue;
    for(let p=0;p<STRIDE;p++)bits[k++]=words[i+p];
  }
  // In WebGL 2 the maximum index is reserved for primitive restart.
  const index=vertices<65535?new Uint16Array(order):order;
  return {data:compact,index};
}

// Grids share surface directions across cell boundaries. Circumferential seams wrap.
function surface(mesh,columns,rows,at,material,wrap=false) {
  const grid=[];
  for(let j=0;j<=rows;j++){
    const line=[];
    for(let i=0;i<=columns;i++) {
      const v=at(i/columns,j/rows,i,j);
      v.c=rgb(v.c);
      line.push(v);
    }
    grid.push(line);
  }
  function emit(v){
    mesh.vertex(v.p,v.n,v.c,material,v.flex,v.aux);
  }
  for(let j=0;j<=rows;j++) {
    const line=grid[j];
    for(let i=0;i<=columns;i++) {
      const v=line[i];
      if(!v.n){
        const before=line[i>0?i-1:wrap?columns-1:0].p;
        const after=line[i<columns?i+1:wrap?1:columns].p;
        const below=grid[max(j-1,0)][i].p, above=grid[min(j+1,rows)][i].p;
        v.n=normalize(cross(subtract(above,below),subtract(after,before)));
      }
    }
    if(!j)continue;
    const prev=grid[j-1];
    for(let i=1;i<=columns;i++){
      emit(prev[i-1]); emit(line[i-1]); emit(line[i]);
      emit(prev[i-1]); emit(line[i]); emit(prev[i]);
    }
  }
}

function box(mesh,center,size,color,m=mat.wood,angle=0) {
  const [x,y,z]=size.map(v=>v*.5);
  const pts=[[-x,-y,-z],[x,-y,-z],[x,-y,z],[-x,-y,z],[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z]];
  const p=pts.map(v=>add(center,spinY(v,angle)));
  for(const [a,b,c,d] of [[3,2,6,7],[1,0,4,5],[2,1,5,6],[0,3,7,4],[4,7,6,5],[0,1,2,3]]){
    mesh.quad(p[a],p[b],p[c],p[d],color,m);
  }
}

function line(mesh,points,radii,color,m=mat.wood,sides=7,flex=0,baseFlex=0,weights=null,start=null) {
  if(m===mat.trunk && points.length>=2 && (typeof radii==="number"?radii:Math.max(...radii))>.014) {
    return timber(mesh,points,radii,color,{sides,flex});
  }
  let prev=null,side=null;
  const c=rgb(color);
  if(start){
    side=start.side;
    sides=start.rim.length;
    prev=start.rim.map(v=>({p:v.p,n:v.n,c:v.c,h:v.flex}));
  }
  for(let i=start?1:0;i<points.length;i++){
    const root=points[i];
    const h=weights?weights[i]:mix(baseFlex,flex,i/(points.length-1));
    const t=normalize(subtract(points[min(i+1,points.length-1)],points[max(0,i-1)]));
    if(!side)side=normalize(cross(t,abs(t[1])<.84?UP:[0,0,1]));
    const v=normalize(cross(t,side));
    side=normalize(cross(v,t));
    const ring=[];
    const r=typeof radii==="number"?radii:radii[i];
    for(let k=0;k<sides;k++){
      const a=k*TAU/sides;
      const n=add(scale(side,cos(a)),scale(v,sin(a)));
      ring.push({p:add(root,scale(n,r)),n,h});
    }
    const emit=o=>mesh.vertex(o.p,o.n,o.c||c,m,o.h);
    for(let k=0;k<sides;k++) {
      const j=(k+1)%sides;
      if(prev){
        emit(prev[k]); emit(prev[j]); emit(ring[j]);
        emit(prev[k]); emit(ring[j]); emit(ring[k]);
      }
      if((!prev || i===points.length-1) && r>.004){
        mesh.tri(root,ring[k].p,ring[j].p,c,m,ring[k].h,prev?t:scale(t,-1));
      }
    }
    prev=ring;
  }
}
function rod(mesh,p,q,r,c,m=mat.wood,sides=6,tip=r) {
  line(mesh,[p,q],[r,tip],c,m,sides);
}
function ellipsoid(mesh,p,radii,color,m=mat.rock,angle=0,seg=10,bands=6,flex=0) {
  const c=rgb(color), [x,y,z]=radii;
  surface(mesh,seg,bands,(s,t)=>{
    const a=TAU*s,b=(t-.5)*Math.PI;
    const dx=cos(a)*cos(b),dz=sin(a)*cos(b),dy=sin(b);
    return {p:add(p,spinY([x*dx,y*dy,z*dz],angle)),
      n:spinY(normalize([dx/x,dy/y,dz/z]),angle), c,flex};
  },m,true);
}

// Cross-section loft for crystalline stone, ridged limestone and eroded boulders.
// An eccentric axis and a separate profile prevent scaled copies of one rock.
function crag(w,mesh,p,r,c,settings={}) {
  const large=max(...r)>.385 && (settings.m??mat.rock)===mat.rock;
  const {sides=large?21:14,rows=large?12:8,exponent=.69,rough=.14,leanX=0,leanZ=0,angle=w.rand(-.55,.55),
    m=mat.rock,profile,flutes=0,baseTint="535659",topTint="f5e5bd",bend=0}=settings;
  const seed=w.rand(1,618), phase=w.rand(0,6);
  surface(mesh,sides,rows,(s,t,i,j)=>{
    // Worn edges gather rings near the shoulders. The broad deformation
    // belongs to the silhouette, smaller mineral pits stay in the normal map.
    const worn=settings.waterworn;
    if(worn)t=(1-cos(Math.PI*t))*.5;
    const theta=s*TAU;
    const a=theta+sin(3*theta+phase)*.059;
    const dx=sgnPow(cos(a),exponent), dz=sgnPow(sin(a),exponent);
    const fold=(j===rows || (!profile&&j===0))?0:fnNoise(dx*1.74+seed,dz*1.53+t*.72,117)+(worn?.207:.46)*fnNoise(6*dx+t*3+seed,3*dz+t*5,19);
    const u=t*2-1;
    // Close the polar ring exactly. A tiny radius still leaves a hole
    // through which a searching foot, root or light ray can miss the rock.
    const radius=profile?profile(t):pow(max(0,1-pow(abs(u),2.4)),.42);
    const k=radius*(1+rough*fold+flutes*(.58*cos(8*theta+phase+t*.7)+.42*sin(13*theta+phase+t*1.6)));
    const v=spinY([dx*r[0]*k,0,dz*r[2]*k],angle);
    const height=u*r[1]+r[1]*k*(rough*(.27*fold+.38*sin(2*a+phase))+.062*dx);
    const loc=shift(p,v[0]+leanX*u+bend*sin(Math.PI*t),height,v[2]+leanZ*u);
    const hue=tint(tint(c,baseTint,.30*(1-smooth(0,.50,t))),topTint,.11*smooth(.54,1,t));
    const n=j===0?[0,-1,0]:j===rows?UP:null;
    const sample={p:loc,c:tone(hue,1+fold*.047),n};
    if(settings.finish)settings.finish(sample,{theta,t,dx,dz,fold,radius,k,i,j});
    return sample;
  },m,true);
}

// Small plants keep a tapered silhouette even when they have no separate
// transparency pass. A narrow grass blade twists along its length; a wide
// frond has a folded midrib. Needles retain a light two-facet silhouette.
function blade(mesh,p,q,width,col,bend=.04,twist=0,flex=.6,m=mat.leaf,baseFlex=0,guide=null){
  const dir=subtract(q,p),length=hypot(...dir);
  if(length<.00001||width<=0)return;
  const axis=scale(dir,1/length);
  const across=normalize(cross(axis,abs(axis[1])>.9998?[1,0,0]:UP));
  const face=normalize(cross(across,axis));
  const off=add(scale(across,cos(twist)),scale(face,sin(twist)));
  const root=tone(col,.79),tip=tint(col,"fff2bf",.16);
  if(m===mat.needle){
    const mid=shift(blend3(p,q,.48),0,bend,0),span=scale(off,width);
    const a=add(mid,span),b=subtract(mid,span),n=normalize(cross(off,axis));
    const c=rgb(col),base=flex*.12;
    mesh.vertex(p,n,root,m,base,.1);mesh.vertex(a,n,c,m,flex*.56,.49);mesh.vertex(b,n,c,m,flex*.56,.55);
    mesh.vertex(a,n,c,m,flex*.56,.49);mesh.vertex(q,n,tip,m,flex,1);mesh.vertex(b,n,c,m,flex*.56,.55);
    return;
  }
  const grass=m===mat.grass,broad=!grass&&width>.011;
  const steps=grass?(guide?5:length>.29?7:length>.143?5:3):broad?5:4;
  const phase=sin(p[0]*173.49+p[1]*711.3+q[2]*339.8+twist);
  const twistRate=phase*.51+twist*.327;
  const arc=clamp(bend,-.457*length,.457*length);
  // A reed's bent shoulder is a quadratic control, not a second ribbon.
  const lift=guide?scale(subtract(guide,blend3(p,q,.5)),.5):
    add([0,arc,0],scale(across,phase*min(width,.136*length)*.379));
  const emit=v=>mesh.vertex(v.p,v.n,v.c,m,v.wind,v.t);
  const last=broad?2:1;
  let prev;
  for(let i=0;i<=steps;i++){
    const t=i/steps,s=4*t*(1.-t),row=[];
    const point=add(blend3(p,q,t),scale(lift,s));
    const forward=normalize(add(dir,scale(lift,4.-8.*t)));
    const roll=(t-.34)*twistRate;
    const b=normalize(cross(forward,cross(off,forward)));
    const side=add(scale(b,cos(roll)),scale(cross(b,forward),sin(roll)));
    const normal=normalize(cross(side,forward));
    const r=width*(grass?(.346+.562*pow(s,.879))*(1.-pow(t,3.34)):pow(s,.69)*(1.083-.213*t));
    for(let j=0;j<=last;j++){
      const k=j*2/last-1;
      const ridge=broad?(1.-abs(k))*.223:0.;
      const halfWidth=r*(1.+k*phase*.096);
      const pos=add(point,add(scale(side,k*halfWidth),scale(normal,ridge*r)));
      const n=normalize(add(normal,scale(side,k*(broad?.478:.216))));
      const c=tone(tint(root,tip,t),1.+(.086+ridge*.229)*s+.064*k*phase);
      row.push({p:pos,n,c,wind:mix(baseFlex,flex,guide?t*t:t),t});
    }
    if(i>0)for(let j=0;j<last;j++){
      if(i>1||grass){emit(prev[j]);emit(prev[j+1]);emit(row[j]);}
      if(i<steps){emit(prev[j+1]);emit(row[j+1]);emit(row[j]);}
    }
    prev=row;
  }
}

function outline(x,z,rx,rz) {
  const t=Math.atan2(z/rz,x/rx);
  return hypot(x/rx,z/rz)*(1+.027*sin(5*t-.3)+.038*sin(3*t-.6)+.013*sin(t*8-2));
}
function circleDistance(x,z,p) {return hypot(x-p[0],z-p[2]);}
function ellipse(x,z,cx,cz,rx,rz) {return hypot((x-cx)/rx,(z-cz)/rz);}
function quadraticBezier(a,b,c,n=8) {
  return Array.from({length:n+1},(_,i)=>{
    const t=i/n;
    return blend3(blend3(a,b,t),blend3(b,c,t),t);
  });
}

// Carry a two-dimensional dab over a bent, veined leaf. A single Float32 can
// losslessly store both 12-bit coordinates until they reach the vertex shader.
// The silhouette comes from this scene's actual vegetation nib (layer three).
function inkLeaf(m,p,r,c,angle,tilt=.18,flex=.14,detail=2){
  const phase=angle*3.81+p[2]*13.46+tilt*8.44;
  const load=leafTint(p,phase);
  const steps=max(detail,r>.055?4:3);
  surface(m,steps,steps,(u,v)=>{
    const a=(u-.5)*2.73,b=(v-.5)*2.73;
    const curve=.083*abs(b)-.261*abs(a)+.16*sin(phase+1.73*b)
      +.168*a*b*cos(.44*phase)+.091*b*b+.082*sin(a*3.69+phase);
    const local=[a*r,(curve+tilt*b)*r,b*r];
    const wash=tone(c,.945+.096*v+.045*a);
    return {p:add(p,spinY(local,angle)),c:wash,flex:flex*(.74+.32*u),
      aux:leafUV(u,v,load)};
  },mat.botanical);
}
