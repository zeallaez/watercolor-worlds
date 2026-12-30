"use strict";

function streamlet(w,p,q,width,count=9) {
  const path=quadraticBezier(p,[mix(p[0],q[0],.6),p[1]-.02,mix(p[2],q[2],.81)],q,7);
  const phase=w.rand(0,TAU);
  const fluid=(v,j,f)=>{
    const k=j/7;
    const far=sin(f*8.1+phase)*.042+sin(f*14.8+phase)*.016;
    return shift(v,width*(f-.5)*(.91+k*.42)+.035*sin(k*2+phase)*k,
      far*(1-k)+.014*sin(j*.69+f*14.2),far*k+.022*sin(f*13.4)+.011*sin(2.7*j));
  };
  // The moving sheet shares its ribs with the bead paths. Keep the
  // background visible through it and break the edge into foam on impact.
  surface(w.water,39,6,(u,v)=>{
    const foot=fluid(q,7,u);
    const point=[foot[0],.002,foot[2]+.258*v-.093];
    return {p:point,c:[u,max(v,1-smooth(0,.237,min(u,1-u))),phase]};
  },mat.rapid);
  surface(w.water,48,7,(u,v,i,j)=>({
    p:fluid(path[j],j,u),c:[u,v,phase]
  }),mat.cascade);
  for(let i=0;i<count;i++) {
    const frac=(i+w.rand(-.31,.31))/(count-1);
    const points=path.map((v,j)=>shift(fluid(v,j,frac),0,w.rand(-.009,.014),w.rand(.002,.019)));
    const weight=w.rand(.106,.458)*width/count;
    const widthAt=points.map(()=>weight*w.rand(.32,1.23));
    const hue=w.pick(["add4ce","d2e6da","90b8af","e1edda"]);
    if(i%3===0)line(w.solid,points,widthAt.map(r=>r*.43),hue,mat.foam,4);
    const rim=shift(points[7],0,.052,.027);
    ellipsoid(w.solid,rim,[weight*1.89,.019,.032],"c7ddd8",mat.foam,0,7,4);
    const a=w.actor(points[0],(self,t)=>{
      const v=((t*1.64+i*.317)%1)*6.98;
      self.p=blend3(points[floor(v)],points[floor(v)+1],v%1);
      self.p[2]+=.029;
      self.p[1]+=.01;
    });
    ellipsoid(a.mesh,ORIGIN,[.009,.028,.009],"edf4e6",mat.foam,0,5,3);
  }
}

paintings[0]=function cloudForest() {
  const center=z=>.42+.31*sin(z*2.2);
  const half=z=>.57+.75*smooth(-.44,1.49,z);
  const w=buildView(0,{
    height:(x,z)=>{
      const d=abs(x-center(z))/half(z);
      return -.26+.54*smooth(.66,1.34,d)+.16*gauss(x,z,-1.39,-.12,.97,.9)
        +.44*smooth(.48,1.79,-z)+.077*fnNoise(x*2.37,z*1.85);
    },
    ground:(x,z,h)=>tint("9e986e","50552c",smooth(.008,.48,h)),
    waterTint:["8db293","175c57"],mist:.31,chop:.68,drift:1.1
  });
  const m=w.green;
  const foot=w.at(-1.38,-.20,-.10);
  const trunk=[foot,[-1.49,.89,-.26],[-1.68,1.36,-.28],[-1.57,1.81,-.32],[-1.3,2.28,-.34],
    [-.92,2.79,-.40],[-.51,3.08,-.58],[-.43,3.31,-.50]];
  const stem=timber(m,trunk,[.53,.49,.407,.365,.311,.233,.117,.025],"574631",{old:true,steps:8});
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    const orig=polar(trunk[1],a,-.05,.24);
    const end=polar(foot,a,0,w.rand(.69,1.04));
    end[1]=w.y(end[0],end[2])-.084;
    const points=quadraticBezier(orig,shift(blend3(orig,end,.56),0,-.18,.036),end,6);
    line(m,points,[.16,.149,.147,.115,.096,.053,.02],j%3?"584731":"64602c",mat.trunk,7);
  }
  w.cover(-1.49,-.2,.81,.72);
  const bough=[bud(stem,3/7).p,[-1.16,2.10,-.23],[-.74,2.15,-.13],[-.28,2.03,-.08],[.13,1.91,-.041],
    [.48,1.9,-.12],[.85,2.04,-.24],[1.18,2.35,-.27],[1.43,2.43,-.28]];
  const arm=timber(m,bough,[.238,.198,.153,.127,.114,.106,.076,.046,.015],"60532d",{parent:stem,old:true});
  const east=timber(m,[bud(arm,.757).p,[1.34,2.14,-.11],[1.82,2.15,.06],[2.15,2.32,.13]],[.068,.066,.035,.007],"56422c",{parent:arm});
  const upper=timber(m,[bud(stem,.718).p,[-.45,2.87,-.27],[.27,3.04,-.16],[.88,2.95,-.22],[1.24,3.11,-.25]],
    [.121,.105,.08,.041,.012],"57442d",{parent:stem});
  // Past the old shedding point the leader tapers into a younger fork.
  const crownJoint=bud(stem,.919);
  const fork=shoot(m,crownJoint,[-.839,3.374,-.573],.047,"625330",
    {bend:-.338,curl:.14,tip:.25,wind:.014,sides:14,steps:12});
  const side=bud(fork,.522);
  const prong=shoot(m,side,[-.996,3.222,-.228],.017,"594524",
    {wind:.042,tip:.177,bend:-.241,curl:.211});
  const arms=[trunk,bough];
  for(const path of arms){
    for(let i=0;i<128;i++){
      const j=floor(w.rand(0,path.length-1));
      const thick=path===trunk?.49-j*.05:.177-j*.016;
      const q=blend3(path[j],path[j+1],w.seed());
      const top=path===trunk ? shift(q,w.rand(-.58,.58)*thick,.02,thick*.87) :
        shift(q,0,thick*.75,w.rand(-.7,.7)*thick);
      const mass=w.rand(.029,.098);
      const hue=w.pick(["647424","526128","79812a","878633"]);
      ellipsoid(m,top,[mass,mass*.58,mass*.892],hue,mat.leaf,0,8,5);
      for(let u=0;u<9;u++){
        const a=u*2.398+mass*37.8,d=mass*(.32+.59*sin(u*7.217+i));
        const origin=polar(top,a,.227*mass,d);
        const tip=polar(origin,a,mass*(.21+.71*abs(cos(i+u))),mass*.387);
        sprayTip(m,origin,tip,mass*.157,tone(hue,.81+.38*sin(u+i)),.033);
      }
      if(i%4===0)line(m,[top,shift(top,.023,-w.rand(.06,.28),.02),shift(top,.05,-w.rand(.31,.56),.04)],
        [.013,.008,.003],"686b26",mat.leaf,3,.3);
    }
  }
  for(const [axis,u,r,az] of [[stem,.732,.48,2.688],[stem,1,.533,.381],[upper,.558,.438,1.537],
    [upper,1,.379,.066],[arm,1,.352,.686],[east,1,.324,.34],[stem,.21,.371,2.055]]){
    const joint=bud(axis,u);
    crown(w,joint.p,[r,r*.663,r*.94],w.pick(["526225","485825","6b7835"]),76,
      {leaf:.232,wide:.311,base:joint,az});
  }
  for(const axis of [fork,prong]){
    const twig=bud(axis,1);
    crown(w,twig.p,[.319,.247,.304],"64702e",46,{leaf:.174,wide:.281,base:twig,open:true});
  }
  for(const p of [[-.71,2.24,-.04],[.68,2.026,-.13],[-1.39,1.63,.09],[-1.65,.88,.121]])rosette(w,p,.39,"8d9d3d",18);
  for(const [x,y,z] of [[-1.68,1.31,.22],[1.34,2.59,-.19],[2.16,2.41,.159],[-1.24,.82,.66],[-2.18,.77,.52]]) {
    rosette(w,[x,y-.17,z],.47,"365837",13);
    const base=[x,y-.17,z];
    blossom(w,[x,y,z],.216,"d34e6b",20,base);
    blossom(w,[x+.12,y+.071,z+.02],.144,"f791a0",10,shift(base,.014,.017,0));
  }
  for(const [x,z,r] of [[-2.17,-.61,.48],[-1.72,1.31,.38],[-.71,.18,.43],[-.51,-.57,.43],
    [.88,-1.10,.43],[1.59,-.71,.67],[2.07,-.08,.46],[1.92,.53,.36],[1.93,1.08,.31],
    [1.16,1.7,.29],[-1.03,1.79,.32],[-.23,-1.27,.43],[.45,-1.49,.36]]){
    w.rock(x,z,[r*1.16,r*.85,r],w.pick(["736c5e","85877b","636b63","77776c"]));
    if(z<1.18)rosette(w,w.at(x-.12,z,r*1.02),.19,"899737",10,true);
  }
  streamlet(w,[.32,.305,-1.36],[.29,-.063,-.66],.48,17);
  w.detail(4781,()=>{
    for(const [j,r] of [[1,.316],[2,.21],[4,.23],[6,.257],[7,.317]]){
      const p=shift(bough[j],0,.123-j*.006,.06);
      fern(w,p,r,6,["697932","9b9f36","637332","82933d"],false);
    }
    for(let i=0;i<34;i++){
      const j=floor(w.rand(0,bough.length-1));
      const p=shift(blend3(bough[j],bough[j+1],w.seed()),0,-.087,.044);
      const len=w.rand(.05,.347);
      const tendril=quadraticBezier(p,shift(p,-.092,-.45*len,.056),shift(p,.041,-len,.029),6);
      line(m,tendril,[.012,.011,.01,.008,.006,.004,.002],w.pick(["6d7526","716128","6e8029"]),mat.leaf,3,.067);
      for(let k=1;k<6;k++) {
        const base=tendril[k];
        const leaf=shift(base,(k%2===0?-1:1)*w.rand(.018,.059),-w.rand(.024,.057),.03);
        blade(m,base,leaf,.0098,w.pick(["798733","94a42d","5d7426"]),.011,.74,.094);
      }
    }
    // A second, cooler layer of tiny leaves is visible through the arch.
    for(const [x,z,h] of [[-1.01,-1.63,1.287],[-.318,-1.876,1.097],[.23,-1.893,.923],[.84,-1.716,.86],[1.432,-1.487,.844]]){
      const base=w.at(x,z);
      const end=shift(base,.174,h,-.073);
      const stem=timber(m,[base,shift(base,.01,h*.44,.097),end],[.049,.03,.008],"766348",{steps:7});
      for(let i=0;i<6;i++){
        const mark=beginSpray(w);
        const joint=stem[Math.round((.42+.098*i)*(stem.length-1))].p;
        const tip=polar(joint,i*2.41,.16,.181+.066*cos(i*3.33));
        const twig=timber(m,[joint,shift(blend3(joint,tip,.47),-.025,-.032,.019),tip],[.014,.009,.004],"716c50",{parent:stem});
        crown(w,tip,[.259,.165,.231],w.pick(["87996d","758961","586f53","536746"]),48,{leaf:.119,open:true,wide:.31,base:bud(twig,1)});
        mark(joint,.32,"bough");
      }
    }
  });
  w.scatter(142,()=>true,silverStone,.028,.16);
  const leaf=w.at(-.99,.99,.23);
  leaf[1]=max(.68,leaf[1]);
  rod(m,w.at(-1.23,.80),leaf,.024,"647428",mat.leaf);
  const pad=(u,v)=>{
    const a=u*TAU;
    const t=1-v,dx=.316*cos(a)*t,dz=.252*sin(a)*t;
    return shift(leaf,dx,.054-.061*t*t+.047*dz-.077*abs(dz)+.013*t*sin(7*a),dz);
  };
  const padStart=m.count;
  surface(m,95,14,(u,v)=>{
    const ribs=cos(12*TAU*u+.041*sin(3.17*v)),pool=smooth(.14,.018,v);
    const point=pad(u,v);
    point[1]-=.0036*(1-v)*(1-ribs);
    const wax=tint("4c642b","a8b952",.382+.379*v+.163*sin(3*TAU*u)+.119*ribs);
    const c=tint(wax,"83902d",.62*pool);
    return {p:point,c,n:v>.96?UP:null};
  },mat.leaf,true);
  const leafCount=m.count-padStart;
  for(let k=0;k<12;k++){
    const vein=(u,v)=>{
      const loc=pad(u,v);
      loc[1]+=.0012-.0036*(1-v)*(1-cos(12*TAU*u));
      return loc;
    };
    const path=Array.from({length:10},(_,j)=>vein(k/12,(j+.16)/9.324));
    line(m,path,path.map((_,j)=>.00051+.000179*j),"baba58",mat.leaf,5);
    for(let j=0;j<5;j++)for(const sign of [-1,1]){
      const v=.203+.119*j;
      const branch=Array.from({length:6},(_,i)=>vein((k+.467*sign*i/5)/12,v-.149*i/5));
      line(m,branch,[.00082,.00071,.00053,.00047,.00034,.00012],"adb350",mat.leaf,3);
    }
  }
  const [x,,z]=leaf;
  const support=walkingSurface(w,x-.36,z-.31,x+.36,z+.31,
    [{data:m.data.subarray(padStart*STRIDE),count:leafCount}]);
  frog(w,leaf,.628,-.52,support);
  w.onStir.push(()=>w.ripple(.11,.96));
  w.stonesAt([[-.68,1.53,.199],[1.69,1.29,.212],[-1.93,.96,.184],[.47,1.77,.146],[2.43,.33,.143]]);
  for(const [x,z,s] of [[-1.98,.71,.59],[-2.17,.21,.50],[-.76,-.74,.47],[1.26,-.61,.44],[2.11,.74,.55],[1.56,1.44,.43]])fern(w,w.at(x,z),s,8);
  meadow(w,325,(x,z,y)=>y>.025,greens,.085,.31);
  insect(w,"dragonfly",[.79,.22,.51],.27);
  falling(w,[-.1,2.85,.06],7,.075,["c4b750","ab782f","d69145"],1.7,2.8);
  return w;
};

paintings[1]=function birchWater() {
  const channel=z=>.31+.45*sin(2*z+.18);
  const w=buildView(1,{
    height:(x,z)=>-.28+.50*smooth(.68,1.23,abs(x-channel(z))-.17*z)+.19*smooth(0,1.91,-z)+.048*fnNoise(x*2,z*3),
    ground:(x,z,h)=>tint("aaa17e","946833",smooth(-.07,.24,h)),
    waterTint:["6b8592","2a4c64"],mist:.40,chop:.61,drift:1.2
  });
  for(const [x,z,h] of [[-1.56,-1.07,2.74],[-.88,-1.66,2.98],[.57,-1.7,2.52],[1.03,-1.59,3.14],[1.52,-1.18,2.66],
    [2.26,-.49,2.21],[2.38,.11,1.66],[-2.12,-.73,1.96]]) {
    conifer(w,x,z,h,w.pick(["b5632a","cc8233","ad5320","ba803a"]),{sparse:true,width:.20});
  }
  for(const [x,z,h,lean] of [[-1.74,.3,2.83,.39],[-1.24,.16,3.11,.49],[-.81,-.17,2.59,.44],[-1.96,.92,2.21,.05]]){
    const p=w.at(x,z,-.035),q=shift(p,lean,h,-.15);
    const stem=birch(w,p,q,.098);
    for(let j=0;j<9;j++){
      const u=j/9,a=j*2.399+.36*sin(4.71*j+lean*12)+x*3.61;
      const from=(x===-.81?.497:.344)+u*(x===-.81?.463:.611);
      const joint=stem.center(from);
      const length=w.rand(.394,.667)*(1.-.437*u);
      const tip=polar(joint,a,w.rand(.215,.452)+.13*u,length);
      // A pale proximal branch, then two much slimmer brown, alternating
      // laterals. Lower growth bends outwards. The leader remains distinct.
      const sweep=.129*sin(j*4.71+lean*7.);
      const elbow=polar(joint,a+sweep,(.429+.061*cos(x+j))*(tip[1]-joint[1]),.35*length);
      const shoulder=polar(joint,a-sweep*.343,(.828+.111*sin(2.74*j))*(tip[1]-joint[1]),.703*length);
      const r=(.036-.024*u)*(.947+.126*sin(j*2.27+x));
      const arm=timber(w.green,[joint,elbow,shoulder,tip],[r,r*.684,r*.384,r*.183],"986849",
        {material:mat.birch,parent:stem.support,grooves:.687,steps:6});
      for(const sign of [-1,1]){
        const origin=bud(arm,sign===-1?.293:.647);
        const angle=a+sign*(1.023+.167*cos(j*3.6));
        const fork=polar(origin.p,angle,.093+.076*cos(j*3.2+sign),length*(sign>0?.486:.609));
        const side=shoot(w.green,origin,fork,r*.389,"825437",{bend:.35,curl:.197*sign,tip:.196,steps:7});
        if((j+sign)%3===0){
          crown(w,fork,[.229,.136,.203],"ca852a",24,{leaf:.096,wide:.349,open:true,base:bud(side,1),kind:"birch"});
        }else{
          for(let k=0;k<7;k++){
            const root=bud(side,.184+.131*k);
            const point=polar(root.p,angle+(k%2?-1:1)*.912,-.029+.039*sin(k*2.181+j),.106);
            liveLeaf(w,root.p,point,.034,k%2?"cda132":"cd872a",.013,-.92+k*.305,.19,"heart",root.wind);
          }
        }
      }
      crown(w,tip,[.413,.269,.349],w.pick(["e19523","df9f24","e67921","d69939"]),61,
        {leaf:.113,wide:.357,base:bud(arm,1),kind:"birch"});
    }
    if(x===-.81){
      spottedWoodpecker(w,p,q,.098);
    }
  }
  for(const p of [[2.29,.61,.34],[-1.28,1.36,.46],[-2.36,-.19,.36],[1.49,-.47,.38],[1.02,-.96,.33]]){
    bush(w,...p,w.pick(autumn));
  }
  const logA=w.at(-.99,.57,.124),logB=w.at(1.89,1.29,.119);
  birch(w,logA,logB,.141,true);
  const fork=blend3(logA,logB,.43);
  rod(w.green,fork,shift(fork,.15,.31,-.1),.047,"98846d",mat.birch,7,.021);
  w.stonesAt([[-.66,1.42,.221],[1.96,.90,.18],[-1.56,1.32,.191],[1.31,1.69,.213],[.05,1.81,.134]]);
  w.scatter(201,()=>true,["8a7661","aa8561","82776c","b99875"],.03,.221);
  meadow(w,268,(x,z,y)=>y>.02,["a77f2e","7f7a33","b45224","c17a31"],.09,.29);
  for(let i=0;i<164;i++){
    const x=w.rand(-2.21,2.2),z=w.rand(-1.76,1.83);
    if(w.radius(x,z)>.96)continue;
    const p=w.at(x,z,.02);p[1]=max(.014,p[1]);
    const angle=w.rand(0,TAU),len=w.rand(.055,.106),color=w.pick(autumn);
    if(i%3===2)inkLeaf(w.green,p,len*1.12,color,angle,.17,.067,2);
    else blade(w.green,p,polar(p,angle,.01,len),.026,color,.012,.31,.07,mat.leaf);
  }
  falling(w,[-.57,3.19,.24],19,.103,autumn,1.57,3.2);
  w.onStir.push(()=>w.ripple(.46,1.03));
  return w;
};

paintings[2]=function tidalRoots(){
  const w=buildView(2,{
    height:(x,z)=>-.13+.25*gauss(x,z,-.78,1.62,1.65,.56)+.18*gauss(x,z,.87,-.54,1.17,.51)
      +.11*gauss(x,z,-1.55,-1.01,.63,.74)+.042*fnNoise(x*2.9,z*2.88),
    ground:(x,z,h)=>tint("967f65","ceaf7e",smooth(-.03,.19,h)),
    mud:"91704c",waterTint:["65c6b3","287b75"],chop:.31,drift:.7
  });
  const m=w.green;
  // Select an outward-facing axil with a clear drop below the leaf pair.
  // A developing propagule hangs by the calyx. Its tip swings less than a
  // thin blade and inherits the movement of the attachment at the top.
  function propagule(nodes,a,s,phase){
    const outward=[cos(a),-.23,sin(a)];
    let best=null,rank=-Infinity;
    for(let i=0;i<nodes.length;i+=2){
      const axil=nodes[i],p=axil.p;
      const score=dot(p,outward)+.061*sin(25*p[0]+p[1]*19);
      if(score>rank){rank=score;best=axil;}
    }
    if(!best)return;
    const {p,wind}=best;
    const f=wind+.017;
    const top=polar(p,a,-.076*s,.046*s);
    line(m,quadraticBezier(p,polar(p,a,-.017*s,.054*s),top,7),
      .0046*s,"9c9045",mat.leaf,7,f,wind);
    for(let i=0;i<4;i++){
      const angle=a+i*TAU/4;
      const mid=polar(top,angle,-.012*s,.014*s);
      const tip=polar(top,angle,-.002*s,.032*s);
      line(m,[top,mid,tip],[.003*s,.0076*s,.001*s],i%2?"beaa50":"c8b66b",mat.leaf,6,f,f);
    }
    ellipsoid(m,shift(top,0,-.018*s,0),[.019*s,.026*s,.019*s],"81572b",mat.leaf,a,10,7,f);
    const length=(.492+.081*sin(phase*3.467))*s;
    const axis=[],thickness=[];
    for(let i=0;i<=16;i++){
      const u=i/16;
      const bow=.032*s*sin(u*3.14159);
      axis.push(shift(top,u*.036*s*cos(phase)+bow*cos(a),-.033*s-u*length,
        u*.063*s*sin(phase)+bow*sin(a)));
      thickness.push(s*(.0073+.0068*smooth(.02,.79,u))*(1.-.81*smooth(.91,1,u)));
    }
    line(m,axis,thickness,phase%2>.9?"8fa852":"739445",mat.leaf,9,f+.095,f);
  }
  function mangrove(x,z,scaleTree,lean) {
    const s=scaleTree;
    const hip=[x,.86*s,z],shoulder=shift(hip,lean,.55*s,0);
    const stem=timber(m,[[x,.27,z],hip,shift(hip,lean*.75,.27*s,0),shoulder],
      [.054,.161,.135,.077].map(r=>r*s),"764128",{steps:6});
    const trunkColor=["724533","7e5036","563e30","855539"];
    for(let i=0;i<14;i++){
      const a=i*2.3996+.311*sin(2*i+lean*46),r=w.rand(.46,1.48)*s;
      const lift=w.rand(-.21,.37)*s;
      const stage=lift<0?lift/(hip[1]-.27):lift/(.27*s);
      const start=bud(stem,(1+stage)/3).p;
      const end=polar([x,0,z],a,-.155,r);
      const bend=sin(i*3.756+x*1.378-z*5.3);
      const bow=polar(hip,a+.392*bend,w.rand(-.118,.396)*s,r*(.73+.27*bend));
      const roots=quadraticBezier(start,bow,end,9).map((p,k)=>{
        const d=s*.061*sin(k*.759+bend)*sin(Math.PI*k/9);
        return shift(p,d*cos(a+.72),d*.49,d*sin(a+.72));
      });
      const base=w.rand(.032,.067)*s;
      const paint=w.pick(trunkColor);
      const prop=timber(m,roots,roots.map((p,k)=>base*(1.05-k*.058)),paint,{steps:2,grooves:.64,parent:stem});
      for(let j=0;j<2;j++){
        const root=bud(prop,(4+j*2)/9).p;
        const joint=polar(root,a+1.91-j*3.44,-.131,s*w.rand(.167,.469));
        const foot=polar(joint,a+j*.65,0,s*.15);foot[1]=min(-.124,w.y(foot[0],foot[2])-.054);
        const fine=quadraticBezier(root,joint,foot,13);
        line(m,fine,fine.map((p,k)=>s*mix(.031,.017,smooth(0,1,k/13))),paint,mat.wood,6);
      }
      for(let j=0;j<6;j++) {
        const node=bud(prop,(6.11+1.87*w.seed())/9);
        const angle=w.rand(0,TAU);
        const radial=normalize(cross(node.dir,[cos(angle),0,sin(angle)]));
        const r=(.009+.004*sin(3.45*j+1.721*i))*s;
        ellipsoid(m,add(node.p,scale(radial,node.r*.929)),[r,r*1.383,r*.933],
          w.pick(["b3a685","bdb796","998569"]),mat.rock,0,7,4);
      }
    }
    // Rising, separate scaffold branches share a load-bearing trunk.
    // Paired daughter branches sit further out along alternating levels.
    for(let i=0;i<5;i++){
      const joint=bud(stem,[.409,.532,.694,.851,1][i]);
      const a=i*2.399+lean*2.57;
      const spread=w.rand(.396,.819)*s*(i===4?.483:1);
      const end=polar(shoulder,a,w.rand(.372,.639)*s+(i===4?.351*s:0),spread);
      const turn=polar(blend3(joint.p,end,.362),a+.87,-.067*s,.09*s);
      const elbow=polar(blend3(joint.p,end,.741),a-.69,-.148*s,.083*s);
      const wide=min(.076*s,joint.r*.698);
      const arm=timber(m,[joint.p,turn,elbow,end],[wide,wide*.788,wide*.482,wide*.149],
        "6b412a",{parent:stem,steps:6});
      const hue=w.pick(["345c36","517438","628536","386636","758b2f"]);
      crown(w,end,[.401*s,.325*s,.43*s],hue,71,{leaf:.211*s,wide:.337,base:bud(arm,1),kind:"mangrove"});
      for(let j=0;j<2;j++){
        const node=bud(arm,.307+.246*j);
        const b=a+(j===0?1.27:-1.161);
        const tip=polar(node.p,b,w.rand(.228,.482)*s,w.rand(.308,.541)*s);
        const branch=shoot(m,node,tip,.031*s,"744933",{bend:-.303,tip:.281,wind:.038,seek:.119*s});
        const tipNode=bud(branch,1);
        const leaves=crown(w,tipNode.p,[.367*s,.257*s,.321*s],tone(hue,.882+j*.207),44,
          {leaf:.199*s,wide:.32,base:tipNode,kind:"mangrove"});
        if(i<4 && j===(i%2))propagule(leaves,b,s,lean*11+i);
      }
    }
  }
  mangrove(-1.36,-.58,.78,-.17);
  mangrove(.79,-.84,.91,.24);
  mangrove(-.27,.03,1.18,.06);
  for(let i=0;i<125;i++){
    const x=w.rand(-2.41,2.35),z=w.rand(.34,1.94);
    const p=w.at(x,z);
    if(p[1]<.032 || w.radius(x,z)>.92) continue;
    const s=w.rand(.012,.034);
    ellipsoid(w.solid,p,[s,.65*s,s],"98714b",mat.earth,0,6,3);
  }
  const hol=w.at(-.77,1.65,.002);
  ellipsoid(w.solid,shift(hol,0,0,-.037),[.101,.015,.081],"553d2e",mat.wood,0,12,4);
  fiddler(w,hol,.66);
  fiddler(w,w.at(.19,1.68),.4,2.6);
  w.focus(...shift(hol,0,.107,0),3.15);
  w.onStir.push(()=>w.ripple(.47,1.43,.67));
  w.stonesAt([[-1.52,1.18,.152],[1.43,1.09,.186],[2.08,.49,.168],[.61,1.59,.138],[-1.96,-.22,.144]]);
  w.scatter(91,(x,z,y)=>y>-.072,["a58961","b39b78","797865"],.025,.091);
  return w;
};

paintings[3]=function bambooWalk() {
  const path=z=>.21+.45*sin(1.63*z-.60);
  const w=buildView(3,{
    height:(x,z)=>.076+.36*smooth(1.53,-2.03,z)+.23*smooth(.52,1.39,abs(x-path(z)))
      +.08*fnNoise(x*2.14,z*2.02),
    ground:(x,z)=>tint("a46643","616831",smooth(.52,.93,abs(x-path(z)))),
    mist:.51
  });
  for(let j=0;j<16;j++){
    const z=-2.03+j*.273,x=path(z);
    for(const side of [-1,1]){
      const p=w.at(x+side*.281,z,.001);
      const color=w.pick(["ab7051","ac6d52","b48168","c28b6e","a7795d"]);
      crag(w,w.solid,p,[.331,.064,.17],color,{angle:-.20*cos(z*1.63),sides:11,rows:4,rough:.082,exponent:.41,m:mat.stonework});
    }
  }
  for(let i=0;i<36;i++){
    const z=w.rand(-1.77,1.72),side=i%2?1:-1;
    const x=path(z)+side*w.rand(.98,2.48);
    if(w.radius(x,z)>.935 || (z>.56 && x> -1.58 && x<1.65))continue;
    const h=w.rand(2.27,3.48)-.28*max(0,z);
    bamboo(w,x,z,h,-side*w.rand(.36,1.09),w.pick(["506530","67803c","7d8b32","477048","8b9137"]));
  }
  for(const [x,z,s] of [[-1.91,.14,.44],[-1.22,.71,.38],[1.27,-1.28,.41],[1.65,1.11,.40],[2.15,.34,.36],[-.83,-.54,.29]]) {
    w.rock(x,z,[s*1.1,s,s],"7c8066");
    fern(w,w.at(x+.06,z+.17,s*1.11),s*1.04);
  }
  const b=[-.69,1.71,1.27];
  redBilledLeiothrix(w,b);
  w.stonesAt([[-.48,1.67,.207],[1.39,1.44,.176],[-.51,.29,.14],[1.02,-.69,.16],[-1.65,1.12,.199]]);
  w.scatter(102,(x,z)=>abs(x-path(z))>.67,silverStone,.026,.154);
  meadow(w,407,(x,z)=>abs(x-path(z))>.61,["53703d","4d6331","8f9844","79943d"],.12,.38);
  for(let i=0;i<99;i++){
    const z=w.rand(-1.91,1.87),p=w.at(path(z)+w.rand(-.8,.8),z,.067);
    const q=polar(p,w.rand(0,TAU),0,w.rand(.08,.17));
    blade(w.green,p,q,.022,w.pick(["d1b95d","c58c2c","9a8a33"]),.016,.07,.07,mat.bloom);
  }
  falling(w,[.06,3.29,.12],19,.147,["ae9a2b","ce9533","a8892c"],1.46,3.1);
  return w;
};
