"use strict";
// Optional art direction for recipes. No image planes or pre-painted backdrop.
// All coordinates are in the same Y-up space as Habitat and the game renderer.
const WatercolorGarden=(()=>{
  function prepare(w,g){
    w.garden=g;
    w.mist=(g.haze||0)*.64;
    w.washSettings=[g.moss||0,g.light||0,g.clearWater||0,g.snow||0];
    w.drips=[];
  }
  // Distort complete, closed rings. The same surface feeds shadows, collision and spray roots.
  function ledge(v,x,z,a,b,h,t,salt,degrees,fold){
    const p=v.p,X=(p[0]-x)/a,Z=(p[2]-z)/b;
    const slope=Math.tan(degrees*Math.PI/180);
    const u=.53*X+.29*Z, phase=salt*.823;
    const cut=(t+.12*u+.038*fold)*4.27+phase;
    const vein=abs(cut-Math.round(cut));
    const notch=(1-smooth(.013,.109,vein))*(.053+.028*cos(phase+3*Z));
    const fracture=abs(.89*X+.41*Z-.29*cos(phase)+.063*sin(6*t+Z*2.2)+.022*fold);
    const nick=(1-smooth(.009,.108,fracture))*smooth(.1,.65,t);
    const fade=sin(t*Math.PI);
    const chisel=.099*sin(3*X+phase+2.13*Z)+.044*sin(8*X-3*Z+phase);
    const recession=notch+.142*nick+chisel;
    p[0]-=X*a*recession*fade;p[2]-=Z*b*recession*fade;
    p[1]+=h*(slope*u*.89+.095*(X-.33*Z)*sin(phase+X*3)+.063*fold*fade-.057*nick);
    v.c=tint(v.c,"263246",clamp(.38*nick+2.77*notch+.082*fold));
  }
  // Long internodes in mid-stem, fine nodes at the tip. Two unequal lateral
  // shoots at a node split into sparse sprays carrying 2–5 folded blades each.
  function bamboo(w,x,z,h,lean,c){
    const m=w.green,base=w.at(x,z,-.045),theta=w.rand(-.94,.94);
    const r=h*w.rand(.0085,.0124),breeze=w.rand(-.315,.385);
    const count=Math.round(11+h*1.6),sag=.04+.098*abs(lean)/h;
    const path=t=>shift(base,lean*(.44*t+.56*t*t)+.018*sin(t*6),h*(t-sag*t*t*t),breeze*t*t+.057*sin(t*2.6));
    const rad=t=>r*(1-.57*t-.345*t*t);
    const J=t=>.068*t*t;
    const idx=i=>i/count-.029*sin(TAU*i/count);
    const side=lean>.5?1:-1;
    const bare=w.rand(.312,.59);
    for(let i=1;i<=count;i++){
      const u=idx(i-1),t=idx(i),p=path(u),q=path(t);
      const dir=normalize(subtract(q,p)),r0=rad(u),r1=rad(t);
      const dark=tint(c,"2c473b",.118),stem=tint(dark,"a9b461",.20*t+w.rand(.01,.09));
      line(m,[p,path(mix(u,t,.17)),path(mix(u,t,.56)),path(mix(u,t,.9)),q],
        [r0,r0*.955,rad(mix(u,t,.56))*.941,r1*.984,r1*1.021],stem,mat.wood,15,J(t),J(u));
      const node=d=>add(q,scale(dir,d*r1));
      line(m,[node(-.58),node(-.28),node(-.085)],[1.015*r1,1.134*r1,1.082*r1],tint(c,"f2e2a9",.63),mat.wood,13,J(t),J(t));
      line(m,[node(-.112),node(.124),node(.35)],[r1*1.09,r1*1.14,r1*.997],tone(c,.59),mat.wood,13,J(t),J(t));
      if(t<bare||(i!==count&&w.seed()<.19))continue;
      const reach=h*(.156+.159*(1-t))*w.rand(.73,1.18)*(i===count?.47:1);
      const angle=theta+Math.PI*(i%2)+w.rand(-.56,.54);
      const hue=tone(c,w.rand(.82,1.24));
      const pair=i===count?1:2;
      for(let j=0;j<pair;j++){
        const a=angle+(j?.91:-.238)*side,run=reach*(j?w.rand(.43,.66):1);
        const end=polar(q,a,run*w.rand(.09,.54),run);
        const tip=shoot(m,{p:q,r:r1,dir,wind:J(t)},end,h*(j?.00187:.00317),tone(hue,.777),
          {bend:w.rand(.33,.77),carry:.31,curl:w.rand(-.22,.23),tip:.158,wind:.094,steps:9});
        // Keep a brush family across all the little sprays of one side branch.
        // Read held-out coherent noise. Do not advance the geometry's seed.
        const sprayFirst=w.canopy.count;
        const level=clamp((t-.337)*1.508);
        const group=fnNoise(q[0]*1.91+q[1]*.57,q[2]*1.61-q[1]*1.56,384);
        const inkFamily=[cos(a),level,sin(a),group];
        const fans=j?2:4;
        for(let n=0;n<fans;n++){
          const node=bud(tip,.29+.705*((n+.8)/fans));
          const az=a+(n%2?.91:-.84)*(n===fans-1?.19:1)+w.rand(-.37,.33);
          const span=h*w.rand(.046,.092),to=polar(node.p,az,span*w.rand(-.31,.42),span);
          const twig=shoot(m,node,to,h*.00131,tone(hue,.918),
            {through:false,carry:.21,bend:.534,curl:.102,tip:.187,wind:.056,steps:4,sides:4});
          const local=tone(hue,w.rand(.684,1.051));
          const nn=2+floor(3.82*w.seed()),pitch=w.rand(-.83,.126);
          for(let l=0;l<nn;l++){
            const fraction=(l+.61)/nn;
            const start=bud(twig,.091+.909*fraction);
            const angle=az+((l%2?1:-1)*(.95-.701*fraction)+w.rand(-.22,.22));
            const len=h*w.rand(.053,.091),length=len*(1.19-.28*fraction);
            const target=polar(start.p,angle,len*(pitch+.243-.377*fraction+w.rand(-.274,.08)),length);
            const first=w.canopy.count;
            const color=tint(tone(local,w.rand(.91,1.133)),"b7c349",.192*smooth(.52,1,t)*w.seed());
            liveLeaf(w,start.p,target,len*w.rand(.066,.112),color,len*w.rand(.041,.159),
              w.rand(-1.39,1.39),start.wind+.218,"lance",start.wind);
            w.canopy.blades.push(first,w.canopy.count);
            if(w.waterTint&&w.garden.rain>0&&w.y(target[0],target[2])<-.09)w.drips.push(target);
          }
        }
        (w.canopy.branches??=[]).push({first:sprayFirst,end:w.canopy.count,inkFamily});
      }
    }
  }

  // A fan of upright ensiform leaves and three falls with a narrow yellow signal.
  function iris(w,p,h,hue,k){
    const m=w.green,az=k*2.39+w.rand(-.4,.4),scale=h*.219;
    const bottom=m.count;
    for(let i=0;i<9;i++){
      const v=(i-4)/4,angle=az+(v<0?Math.PI:0)+w.rand(-.21,.21);
      const top=polar(p,angle,h*(.92-.43*v*v)*w.rand(.84,1.09),(.11+.41*abs(v))*h);
      blade(m,shift(p,0,-.029,0),top,h*.038,w.pick(["5f883b","86a04a","3c7055","838d3f"]),h*.078,w.rand(-.784,.784),.138,mat.leaf);
    }
    const end=polar(p,az+.42,1.19*h,h*.246);
    line(m,[p,polar(p,az,h*.583,h*.116),end],[.014*h,.011*h,.008*h],"608545",mat.leaf,7,.127);
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3+az,lift=i%2;
      surface(m,7,11,(u,t)=>{
        const s=u*2-1, v=sin(t*Math.PI);
        const width=(lift?.235:.34)*pow(max(0,v),.59)*(.52+.92*t)*s;
        const y=lift?.838*t+.103*v:.331*v-.347*t*t;
        const block=polar(end,a,(y+.102*width*sin(20*t+4*u)+.121*s*s*v)*scale,scale*(lift?.441*t:t*(1.26-.307*t)));
        const leaf=polar(block,a+Math.PI/2,0,width*scale);
        let pigment=tint(hue,"eee7ff",.159+.47*abs(s)+.146*sin(8*u+t));
        if(!lift) {
          const line=Math.exp(-s*s*21)*smooth(.1,.26,t)*(1-smooth(.49,.681,t));
          pigment=tint(pigment,"f6be45",line);
        }
        return {p:leaf,c:pigment,flex:.127};
      },mat.bloom);
    }
    w.root(bottom,p);
  }
  function around(w,bed,zones,greens){
    for(const [k,v] of zones.entries()){
      const [x,z]=v.at;
      w.detail(k*1024+twigSeed([x,0,z],56),()=>{
        const n=v.count||3;
        for(let i=0;i<n;i++){
          const a=i*2.399963+k*.95,h=v.size*w.rand(.75,1.11);
          for(let l=0;l<46;l++){
            const d=h*(sqrt(i)*.50+.061*l),j=a+l*2.397;
            const u=x+d*cos(j),b=z+d*sin(j);
            if(w.radius(u,b)>.941)continue;
            const y=w.y(u,b);
            if(y<.015||bed(u,b)>y+.016||!w.clear(u,b,-.012))continue;
            const p=[u,y,b];w.cover(u,b,h*.21);
            if(v.kind==="iris")iris(w,p,h,v.color||"695bb1",i+k);
            if(v.kind==="sedge")grass(w,p,h,v.color||w.pick(greens),14,.064);
            if(v.kind==="fern")fern(w,p,h,8,greens);
            if(v.kind==="aster"){
              const start=w.green.count,tip=polar(p,a,h,.28*h);
              line(w.green,[p,blend3(p,tip,.74),tip],h*.019,"648149",mat.leaf,5,.063);
              flower(w,tip,h*.178,v.color||"f4eaca",true);w.root(start,p);
            }
            break;
          }
        }
      });
    }
  }
  function shores(w,spec,oldBed) {
    const {bank=0,beds=[],rain=0}=w.garden;
    const greens=spec.plants.greens;
    // Accumulations are generated as little families on a common bar,
    // using the signed distance to the same channel that cut the soil.
    if(bank>0&&spec.water)w.detail(spec.seed+948,()=>{
      const rim=riverOf(spec.water.path);
      const rockColors=["9d977f","98927d","7b807a","767b73","b2a78d","8b9892","c4b59a"];
      for(let s=0,count=0;s<440&&count<bank*23;s++){
        const x=w.rand(-2.92,2.92),z=w.rand(-2.09,2.09);
        if(w.radius(x,z)>.91||abs(rim(x,z))>.107||!w.clear(x,z,.013))continue;
        count++;
        const u=rim(x+.06,z)-rim(x-.06,z),v=rim(x,z+.06)-rim(x,z-.06),az=Math.atan2(v,u);
        const influence=w.rand(.48,1.29);
        for(let i=0;i<12;i++){
          const straddle=w.rand(-.37,.37),bias=w.rand(-.21,.09);
          const X=x+straddle*sin(az)+bias*cos(az),Z=z-straddle*cos(az)+bias*sin(az),Y=w.y(X,Z);
          const r=w.rand(.027,.118)*influence*(1.04-.122*abs(straddle));
          if(w.radius(X,Z)>.952||!w.clear(X,Z,r*.18)||oldBed(X,Z)>Y+.023||Y<-.208)continue;
          if(Y>.025&&i%2===0){grass(w,[X,Y,Z],w.rand(.11,.214)*influence,w.pick(greens),10,.059);continue;}
          w.rock(X,Z,[r,r*w.rand(.46,.99),r*w.rand(.47,.95)],w.pick(rockColors),
            {angle:-az+w.rand(.98,1.95),rows:r>.067?10:6,sides:r>.067?16:10,waterworn:true,rough:.129,cover:r>.067,exponent:.818});
        }
      }
      // Cool-grey pebbles at the bottom give the clear water a visible depth cue.
      for(let i=0;i<450*bank;i++){
        const x=w.rand(-2.81,2.81),z=w.rand(-1.94,2.08),y=w.y(x,z);
        if(w.radius(x,z)>.90||y>-.244||fnNoise(2*x,z*2,173)<-.17||oldBed(x,z)>y+.023)continue;
        const r=w.rand(.038,.152);
        w.rock(x,z,[r,.45*r,r*.73],w.pick(rockColors),{rows:6,sides:10,rough:.132,cover:false,waterworn:true});
      }
    });
    const bed=walkingSurface(w,-3.7,-2.95,3.7,2.95);
    around(w,bed,beds,greens);
    if(w.waterTint&&rain>0&&w.drips.length){
      const eligible=w.drips.filter(v=>bed(v[0],v[2])<-.058);
      if(eligible.length)for(let i=0;i<Math.min(3,eligible.length);i++){
        const top=eligible[Math.floor((i+.42)*eligible.length/3)];
        const period=(3.8+1.59*i)/rain,delay=i*1.91,fall=Math.sqrt(2*top[1]/9.8);
        const a=w.actor(top,(a,time)=>{
          const t=(time+delay)%period;
          if(a.prev<t&&a.prev<fall&&t>=fall&&t-a.prev<.13)w.ripple(top[0],top[2],.173);
          a.prev=t;
          a.hidden=t>fall;a.p=shift(top,0,-4.9*min(fall,t)**2,0);
        });
        ellipsoid(a.mesh,ORIGIN,[.008,.017,.008],"dcece7",mat.lens,0,7,5);
      }
    }
  }
  function riverOf(p){return PaperLandscape.river(p);}
  // Survey the rigid shoreline from fish height. Collision deck is conservative
  // at an overhang. Foliage and water are checked separately in the rendered views.
  function clearRay(w,p,az,pitch,pad=.012){
    const dx=sin(az),dz=cos(az),rise=Math.tan(pitch),d=w.collision.step*.62;
    for(let r=d;r<6.52;r+=d){
      const x=p[0]+dx*r,z=p[2]+dz*r,y=p[1]+rise*r;
      if(y>4||Math.abs(x)>3.72||Math.abs(z)>3.14)break;
      if(w.collision.sample(x,z)>y-pad || w.soilAt(x,z)>y-pad)return false;
      for(const s of w.stones){
        const a=s.position;
        if((a[0]-x)**2+(a[1]-y)**2+(a[2]-z)**2<(s.radius+pad)**2)return false;
      }
    }
    return true;
  }
  function findFish(w,recipe){
    const fish=w.follow;
    if(!fish?.swimSize || !w.focusPoint)return;
    const track=[];
    const sample={};
    for(let i=0;i<32;i++){
      fish.animate(sample,i*TAU/(32*1.01),10,0);
      if(!sample.hidden)track.push([...sample.p]);
    }
    const survey=(angle,pitch)=>track.filter(p=>clearRay(w,p,angle,pitch,.04)).length;
    const yaw=w.eye.yaw;
    let high=-1,view;
    for(const pitch of [.91,1.07,1.23,1.37])for(const step of [41,59,77,95,113,-41,-59,-77,-95,-113,140,0]){
      const angle=yaw+step*Math.PI/180,count=survey(angle,pitch);
      const value=count-.09*Math.abs(step-62)/90-.29*pitch;
      if(value>high){high=value;view=[angle,pitch];}
    }
    w.fishSurvey={locations:track.length,front:survey(yaw,w.eye.pitch),focus:survey(...view),view};
    w.focusPoint.angles=view;w.focusPoint.zoom=5.76;
  }
  return {prepare,ledge,bamboo,shores,findFish,clearRay};
})();
