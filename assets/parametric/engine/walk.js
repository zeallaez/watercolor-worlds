"use strict";

// Drawn triangles, including the very small facets at a rock's pole. A
// compact grid limits each anatomical contact query to nearby triangles.
function walkingSurface(w,x0,z0,x1,z1,meshes=[w.land,w.solid]) {
  const step=.09,cols=1+floor((x1-x0)/step),rows=1+floor((z1-z0)/step);
  const grid=Array.from({length:cols*rows},()=>[]);
  const gx=x=>floor((x-x0)/step),gz=z=>floor((z-z0)/step);
  for(const m of meshes){
    const a=m.data;
    for(let i=0;i<m.count*STRIDE;i+=STRIDE*3){
      if(a[i+9]===mat.glint||a[i+9]===mat.foam||a[i+9]===mat.pool)continue;
      const j=i+STRIDE,k=i+STRIDE*2;
      const x=a[i],y=a[i+1],z=a[i+2];
      const left=gx(min(x,a[j],a[k])),right=gx(max(x,a[j],a[k]));
      if(right<0||left>=cols)continue;
      const back=gz(min(z,a[j+2],a[k+2])),front=gz(max(z,a[j+2],a[k+2]));
      if(front<0||back>=rows)continue;
      const dx=a[j]-x,dz=a[j+2]-z,ex=a[k]-x,ez=a[k+2]-z,det=dx*ez-dz*ex;
      if(abs(det)<1e-12)continue;
      const tri=[x,z,y,ez/det,-ex/det,-dz/det,dx/det,a[j+1]-y,a[k+1]-y];
      for(let r=max(back,0);r<=min(front,rows-1);r++){
        for(let c=max(left,0);c<=min(right,cols-1);c++)grid[r*cols+c].push(tri);
      }
    }
  }
  return (x,z,ceiling=Infinity)=>{
    const col=gx(x),row=gz(z);
    if(col<0||col>=cols||row<0||row>=rows)return w.y(x,z);
    let top=-9;
    for(const tri of grid[row*cols+col]){
      const dx=x-tri[0],dz=z-tri[1];
      const u=tri[3]*dx+tri[4]*dz,v=tri[5]*dx+tri[6]*dz;
      if(u>=-.00001&&v>=-.00001&&u+v<=1.00001){
        const height=tri[2]+u*tri[7]+v*tri[8];
        if(height<=ceiling)top=max(top,height);
      }
    }
    return top< -8?w.y(x,z):top;
  };
}

function groundFrame(surface,x,z,yaw,r) {
  const normal=normalize([surface(x-r,z)-surface(x+r,z),2*r,surface(x,z-r)-surface(x,z+r)]);
  const forward=spinY(ahead,yaw);
  return axisFrame(normalize(subtract(forward,scale(normal,dot(normal,forward)))),normal);
}

// A step ends on a physical footprint. In the support phase neither the
// position nor the orientation of that foot follows the moving root.
function gaitPlan(route,span,surface,clearance) {
  const [t0,x0,z0,yaw0]=route[0];
  const footprints=[];
  for(const side of [-1,1]){
    const lane=[];
    for(let i=0;i<route.length;i++){
      const [time,x,z,angle,duration=.27]=route[i];
      if(i && i%2!==(side===1?1:0))continue;
      const px=x+sin(angle)*span*side,pz=z+cos(angle)*span*side;
      lane.push({time,duration,yaw:angle,p:[px,surface(px,pz),pz]});
    }
    footprints.push({side,lane});
  }
  const period=route.at(-1)[0];
  function stepAt(t,foot) {
    let from=foot.lane[0];
    for(let i=1;i<foot.lane.length;i++){
      const to=foot.lane[i];
      if(t>=to.time){from=to;continue;}
      if(t<=to.time-to.duration)break;
      const f=clamp((t-to.time+to.duration)/to.duration),k=smooth(.034,.906,f);
      const arc=sin(Math.PI*f),angle=mix(from.yaw,to.yaw,k);
      const [x,h,z]=blend3(from.p,to.p,k);
      const p=[x,max(h,surface(x,z))+arc*clearance,z];
      return {p,yaw:angle,lift:arc,phase:f,side:foot.side};
    }
    return {p:from.p,yaw:from.yaw,lift:0,phase:0,side:foot.side};
  }
  return time=>{
    const t=time%period;
    const feet=footprints.map(l=>stepAt(t,l));
    const center=blend3(feet[0].p,feet[1].p,.5);
    const yaw=.5*(feet[0].yaw+feet[1].yaw);
    const lift=max(feet[0].lift,feet[1].lift);
    const weight=feet[0].lift-feet[1].lift;
    const [x,,z]=add(center,spinY([0,0,weight*span*.408],yaw));
    const height=center[1]-lift*clearance*.412;
    return {t,x,z,height,feet,yaw,weight,lift};
  };
}

function pairOfLegs(w,egret=false,pigments={}){
  const {shade=egret?"34373a":"b94128",toe=egret?"d6a22f":"b94a33",
    mantle=egret?"41413b":"b8a189",claw=egret?"765027":"643826"}=pigments;
  return [-1,1].map(sign=>{
    const foot=w.actor(ORIGIN),m=foot.mesh;
    const thick=egret?.011:.014;
    ellipsoid(m,[0,.018,0],[.023,.016,.019],toe,mat.horn,0,12,7);
    for(let k=-1;k<=2;k++){
      const rear=k===2;
      const length=rear?(egret?.069:.056):k===0?(egret?.169:.12):(egret?.144:.098);
      const a=rear?2.983:k*(egret?.724:.588)+sign*.082;
      const path=Array.from({length:9},(_,j)=>{
        const t=j/8;
        return [cos(a)*length*t,.009+.012*(1-t)**2+.002*sin(t*8)+.002*sin(t*19.11),sin(a)*length*t];
      });
      line(m,path,path.map((_,j)=>thick*(1-.061*j)*(1+.067*sin(2.3*j))),toe,mat.horn,9);
      const p=path.at(-1);
      line(m,[p,polar(p,a,.002,.008),polar(p,a,-.007,.016)],[.0058,.004,.0009],claw,mat.horn,7);
    }
    const shin=movingLimb(w,egret?[.013,.017,.014,.013,.012,.013]:[.021,.018,.015,.015,.014,.013],shade);
    const thigh=movingLimb(w,egret?[.029,.022,.015,.013,.011,.013]:[.057,.052,.041,.028,.023,.021],mantle);
    const heel=w.actor(ORIGIN);
    ellipsoid(heel.mesh,ORIGIN,egret?[.017,.021,.015]:[.023,.021,.022],shade,mat.horn,0,13,8);
    return {sign,foot,shin,thigh,heel};
  });
}
function placeLegs(legs,frame,body,s,surface,egret=false) {
  const {yaw}=frame;
  for(const [i,leg] of legs.entries()){
    const f=frame.feet[i],{foot,shin,thigh,heel,sign}=leg;
    const angle=f.yaw+.077*sign;
    const pitch=f.lift*(-.366+.297*f.phase);
    const base=groundFrame(surface,f.p[0],f.p[2],angle,s*(egret?.066:.039));
    setPart(foot,f.p,compose(base,heading(0,pitch)),s);
    conformSole(foot,surface,f.lift);
    const ankle=localPoint(foot,[.002,.024,0]);
    const hip=localPoint(body,[egret?-.039:.021,egret?-.077:-.108,sign*(egret?.068:.083)]);
    const behind=spinY([-1,0,sign*.121],yaw);
    const hock=jointBetween(hip,ankle,s*(egret?.254:.158),s*(egret?.336:.144),behind);
    spanPart(shin,hock,ankle,s);
    spanPart(thigh,hip,hock,s);
    setPart(heel,hock,identityRotation,s);
  }
}
