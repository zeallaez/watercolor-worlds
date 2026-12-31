#!/usr/bin/env node
"use strict";
// Search the real ground, stone mesh and reserved approaches before growing
// woody plants. The results are ordinary recipe coordinates, not a cache of
// model output or camera-specific sprites. No images or network required.
const fs=require("node:fs"),{kernel,make,inspect}=require("./structure.cjs");
const {abs,min,max,cos,sin,hypot}=Math;
// Rasterize the actual triangles in an orthographic view. A simple height
// maximum would fill the opening under a bridge or a tiled moon gate.
function visibility(w,angle,pitch){
  const n=336,s=n/9.6,a=sin(angle),b=cos(angle),c=cos(pitch),d=sin(pitch);
  const Z=new Float32Array(n*n);Z.fill(-128);
  const V=new Float64Array(9);
  const stride=kernel.STRIDE;
  for(const m of [w.land,w.solid]){
    const data=m.data;
    for(let j=0;j<m.count*stride;j+=stride*3){

      for(let k=0;k<3;k++){
        const i=j+stride*k,x=data[i],y=data[i+1],z=data[i+2];
        const proj=x*a+z*b;
        V[k*3]=n/2+s*(x*b-z*a);
        V[k*3+1]=n/2+s*(y*c-proj*d-1.03);
        V[k*3+2]=y*d+proj*c;
      }
      const x0=max(0,Math.ceil(min(V[0],V[3],V[6]))),x1=min(n-1,Math.floor(max(V[0],V[3],V[6])));
      const y0=max(0,Math.ceil(min(V[1],V[4],V[7]))),y1=min(n-1,Math.floor(max(V[1],V[4],V[7])));
      if(x0>x1||y0>y1)continue;
      const dx=V[3]-V[0],dy=V[4]-V[1],ex=V[6]-V[0],ey=V[7]-V[1],det=dx*ey-dy*ex;
      if(abs(det)<1e-9)continue;
      for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
        const u=((x-V[0])*ey-(y-V[1])*ex)/det,v=((y-V[1])*dx-(x-V[0])*dy)/det;
        if(u<0||v<0||u+v>1)continue;
        const index=x+n*y;
        Z[index]=max(Z[index],V[2]*(1-u-v)+V[5]*u+V[8]*v);
      }
    }
  }
  return (x,y,z,h,width,lean=0)=>{
    let score=0,cost=0;
    for(const t of [.22,.43,.601,.77,.942]){
      for(const q of [-.56,0,.56]){
        const weight=(q===0?1.46:1)*(t<.37?.54:1.);
        const proj=(x+lean*t)*a+z*b;
        const i=Math.round(n/2+s*((x+lean*t)*b-z*a+q*width*(t<.37?.216:.85)));
        const j=Math.round(n/2+s*((y+h*t)*c-proj*d-1.03));
        if(i<0||j<0||i>=n||j>=n||Z[i+j*n]>(y+h*t)*d+proj*c+.046)cost+=weight;
        score+=weight;
      }
    }
    return cost/score;
  };
}
function arrange(request){
  const {scene,subjects=[]}=request;
  const bare=JSON.parse(JSON.stringify(scene));
  Object.assign(bare.plants,{grass:0,gravel:0,bushes:0,flowers:0,ferns:0});
  bare.life=[];delete bare.shrubs;delete bare.herbs;
  if(bare.garden)Object.assign(bare.garden,{beds:[],bank:0});
  const w=make(bare,{resolution:108}),bed=kernel.walk(w,-3.7,-2.95,3.7,2.95);
  const yaw=scene.camera.yaw*Math.PI/180,heading=(x,z)=>x*cos(yaw)-z*sin(yaw);
  const front=(x,z)=>x*sin(yaw)+z*cos(yaw);
  const occlusion=visibility(w,yaw,scene.camera.pitch*Math.PI/180);
  const occupied=[],audit=[],special=[];
  for(const prop of scene.props)if(prop.kind!=="raft")
    special.push({x:heading(...prop.at),distance:front(...prop.at),width:prop.scale*(prop.kind==="bridge"?.713:.53)});
  for(const r of scene.rocks)if(["arch","cave"].includes(r.kind))
    special.push({x:heading(...r.at),distance:front(...r.at),width:r.size[0]*.376});
  function place({group,code,item,role}){
    const [x0,z0]=item.at,h=item.height,k=item.kind||item.type;
    const woody=group==="trees",shrub=group==="shrubs";
    const rad=woody?min(.37,max(.032,h*(k==="bamboo"?.0255:k==="willow"?.132:.094))):h*item.width*.005;
    const root=woody?rad:max(.019,rad*.185),reach=woody?1.29:.94;
    const kind=woody?"tree":shrub?"shrub":"herb";
    const crown=woody?h*(item.figure?.width||54)*.005:rad;
    const rejects={};
    const pass=(tag)=>{rejects[tag]=(rejects[tag]||0)+1};
    const wet=group==="herbs"&&["umbel","rush","cattail","reed"].includes(k);
    let best=null;
    for(let i=0;i<348;i++){
      const radius=reach*Math.sqrt(i/347),ang=i*2.3999632297+(.00167*item.seed)%6.28;
      const x=+(x0+radius*cos(ang)).toFixed(4),z=+(z0+radius*sin(ang)).toFixed(4);
      if(w.radius(x,z)>.923||w.radius(x,z)+root*.335>.984){pass("画幅边缘");continue}
      const y=w.soilAt(x,z);
      if(y<(wet?-.031:.028)){pass("水下");continue}
      if(bed(x,z)-y>.023){pass("岩面或建筑");continue}
      if(w.plan.blocked(x,z,woody?root+.076:rad*.665)){pass("桥头或门路");continue}
      if(!w.clear(x,z,root*.533)){pass("留白或已占");continue}
      let support=0,range=0,shore=0;
      for(let j=0;j<12;j++){
        const u=cos(j*Math.PI/6),v=sin(j*Math.PI/6);
        const a=x+u*root,b=z+v*root,soil=w.soilAt(a,b),slope=abs(y-soil);
        if(soil>(wet?-.06:.009)&&bed(a,b)-soil<.044&&slope<max(.071,.731*root))support++;
        range=max(range,slope);
        if(w.waterTint&&w.soilAt(x+.455*u,z+.455*v)<-.022)shore++;
      }
      if(support<(woody?10:8)){pass("根圈支撑不足");continue}
      let cost=radius*1.483+.469*range/max(root,.108)-shore*(wet?.097:woody?.013:.028);
      const view=heading(x,z),near=front(x,z);
      const covered=occlusion(x,y,z,h,crown,item.lean);
      if(covered>(role==="主树"?.538:woody?.881:.991)){pass("前景遮挡");continue;}
      cost+=covered*(woody?1.572:shrub?.697:.226);
      if(special.some(q=>near>q.distance-.067&&h>.496&&abs(view-q.x)<q.width+.254*crown)){
        pass("遮住借景");continue;
      }
      let overlap=false;
      for(const a of occupied){
        const l=hypot(a.at[0]-x,a.at[1]-z);
        if(l<(a.root+root)*1.053){overlap=true;break}
        if(woody&&a.kind==="tree")cost+=.48*max(0,a.crown+crown-l)+.272*max(0,.512-abs(view-a.view));
      }
      if(overlap){pass("根系交叠");continue}
      if(role==="主树")cost+=.543*max(0,.571-abs(view))+.106*max(0,near-.143);
      if(role==="伴树")cost+=.238*max(0,near+.55);
      if(role==="临水")cost+=.091*abs(5-shore);
      if(woody)cost+=.149*max(0,y+h-scene.camera.target[1]-1.387);
      if(!best||best.cost>cost)best={at:[x,z],cost,support,shore,kind,crown,view,root,covered};
    }
    if(!best)throw Error(code+" "+role+" 周围没有合适位置。"+JSON.stringify(rejects));
    occupied.push(best);
    audit.push({code,role,from:item.at,to:best.at,soil:best.support,shore:best.shore,occluded:+best.covered.toFixed(3),score:+best.cost.toFixed(4),rejected:rejects});
    item.at=best.at;
    (scene[group]??=[]).push(item);
  }
  for(const s of subjects)place(s);
  let complete=make(scene),summary=inspect(complete,scene);
  // Baking deterministic relocations into the export makes the next load
  // independent of search order and reports any remaining conflicts.
  const moves=summary.changes.slice();
  for(const q of moves){
    const [tag,no]=q.item.split(" "),j=Number(no)-1;
    if(tag==="树木")scene.trees[j].at=q.to;
    if(tag==="山石")scene.rocks[j].at=q.to;
    if(tag==="小石")scene.stones[j].splice(0,2,...q.to);
  }
  for(const [j,item] of (complete.borderLog||[]).entries()){
    const p=[...(scene.shrubs||[]),...(scene.herbs||[])][j];
    if(item.adj>.0005){
      moves.push({item:"草灌 "+(j+1),from:p.at,to:item.at});
      p.at=item.at;
    }
  }
  if(moves.length){
    complete=make(scene);summary=inspect(complete,scene);
  }
  if(summary.bridges.some(v=>!v.ok))throw Error("走道不连续，桥位或门位需要调整");
  return {scene,report:{audit,moves,summary}};
}
if(require.main===module){
  try{
    const src=fs.readFileSync(0,"utf8");
    if(Buffer.byteLength(src)>262144)throw Error("参数过长");
    const data=JSON.parse(src);
    if(!Array.isArray(data.subjects)||data.subjects.length>62||data.subjects.some(s=>!["trees","shrubs","herbs"].includes(s.group)))
      throw Error("只能安排乔木、灌木与草本");
    const temp=JSON.parse(JSON.stringify(data.scene));
    for(const s of data.subjects)(temp[s.group]??=[]).push(s.item);
    kernel.validate(temp,require("./structure.cjs").schema);
    process.stdout.write(JSON.stringify(arrange(data)));
  }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={arrange};
