"use strict";

function splashFilaments(w,p,r,number,sea=false) {
  const color=sea?["ecede1","cfddd5","ebf3e8","b6d2d0"]:["ddebdc","e8ede3","b6ddcf"];
  for(let j=0;j<number;j++){
    const start=w.rand(0,TAU);
    const a0=start-w.rand(.01,.45);
    const size=r*w.rand(.93,1.42);
    const steps=5,points=[];
    for(let k=0;k<=steps;k++){
      const a=mix(a0,start+.31,k/steps);
      const q=polar(p,a,w.rand(.004,.019),size*w.rand(.93,1.02));
      points.push(q);
    }
    line(w.solid,points,[.001,.009,.011,.006,.008,.001].map(n=>n*(sea?1.28:1)),w.pick(color),mat.foam,3);
    if(j%3===0){
      const drop=w.actor(points[3],(self,t)=>{
        const u=(j*.337+t*(sea?1.07:1.91))%1;
        self.p=polar(self.origin,start,4*u*(1-u)*(sea?.087:.041),u*.079);
        self.stretch=sin(Math.PI*u);
      });
      ellipsoid(drop.mesh,ORIGIN,[.011,.016,.013],"ebf3de",mat.foam,0,5,3);
    }
  }
}
function mapleLeaf(mesh,at,r,c,angle,tilt,flex=.32){
  inkLeaf(mesh,at,r,c,angle,tilt,flex,flex>.1?2:4);
}
// A palmate blade grows from the petiole. The five folds, tips and
// margins travel with the shoot. The lighter central veins meet at its base.
function palmate(mesh,p,r,hue,angle,tilt,flex,base=.249){
  const dir=normalize([cos(angle),tilt,sin(angle)]),tangent=[-sin(angle),0,cos(angle)];
  const phase=leafPhase(p,add(p,scale(dir,r*1.34*.278))),load=leafTint(p,phase);
  // A petiole rolls the two wings of the leaf into the available light.
  // These are plant-space angles: a turn of the camera cannot flip a blade.
  const roll=.548*sin(phase*.574)+.294*cos(angle*2.4+.73*p[1]);
  const side=add(scale(tangent,cos(roll)),scale(cross(tangent,dir),sin(roll)));
  const up=normalize(cross(side,dir)),len=r*1.547;
  const twist=sin(phase*1.28),curl=cos(.613*phase);
  const joint=add(p,scale(dir,len*(.391+.083*curl)));
  const endWind=mix(base,flex,.257);
  // A curved petiole supports a single lamina with a heart-shaped base.
  // Its underside can be seen between the two small, swept-back lobes.
  const color=tint(hue,"723125",.491);
  let stem;
  for(let i=0;i<=3;i++){
    const t=i/3,arc=4*t*(1-t);
    const axis=add(blend3(p,joint,t),scale(add(up,scale(side,.569*twist)),.054*len*arc));
    const edge=scale(side,len*(.012-.005*t));
    const row=[add(axis,edge),subtract(axis,edge)].map(x=>
      [x,up,color,mat.foliage,mix(base,endWind,t),leafUV(.5,.048*t,load)]);
    if(stem)for(const v of [stem[0],stem[1],row[0],stem[1],row[0],row[1]])mesh.vertex(...v);
    stem=row;
  }
  const lobes=.814+.071*twist;
  const relief=.916+.081*curl+.078*sin(phase*2.863);
  const turn=.139*sin(.67*phase);
  const center=.241+.137*twist;
  const sag=.197+.147*cos(phase*1.94);
  const anchor=[joint,up,tone(hue,.878),mat.foliage,endWind,leafUV(.5,.049,load)];
  const sections=r>.061?3:2;
  let last;
  // Share the sinus of neighbouring lobes. Each primary vein bends with
  // its own tip. Side veins fade into a continuous margin between lobes.
  for(let lobe=-2;lobe<=2;lobe++){
    const i=abs(lobe);
    const radius=[1.117,.929,.609][i]*(1+.074*sin(phase*2.29+lobe*1.476));
    const a0=lobes*lobe;
    const positions=i===2?[-.5,-.35,-.242,-.092,0,.092,.242,.35,.5]:
      [-.5,-.338,-.289,-.202,-.146,-.076,0,.076,.146,.202,.289,.338,.5];
    for(const a of positions){
      if(lobe>-2 && a===-.5)continue;
      const outer=i===2&&a*lobe>0,edge=abs(a);
      const shape=outer?1.99:1;
      const theta=a0+lobes*a*shape+.012*sin(phase+27.42*a+lobe)*(1.-2.*edge);
      const skew=a*lobe>0?1:-1;
      const notch=outer?.202:(abs(lobe+a)<1?.754:.532)*relief;
      const tip=radius*(1.-.277*pow(edge*2.,.37));
      const tooth=(edge===.146||edge===.242||edge===.338?.032:-.007)*(1.+.492*sin(phase+7*theta));
      const reach=mix(tip+tooth,notch,pow(2*edge,outer?1.87:2.917));
      const axis=add(scale(dir,cos(theta)),scale(side,sin(theta)));
      const ridge=cos(2.*Math.PI*a);
      const upleaf=sin(theta),along=cos(theta);
      const bend=(turn*upleaf+.106*sin(4.13*theta+phase))*reach;
      const row=[];
      for(let j=1;j<=sections;j++){
        const t=j/sections,v=t*reach;
        const cup=-.222*upleaf*upleaf*(.674+curl)*v*v;
        const ripple=(.031*ridge+.023*cos(8.36*theta+phase))*v;
        const lift=center*v*(1-v)-sag*v*v*along+cup+ripple+bend*t;
        const sweep=turn*v*v+.047*sin(phase+theta*4.36)*t*t*t;
        const point=add(add(joint,scale(axis,len*v)),scale(add(scale(up,lift),scale(side,sweep)),len));
        const slope=.174*sin(2.*Math.PI*a)+.219*upleaf*curl*v+turn+.183*sin(3.21*theta+phase);
        const n=normalize(add(add(up,scale(side,-slope)),scale(dir,along*((2.*sag+center)*v-center))));
        const c=tone(hue,.834+.207*t+.061*ridge+.043*skew*edge);
        const ink=tint(c,"f5cb75",(.156-.087*t)*(edge<.07?1:.17));
        row.push([point,n,ink,mat.foliage,mix(endWind,flex,t),leafUV(.5+edge*(.597+.403*t),.049+.951*t,load)]);
      }
      if(last){
        for(const v of [anchor,last[0],row[0]])mesh.vertex(...v);
        for(let j=1;j<sections;j++)
          for(const v of [last[j-1],last[j],row[j-1],last[j],row[j],row[j-1]])mesh.vertex(...v);
      }
      last=row;
    }
  }
}
function rougeMaple(w,...args){return HiddenColor.crown(w,"rougeMaple",()=>rougeMapleShape(w,...args))}
function rougeMapleShape(w,x,z,h){
  const root=w.at(x,z,-.084),m=w.green;
  const heart=[[0,0,0],[-.068,.092,.003],[-.134,.255,.006],[-.084,.39,.019],
    [.043,.513,-.024],[.133,.692,-.02],[.103,.837,-.047],[.154,.982,-.079]].map(v=>add(root,scale(v,h)));
  const trunk=timber(m,heart,[.177,.143,.122,.104,.078,.054,.036,.013],"694739",{old:true,steps:7});
  const color=["ae3826","ce4b20","a6371b","d8702c","9a2921","c7461d","bb341d"];
  // A small number of old, unequal scaffolds and the surviving leader.
  // Angles at a fork are local. Large east-facing limbs reach over the lake.
  const studies=[
    [.294, .458,.591,.332,-.165,7],[.366,3.176,.341,.402,.198,4],
    [.446,-1.26,.386,.331,.214,6],[.538,1.638,.412,.292,-.163,5],
    [.616,-.108,.327,.251,.133,6],[.668,2.792,.352,.232,-.185,5],
    [.741,4.083,.188,.213,.321,4],[.821,1.196,.189,.167,.241,4],
    [.887,5.577,.154,.177,.154,4],[1,2.251,.091,.169,-.264,4]
  ];
  const seq=randomSequence(twigSeed(root,98)),rand=(a,b)=>mix(a,b,seq());
  function terminal(joint,a,size,paint,reach){
    const wood=tint("70402d",paint,.23);
    const sprays=spurSet(m,joint,a,size,.0051,wood,{
      amount:seq()<.64?5:6,paired:true,rise:reach,twist:rand(-.28,.27),wind:.212,
      random:seq,breadth:.879,sag:rand(-.24,.062),base:.04
    });
    for(const [j,twig] of sprays.entries()){
      const angle=azimuth(twig.at(-1).dir);
      const pairs=j===0?4:seq()<.42?2:3;
      const phase=rand(-.23,.23);
      const c=tone(paint,rand(.88,1.094)*(j===2?.92:1));
      for(let k=0;k<pairs;k++){
        const t=.194+.791*(k+.765+rand(-.115,.114))/pairs;
        const b=bud(twig,t),flat=k%2===0;
        const rotation=angle+(flat?.091:.861)+phase;
        // Opposite petioles splay sideways and twist into the light.
        for(const sign of [-1,1]){
          const ray=rotation+sign*(1.32+rand(-.233,.174)-.126*t);
          const pitch=.34*b.dir[1]+rand(-.671,.198)+(flat?.038:.384*sign);
          const radius=rand(.037,.078)*(.894+.175*t)*(j===0?1.11:1);
          const hue=tone(tint(c,"ffbd48",.019+.14*t*t*seq()),rand(.88,1.083));
          const first=w.canopy.count;
          palmate(w.canopy,b.p,radius,hue,ray,pitch,b.wind+.093,b.wind);
          w.canopy.blades.push(first,w.canopy.count);
        }
      }
    }
  }
  for(const [u,a,l,rise,sweep,count] of studies){
    const anchor=bud(trunk,u);
    const p=anchor.p,span=h*l;
    const tip=polar(p,a,h*rise,span);
    const inside=u===1?add(p,scale(anchor.dir,.346*h*rise)):polar(p,a+sweep,h*rise*.308,span*.276);
    const outer=polar(p,a+sweep*.438,h*rise*.492,span*.628);
    const fork=polar(p,a-sweep*.29,h*rise*.732,span*.858);
    const thick=min(anchor.r*(u===1?.99:.71),span*.049+.019);
    const arm=timber(m,[p,inside,outer,fork,tip],[thick,thick*.823,thick*.632,thick*.408,.0069],
      "69412e",{parent:trunk,steps:5,grooves:.82});
    const strength=rand(.84,1.18);
    const base=seq()<.5?-1:1;
    for(let k=0;k<count;k++){
      // The last shoot continues the bough. Two side buds can develop on
      // one node. Older pairs are often represented by just one survivor.
      const leading=k===count-1;
      const pos=[.317,.479,.479,.62,.758,.874];
      const t=leading?1:pos[k]+.024*(6-count);
      const node=bud(arm,t);
      const side=base*(k%2?-1:1);
      const az=azimuth(node.dir)+(leading?rand(-.2,.18):side*rand(.672,1.347));
      const length=(.24+.202*l)*strength*rand(.851,1.262)*(leading?.721:1.086-t*.298);
      const q=polar(node.p,az,length*(rand(.172,.677)+.18*node.dir[1]),length);
      const r=min(leading?.009:.0175,node.r*(leading?1.:.596));
      const axis=shoot(m,node,q,r,"753f2b",{bend:-.196,curl:sweep*.973,wind:.053,steps:9,tip:min(.73,.005/r),sides:8});
      const shade=color[floor(seq()*color.length)];
      terminal(bud(axis,1),az,rand(.171,.319),shade,rand(.147,.536));
      if(!leading && (k+count)%3===0){
        const spur=bud(axis,rand(.367,.576));
        terminal(spur,az-side*1.147,rand(.124,.212),tint(shade,"804226",.234),rand(.162,.731));
      }
    }
  }
  w.cover(x,z,.24);
}
// A stepped, calcified shore. Top, folded apron and discharge curves share
// the very same lip. Small shelves pool before spilling to the lake below.
function carbonateShelf(w,x,z,rx,rz,height,turn,spill,span,seed) {
  const phase=seed*.852;
  const rng=randomSequence(38102+seed*211);
  const ring=(angle,r=1)=>{
    const scallop=.079*sin(3*angle+phase)+.055*cos(5*angle-phase)
      +.036*sin(11*angle+phase)+.014*sin(27*angle-.711*phase);
    const a=angle+.019*sin(7*angle-1.26);
    const v=spinY([rx*sgnPow(cos(a),.808),0,rz*sgnPow(sin(a),.871)],turn);
    const k=r*(1.+scallop);
    return [x+v[0]*k,height+.017*r*(.69*sin(angle*6+phase)+.44*cos(angle*18-phase)),z+v[2]*k];
  };
  const rim=u=>ring(u*TAU);
  surface(w.solid,88,11,(u,t)=>{
    const a=TAU*u;
    const pillar=pow(.5+.5*cos(a*28+phase+.323*sin(t*3.8)),3.61);
    const fold=.028*sin(42*a+phase)+.035*cos(17*a+phase)+.03*pillar;
    const r=.881+.184*smooth(.39,.954,t)-.069*smooth(.902,1,t)+fold*sin(Math.PI*t);
    const p=ring(a,r);
    p[1]=mix(-.161,p[1],t)-pillar*.073*sin(Math.PI*t);
    const shade=tint("776349","c6a875",smooth(.12,.783,t));
    const cream=tint(shade,"f1dab3",smooth(.71,.951,t));
    return {p,c:tone(cream,.892+.19*pillar+.052*cos(24*a))};
  },mat.shore,true);
  surface(w.solid,88,9,(u,v)=>{
    const p=ring(u*TAU,1.-v);
    const water=.67+.33*cos(6.3*u+phase);
    p[1]+=sin(v*5.1)*.025*water+.043*fnNoise(p[0]*7.9,p[2]*8.3)*sin(v*Math.PI);
    const amber=tint("d3af7c","e5d1a6",noise2(p[0]*2.61,p[2]*2.94,91));
    return {p,c:tint("f1dfbf",amber,smooth(0,.241,v)),n:v>.97?UP:null};
  },mat.shore,true);
  const edge=Array.from({length:98},(_,i)=>rim(i/97));
  line(w.solid,edge,edge.map((q,i)=>.013+.009*cos(i*4+phase)),"ebd8ae",mat.shore,5);
  for(let i=0;i<68;i++){
    const u=i/68+.01*rng(),p=rim(u),a=u*TAU-turn;
    const r=.005+.02*rng(),len=.022+rng()*rng()*.135;
    const q=polar(p,a,-len,.027+r);
    line(w.solid,[p,polar(p,a,-len*.373,.024),q],[r,r*.758,.002],
      tint("bca069","e6d1ab",rng()),mat.shore,4);
  }
  for(let j=0;j<18;j++){
    const p=ring(phase+j*2.39,.694+.27*rng());
    p[1]+=.009;
    const r=.013+.048*rng();
    ellipsoid(w.solid,p,[r,r*.447,.761*r],"d2b583",mat.shore,0,7,4);
  }
  if(span>.01){
    surface(w.water,61,7,(u,v)=>{
      const a=spill+(u-.5)*span*1.12;
      const spray=.134+.066*sin(8.*u+phase)+.016*cos(31*u);
      const point=polar(ring(a),a-turn,0,spray+mix(-.048,.217,v));
      point[1]=.001;
      return {p:point,c:[u,max(v,1.-smooth(.0,.19,min(u,1.-u))),phase]};
    },mat.rapid);
    surface(w.water,62,9,(u,v)=>{
      const a=spill+(u-.5)*span;
      const p=ring(a,.948+.061*smooth(0,.21,v));
      const lip=ring(a,1.127);
      const f=.95*v+.087*sin(v*3.1);
      const spray=(.156+.075*sin(8.*u+phase)+.015*cos(31*u))*f;
      const point=polar(p,a-turn,0,spray);
      const fall=mix(lip[1]+.029,-.024,v*v);
      point[1]=fall+.009*sin(8.8*u+5.*v)*sin(Math.PI*v);
      return {p:point,c:[u,v,phase]};
    },mat.cascade);
    for(let j=0;j<5;j++){
      const a=spill+(.221*j-.426)*span;
      const pt=polar(ring(a),a-turn,0,.151+.042*rng());
      pt[1]=0;
      splashFilaments(w,pt,.042+rng()*.046,3);
    }
  }
  w.cover(x,z,rx*.93,rz*.93);
  return ring;
}

// A weathered, submerged tree. Coordinates are measured on the lake bed.
// A section is swept along each spline with parallel transported axes.
// U wraps around the grain, V is scaled by arc length, and the local
// radius is passed to the material so a thin snag never gets trunk grooves.
function submergedTimber(w) {
  const mesh=w.solid,seed=randomSequence(39147),tau=TAU;
  const log=w.sunken={start:mesh.count,limbs:0,snags:0,knots:0,caps:0,rests:[],pockets:0,lowered:0};
  const routes=[];
  // Asymmetric pits left by short missing limbs. Coordinates are along
  // the main axis, circumferential bearing, half length and half width.
  const pits=[
    [.212,1.458,.022,.373],[.314,.986,.037,.527],[.391,1.932,.018,.244],
    [.462,1.171,.024,.39],[.566,.921,.027,.494],[.692,1.59,.026,.621],
    [.765,2.321,.014,.342],[.862,1.572,.026,.47]
  ];
  log.pockets=pits.length;
  const at=(axis,u)=>bud(axis,u);
  function stem(knots,level=0,broken=false){
    const spine=woodPath(knots.map(k=>k.slice(0,3)),knots.map(k=>k[3]),[21,8,5,3][level]);
    const sides=[53,23,14,9][level],phase=tau*seed();
    const offset=.127*seed(),steps=spine.length-1;
    let prior=null,L=0;
    for(let i=0;i<=steps;i++){
      const v=spine[i],p=v.p;
      const t=v.dir=normalize(subtract(spine[min(steps,i+1)].p,spine[max(0,i-1)].p));
      const n=v.normal=normalize(cross(t,prior||UP));
      prior=v.tangent=normalize(cross(n,t));
      if(i)L+=hypot(...subtract(p,spine[i-1].p));
      v.length=L;
    }
    const tip=spine[steps],last=tip.r;
    const frost=u=>smooth(.026,.181,u)*(1.-smooth(.628,.99,u));
    const base=tint("b2a488","bdb192",seed());
    const lip=[],rind=tint("dacb9e","f6edca",seed());
    const skin=Array.from({length:steps+1},()=>[]);
    spine.uv={skin,sides,rows:steps};
    surface(mesh,sides,steps,(s,t,i,j)=>{
      const node=spine[j],u=node.length/max(.001,L),r=node.r;
      const a=s*tau,spiral=.21*sin(node.length*3.43+phase)+.104*sin(node.length*9+2.31);
      const X=cos(a),Z=sin(a);
      const n=add(scale(node.normal,X),scale(node.tangent,Z));
      const g=fnNoise(X*1.54+phase+node.length*.49,Z*2.23+node.length*1.34,174);
      const pearl=fnNoise(X*4.7+Z*3.6+node.length*12,8*Z+node.length*2+phase,317);
      const seams=sin(a*7+phase+spiral*2.27)+.55*sin(11*a-phase+spiral*2.2);
      const flare=(level?.218:.055)*(1.-smooth(0,.204,u));
      const length=broken?smooth(.86,1.,u)*last*(.45*X-.49*Z+.19*seams+.18*g):0;
      const furrow=.064*seams+.076*g+.064*pearl+.068*cos(2*a+phase)+.047*fnNoise(X*6.4+Z*4.6+phase+node.length*35.,Z*3.7-node.length*4.7,47);
      // Recess the actual surface, curling fibres into the lip and
      // leaving a darker heart. Both flecks and shadows inherit the dent.
      let pit=0,edge=0,stain=0;
      if(!level)for(const [s,phi,width,span] of pits){
        const d=(node.u-s)/width;
        if(abs(d)>1.95)continue;
        const h=(a-phi+.089*pearl-.115*d*d)/span;
        const rho=hypot(d,h)*(.961+.143*pearl+.126*g);
        pit=max(pit,1-smooth(.19,.782,rho));
        edge=max(edge,exp(-((rho-.904)**2)*17));
        stain=max(stain,exp(-((rho-1.182)**2)*93));
      }
      const radius=r*(1+flare-.332*pit+.115*edge-.033*stain+furrow*mix(.48,1.,smooth(.002,.033,r)));
      const p=add(add(node.p,scale(n,radius)),scale(node.dir,length));
      const coat=smooth(-.69,.86,n[1]+g*.43+.17*pearl);
      const worn=clamp(.26+.41*coat+.19*seams+.145*g);
      const soaked=smooth(.119,.316,-p[1]);
      let c=tint(base,rind,worn);
      c=tint(c,"69623e",clamp(.12+.34*soaked+.194*g-.23*coat));
      c=tint(c,"77634c",(1.-smooth(-1.33,-.417,seams))*.32*frost(u));
      if(!level){
        c=tint(c,"fff2cf",.423*edge);
        c=tint(c,"402c18",min(.936,pit*.994+stain*.511));
      }
      skin[j][i]=p;
      if(j===steps)lip.push([p,c]);
      const aux=washUV(s,offset+node.length*.271);
      return {p,c,aux,flex:-r};
    },mat.birch,true);
    // A cap is chipped along its rim. The end grain steps back into the
    // darker, porous core instead of ending in a cylinder with a flat lid.
    if(broken){
      const pin=add(tip.p,scale(tip.dir,-.41*last));
      const mid=lip.map(([p,c],i)=>{
        const core=blend3(pin,p,.737+.073*sin(i*tau/sides*3));
        return [core,tint(c,"a38150",.555)];
      });
      function face(a,b,c){
        const n=tip.dir;
        for(const [p,col] of [a,b,c])mesh.vertex(p,n,col,mat.birch,0,0);
      }
      for(let j=0;j<sides;j++){
        face(lip[j],lip[j+1],mid[j+1]);face(mid[j],lip[j],mid[j+1]);
        face([pin,rgb("604f35")],mid[j],mid[j+1]);
      }
      log.caps++;
    }
    if(level===0){
      log.boleEnd=mesh.count;
      // Record where the trunk rests on the triangulated soil. These
      // measurements are also checked from the underside in regression.
      let touching=false;
      for(let j=0;j<=steps;j++){
        const gap=min(...skin[j].map(([x,y,z])=>y-w.soilAt(x,z)));
        if(gap<-.001){
          if(!touching)log.rests.push({from:spine[j].u,depth:0});
          const patch=log.rests.at(-1);
          patch.depth=max(patch.depth,-gap);
          patch.to=spine[j].u;
        }
        touching=gap<-.001;
      }
    }
    if(level===1)log.limbs++;
    if(level===2)log.snags++;
    if(level<3){
      for(let i=0;i<=steps;i+=2){
        const {p,r}=spine[i];routes.push([p[0],p[2],p[1]-r,r]);
      }
    }
    return spine;
  }
  function bough(parent,s,path,level=1,chipped=false){
    const root=at(parent,s),p=root.p,head=path[0];
    const dir=normalize(subtract(head.slice(0,3),p));
    // A slightly swollen collar continues the grain onto the daughter branch.
    const thick=min(root.r*.775,head[3]*1.237);
    const joint=add(p,scale(dir,root.r*.70));
    const controls=[[...p,thick*1.35],[...joint,thick],...path];
    return stem(controls,level,chipped);
  }
  function scar(parent,t,phi,width,reach){
    const a=at(parent,t),r=width*a.r;
    const side=normalize(cross(a.dir,UP)),up=normalize(cross(side,a.dir));
    const delta=normalize(add(add(scale(side,cos(phi)),scale(up,sin(phi))),scale(a.dir,.448)));
    const point=u=>add(a.p,scale(delta,a.r+u*reach));
    const root=point(-min(reach*.535,a.r*.56)),mid=point(.136),end=add(point(1.),scale(a.dir,r*.383));
    stem([[...root,r*1.42],[...mid,r*1.05],[...end,r*.68]],3,true);
    log.knots++;
  }
  const bole=stem([
    [-1.18,-.113,1.27,.116],[-.968,-.093,1.176,.102],[-.756,-.09,1.116,.093],
    [-.504,-.113,1.033,.085],[-.241,-.123,.894,.073],[.027,-.099,.758,.065],
    [.316,-.086,.71,.062],[.556,-.096,.583,.055],[.791,-.145,.487,.041],
    [1.056,-.149,.384,.039],[1.255,-.159,.291,.032],[1.468,-.166,.179,.027],
    [1.587,-.184,.137,.022]
  ],0,true);
  // The long surviving boughs bend towards the missing crown. Many side
  // buds were lost. Keep a clear swim lane along the near face.
  const low=bough(bole,.173,[[-.693,-.114,1.245,.033],[-.591,-.104,1.339,.028],[-.445,-.092,1.41,.023],[-.305,-.128,1.457,.012],[-.206,-.147,1.475,.007]],1,true);
  bough(low,.52,[[-.558,-.129,1.447,.009],[-.533,-.126,1.521,.006],[-.46,-.128,1.565,.003]],2,true);
  const fork=bough(bole,.26,[[-.521,-.118,.914,.031],[-.55,-.123,.797,.026],[-.533,-.145,.613,.022],[-.459,-.176,.473,.018],[-.339,-.186,.361,.011],[-.205,-.204,.31,.004]],1,true);
  bough(fork,.487,[[-.65,-.143,.602,.011],[-.714,-.163,.563,.009],[-.789,-.198,.47,.006]],2,true);
  bough(fork,.739,[[-.41,-.203,.303,.0068],[-.394,-.224,.198,.0036],[-.35,-.24,.157,.0011]],2);
  const front=bough(bole,.346,[[-.198,-.084,1.033,.027],[.012,-.131,1.175,.022],[.169,-.176,1.198,.016],[.315,-.211,1.19,.013],[.408,-.209,1.152,.0115]],1,true);
  bough(front,.673,[[.167,-.159,1.28,.008],[.251,-.174,1.361,.005],[.319,-.193,1.367,.0024]],2,true);
  scar(front,.509,.39,.36,.043);
  const main=bough(bole,.447,[[.105,-.112,.617,.031],[.157,-.113,.483,.026],[.153,-.094,.288,.024],[.344,-.079,.125,.019],[.546,-.129,-.013,.012],[.664,-.176,-.02,.0071],[.803,-.21,-.107,.004]],1,true);
  const reach=bough(main,.463,[[.151,-.113,.264,.012],[.062,-.143,.154,.009],[-.012,-.172,.093,.0052],[-.032,-.183,.023,.002]],2);
  bough(reach,.686,[[.011,-.169,.169,.003],[.003,-.18,.175,.0014]],3,true);
  bough(main,.698,[[.461,-.132,-.102,.008],[.445,-.145,-.21,.006],[.471,-.162,-.294,.004]],2,true);
  scar(main,.613,.38,.46,.034);
  const near=bough(bole,.535,[[.492,-.101,.763,.025],[.638,-.089,.853,.02],[.847,-.119,.887,.015],[.951,-.139,.875,.009]],1,true);
  bough(near,.61,[[.708,-.118,.878,.009],[.725,-.137,.909,.0073]],2,true);
  const back=bough(bole,.659,[[.874,-.148,.321,.018],[.975,-.174,.189,.016],[1.045,-.209,.069,.013],[1.084,-.226,-.067,.009],[1.141,-.226,-.115,.0081]],1,true);
  bough(back,.571,[[.953,-.184,.062,.0077],[.893,-.176,-.047,.005],[.866,-.183,-.15,.002]],2);
  bough(back,.725,[[1.131,-.219,.079,.005],[1.169,-.232,.087,.004]],2,true);
  const last=bough(bole,.773,[[1.207,-.129,.445,.017],[1.295,-.113,.496,.014],[1.376,-.106,.529,.012],[1.411,-.124,.558,.0111]],1,true);
  bough(last,.483,[[1.249,-.114,.569,.0058],[1.274,-.125,.645,.002]],2,true);
  bough(bole,.882,[[1.439,-.151,.139,.011],[1.485,-.151,.041,.008],[1.537,-.163,.003,.004]],1,true);
  scar(near,.62,1.18,.537,.044);
  scar(fork,.491,.61,.546,.043);
  scar(main,.419,1.988,.58,.018);
  scar(main,.792,1.914,.735,.043);
  bough(near,.398,[[.519,-.116,.876,.0084],[.541,-.143,.95,.007],[.562,-.159,.972,.0054]],2,true);
  log.limbEnd=mesh.count;
  for(const [t,a,r,l] of [
    [.109,.653,.41,.078],[.185,2.734,.32,.055],[.244,1.098,.229,.035],
    [.298,-.472,.414,.073],[.378,1.063,.331,.043],[.406,2.655,.29,.096],
    [.487,.334,.417,.048],[.55,2.046,.333,.023],[.61,-.3,.499,.113],
    [.623,1.697,.214,.038],[.718,3.17,.422,.032],[.798,.526,.403,.044],
    [.824,2.463,.642,.069],[.915,-.591,.543,.045],[.954,1.015,.368,.033]
  ])scar(bole,t,a,r,l);

  log.burrEnd=mesh.count;
  // Deposit low bleached islands directly on the computed trunk rings.
  // Sample the actual irregular surface, including its groove displacement,
  // so the feathered lip ends slightly inside the wood even around a bend.
  function crust(axis,s,phi,length,width,color) {
    const {rows,sides,skin}=axis.uv;
    function here(a,t) {
      const z=clamp(t),f=(a/tau+4)%1*sides;
      const col=floor(f),ds=f-col;
      let lo=0,hi=rows;
      while(lo+1<hi){const m=(lo+hi)>>1;if(axis[m].u<=z)lo=m;else hi=m;}
      const q=(z-axis[lo].u)/(axis[hi].u-axis[lo].u);
      const edge=j=>blend3(skin[j][col],skin[j][col+1],ds);
      const p=blend3(edge(lo),edge(hi),q);
      const v=blend3(axis[lo].p,axis[hi].p,q);
      return {p,radial:subtract(p,v)};
    }
    const phase=seed()*TAU;
    for(let j=0;j<11;j++){
      const span=.12+.88*seed()**2;
      const mid=s+(seed()-.5)*length,angle=phi+(seed()-.5)*width;
      const range=length*(.051+.287*span),spread=(.044+.309*span)*width;
      const tint0=tint(color,"ede3bf",.281+.486*seed());
      const tint1=tint(tint0,"654827",.42+.24*seed());
      const alt=seed()*91.33;
      surface(mesh,6,14,(u,v)=>{
        const x=u*2-1,y=v*2-1;
        const waver=fnNoise(v*5,alt,78),tooth=fnNoise(alt+u*4,v*7,97);
        const a=angle+spread*(x*sqrt(max(0,1.-y*y))*(.92+.261*tooth)+.36*waver+.224*sin(7*v+phase));
        const probe=here(a,mid+range*y);
        const fade=smooth(.017,.354,(1.-x*x)*(1.-y*y));
        const height=mix(-.088,.031+.058*tooth+.039*waver+.057*span,fade);
        const p=add(probe.p,scale(probe.radial,height));
        const c=tint(tint1,tint0,clamp(.472+.25*tooth+.29*waver+.33*fade));
        return {p,c};
      },mat.birch);
      log.grains++;
    }
  }
  log.grains=0;
  for(const [s,phi,l,width,color] of [
    [.17,1.37,.165,1.94,"bba06d"],[.298,2.24,.117,.84,"947647"],
    [.361,1.69,.107,1.71,"bca77a"],[.457,2.52,.063,.986,"d7c59a"],
    [.485,.71,.126,1.69,"b5a679"],[.542,1.468,.101,1.14,"e6d4a8"],
    [.614,1.83,.14,1.42,"b49c62"],[.733,.84,.117,2.13,"af965d"],
    [.842,1.24,.174,1.72,"938259"],[.91,2.441,.113,.873,"665a3a"]
  ])crust(bole,s,phi,l,width,color);
  crust(main,.349,2.091,.33,.746,"bfaf82");crust(front,.37,.98,.437,1.42,"a99b67");
  crust(back,.418,1.89,.227,1.34,"cfb97e");

  log.finish=mesh.count;
  // Preserve the established random stream for debris, fish and foliage.
  for(let i=0;i<54;i++)w.seed();
  // Lower a whole bed stone when its crown would emerge through the wood.
  return (x,z,start,end)=>{
    const d=mesh.data;
    let y=-20,r=0;
    for(let j=start;j<end;j++){
      const k=j*STRIDE;
      y=max(y,d[k+1]);r=max(r,hypot(d[k]-x,d[k+2]-z));
    }
    let drop=0;
    for(const [u,v,h,wall] of routes)if((u-x)**2+(v-z)**2<(wall+r+.009)**2)drop=max(drop,y-h+.004);
    if(drop>.001){
      log.lowered++;
      for(let j=start;j<end;j++)d[j*STRIDE+1]-=drop;
    }
  };
}

paintings[8]=function turquoiseLake(makeTrunk=submergedTimber){
  const edge=(x,z)=>ellipse(x,z,.397,.29,2.02,1.68)+.073*sin(z*4.4+x*2.84)+.048*fnNoise(x*3,z*3);
  const w=buildView(8,{
    height:(x,z)=>{
      const lip=edge(x,z);
      const terraces=.28*smooth(.91,1.03,lip)+.096*smooth(1.08,1.22,lip);
      const floor=-.389+.299*smooth(.55,.938,lip)+terraces+.294*smooth(-.924,-1.38,z)
        -.195*smooth(1.48,2.141,z)+.038*fnNoise(x*2.,z*4);
      // The front-right edge is open water, with the bed dissolving into paper.
      const beach=-.246+.104*noise2(3.1*x,3.1*z,119);
      return mix(floor,beach,smooth(-.264,.723,x)*smooth(-.66,.477,z));
    },
    ground:(x,z,y)=>tint(tint("8ab9a1","dfc89b",smooth(-.16,.122,y)),"7f7536",smooth(.136,.41,y)),
    mud:"aa835c",waterTint:["48c7b3","00637c"],mist:.317,chop:.404,drift:.55,light:[-.71,1.27,.58]
  });
  for(const [x,z,h] of [[-1.29,-1.381,1.46],[-.678,-1.663,2.327],[.083,-1.878,1.58],[.448,-1.791,2.153],
    [1.079,-1.585,1.823],[1.599,-1.396,1.516],[2.132,-1.02,1.01],[2.366,-.714,.727]]) {
    conifer(w,x,z,h,w.pick(["263f2f","435432","434f31","536434"]),{width:.248,whorls:11});
  }
  rougeMaple(w,-1.927,-.132,2.078);
  // Along the far shore the water falls from the pale edges of three basins.
  const shelves=[
    [-.12,-1.286,.863,.434,.302,.038,1.621,1.037],
    [.882,-1.294,.654,.621,.362,.229,1.65,1.371],
    [1.743,-1.126,.634,.461,.472,.064,1.869,.914],
    [2.19,-.755,.458,.336,.216,-.339,2.761,1.046],
    [-1.04,-.914,.553,.411,.41,-.227,1.061,.714],
    [-1.919,.358,.814,.493,.293,-.239,.263,1.03],
    [-1.827,.918,.563,.382,.288,.767,.489,.67],
    [-1.336,1.261,.739,.499,.205,-.51,.194,.794],
    [-.724,1.798,.721,.333,.119,-.32,6.193,.55]
  ];
  const lips=shelves.map((args,i)=>carbonateShelf(w,...args,3+i));
  for(const [x,z,r] of [[-2.273,-.113,.374],[1.763,-1.312,.248],[1.173,-1.413,.187],
    [-.69,-1.068,.246],[-1.599,-.571,.24],[-1.41,-.31,.176],[2.343,-.46,.18]]){
    bush(w,x,z,r,w.pick(["916a28","a48726","927536","767733"]),.048);
  }
  for(let j=0;j<34;j++){
    const p=lips[5+j%4](w.rand(-.029,TAU),w.rand(.148,.823));
    p[1]+=.049;
    mapleLeaf(w.green,p,w.rand(.043,.104),w.pick(["a9361a","d24815","cd9324","e67119"]),w.rand(0,TAU),-.043,.027);
  }
  const fitGravel=(typeof makeTrunk==='function'?makeTrunk:submergedTimber)(w);
  w.scatter(108,(x,z,y)=>y<-.16&&z>-.7,["8f996f","7e9a86","97b98d","88ab8e"],.021,.133,1.22,fitGravel);
  const fishes=[];
  for(let k=0;k<5;k++){
    const pool=k<3?[.774+.206*k,-.055-.007*k,1.028+.118*k]:[.237+k*.094,-.071,.211-(k-3)*.263];
    fishes.push(minnow(w,pool,.238+k*.009,.443,.141,k*1.127));
  }
  w.focus(.836,-.068,.746,3.15);
  w.woodStudy={center:[.267,-.097,.714],zoom:3.372,yaw:.218,pitch:.936};
  w.onStir.push(()=>w.ripple(fishes[0].p[0],fishes[0].p[2],.56));
  w.stonesAt([[-1.847,.967,.143],[-.704,1.659,.156],[2.026,-.56,.154],[-1.468,1.358,.124],[-1.624,.128,.156]],["968677","cbb89e","9d9985","c8af90"]);
  w.scatter(112,(x,z,h)=>h>-.08 && (x<-.35 || z<-.36),["7c775f","a58a55","985c31","947541"],.026,.147);
  meadow(w,286,(x,z,h)=>h>.14,["8d8029","a9862f","637329","486135"],.076,.24);
  for(const [x,z] of [[-2.17,-.49],[-1.33,-1.04],[-1.48,.16],[1.77,-.99],[2.31,-.16]])fern(w,w.at(x,z),.44);
  for(let j=0;j<40;j++){
    const p=w.at(w.rand(-1.74,.15),w.rand(.33,1.99),.038);
    if(w.radius(p[0],p[2])>.92)continue;
    p[1]=max(.012,p[1]);
    mapleLeaf(w.green,p,w.rand(.032,.088),w.pick(autumn),w.rand(0,TAU),0,0);
  }
  falling(w,[-.988,2.06,-.13],13,.086,autumn,1.19,2.11);
  return w;
};

// Lateral contraction joints keep the hexagonal tessellation. Adjacent columns
// share the same lean, but weathering clips each capital at its own height.
function basaltColumn(w,x,z,r,h,lean){
  const a0=Math.PI/6;
  const mineral=h<.34?mat.shore:mat.basalt;
  const crown=shift([x,h,z],h*lean,0,-h*.061);
  const rock=w.pick(["394859","465260","52555b","444854","3f4852","51535a"]);
  const cap=w.pick(["96745a","7e7668","817062","776d62","726862"]);
  const tilt=w.rand(-.32,.35),tiltZ=w.rand(-.33,.29);
  const corners=Array.from({length:6},(_,i)=>{
    const a=a0+i*TAU/6;
    return [r*cos(a),r*(tilt*cos(a)+tiltZ*sin(a)),r*sin(a)];
  });
  const point=(i,t,size=1,shave=0)=>{
    const [u,d,v]=corners[(i+6)%6];
    const y=mix(-.16,h,t);
    return [x+u*size+y*lean,y+d*t-shave,z+v*size-y*.061];
  };
  const band=w.rand(.45,.8),m=w.solid;
  const levels=[[0,1.034,0],[band-.014,1.,0],[band,.97,0],[band+.018,1,0],
    [1,.975,r*.25],[1,.84,r*.052],[1,.46,0]];
  for(let i=0;i<6;i++){
    for(let j=1;j<levels.length;j++){
      const a=levels[j-1],b=levels[j];
      const c=j>=5?tint(rock,cap,j===6?.95:.39):tone(rock,.96+.11*sin(i*2.04)+w.rand(-.096,.11));
      m.quad(point(i,...a),point(i+1,...a),point(i+1,...b),point(i,...b),c,mineral);
    }
    m.tri(crown,point(i,1,.46),point(i+1,1,.46),cap,mineral,0,UP);
    if(w.rand()<.24)rod(m,point(i,.28,1.009),point(i,.98,1.002),.005,"956f53",mat.basalt,3);
  }
  w.cover(x,z,r);
  return crown;
}
// A flexible tapered awn. Use the same wind weight at adjacent joints and
// attach the grain-bearing branches directly to their parent on the stem.
function oatGrass(w,p,h,c,seeded,habitat="earth"){
  const m=w.green,begin=m.count;
  const wind=habitat==="shelf";
  const angle=wind?w.rand(-.416,.553):w.rand(0,TAU);
  const bend=wind?w.rand(.524,.93):w.rand(.271,.759);
  const tip=polar(p,angle,h*w.rand(.492,.986),h*bend);
  const mid=polar(p,angle+.218,h*.644,h*bend*.22);
  const path=quadraticBezier(p,mid,tip,6);
  const mass=h*(wind?1.39:.97);
  const radius=w.rand(.0032,.0071);
  for(let k=0;k<6;k++){
    const t=k/6;
    reedStroke(m,path[k],path[k+1],radius*(1.-.713*t),tone(c,.691+.448*t),mass*t,mass*(k+1)/6);
  }
  if(seeded){
    const gold=tint(c,"f1d9a3",wind?.617:.431);
    for(let k=0;k<11;k++){
      const a=k*2.399,side=w.rand(.023,.059)*h;
      const v=k*.265,t=3+floor(v);
      const at=blend3(path[t],path[t+1],v-floor(v));
      const axis=normalize(subtract(path[t+1],path[t]));
      const end=add(polar(at,a,0,side),scale(axis,h*.09));
      const weight=(3+v)*mass/6;
      reedStroke(m,at,end,.0062,gold,weight,weight+mass*.071);
      reedStroke(m,end,add(end,scale(axis,h*w.rand(.06,.176))),.0019,tint(gold,"fff2c9",.4),weight+mass*.071,weight+mass*.156);
    }
  }
  w.root(begin,p,habitat);
}
paintings[9]=function basaltReef(){
  const w=buildView(9,{
    height:(x,z)=>-.56+.31*gauss(x,z,.02,0,2.31,1.3)+.081*fnNoise(x*3,z*3),
    ground:(x,z,y)=>tint("304751","5b5b59",smooth(-.42,-.14,y)),
    mud:"655345",waterTint:["467a86","183e56"],chop:1.27,drift:1.14,mist:.26,light:[-.52,.84,.51]
  });
  const r=.163,lean=.136;
  const summits=[];
  for(let j=-7;j<=7;j++)for(let i=-10;i<=10;i++){
    const x=(i+.5*(j&1))*sqrt(3)*r,z=j*r*1.5;
    if(w.radius(x,z)>.86)continue;
    const height=1.98*gauss(x,z,.78,-.55,1.26,.84)+.90*gauss(x,z,-.161,-.13,1.42,.83)
       +.84*gauss(x,z,-1.31,.73,.86,.57)+.24*fnNoise(x*2.17,z*2.29)+.088*fnNoise(x*6,z*8)-.19;
    if(height<.085)continue;
    const h=max(.07,Math.round(height*5.77)/5.77+w.rand(-.053,.064));
    const p=basaltColumn(w,x,z,r*.963,h,lean);
    if(h>1.632)summits.push(p);
    if(h<.38) {
      if(w.rand()<.56)splashFilaments(w,[p[0],0,p[2]],r,6,true);
      for(let k=0;k<8;k++){
        const q=polar(p,w.rand(0,TAU),0,r*.9);
        q[1]=w.rand(.054,min(.156,h));
        rod(w.green,q,shift(q,w.rand(-.017,.016),.021,.011),.012,w.pick(["dec9aa","b7aa90","9c9482"]),mat.rock,5,.008);
      }
    }
  }
  for(const [i,p] of summits.entries()){
    for(let j=0;j<41;j++){
      const q=polar(p,w.rand(0,TAU),-.009,w.rand(0,r*.67));
      const len=w.rand(.19,.674);
      const c=w.pick(["c1964c","9f8144","dcad65","b47733"]);
      w.detail(13923+i*137+j,()=>oatGrass(w,q,len,c,j%5===1,"shelf"));
    }
  }
  w.scatter(74,(x,z)=>abs(x)<2.81,["414c59","5d5d5d","756558"],.11,.28);
  w.stonesAt([[-1.74,1.41,.211],[-1.224,1.53,.199],[.039,1.326,.225],[1.42,.942,.218]],["636269","89746b","565863"]);
  for(let i=0;i<3;i++){
    const a=flyer(w,"gull",ORIGIN,.316-i*.043,(t,g)=>{
      const u=t*.61;
      return [-1.31+1.26*cos(u),1.946+.37*sin(u*2.16)+i*.29+g*.318,-.29+.791*sin(u)];
    },i*1.5);
    if(i===0)w.follow=a;
  }
  w.focus(-1.33,2.14,-.31,2.93);
  w.onStir.push(()=>w.ripple(.95,1.223,.74));
  return w;
};

function poplarSnag(w,x,z,h){
  const base=w.at(x,z,-.033);
  const trunk=[[-.01,0,0],[-.108,.13,-.08],[-.158,.24,-.06],[-.084,.35,.023],
    [.021,.54,.072],[-.013,.67,.024],[-.122,.801,-.034],[-.09,.945,.057]];
  const joints=trunk.map(p=>add(base,scale(p,h)));
  const radii=[.145,.112,.083,.077,.067,.059,.036,.013].map(v=>v*h);
  const bark=["573825","8f5c38","71452b","b48254","e7b177"];
  const bole=timber(w.green,joints,radii,"80583c",{sides:56,steps:9,old:true,scars:true,grooves:1.42});
  for(let i=0;i<17;i++){
    const a=i/17*TAU;
    const cords=joints.map((q,k)=>polar(q,a+k*.46,0,radii[k]*.94));
    timber(w.green,cords,radii.map(v=>v*w.rand(.073,.187)),w.pick(bark),{sides:8});
    const end=polar(joints[0],a,0,h*w.rand(.29,.55));end[1]=w.y(end[0],end[2])-.03;
    // Place the buttress on the curved surface of the bole, just
    // below its fluted ridge. The control polygon is outside on a bend.
    const neck=bud(bole,(.836+.191*cos(a+1.314))/7);
    const start=polar(neck.p,a+.37,0,neck.r*.752);
    const path=quadraticBezier(start,polar(base,a,.035,h*.21),end,9);
    for(let j=2;j<path.length;j++){
      const at=path[j],s=j/(path.length-1);
      const rest=w.y(at[0],at[2])+.028*sin(4.83*s+.35*i)-.055*s*s;
      at[1]=mix(at[1],rest,smooth(.122,.56,s));
    }
    timber(w.green,path,[.058,.064,.063,.055,.042,.038,.025,.011,.008,.002],w.pick(bark),{parent:bole});
  }
  // Both the branch skeleton and shade of a terminal are independent of
  // the small stems drawn there. Sand, pebbles and the lizard keep their seed.
  let shootNo=0;
  function plume(joint,a,juvenile=false){
    const p=joint.p;
    const hue=w.pick(["c57e21","f1aa24","d69820","edaa29","d8852b"]);
    const leaves=juvenile?9:22;
    const random=randomSequence(twigSeed(p,3211+shootNo++));
    const spurs=spurSet(w.green,joint,a,juvenile?.239:.157,.0046,"8d5831",{
      rise:juvenile?.682:.511,amount:juvenile?1:4,wind:.097,random,breadth:.911,twist:.3*(random()-.5)});
    for(let k=0;k<leaves;k++){
      const twig=spurs[k%spurs.length],rank=floor(k/spurs.length);
      const t=.137+.843*(rank+.853)/(juvenile?9:6);
      const origin=bud(twig,t);
      const angle=azimuth(origin.dir)+(rank%2?.957:-.997)+.358*sin(w.rand(0,TAU));
      const lift=w.rand(-.051,.054),roll=w.rand(.033,.114);
      const point=polar(origin.p,angle,.411*lift,.014+.16*roll);
      const end=polar(point,angle+.71*sin(w.rand(0,TAU)),w.rand(-.063,.014)+.16*lift,
        w.rand(.051,.082)*(juvenile?1.37:1));
      const c=tone(juvenile?tint(hue,"768138",.593):hue,w.rand(.84,1.33));
      const tail=quadraticBezier(origin.p,shift(blend3(origin.p,point,.48),0,.005,0),point,7);
      line(w.green,tail,tail.map((_,i)=>mix(.00148,.00067,i/7)),"82502b",mat.wood,4,.139,origin.wind);
      const slender=juvenile || (k%5===1 && p[1]-base[1]<1.227);
      const shape=slender?"lance":"poplar";
      liveLeaf(w,point,end,(slender?.0116:.0342)*(.766+3.71*roll),c,.007+.052*roll,
        1.44*sin(1.941*k+a),.195,shape,.139);
    }
  }
  function branch(origin,a,l,r,depth,parent){
    const p=origin.p,leading=origin.u===1;
    const joint=polar(p,a,l*w.rand(.11,.38),l*w.rand(.41,.66));
    const turn=w.rand(-.791,.791),tip=polar(joint,a+turn,l*w.rand(.25,.77),l*.48);
    const knot=blend3(joint,blend3(p,tip,.51),depth?.32:.506);
    const heel=leading?add(p,scale(origin.dir,.255*l)):blend3(p,knot,.387);
    const elbow=blend3(knot,tip,.56);
    const bend=.058*l*sin(a*2.7+joint[1]);
    const wide=min(r,origin.r*(leading?1.:.687));
    const limb=timber(w.green,[p,leading?heel:shift(heel,bend,-.021*l,0),knot,shift(elbow,-bend,-.017*l,bend),tip],
      [wide,wide*.913,wide*.785,wide*.632,wide*(depth?.493:.331)],w.pick(bark.slice(0,3)),
      {sides:depth?17:11,steps:depth?5:3,parent});
    const last=bud(limb,1);
    if(!depth){
      if(w.rand()<.46){
        const end=polar(tip,a+.516,l*.341,l*.283);
        shoot(w.green,last,end,.0029,"673a23",{bend:.244,curl:-.137,tip:.166,wind:.021});
      }else plume(last,azimuth(last.dir));
      return;
    }
    for(let j=0;j<3;j++){
      const at=bud(limb,j===1?1:j===0?.36+.073*sin(a*5.1):.694+.064*cos(a*2.39));
      const dir=azimuth(at.dir)+(j-1)*1.147+w.rand(-.402,.402);
      branch(at,dir,l*w.rand(.436,.717),wide*[.493,.524,.411][j],depth-1,limb);
    }
  }
  for(let i=0;i<6;i++)branch(bud(bole,[.368,.477,.613,.724,.851,1][i]),i*2.51,.47+(i%3===0?.172:0),.052-i*.003,2,bole);
  w.detail(1188,()=>{
    // Long narrow blades on the young shoots emerging from the lower stem.
    for(const [u,angle] of [[.266,2.511],[.426,-1.445],[.538,.138],[.619,2.58]]){
      const p=bud(bole,u).p,tip=polar(p,angle,h*.194,h*.198);
      const knee=polar(p,angle+.27,h*.07,h*.14);
      const sapling=timber(w.green,[p,knee,tip],[.024,.011,.0041],"86542e",{parent:bole});
      plume(bud(sapling,1),angle,true);
      for(const sign of [-1,1]){
        const node=bud(sapling,.536+.172*sign);
        const end=polar(node.p,angle+sign*1.066,.117,.139);
        const twig=shoot(w.green,node,end,.0079,"8b5d29",{wind:.042,bend:-.195,curl:sign*.194});
        plume(bud(twig,1),angle+sign,true);
      }
    }
  });
  w.cover(x,z,.245);
}
paintings[10]=function shiftingSand(){
  function dune(x,z,ox,oz,angle,rise,span,bend){
    const t=((x-ox)*sin(angle)+(z-oz)*cos(angle))/span;
    const crescent=bend*(1.-t*t)+.16*sin(5.774*t+.79*oz)+.09*sin(t*3.79-.12*ox);
    const d=(x-ox)*cos(angle)-(z-oz)*sin(angle)-crescent;
    // The lee side drops quickly. The other side fades into a long, low apron.
    const fall=d<0?.982:2.07;
    const wash=max(0,1.-abs(d)/fall);
    return rise*pow(max(.0001,1.-t*t),1.21)*pow(wash,d<0?1.21:1.57);
  }
  const heights=(x,z)=>[
     dune(x,z,.257,-1.05,1.117,1.289,3.158,.34),
     dune(x,z,-.058,.32,.854,.949,2.865,.504),
     dune(x,z,1.525,.966,1.337,.444,2.086,.43),
     dune(x,z,-1.89,-.44,.789,.637,2.178,.118)];
  const height=(x,z)=>{
    const fields=heights(x,z);
    const crest=max(...fields),base=fields.reduce((s,v)=>s+v,0);
    return .093+crest*.869+base*.199+.028*fnNoise(x*1.77,z*1.82)+.041*cos(.86*x+z*.72);
  };
  const w=buildView(10,{
    height,resolution:186,groundMat:mat.sand,
    ground:(x,z,h)=>{
      const light=(height(x+.021,z-.014)-height(x-.014,z+.009))/.05;
      const sun=tint("db9c61","f4be73",smooth(.031,1.49,h));
      return tint(sun,"b67759",.788*smooth(.14,.88,light));
    },
    mud:"b37951",mist:.396,light:[1.08,.74,.146],sunset:[-.86,.28,.63]
  });
  poplarSnag(w,-1.79,.85,1.571);
  for(const [x,z,s] of [[-1.655,1.22,.14],[-1.193,1.13,.136],[-1.07,1.53,.22],[-.67,1.77,.218],
    [-2.32,.17,.16],[-1.09,.426,.155]])grass(w,w.at(x,z),s,"b5873f",17,.037);
  w.stonesAt([[-1.263,1.39,.156],[-.79,1.562,.158],[1.56,1.39,.148],[1.93,.92,.131]],
    ["714e37","856244","a76c47","754938"]);
  w.scatter(104,(x,z)=>x<-1 && z>.28 || x<-.29 && z>1.26,["965639","ac7752","77452b","b18457"],.021,.109);
  sandLizard(w);
  for(let i=0;i<23;i++){
    const a=w.at(w.rand(-2.18,-.49),w.rand(.54,1.679),.012);
    if(w.radius(a[0],a[2])<.92)blade(w.green,a,shift(a,.054,.008,.02),.021,w.pick(autumn),.011,0,.02);
  }
  return w;
};

paintings[11]=function stripedHills(){
  function ridge(x,z,cx,cz,angle,span,h,depth,phase){
    const u=((x-cx)*cos(angle)+(z-cz)*sin(angle))/span;
    const offset=(z-cz)*cos(angle)-(x-cx)*sin(angle)-.16*sin(u*5.+phase);
    const slope=offset/(offset>0?depth:depth*.71);
    const body=max(0,1.-u*u-.93*abs(slope)**1.34);
    return h*body**1.18;
  }
  const height=(x,z)=>{
    const a=ridge(x,z,-.72,-1.31,-.42,2.671,1.89,1.411,1.71);
    const b=ridge(x,z,1.42,-.73,-.31,1.86,1.54,1.056,1.74);
    const c=ridge(x,z,-1.38,-.018,.46,1.94,1.18,1.086,.074);
    const d=ridge(x,z,.417,.38,-.286,2.69,1.283,1.027,.37);
    const e=ridge(x,z,1.51,1.089,-.27,1.231,.601,.878,1.88);
    const peak=max(a,b,c,d,e),h=.072+peak*.867+.144*(a+b+c+d+e);
    const rills=fnNoise((x+.089*sin(z*2.4))*7.4,z*1.83,772)+.5*fnNoise(x*17.9,z*2.17,77);
    return h+smooth(.002,.79,peak)*rills*.059+.041*fnNoise(x*4,z*3)+.017*fnNoise(x*9,z*7);
  };
  const w=buildView(11,{
    height,resolution:183,groundMat:mat.strata,mist:.38,
    ground:(x,z,h)=>tint("d09a69","b15938",smooth(.128,.35,h)),mud:"a7734b",light:[-.68,1.1,.44]
  });
  w.rock(-1.32,1.153,[.446,.233,.332],"8c6b54",{m:mat.limestone,exponent:.56});
  chukar(w);
  w.stonesAt([[-.76,1.57,.187],[-.109,1.794,.15],[1.44,1.544,.177],[1.92,1.172,.145],[-2.23,.631,.171]],
    ["896447","a46a45","946c50","ad784b","80544d"]);
  const tussocks=[[-1.881,1.127,.341],[-1.697,1.493,.164],[-.705,1.211,.193],[.534,1.633,.36],
    [.83,1.56,.276],[1.11,1.673,.231],[1.539,1.774,.18],[1.841,1.48,.207],[-.521,1.807,.137]];
  for(const [x,z,s] of tussocks)w.cover(x,z,s*.419);
  w.scatter(159,(x,z,h)=>z>.71 && h<.469,["99624e","a86f45","8f6353","cf9662","ae704e"],.017,.126);
  w.detail(48732,()=>{
    for(const [x,z,s] of tussocks){
      const p=w.at(x,z);
      if(w.radius(x,z)>.94)continue;
      grass(w,p,s*.663,"837243",21,.058);
      for(let i=0;i<32;i++){
        const q=polar(p,i*2.399,0,s*w.rand(0,.207));
        q[1]=w.y(q[0],q[2])-.004;
        oatGrass(w,q,s*w.rand(.528,1.17),w.pick(["a07a39","c1914b","985d38","c29747"]),i%4===0);
      }
    }
  });
  for(let i=0;i<149;i++) {
    const x=w.rand(-2.53,2.19),z=w.rand(.7,2.07);
    const q=w.at(x,z);
    if(!w.clear(x,z,.042) || w.radius(x,z)>.924 || q[1]>.38)continue;
    const s=w.rand(.094,.326);
    grass(w,q,s,w.pick(["91632e","b39548","845a37","a98045"]),14,.037);
    if(i%5===0)for(let j=0;j<6;j++){
      const end=polar(q,w.rand(0,TAU),s*w.rand(.86,1.51),s*w.rand(.42,.81));
      rod(w.green,q,end,.006,"875028",mat.grass,3,.003);
      rod(w.green,end,shift(end,-.028,.041,0),.015,"ce9e5a",mat.grass,4,.003);
    }
  }
  return w;
};
