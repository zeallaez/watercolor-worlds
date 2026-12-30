"use strict";
// Additional volumes use the same triangle, shadow, depth, ink and contact
// passes as the field studies. A plan is data: no code or files are loaded.
const PaperForms=(()=>{
  const degree=Math.PI/180;
  const types={...mat,granite:mat.graniteFloor,glaze:50,metal:51,tea:52,pigment:53,paper:54,limewash:58,glass:59,beacon:60};
  const later=new Set(["skiff","petals","steam","frog","leiothrix"]);
  function transform(q,item){
    const [x,y,z]=q,a=(item.roll||0)*degree,b=(item.pitch||0)*degree;
    const u=x*cos(a)-y*sin(a),v=x*sin(a)+y*cos(a);
    return spinY([u,v*cos(b)-z*sin(b),v*sin(b)+z*cos(b)],(item.angle||0)*degree);
  }
  function apply(mesh,begin,item,origin){
    const b=mesh.data;
    for(let i=begin*STRIDE;i<mesh.count*STRIDE;i+=STRIDE){
      const p=transform([b[i],b[i+1],b[i+2]],item),s=item.scale??1;
      b[i]=origin[0]+s*p[0];b[i+1]=origin[1]+s*p[1];b[i+2]=origin[2]+s*p[2];
      const n=transform([b[i+3],b[i+4],b[i+5]],item);
      b[i+3]=n[0];b[i+4]=n[1];b[i+5]=n[2];
    }
  }
  function curvePath(pts,steps){
    const count=(pts.length-1)*steps;
    return Array.from({length:count+1},(_,j)=>fair(pts,j/count));
  }
  function ribbon(m,pts,dye,material,curve){
    // A transported frame prevents kinks where an arched handle turns.
    let side=null;
    const samples=pts.map(([x,y,z,r],i)=>{
      const p=[x,y,z],dir=normalize(subtract(pts[min(pts.length-1,i+1)].slice(0,3),pts[max(i-1,0)].slice(0,3)));
      const up=cross(dir,side||normalize(cross(abs(dir[1])<.94?UP:[0,0,1],dir)));
      const normal=normalize(up);
      side=normalize(cross(normal,dir));
      return {p,side,normal,r:max(.0001,r)};
    });
    surface(m,12,samples.length-1,(u,v,i,j)=>{
      const t=2*u-1,{p,side,normal,r}=samples[j];
      return {p:add(p,add(scale(side,t*r),scale(normal,curve*r*t*t))),c:dye};
    },material);
  }
  function spoon(m,toneColor){
    // Shallow concave bowl with a rolled edge, a forged shoulder and finial.
    const center=[0,.087,0],rn=(u,f)=>{
      const a=u*TAU,x=cos(a)*f,z=sin(a)*f;
      return shift(center,x*.249*(1+.26*z),.137*f*f-.075+.022*z,.394*z);
    };
    for(const front of [true,false]){
      surface(m,92,23,(u,t)=>{
        const p=rn(1-u,front?t:1-t);
        if(!front)p[1]-=.016;
        return {p,c:front?tint(toneColor,"818499",.49*(1-t)):"94786d"};
      },51,true);
    }
    line(m,Array.from({length:101},(_,i)=>rn(i/100,1)),.012,"e3c29a",51,9);
    const control=[[0,.113,-.335,.077],[0,.137,-.443,.046],[0,.183,-.61,.044],
      [0,.216,-.91,.049],[0,.235,-1.29,.051],[0,.24,-1.695,.064],
      [0,.237,-1.88,.091],[0,.239,-2.05,.123],[0,.244,-2.137,.104],[0,.248,-2.216,.006]];
    const pts=curvePath(control,6);
    surface(m,20,pts.length-1,(u,t,i,j)=>{
      const [x,y,z,r]=pts[j],a=u*TAU;
      return {p:[x+r*cos(a),y+.021*sin(a),z],c:tint(toneColor,"9a7d65",.23+.17*cos(5*a))};
    },51,true);
    for(const s of [-1,1]){
      const edge=pts.map(([x,y,z,r])=>[x+r*s*.778,y+.013,z]);
      line(m,edge,.0065,"f3dabc",51,7);
      for(let i=0;i<6;i++){
        const f=i/5,at=[s*(.049+.031*sin(f*3.1)),.259,-1.93-.199*f];
        ellipsoid(m,at,[.017,.01,.043],"ceac8a",51,s*.31,8,6);
      }
    }
  }
  function piece(w,v,mesh){
    const c=v.color||"b3a58f",k=types[v.material||"pigment"],steps=v.steps??4;
    switch(v.kind){
      case "prism":{
        // A convex profile in XY with back and front caps. Used for a
        // gable here and equally useful for steps, window reveals or fins.
        let pts=v.profile;
        const Z=(v.depth??.25)*.5;
        const side=pts.reduce((area,[x,y],j)=>{
          const [a,b]=pts[(j+1)%pts.length];return area+x*b-y*a;
        },0);
        if(side<0)pts=pts.slice().reverse();
        const a=pts.map(p=>[...p,-Z]),b=pts.map(p=>[...p,Z]);
        for(let i=0;i<a.length;i++){
          const j=(i+1)%a.length;
          mesh.quad(a[i],a[j],b[j],b[i],c,k);
          if(i>0&&j!==0){
            mesh.tri(a[0],a[j],a[i],c,k);mesh.tri(b[0],b[i],b[j],c,k);
          }
        }
        break;
      }
      case "rail":{
        const n=v.count??12,h=v.height??.193,r=v.radius??.4,bar=v.tip??.006;
        for(const y of [h*.49,h]){
          const ring=Array.from({length:91},(_,j)=>polar(ORIGIN,j*TAU/90,y,r));
          line(mesh,ring,bar,c,k,8);
        }
        for(let i=0;i<n;i++){
          const a=TAU*i/n,p=polar(ORIGIN,a,0,r),q=shift(p,0,h+.014,0);
          rod(mesh,p,q,bar*1.24,c,k,9,bar);
          ellipsoid(mesh,q,[bar*1.93,bar*1.8,bar*1.93],c,k,0,9,6);
        }
        break;
      }
      case "ellipsoid":ellipsoid(mesh,ORIGIN,v.size,c,k,0,48,28);break;
      case "box":box(mesh,ORIGIN,v.size,c,k);break;
      case "lathe":
      case "loft":{
        const lathed=v.kind==="lathe";
        const rows=curvePath(v.profile,steps);
        surface(mesh,lathed?112:88,rows.length-1,(u,t,i,j)=>{
          const row=rows[j],a=TAU*u;
          const [x,y,z,rx,rz]=lathed?[0,row[0],0,row[1],row[1]]:row;
          return {p:[x+max(.00015,rx)*cos(a),y,z+max(.00015,rz)*sin(a)],c};
        },k,true);
        break;
      }
      case "spoon":spoon(mesh,v.color||"ccbdac");break;
      case "ribbon":ribbon(mesh,curvePath(v.path,steps),c,k,v.curve??.22);break;
      case "sweep":{
        const rows=curvePath(v.path,steps);
        line(mesh,rows.map(p=>p.slice(0,3)),rows.map(p=>max(.0001,p[3])),c,k,24);break;
      }
      case "taper":rod(mesh,ORIGIN,v.end,v.radius??.04,c,k,18,v.tip??.017);break;
      case "steps":{
        const [dx,dy,dz]=v.end,n=v.count||12,slope=hypot(dx,dz)/n;
        // All risers share one horizontal axis, even in a bird's-eye view.
        const yaw=Math.atan2(dx,dz);
        for(let i=0;i<n;i++){
          const p=scale(v.end,(i+.5)/n),h=abs(dy/n)+.014;
          if(v.foot!=null){
            const width=v.width??.62,base=p[1]-.5*h+.004;
            const rise=base-v.foot;
            if(rise>.001){
              const side=shift(p,0,-.5*(rise+h)+.004,0);
              box(mesh,side,[.937*width,rise+.003,slope+.002],tone(c,w.rand(.59,.73)),k,yaw);
            }
          }
          box(mesh,p,[v.width??.62,h,slope+.005],tone(c,w.rand(.94,1.054)),k,yaw);
        }
        break;
      }
    }
  }
  // The small modelled clues should make scale legible at a distance:
  // an irregular board rhythm, a mooring post and two loops of hemp.
  function landing(w,v){
    const m=w.solid,b=m.count,W=(v.width??.47),D=v.depth??1.25,c=v.color||"94613e";
    const n=v.count??10;
    for(const sign of [-1,1]){
      box(m,[0,-.074,.36*W*sign],[1.04*D,.081,.048],tone(c,.756),mat.wood);
      for(const x of [-.422*D,0,.417*D]){
        const p=[x,-.76,sign*W*.561],q=shift(p,w.rand(-.016,.016),w.rand(.88,1.069),w.rand(-.021,.021));
        const radius=w.rand(.033,.046);
        rod(m,p,q,radius,tone(c,w.rand(.68,.829)),mat.wood,16,radius*.939);
        rod(m,q,shift(q,0,.007,0),radius*.946,tone(c,1.36),mat.wood,16);
        for(let k=0;k<4;k++){
          const pts=Array.from({length:21},(_,j)=>polar(q,TAU*j/20,-.093+.01*k+j*.00039,radius+.0036));
          line(m,pts,.006,"c9a86b",mat.wood,6);
        }
      }
    }
    for(let j=0;j<n;j++){
      const x=((j+.5)/n-.5)*D,z=w.rand(-.017,.017);
      const y=w.rand(-.006,.004),dy=.018;
      box(m,[x,y-dy,z],[D/n*.943,2*dy,W*w.rand(.978,1.059)],tone(c,w.rand(.83,1.18)),mat.wood,w.rand(-.013,.021));
      for(const sign of [-1,1])rod(m,[x,y-.009,sign*W*.362],[x,y+.004,sign*W*.362],.007,"4f4a41",mat.wood,8);
    }
    apply(m,b,v,v.at);
    for(let i=0;i<=6;i++){
      const p=add(v.at,transform([(i/6-.5)*D*(v.scale??1),0,0],v));
      w.cover(p[0],p[2],.58*W*(v.scale??1));
    }
  }
  function fittings(m,s){
    const local=(x,y,z)=>[x*s,y*s,z*s];
    // One side of the deck receives an oar and woven basket.
    const p=local(-.301,.106,.006);
    lathe(m,p,[[0,.047],[.014,.054],[.069,.076],[.081,.072],[.081,.067],[.007,.043]].map(a=>a.map(d=>d*s)),
      "a97541",mat.wood,22);
    for(let i=0;i<7;i++){
      const path=Array.from({length:25},(_,k)=>polar(p,k*TAU/24,(.011+.0096*i)*s,(.053+i*.0039)*s));
      line(m,path,.0035*s,i%3?"d9ae62":"815135",mat.wood,5);
    }
    const handle=Array.from({length:21},(_,i)=>shift(p,.073*s*cos(i*Math.PI/20),s*(.075+.104*sin(i*Math.PI/20)),0));
    line(m,handle,.005*s,"d7a762",mat.wood,6);
    const A=local(-.344,.128,.161),B=local(.473,.147,.082);
    rod(m,A,B,.008*s,"d5b173",mat.wood,12,.009*s);
    ellipsoid(m,A,[.095*s,.006*s,.024*s],"ab7a49",mat.wood,.081,16,8);
    for(let j=0;j<7;j++){
      const x=.312+.012*cos(j),z=.012*sin(j);
      const ring=Array.from({length:26},(_,i)=>polar(local(x,.109+j*.006,z),TAU*i/25,0,s*(.081-.0034*j)));
      line(m,ring,.0036*s,j>3?"d8bd7b":"b1854b",mat.wood,6);
    }
  }
  function makeObject(w,v,i){
    const p=v.at,s=v.scale??1,[x,y,z]=p;
    if(v.kind==="landing"){landing(w,v);return;}
    if(v.kind==="grotto"){StoneHollow.build(w,v,apply);return;}
    if(v.kind==="cascade"){
      const q=add(p,v.end);
      streamlet(w,p,q,v.width??.196,v.count??10);
      return;
    }
    if(["pavilion","moonGate","screen"].includes(v.kind)){
      PaperGarden.building(w,v,apply);return;
    }
    if(v.kind==="house"){canalHome(w,x,z,s,v.height??1.12);return;}
    if(v.kind==="lantern"){lantern(w,p,s);return;}
    if(v.kind==="snag"){poplarSnag(w,x,z,v.height??1.39);return;}
    if(v.kind==="granite"){
      StoneHollow.peak(w,v);
      return;
    }
    if(v.kind==="basalt"){basaltColumn(w,x,z,v.radius??.26,v.height??.98,(v.angle||0)*degree);return;}
    if(v.kind==="yurt"){feltYurt(w,p,s);return;}
    if(v.kind==="stilt"){mushroomHouse(w,p,s);return;}
    if(v.kind==="reed"){oatGrass(w,p,v.height??.32,v.color||"958851",i%2===0);return;}
    if(v.kind==="bridge"){
      const a=w.solid.count,b=w.green.count;
      archedBridge(w,0,v.width??.65);
      apply(w.solid,a,v,p);apply(w.green,b,v,p);
      for(const t of [-1,1]){
        const end=add(p,transform([t*s*1.53,0,0],v));
        w.cover(end[0],end[2],s*.39,s*.38);
      }
      return;
    }
    if(v.material==="beacon"&&(!v.motion||v.motion==="still"))w.lamps.push([...p,-.55*s]);
    const moving=v.motion&&v.motion!=="still",phase=v.phase??0,force=v.strength??1;
    let mesh=w.solid;
    if(moving){
      const a=w.actor(p,(a,t,age,gust)=>{
        const u=t*.79+phase,g=force*(1+.67*gust);
        if(v.motion==="bob"){
          a.p=shift(p,0,g*.019*sin(u*1.73),g*.021*cos(u));
          a.tilt=g*.019*sin(u*.93);a.roll=g*.024*cos(u);
        }else if(v.motion==="pendant"){
          a.roll=g*(.046*sin(u*1.48)+.071*gust);a.yaw=.068*g*cos(.861*u);
        }else if(v.motion==="sway"){
          a.roll=g*(.031*sin(u)+.013*sin(u*2.42)+.041*gust);
        }else if(v.motion==="turn")a.yaw=force*u*.38;
        else if(v.motion==="breathe")a.size=[1,1+.023*g*sin(2.58*u),1+.011*g*sin(2.58*u)];
      });
      mesh=a.mesh;w.propActors.push(a);
    }
    const begin=mesh.count;
    piece(w,v,mesh);
    if(mesh.count===begin)throw Error("造型没有网格 "+i+" "+v.kind);
    apply(mesh,begin,v,moving?ORIGIN:p);
  }
  function steam(w,v){
    const h=v.height||.93;
    for(let j=0;j<3;j++){
      const phase=j*2.12;
      const pos=shift(v.at,(j-1)*.092,0,(j-1)*.043);
      const a=w.actor(pos,(a,t,age,g)=>{
        a.p=shift(pos,.038*sin(.92*t+phase)+g*.065,0,.028*sin(t*.849+phase));
        a.yaw=.27*sin(.56*t+phase)+j*1.108;a.beat=phase;
      });
      a.glaze=true;
      surface(a.mesh,18,54,(u,t)=>{
        const r=(.038+.114*t)*sqrt(max(.02,sin(Math.PI*t)))*(v.scale??1);
        return {p:[r*cos(u*TAU),h*t*(1-.12*j),r*sin(u*TAU)],n:[cos(u*TAU),0,sin(u*TAU)],
          aux:t,c:v.color||"c1b2b1"};
      },57,true);
    }
  }
  function build(w,spec){
    const {stage,objects}=spec.artwork;
    w.mist=spec.artwork.mist;
    PaperGarden.measure(w,spec);
    if(stage!=="land"){
      for(let i=9;i<w.land.count*STRIDE;i+=STRIDE)w.land.data[i]=stage==="paper"?56:55;
    }
    const spans=[];
    for(const [i,v] of objects.entries())if(!later.has(v.kind)&&v.kind!=="reed"){
      const first=w.solid.count;
      w.detail(spec.seed+3509*(i+1),()=>makeObject(w,v,i));
      if(first<w.solid.count&&!["grotto","basalt","granite","snag","cascade"].includes(v.kind))
        spans.push([first,w.solid.count]);
    }
    // Root support and permission to grow answer different questions. Keep
    // built surfaces out of the habitat without blocking ledges on a crag.
    if(stage==="land"&&spans.length){
      const parts=spans.map(([first,end])=>({
        data:w.solid.data.subarray(first*STRIDE,end*STRIDE),count:end-first
      }));
      const roof=walkingSurface(w,-3.76,-3.04,3.76,3.04,parts);
      const blocked=(x,z,r)=>{
        for(const [a,b] of [[x,z],[x-r,z],[x+r,z],[x,z+r],[x,z-r]]){
          if(roof(a,b)>w.y(a,b)+.017)return true;
        }
        return false;
      };
      w.foundation=blocked;
      const available=w.clear.bind(w);
      w.clear=(x,z,margin=0)=>available(x,z,margin)&&!blocked(x,z,margin+.019);
    }
    for(const [i,v] of objects.entries())if(v.kind==="reed"){
      const [x,,z]=v.at;
      if(w.foundation?.(x,z,.031))continue;
      w.detail(spec.seed+3509*(i+1),()=>makeObject(w,{...v,at:w.at(x,z,-.018)},i));
    }
  }
  function bringToLife(w,spec,bed){
    if(spec.artwork.game)WatercolorPlay.build(w,spec.artwork.game);
    for(const [i,v] of spec.artwork.objects.entries()){
      if(!later.has(v.kind))continue;
      const p=v.at,c=v.color||"c35320",s=v.scale??1;
      w.detail(spec.seed+3509*(i+1),()=>{
        if(v.kind==="steam")steam(w,v);
        if(v.kind==="skiff"){
          const yaw=(v.angle||0)*degree;
          for(const f of [-.48,-.27,0,.27,.48])for(const u of [-.135,.135]){
            const q=add(p,spinY([f*s,0,u*(1.-f*f*3.4)*s],yaw));
            if(bed(q[0],q[2])>-.062)throw Error("木舟搁浅，请把船往深水移一点。");
          }
          const craft=skiff(w,p,yaw,s,v.color||"896345",v.hood||"none");
          if(v.hood!=="raft")fittings(craft.mesh,s);
          w.propActors.push(craft);
        }
        if(v.kind==="petals")falling(w,p,v.count??9,.079*s,[c,tone(c,1.13),tone(c,.87)],v.spread??.7,v.height??max(.1,p[1]));
        if(v.kind==="frog")frog(w,p,s,(v.angle||0)*degree,bed);
        if(v.kind==="leiothrix")redBilledLeiothrix(w,p,s);
      });
    }
  }
  return {build,bringToLife};
})();
