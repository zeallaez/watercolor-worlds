"use strict";

// Skeletons are in world space. The interpolant for timber is deliberately
// separate from fair(): animal poses and the carved figures interpolate
// their original control points exactly. Tree elbows instead spread a turn
// across the two neighbouring internodes.
function woodPath(path,radius,quality,heading=null){
  const n=path.length-1;
  const knots=path.map((p,i)=>[...p,radius[i]]);
  const samples=[];
  // Open uniform cubic spline. Mirroring the end spans keeps attachment
  // points and tips fixed. A sample is shared by both sides of a join.
  const before=blend3(knots[0],knots[1],-1);
  const after=blend3(knots[n],knots[n-1],-1);
  // A continuation can leave a perfectly matching cross section at a bad
  // angle. Impose the incoming tangent on the centreline too. The correction
  // and both its derivatives fade to zero within the first two internodes.
  const entry=subtract(path[1],path[0]);
  const offset=heading?subtract(scale(heading,hypot(...entry)),entry):null;
  const reach=min(2,n);
  const bend=heading?sqrt(max(0,1-dot(heading,normalize(entry)))):0;
  for(let j=0;j<n;j++){
    const a=knots[j-1]||before,b=knots[j],c=knots[j+1],d=knots[j+2]||after;
    const delta=subtract(path[j+1],path[j]);
    const dir=normalize(delta);
    const turn=k=>k<0||k>=n?0:1-clamp(dot(dir,normalize(subtract(path[k+1],path[k]))),-1,1);
    const change=max(turn(j-1),turn(j+1));
    const entrySteps=j<reach?Math.ceil((j?12:25)*bend/reach*2):0;
    const steps=max(quality,entrySteps,Math.ceil(2+11.5*sqrt(change)));
    for(let i=0;i<steps;i++){
      const t=i/steps,t2=t*t,t3=t2*t;
      const w0=(1-t)**3,w1=4-6*t2+3*t3,w2=1+3*t+3*t2-3*t3;
      const p=b.map((v,k)=>(a[k]*w0+v*w1+c[k]*w2+d[k]*t3)/6);
      if(offset && j<reach && bend>1e-6){
        const s=(j+t)/reach;
        const carry=(j+t)*(1-s)**3*(1+3*s);
        for(let k=0;k<3;k++)p[k]+=carry*offset[k];
      }
      samples.push({p:p.slice(0,3),r:max(.00043,p[3]),u:(j+t)/n});
    }
  }
  samples.push({p:path[n],r:radius[n],u:1});
  return samples;
}

// A child and its parent share the interpolated centre, thickness, tangent
// and wind weight, even between rings of a curved branch.
function bud(axis,u){
  u=clamp(u);
  if(u===1)return axis.at(-1);
  let i=0,j=axis.length-1;
  if(axis[0].u===undefined){
    i=floor(u*j); j=i+1;
  }else{
    while(j-i>1){
      const mid=(i+j)>>1;
      if(axis[mid].u<=u)i=mid;else j=mid;
    }
  }
  const a=axis[i],b=axis[j],f=a.u===undefined?u*(axis.length-1)-i:(u-a.u)/(b.u-a.u);
  const dir=a.dir&&b.dir?normalize(blend3(a.dir,b.dir,f)):normalize(subtract(b.p,a.p));
  return {p:blend3(a.p,b.p,f),r:mix(a.r,b.r,f),dir,wind:mix(a.wind||0,b.wind||0,f),u};
}
function azimuth(d){
  return Math.atan2(d[2],d[0]);
}
function twigSeed(p,salt=0){
  return floor(574381*(p[0]+3.41)+692113*(p[1]+2.61)+871111*(p[2]+4.11)+salt*57337);
}

// Integrate a changing heading over an older scaffold. The base borrows
// part of the parent's ascent, middle spans sag under their load and new
// growth regains elevation. Remove the mean deflection to preserve the
// planting envelope, including clearance beside eaves and stonework.
function grownLimb(m,parent,node,end,thick,tip,hue,opt={}){
  const {curl=0,phase=0,load=0,spring=.37,carry=.42,material=mat.bark}=opt;
  const span=subtract(end,node.p),length=hypot(...span);
  const axis=scale(span,1/length);
  const across=normalize(cross(axis,abs(axis[1])>.997?[1,0,0]:UP));
  const up=subtract(UP,scale(axis,axis[1]));
  const shoulder=subtract(node.dir,scale(axis,dot(node.dir,axis)));
  const n=7,steps=[];
  let sum=[0,0,0];
  for(let j=0;j<n;j++){
    const t=(j+.5)/n;
    const bend=carry*exp(-5.14*t);
    const weight=load*(.71-1.42*t)-.211*sin(4.703*t+.336);
    const shoot=spring*smooth(.58,1,t);
    const turn=curl*(1.-2.*t)+.162*cos(5.1*t+phase)+.078*sin(7.19*t+phase*2.);
    const d=add(add(scale(shoulder,bend),scale(up,weight+shoot)),scale(across,turn));
    const dir=normalize(add(axis,d));
    const v=scale(dir,length/n);
    sum=add(sum,v);steps.push(sum);
  }
  const correction=subtract(span,sum);
  const path=[node.p],width=[thick];
  for(let j=0;j<n;j++){
    const u=(j+1)/n;
    path.push(add(node.p,add(steps[j],scale(correction,u))));
    width.push(mix(thick,tip,.77*u+.23*u*u)*(1+.034*sin(7.82*u+phase)*sin(Math.PI*u)));
  }
  return timber(m,path,width,hue,{parent,steps:length>.57?4:2,material});
}

// A light shoot is a cubic through the terminal bud. The leading tangent
// borrows the direction of the previous year's growth, the outer tangent
// turns towards the sky or down under the leaves' weight. Constrain both to
// point along the chord, so short internodes cannot fold back on themselves.
function shoot(m,joint,end,r,hue,options={}){
  const {bend=.14,curl=.061,carry=.28,wind=.07,tip=.19,material=mat.wood}=options;
  const p=joint.p,base=joint.wind||0;
  const room=options.seek?roomFor(m):null;
  if(room)end=room.aim(joint,end,options.seek);
  let delta=subtract(end,p);
  const span=hypot(...delta);
  // A surviving terminal bud continues its own axis. Even if the design
  // envelope is sideways, a single flush cannot double back on itself.
  if(joint.u===1&&joint.dir&&options.through!==false){
    const forward=normalize(delta),alignment=dot(forward,joint.dir);
    if(alignment<.643){
      const crosswise=normalize(subtract(forward,scale(joint.dir,alignment)));
      delta=scale(normalize(add(joint.dir,scale(crosswise,1.173))),span);
      end=add(p,delta);
    }
  }
  const axis=normalize(delta);
  const side=normalize(cross(axis,abs(axis[1])>.988?[1,0,0]:UP));
  const parent=joint.dir||axis;
  const rise=subtract(UP,scale(axis,axis[1]));
  const d=add(scale(side,curl),scale(rise,bend));
  const through=options.through??(joint.u===1 && dot(parent,axis)>.24);
  const start=through?parent:normalize(add(blend3(axis,parent,carry),d));
  const finish=through?normalize(add(subtract(scale(axis,1.52),scale(parent,.52)),scale(d,-.49))):normalize(subtract(axis,d));
  const ease=(through?.369:.344)*span;
  const c0=add(p,scale(start,ease)),c1=subtract(end,scale(finish,ease));
  const count=max(options.steps||0,span>.48?9:span>.187?6:3,
    Math.ceil((through?16.2:12.4)*sqrt(max(0,1-dot(start,finish)))),
    Math.ceil(21.8*sqrt(max(.0,1-min(dot(start,axis),dot(axis,finish))))));
  const thickness=joint.r?min(r,joint.r*(through?.966:(options.fork||.688))):r;
  const data=[];
  for(let i=0;i<=count;i++){
    const u=i/count,v=1-u;
    const point=p.map((x,k)=>v*v*v*x+3*u*v*(v*c0[k]+u*c1[k])+u*u*u*end[k]);
    const dir=normalize(p.map((x,k)=>(c0[k]-x)*v*v+2*u*v*(c1[k]-c0[k])+u*u*(end[k]-c1[k])));
    const radius=thickness*mix(1,tip,u*(.713+.287*u))*(1+.073*(1-smooth(0,.31,u)));
    data.push({p:point,dir,r:radius,wind:mix(base,wind,u),u});
  }
  const sides=options.sides||(thickness>.014?9:thickness>.007?7:thickness>.003?5:4);
  const jointRing=through&&material===mat.wood&&thickness>=joint.r*.614&&span>joint.r*2.5&&joint.rim;
  if(jointRing){
    for(let i=0;i<=count;i++){
      const u=data[i].u;
      data[i].r=mix(joint.r,data[i].r,smooth(0,.264,u));
    }
  }
  line(m,data.map(f=>f.p),data.map(f=>f.r),hue,material,sides,wind,base,null,jointRing?joint:null);
  if(room)room.reserve(data,options.seek*.689);
  return data;
}

// The older portion of a twig gives way to lateral shoots, then to a
// continuation. Branch angles are relative to their support. The two
// members of a paired bud share one node but rarely have equal dominance.
function spurSet(m,start,a,length,r,hue,options={}){
  const {rise=.38,breadth=.64,paired=false,amount=5,wind=.162,
    twist=.06,sag=-.14,tip=.24,random,base=.156}=options;
  const deviate=()=>random()-.5;
  const end=polar(start.p,a+twist,length*rise,length);
  const leader=shoot(m,start,end,r,hue,{bend:sag,curl:twist*.66,carry:.24,wind,tip,steps:7,seek:length*.269});
  const sides=[leader];
  const flip=deviate()<0?-1:1;
  const nodes=paired?Math.ceil((amount-1)/2):amount-1;
  for(let i=0;i<nodes;i++){
    const u=base+(.91-base)*(i+.39+.37*deviate())/nodes;
    const joint=bud(leader,u);
    const dominant=flip*(i%2?1:-1);
    for(const sign of paired?[dominant,-dominant]:[dominant]){
      if(sides.length>=amount)break;
      const spread=(.81+.558*deviate())*(1-u*.36);
      const mode=paired?i%2:0;
      const theta=azimuth(joint.dir)+sign*(mode?.56:1.11)*(.899+.366*deviate());
      const reach=length*breadth*spread*(sign===dominant?1:.827);
      const lift=reach*(rise+.447*deviate()+(mode?.411*sign:0));
      const target=polar(joint.p,theta,lift,reach);
      const limb=shoot(m,joint,target,r*.63,hue,
        {bend:sag+.161*deviate(),curl:.22*deviate(),wind:wind*(.931+.31*random()),tip,carry:.319,seek:reach*.427});
      sides.push(limb);
    }
  }
  return sides;
}

// A small, local competition model for the canopy. Build only while the
// scene is growing. Fixed seed + world positions keep the geometry stable
// when the camera changes. Existing wood and a shoot's future leaf span
// both consume space. More light from above favours an open outer bud.
class BudSpace {
  constructor(){
    this.cells=new Map();
    this.examined=0;
    this.redirected=0;
  }
  key(x,y,z){return x+256*(y+256*z);}
  occupy(p,r){
    const x=floor(p[0]*6),y=floor(p[1]*6),z=floor(p[2]*6);
    const id=this.key(x,y,z);
    const cell=this.cells.get(id);
    if(cell)cell.push(...p,r);
    else this.cells.set(id,[...p,r]);
  }
  reserve(axis,clearance){
    const a=axis[0],b=axis.at(-1);
    const size=hypot(...subtract(a.p,b.p));
    const count=clamp(Math.ceil(size/.078),2,21);
    for(let i=1;i<=count;i++){
      const f=bud(axis,i/count);
      this.occupy(f.p,min(.147,max(f.r,clearance*i/count)));
    }
  }
  pressure(p,r){
    const X=p[0],Y=p[1],Z=p[2],x=floor(X*6),y=floor(Y*6),z=floor(Z*6);
    let sum=0;
    for(let s=z-1;s<=z+1;s++)for(let t=y-1;t<=y+1;t++)for(let u=x-1;u<=x+1;u++){
      const cell=this.cells.get(this.key(u,t,s));
      if(!cell)continue;
      for(let i=0;i<cell.length;i+=4){
        const dx=X-cell[i],dy=Y-cell[i+1],dz=Z-cell[i+2];
        const radius=r+cell[i+3];
        const e=1-(dx*dx+dy*dy+dz*dz)/(radius*radius);
        if(e>0)sum+=e*e;
      }
    }
    return sum;
  }
  aim(joint,q,span){
    this.examined++;
    const p=joint.p,delta=subtract(q,p),len=hypot(...delta);
    const axis=normalize(delta),side=normalize(cross(axis,abs(axis[1])>.991?[1,0,0]:UP));
    const up=cross(side,axis);
    const clearance=min(.12,.481*len,span);
    let best=Infinity,target=q;
    for(const [turn,rise] of [[0,0],[.329,.213],[-.329,.213],[.069,.431],[-.177,-.318],[.192,-.282]]){
      const dir=normalize(add(axis,add(scale(side,turn),scale(up,rise))));
      const tip=add(p,scale(dir,len));
      const near=blend3(p,tip,.591);
      const cost=this.pressure(tip,clearance)+.624*this.pressure(near,clearance*.68)+
        .377*this.pressure(shift(tip,0,.78*clearance,0),clearance*.818)+
        1.71*(turn*turn+rise*rise)-.046*rise;
      if(cost<best){
        target=turn||rise?tip:q;
        best=cost;
        if(best<.149)break;
      }
    }
    if(target!==q)this.redirected++;
    return target;
  }
}
const treeCells=new WeakMap();
function roomFor(m){
  if(!treeCells.has(m))treeCells.set(m,new BudSpace());
  return treeCells.get(m);
}
