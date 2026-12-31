"use strict";
// The host owns the clock and the controller. This module is independent of
// the renderer and deals only in metres, radians, and application-owned POIs.
// A column may have multiple separated floors (jetty and bridge, stair and room).
function createNavigation(geometry,settings={}){
  const {abs,hypot,atan2,cos,sin,max,min,floor,round,PI}=Math;
  const clamp=(x,a,b)=>max(a,min(x,b)),towards=(a,b,t)=>a+(b-a)*t;
  const angular=(a,b,t)=>a+t*atan2(sin(b-a),cos(b-a));
  if(!geometry?.paths?.length||!geometry.spawn?.p)throw Error("行走场地需要地板和起点");
  const plate=geometry,indoor=!!plate.inside,character=indoor?1.56:1;
  const span=plate.span||[1,1,1],unit=min(span[0],span[2]);
  const radius=settings.radius??(indoor?.092:.058)*unit;
  const head=settings.height??(indoor?.414:.273)*span[1],step=settings.step??.112*span[1],speed=settings.speed??(indoor?.98:.825)*unit;
  if(![head,step,speed,radius].every(v=>Number.isFinite(v)&&v>0))throw Error("角色尺寸和速度需为正数");
  const paths=plate.paths.map(({x,z,xw,zw,y,to=y,axis="z",steps=0,name},id)=>{
    if(![x,z,xw,zw,y,to].every(Number.isFinite)||min(xw,zw)<=0)throw Error("请检查可行走区域 "+name);
    return {id,x,z,xw,zw,y,to,axis,steps,name,low:min(y,to),high:max(y,to)};
  });
  const solids=(plate.obstacles||[]).map(f=>({...f,cs:cos(f.angle||0),sn:sin(f.angle||0)}));
  const marks=plate.points||[];
  const ring=Array.from({length:8},(_,j)=>[radius*cos(j*PI/4),radius*sin(j*PI/4)]);
  const on=(f,x,z)=>abs(x-f.x)<=f.xw+.000001&&abs(z-f.z)<=f.zw+.000001;
  function level(f,x,z){
    if(f.to===f.y)return f.y;
    const t=clamp(.5+(f.axis==="x"?(x-f.x)/f.xw:(z-f.z)/f.zw)*.5,0,1);
    return towards(f.y,f.to,f.steps?(min(f.steps-1,floor(t*f.steps))+.5)/f.steps:t);
  }
  function support(x,z,near){
    let id=-1,y=-Infinity;
    for(let i=0;i<paths.length;i++){
      const f=paths[i];if(!on(f,x,z))continue;
      const h=level(f,x,z);
      if(h>y&&(indoor||abs(h-near)<=step+.0002)){y=h;id=i;}
    }
    return id>=0&&abs(y-near)<=step+.0002?{id,y}:null;
  }
  function allowed(x,z,y){
    if(plate.limit?.length&&hypot(x/(plate.limit[0]-radius),z/(plate.limit[1]-radius))>.993)return false;
    for(const f of solids){
      if(y+.011>=f.top||y+head<=f.y)continue;
      const a=x-f.x,b=z-f.z,u=a*f.cs-b*f.sn,v=a*f.sn+b*f.cs;
      if(f.round){
        if((u/(f.hx+radius))**2+(v/(f.hz+radius))**2<1)return false;
      }else{
        const d=max(0,abs(u)-f.hx),e=max(0,abs(v)-f.hz);
        if(d*d+e*e<radius*radius)return false;
      }
    }
    return true;
  }
  function floorAt(x,z,hint){
    const s=support(x,z,hint);
    if(!s||!allowed(x,z,s.y))return null;
    const f=paths[s.id];
    // Check the union of floor polygons, so adjacent runs can share an edge
    // without an artificial gap at a doorway. Require a full sole at edges.
    if(abs(x-f.x)>f.xw-radius||abs(z-f.z)>f.zw-radius){
      for(const [u,v] of ring){
        let valid=false;
        for(const q of paths){
          if(!on(q,x+u,z+v))continue;
          const y=level(q,x+u,z+v);
          if(abs(y-s.y)<=step*2.052){valid=true;break;}
        }
        if(!valid)return null;
      }
    }
    return [x,s.y,z,s.id];
  }
  function probe(dest,reach=.096){
    const [x,h,z]=dest;
    const base=floorAt(x,z,h);if(base)return base;
    for(let r=.017;r<reach;r+=.017)for(let i=0;i<16;i++){
      const p=floorAt(x+r*cos(i*PI/8),z+r*sin(i*PI/8),h);
      if(p)return p;
    }
    return null;
  }
  function line(start,end,spacing=.014){
    let [x,y,z]=start;
    if(!Number.isFinite(spacing)||spacing<=0)throw Error("请给出正数采样间距");
    const l=hypot(end[0]-x,end[2]-z),n=max(1,Math.ceil(l/spacing));
    for(let j=1;j<=n;j++){
      const u=towards(x,end[0],j/n),v=towards(z,end[2],j/n);
      const p=floorAt(u,v,y);if(!p)return false;y=p[1];
    }
    return abs(y-end[1])<step;
  }
  // A* over a lazy three-dimensional lattice. A state includes its floor
  // height. Nodes sharing XZ on the lower gallery and upper walk never merge.
  function find(source,destination){
    const goal=probe(destination,.118);
    if(!goal)return null;
    if(line(source,goal))return [goal];
    // Successive grid nodes must never skip a whole tread. A change of
    // starting position or non-uniform room scale used to cut the stair in two.
    const tread=paths.reduce((dx,f)=>f.steps?min(dx,(f.axis==="x"?f.xw:f.zw)*2/f.steps):dx,Infinity);
    const stride=min(.061,radius*.878,tread*.945),nodes=new Map(),open=[];
    const insert=x=>{
      let i=open.length;
      while(i>0){const p=(i-1)>>1;if(open[p].f<=x.f)break;open[i]=open[p];i=p;}
      open[i]=x;
    };
    const remove=()=>{
      const a=open[0],last=open.pop();if(!open.length)return a;
      let i=0;
      for(;;){
        let l=2*i+1;if(l>=open.length)break;
        if(l+1<open.length&&open[l+1].f<open[l].f)l++;
        if(last.f<=open[l].f)break;open[i]=open[l];i=l;
      }
      open[i]=last;return a;
    };
    const dirs=[[0,1],[1,0],[0,-1],[-1,0],[1,1],[-1,1],[-1,-1],[1,-1]];
    const add=(u,v,p,g,prev)=>{
      const key=(u+8192)*1048576+(v+8192)*64+clamp(round(p[1]/.062),0,63);
      if((nodes.get(key)?.g??Infinity)<=g+.000001)return;
      const f=g+hypot(p[0]-goal[0],p[2]-goal[2],p[1]-goal[1]);
      const node={u,v,p,g,f,prev,key};nodes.set(key,node);insert(node);
    };
    add(0,0,source,0,null);
    for(let count=0;count<42000&&open.length;count++){
      const n=remove(),{p}=n;if(nodes.get(n.key)!==n)continue;
      if(hypot(p[0]-goal[0],p[2]-goal[2])<stride*1.49&&line(p,goal)){
        const raw=[goal];
        for(let z=n;z;z=z.prev)raw.push(z.p);
        raw.reverse();const path=[];
        for(let j=0;j<raw.length-1;){
          let i=raw.length-1;
          while(i>j+1&&!line(raw[j],raw[i],.013))i--;
          path.push(raw[i]);j=i;
        }
        return path;
      }
      for(const [du,dv] of dirs){
        const u=n.u+du,v=n.v+dv;
        const x=source[0]+u*stride,z=source[2]+v*stride,h=floorAt(x,z,p[1]);
        if(!h||!line(p,h,.018))continue;
        add(u,v,h,n.g+hypot(du*stride,dv*stride,p[1]-h[1]),n);
      }
    }
    return null;
  }
  function initial(){
    const spawn=probe(plate.spawn.p,.252);
    if(!spawn)throw Error("起点被挡住 · "+plate.kind);
    return {p:spawn.slice(0,3),id:spawn[3],yaw:plate.spawn.heading??PI,pose:0,pace:0,walk:0,steps:0,found:[],queue:[],t:0};
  }
  let a=initial(),prevGoal=null,blocked=0;
  function go(target){
    const wanted=typeof target==="number"?marks[target]?.p:target;
    if(!wanted||wanted.length<3||![wanted[0],wanted[1],wanted[2]].every(Number.isFinite))return false;
    const path=find(a.p,wanted);
    if(!path)return false;
    a.queue=path.slice();prevGoal=Array.from(wanted).slice(0,3);blocked=0;return true;
  }
  function stop(){a.queue.length=0;prevGoal=null;blocked=0;}
  function nearest(r=(indoor?.281:.206)*unit){
    let dist=Infinity,id=-1;
    for(const [i,m] of marks.entries()){
      const d=hypot(m.p[0]-a.p[0],m.p[2]-a.p[2],m.p[1]-a.p[1]);
      if(d<dist&&d<r){id=i;dist=d;}
    }
    return id;
  }
  function tick(u,v,dt=1/90,sprint=false){
    if(![u,v,dt].every(Number.isFinite)||dt<0||dt>.05)throw Error("请用最多 50 毫秒的小步长");
    a.t+=dt;
    let active=hypot(u,v)>.025;
    if(active)stop();
    let travel=speed*dt*(sprint?1.536:1);
    if(!active&&a.queue.length){
      let node=a.queue[0];
      if(hypot(node[0]-a.p[0],node[2]-a.p[2])<.00012){a.queue.shift();node=a.queue[0];}
      if(node){
        active=true;u=node[0]-a.p[0];v=node[2]-a.p[2];travel=min(travel,hypot(u,v));
      }
    }
    const len=hypot(u,v)||1;
    const dx=u/len*travel,dz=v/len*travel;
    const [x,h,z]=a.p;
    let p=null;
    if(active){
      const n=Math.ceil(travel/.012);
      for(let j=1;j<=n;j++){
        const b=p||[x,h,z],ix=dx/n,iz=dz/n;
        const next=floorAt(b[0]+ix,b[2]+iz,b[1])||
           (ix!==0&&floorAt(b[0]+ix,b[2],b[1]))||(iz!==0&&floorAt(b[0],b[2]+iz,b[1]));
        if(!next)break;p=next;
      }
    }
    const dist=p?hypot(p[0]-x,p[2]-z):0;
    if(p&&dist>.0000001){
      a.p=p.slice(0,3);a.id=p[3];a.walk+=dist;a.steps+=dist/(.106*character*unit);
      a.pose+=dist*PI/(.106*character*unit);
      a.yaw=angular(a.yaw,atan2(p[0]-x,p[2]-z),1-Math.exp(-dt*21));blocked=0;
    }else if(a.queue.length&&++blocked>18)stop();
    a.pace=towards(a.pace,dist>1e-5?min(1,dist/max(1e-5,speed*dt)):0,1-Math.exp(-dt*19));
    const id=nearest();
    if(id>=0&&!a.found.includes(id)){a.found.push(id);return id;}
    return -1;
  }
  function snapshot(){
    return {p:[...a.p],t:a.t,yaw:a.yaw,moved:a.walk,level:a.id,floor:paths[a.id].name,pace:a.pace,phase:a.pose,found:a.found.slice(),
      near:nearest(),auto:a.queue.length>0,goal:a.queue.length?prevGoal?.slice()||null:null,done:marks.length>0&&marks.length===a.found.length};
  }
  function save(){return {state:JSON.parse(JSON.stringify(a)),target:prevGoal?.slice()||null};}
  function resume(record){
    const state=record?.state,p=state?.p,target=record?.target;
    const xyz=v=>Array.isArray(v)&&(v.length===3||v.length===4)&&v.every(Number.isFinite);
    const floor=xyz(p)&&floorAt(p[0],p[2],p[1]);
    if(!floor||abs(p[1]-floor[1])>1e-5||floor[3]!==state.id)throw Error("存档不在可走范围中");
    const {found,queue,yaw,pose,pace,walk,steps,t}=state;
    if(![yaw,pose,pace,walk,steps,t].every(Number.isFinite)||min(t,pace,walk,steps)<0||pace>1.00001||
       !Array.isArray(found)||!found.every(k=>Number.isInteger(k)&&k>=0&&k<marks.length)||new Set(found).size!==found.length||
       !Array.isArray(queue)||queue.length>4096||!queue.every(xyz)||((queue.length>0||target!=null)&&!xyz(target)))
       throw Error("行走存档无效");
    a={p:p.slice(0,3),id:floor[3],yaw,pose,pace,walk,steps,found:found.slice(),queue:queue.map(row=>row.slice()),t};
    prevGoal=target?.slice(0,3)||null;blocked=0;
  }
  return Object.freeze({tick,go,stop,snapshot,save,resume,nearest,floorAt,line,find,
    home(){a=initial();stop();},size:{radius,head,step,speed}});
}
if(typeof module!=="undefined"&&typeof module.exports!=="undefined")module.exports={createNavigation};
