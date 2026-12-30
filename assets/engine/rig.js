"use strict";

// Right handed local frame. +X points towards the bill, +Y towards the
// crown, +Z to the flank. Part transforms are shared by all three passes.
const ahead=[1,0,0],nearSide=[0,0,1];
const swivel=(axis,a)=>[...scale(axis,sin(a*.5)),cos(a*.5)];
function compose(a,b){
  const x=a.slice(0,3),y=b.slice(0,3);
  return [...add(add(scale(y,a[3]),scale(x,b[3])),cross(x,y)),a[3]*b[3]-dot(x,y)];
}
function heading(yaw=0,rise=0,tilt=0){
  return compose(swivel(UP,yaw),compose(swivel(nearSide,rise),swivel(ahead,tilt)));
}
function axisFrame(x,y=UP) {
  const forward=normalize(x),normal=normalize(cross(forward,y));
  const q=forward[0]<-.999999?swivel(UP,Math.PI):normalize([...cross(ahead,forward),1+forward[0]]);
  if(hypot(...normal)<.1)return q;
  const n=rotateVector(nearSide,q);
  return compose(swivel(forward,Math.atan2(dot(cross(n,normal),forward),dot(n,normal))),q);
}
function setPart(a,p,rotation=identityRotation,s=1,size=null){
  a.p=p;a.rotation=rotation;a.stretch=s;a.size=size;
  return a;
}
function localPoint(part,p) {
  const v=part.size?p.map((x,i)=>x*part.size[i]):p;
  return add(part.p,scale(rotateVector(v,part.rotation||identityRotation),part.stretch));
}
function followPart(a,parent,offset,rotation=identityRotation,size=null){
  return setPart(a,localPoint(parent,offset),compose(parent.rotation,rotation),parent.stretch,size);
}
function spanPart(a,p,q,width,up=UP){
  const axis=subtract(q,p);
  return setPart(a,p,axisFrame(axis,up),1,[max(.00001,hypot(...axis)),width,width]);
}
function jointBetween(start,end,l1,l2,towards){
  const dir=normalize(subtract(end,start)),d=max(.00001,hypot(...subtract(end,start)));
  const forward=clamp((l1*l1-l2*l2+d*d)/(.00001+2*d),-l1,l1);
  const height=sqrt(max(0,l1*l1-forward*forward));
  const axis=normalize(subtract(towards,scale(dir,dot(dir,towards))));
  return add(start,add(scale(dir,forward),scale(axis,height)));
}
const easeCycle=(t,start,rise,hold,fall)=>smooth(start,start+rise,t)*(1-smooth(start+rise+hold,start+rise+hold+fall,t));
function timedCurve(t,keys){
  let a=keys[0];
  for(let i=1;i<keys.length;i++){
    const b=keys[i];
    if(t<b[0])return mix(a[1],b[1],smooth(a[0],b[0],t));
    a=b;
  }
  return a[1];
}
function eyelid(t,phase) {
  const u=(t+phase)%7.717;
  return 1-.982*max(easeCycle(u,1.384,.049,.024,.085),easeCycle(u,4.26,.04,.034,.082),easeCycle(u,4.608,.038,.028,.074));
}

// Flexible closed cross sections follow the same knots at rest and in motion.
// Reuse the vertex allocation. Only positions and normals stream to the GPU.
function flexTube(w,rows,sides,material,shade){
  const actor=w.actor(ORIGIN);
  const m=actor.mesh;
  m.dynamic=true;
  const ring=Array.from({length:sides+1},(_,i)=>[cos(TAU*i/sides),sin(TAU*i/sides)]);
  const vertices=(rows+1)*(sides+1);
  const xyz=new Float32Array(vertices*6);
  const order=new Uint32Array(rows*sides*6);
  let slot=0;
  for(let j=0;j<rows;j++){
    for(let i=0;i<sides;i++){
      const k=j*(sides+1)+i,next=k+sides+1;
      for(const index of [k,k+1,next+1,k,next+1,next]){
        const t=floor(index/(sides+1))/rows,f=(index%(sides+1))/sides;
        const col=shade(t,f,ring[index%(sides+1)]);
        order[slot++]=index*6;
        m.vertex(ORIGIN,UP,rgb(col),material,0,washUV(f,t));
      }
    }
  }
  actor.bend=(knots,guide=nearSide,terrain=null)=>{
    let prev=fair(knots,0),cur=prev,side=guide;
    for(let i=0;i<=rows;i++){
      const after=fair(knots,(i+1)/rows);
      const x=normalize([after[0]-prev[0],after[1]-prev[1],after[2]-prev[2]]);
      if(terrain){
        const [xx,,zz]=cur,r=.034;
        const slope=[terrain(xx-r,zz)-terrain(xx+r,zz),2*r,terrain(xx,zz-r)-terrain(xx,zz+r)];
        side=normalize(cross(x,slope));
      }
      const normal=normalize(cross(side,x));
      side=normalize(cross(x,normal));
      const ry=max(.0001,cur[3]),rz=max(.0001,cur[4]??ry);
      for(let j=0;j<=sides;j++){
        const [cy,sz]=ring[j];
        const offset=(i*(sides+1)+j)*6;
        const factor=1/hypot(cy/ry,sz/rz);
        for(let k=0;k<3;k++){
          xyz[offset+k]=cur[k]+cy*ry*normal[k]+sz*rz*side[k];
          xyz[offset+k+3]=(cy*normal[k]/ry+sz*side[k]/rz)*factor;
        }
      }
      if(terrain) {
        let rise=0;
        for(let j=0;j<sides;j++){
          const k=(i*(sides+1)+j)*6;
          if(xyz[k+4]<.16)rise=max(rise,terrain(xyz[k],xyz[k+2])-.00038-xyz[k+1]);
        }
        if(rise>0)for(let j=0;j<=sides;j++)xyz[(i*(sides+1)+j)*6+1]+=rise;
      }
      prev=cur;cur=after;
    }
    const data=m.data;
    for(let i=0;i<order.length;i++){
      const source=order[i],ptr=i*STRIDE;
      for(let k=0;k<6;k++)data[ptr+k]=xyz[source+k];
    }
    m.dirty=true;
  };
  return actor;
}

// Shape an animal along its longitudinal axis. Each section specifies the
// actual dorsal and ventral outlines and the half-width at that station.
function contour(m,knots,shade,material=mat.feather,rows=35,sides=42) {
  const profiles=Array.from({length:rows+1},(_,i)=>fair(knots,i/rows));
  surface(m,sides,rows,(u,t,i,j)=>{
    const [x,top,bottom,r]=profiles[j],a=u*TAU;
    const y=mix(bottom,top,.5+.5*cos(a)),z=-sin(a)*max(.0001,r);
    const c=typeof shade==="function"?shade(x,y,z,cos(a),t,u):shade;
    return {p:[x,y,z],c,aux:washUV(u,t)};
  },material,true);
  function halfWidth(x,y){
    if(x<=knots[0][0]||x>=knots.at(-1)[0])return 0;
    let lo=0,hi=rows;
    while(hi-lo>1){
      const i=(lo+hi)>>1;
      if(profiles[i][0]>x)hi=i;else lo=i;
    }
    const a=profiles[lo],b=profiles[hi],k=(x-a[0])/(b[0]-a[0]);
    const top=mix(a[1],b[1],k),bottom=mix(a[2],b[2],k);
    const u=(2*y-top-bottom)/max(.00001,top-bottom);
    return mix(a[3],b[3],k)*sqrt(max(0,1-u*u));
  }
  return halfWidth;
}

function feather(m,p,q,width,direction,color,bow=[0,0,0],rows=9,columns=4) {
  const normal=normalize(cross(subtract(q,p),direction));
  surface(m,columns,rows,(u,t)=>{
    const v=u*2.-1;
    const f=pow(max(.00001,sin(t*Math.PI)),.47)*(.74+.59*t);
    const pos=add(add(blend3(p,q,t),scale(direction,v*f*width)),scale(bow,t*(1-t)*4));
    const loc=add(pos,scale(normal,-width*.19*v*v*f));
    const c=typeof color==="function"?color(t,v):tone(color,1-.071*abs(v));
    return {p:loc,c,aux:washUV(u,t)};
  },mat.plume);
}
function movingLimb(w,radii,c,material=mat.horn){
  const a=w.actor(ORIGIN);
  const knots=radii.map((r,i)=>[i/(radii.length-1),r,-r,r]);
  contour(a.mesh,knots,(x,y,z,h)=>tone(c,.926+.061*h+.083*sin(x*54)),material,13,11);
  return a;
}

// Fit the local contact plane to the ground below each toe. While planted,
// the mesh and its frame are reused unchanged. During the swing, taper the
// correction back to zero so that toes can curl away from the surface.
function conformSole(foot,floorAt,lift){
  const m=foot.mesh;
  const prev=foot.contact;
  if(prev && lift===0 && prev.every((n,i)=>abs(n-foot.p[i])<1e-8))return;
  foot.contact=lift===0?foot.p:null;
  const base=m.bind??=m.data.slice(0,m.count*STRIDE);
  const adjust=1-smooth(.043,.563,lift);
  const upStep=max(0,foot.p[1]-floorAt(foot.p[0],foot.p[2]));
  const up=rotateVector(UP,[-foot.rotation[0],-foot.rotation[1],-foot.rotation[2],foot.rotation[3]]);
  const offset=m.localSole??=new Map();
  if(!m.sites){
    for(let i=0;i<m.count*STRIDE;i+=STRIDE){
      const key=Math.round(base[i]*1100)+Math.round(base[i+2]*1100)*4096;
      if(!offset.has(key))offset.set(key,{p:[base[i],0,base[i+2]],list:[]});
      offset.get(key).list.push(i);
    }
    m.sites=[...offset.values()];
  }
  for(const site of m.sites) {
    const p=localPoint(foot,site.p);
    const ground=floorAt(p[0],p[2]);
    const delta=max(ground-p[1],adjust*(ground+upStep-p[1]))/foot.stretch;
    for(const i of site.list)for(let j=0;j<3;j++)m.data[i+j]=base[i+j]+delta*up[j];
  }
  m.dynamic=true;m.dirty=true;
}

// Intersect two spheres to get the bend circle. Raise an elbow on that
// circle if the sand would clip it. Both limb lengths remain unchanged.
function surfaceJoint(start,end,l1,l2,bias,floorAt,clear){
  const axis=subtract(end,start),len=max(.000001,hypot(...axis)),n=scale(axis,1/len);
  const along=clamp((len*len+l1*l1-l2*l2)/(2*len),0,l1);
  const center=add(start,scale(n,along)),r=sqrt(max(0,l1*l1-along*along));
  const outer=normalize(subtract(bias,scale(n,dot(n,bias))));
  const right=normalize(cross(n,outer));
  const uphill=right[1]>0?right:scale(right,-1);
  const at=a=>add(center,scale(add(scale(outer,cos(a)),scale(uphill,sin(a))),r));
  const gap=p=>p[1]-floorAt(p[0],p[2])-clear;
  const p=at(0);
  if(gap(p)>=0 || r<.00003)return p;
  let lo=0,hi=1.594;
  for(let i=0;i<9;i++){
    const a=(lo+hi)*.5;
    if(gap(at(a))<0)lo=a;else hi=a;
  }
  return at(hi);
}
