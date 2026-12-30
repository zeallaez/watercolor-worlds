"use strict";

// Each animal is made from small local meshes. +X points along the beak or nose.
// Short actions are triggered by a tap, a falling stone or turning to the field note.
function critter(w,p,s,move) {
  const a=w.actor(p,move);
  const m=a.mesh;
  function ball(x,y,z,rx,ry,rz,c,flex=0){
    ellipsoid(m,scale([x,y,z],s),scale([rx,ry,rz],s),c,mat.bird,0,10,6,flex*s);
  }
  function limb(points,r,c,motion=0){
    line(m,points.map(v=>scale(v,s)),Array.isArray(r)?r.map(v=>v*s):s*r,c,mat.bird,6,motion*s);
  }
  function flap(points,c,amplitude=1) {
    const n=normalize([0,1,.3]);
    for(const [x,y,z,weight] of points)m.vertex([x*s,y*s,z*s],n,rgb(c),mat.bird,s*amplitude*weight);
  }
  return {a,ball,limb,flap};
}
function flyer(w,kind,p,s,path,phase=0) {
  const isBat=kind==="bat",white=kind==="gull",swift=kind==="swift";
  const primary=white?"d8dee0":isBat?"33222c":"222836";
  const secondary=white?"68798a":isBat?"866043":"475164";
  const {a,ball,limb,flap}=critter(w,p,s,(self,t,age,gust)=>{
    const u=t+phase;
    const q=path(u,gust),next=path(u+.028,gust);
    self.p=q;
    self.yaw=Math.atan2(q[2]-next[2],next[0]-q[0]);
    self.tilt=(isBat?.48:.33)*sin(u*2.14);
    self.roll=clamp((next[1]-q[1])*8,-.31,.31);
    const rate=isBat?19:swift?14:white?6:15;
    self.beat=.16+sin(u*rate)*(isBat?.76:mix(.053,.661,smooth(-.4,.45,sin(u*2.7))));
  });
  ball(.006,.008,0,isBat?.187:.235,isBat?.096:.077,.074,primary);
  ball(.169,.037,0,.084,.071,.071,white?"f0ece1":primary);
  if(white){
    ball(.161,.069,0,.098,.052,.083,"292d39");
    ball(.016,-.024,0,.192,.059,.077,"f4f1e3");
  }
  if(!isBat)limb([[.207,.033,0],[white?.371:.304,.014,0]],[.037,.002],white?"c76c2b":primary);
  else ball(.204,.034,0,.066,.051,.058,"835236");

  for(const d of [-1,1]){
    ball(.202,.052,d*.064,.017,.019,.013,"151820");
    ball(.207,.057,d*.074,.005,.005,.004,"f4d9a0");
    if(isBat){
      limb([[.171,.044,.039*d],[.167,.135,.091*d],[.145,.177,.102*d]],[.045,.027,.004],primary);
      limb([[.194,.042,.047*d],[.173,.15,.103*d]],[.022,.003],"af7951");
    }

    // Flex is distance from the shoulder, eased across the wrist. Both the
    // pigment and the raised bars on the wing share that local coordinate.
    const wingPoint=(u,v)=>{
      const wrist=.427;
      const elbow=min(1,u/wrist);
      const f=max(0,(u-wrist)/(1-wrist));
      const chord=pow(1-u,.64);
      const sweep=swift?.564:isBat?.407:white?.44:.481;
      const reach=swift?.872:white?.871:isBat?.747:.759;
      const fore=.088+.061*sin(elbow*1.82)-sweep*pow(f,1.28);
      const span=(.274+.036*elbow-.021*sin(u*TAU))*pow(1-f,.714);
      const scallop=isBat?.085*abs(sin(4*Math.PI*u)):.016*abs(sin(14*Math.PI*u));
      const aft=fore-span*(1.-3.2*scallop);
      const x=mix(fore,aft,v);
      const y=.006+.092*sin(u*2.79)+.033*sin(v*Math.PI)*chord
        +(isBat?.021:.012)*sin(u*Math.PI*2.86)-.038*v*chord;
      const flex=(.52*u+.48*u**1.43)*(isBat?.786:.822);
      return [x,y,d*reach*u,flex];
    };
    surface(a.mesh,isBat?32:42,6,(u,v)=>{
      const p=wingPoint(u,v);
      const t=isBat?.21+.35*sin(v*3.142):smooth(.58,.89,u)+.033*sin(v*19.1);
      const shade=tint(primary,secondary,clamp(t));
      const lobe=abs(sin(u*Math.PI*(isBat?4:14)));
      let c=tone(shade,.791+.139*lobe+.17*(1-v));
      if(white)c=tint(c,"f7f5e7",.51*(1-smooth(.23,.81,u))+.172*pow(1-v,2));
      if(isBat)c=tint(c,"ae7450",.22*(1.-lobe));
      return {p:scale(p.slice(0,3),s),flex:p[3]*s,c};
    },mat.bird);
    const quill=(a,b,weight,c)=>{
      const left=wingPoint(a,.037),right=wingPoint(b,.968);
      const mid=wingPoint(mix(a,b,.54),.55);
      mid[1]+=.0045;
      flap([left,mid,[mid[0]+.004,mid[1]+.005,mid[2]+weight*d,mid[3]]],c);
      flap([mid,right,[mid[0]+.004,mid[1]+.005,mid[2]+weight*d,mid[3]]],c);
    };
    if(isBat){
      for(const tip of [.026,.249,.491,.747,.977])quill(.423,tip,.018,"ba874e");
    }else{
      for(let j=0;j<9;j++)quill(.354+.047*j,.335+.075*j,.011,
        white?(j>5?"535e72":"a8b3b8"):j%2?"353845":"606270");
    }
    const length=white?.528:swift?.404:isBat?.226:.591;
    const spread=isBat?.071:white?.116:.131;
    const end=[-length,.061,d*spread,.052],cut=[isBat?-.203:-.231,.024,0,.011];
    const base=[-.079,.008,0,0],fan=[-.258,.037,.083*d,.019];
    flap([base,fan,cut],primary);flap([fan,end,cut],white?"afb9c3":primary);
    flap([end,fan,[-.262,.035,d*.068,.021]],white?"77899a":secondary);
  }
  if(kind==="swallow")ball(.148,-.012,0,.091,.039,.072,"ba5031");
  return a;
}
function fiddler(w,p,s=.56,phase=0){
  const {a,ball,limb}=critter(w,p,s,(self,t,age)=>{
    const k=sin(t*1.37+phase);
    const hide=smooth(0,.45,age)*(1-smooth(1.36,2.48,age));
    const x=p[0]+k*.077,z=p[2]-hide*.074;
    self.p=w.at(x,z,-hide*s*.52+.007*abs(sin(17*t)));
    self.yaw=-1.3+.17*sin(t*2.2);
    self.roll=.041*sin(7*t);
    self.beat=.77*pow(max(0,sin(t*4.3+phase)),2);
  });
  surface(a.mesh,22,11,(u,v)=>{
    const theta=u*TAU,t=2*v-1,span=pow(max(.00001,1-t*t),.38);
    const x=.153*sgnPow(cos(theta),.72)*span,y=.157+.093*t;
    const z=.241*sgnPow(sin(theta),.67)*span*(1+.981*x);
    const c=tint("92301c","d15b2a",.5+.35*t+.14*cos(4*theta));
    return {p:scale([x,y,z],s),c};
  },mat.bird,true);
  for(let k=0;k<11;k++){
    const x=.023+.067*sin(k*3.743),z=.132*cos(k*2.35);
    const y=.242-.32*x*x-.635*z*z;
    ball(x,y,z,.017,.006,.011,k%2?"863329":"e17b37");
  }
  for(const d of [-1,1]){
    for(let i=0;i<4;i++){
      const x=i*.075-.137;
      const begin=a.mesh.count;
      const elbow=[x*1.48,.171,(.289-.016*abs(i-1))*d];
      const knee=[x*1.81,.096,(.331+.018*(i%2))*d];
      limb([[x,.134,.131*d],elbow,knee],[.023,.021,.014],"b64223");
      ball(...elbow,.022,.024,.018,"d16929");
      limb([knee,[x*1.93,.006,(.382-.011*(i%2))*d]],[.016,.003],"7b2a19");
      for(let j=begin;j<a.mesh.count;j++){
        const k=j*STRIDE;
        a.mesh.data[k+10]=s*(i%2?.026:-.026)*max(0.,1.-a.mesh.data[k+1]/(.116*s));
      }
    }
    limb([[.102,.176,.095*d],[.142,.267,.096*d]],.011,"b85427");
    ball(.145,.267,.096*d,.027,.034,.027,"2c211b");
    ball(.164,.281,.1*d,.009,.009,.009,"f5dab2");
    limb([[.121,.211,.19*d],[.145,.21,.127*d],[.163,.192,.026*d]],
      [.009,.013,.006],"d87830");
  }
  // The large outer chela closes inward across the carapace. Flex the
  // joint, palm and tapered fingers together during its signalling wave.
  limb([[.057,.112,.188],[.133,.11,.282],[.219,.163,.243]],[.038,.047,.049],"d7672b",.134);
  ball(.232,.184,.236,.088,.108,.111,"eb8230",.133);
  ball(.295,.178,.231,.034,.074,.071,"feb35b",.134);
  const finger=(point,r,c,tip)=>{
    const begin=a.mesh.count;
    limb(point,r,c);
    const data=a.mesh.data;
    for(let j=begin*STRIDE;j<a.mesh.count*STRIDE;j+=STRIDE)
      data[j+10]=s*mix(.134,tip,clamp((.211-data[j+2]/s)/.207));
  };
  finger([[.249,.218,.221],[.289,.266,.143],[.297,.258,.063],[.303,.212,.004]],
    [.049,.033,.017,.004],"ffbf68",.179);
  finger([[.239,.151,.222],[.289,.14,.131],[.299,.156,.047],[.302,.191,.008]],
    [.039,.029,.015,.004],"fbd991",.218);
  limb([[.096,.118,-.166],[.171,.084,-.224],[.209,.136,-.188]],[.024,.034,.023],"db6726");
  ball(.217,.133,-.176,.044,.044,.052,"f19649");
  for(const h of [.115,.157])limb([[.219,h,-.176],[.248,h,-.119],[.248,.143,-.077]],
    [.017,.012,.004],"fed387");
  return a;
}
// The two forewings and hindwings share their thorax transform. The
// curving leading edge, camber and tips rotate around a real hinge. Only
// the membranes are translucent, so the body still casts a solid shadow.
function fineWings(w,body,s,dragon){
  const wings=w.actor(body.p,self=>{
    self.p=body.p;self.yaw=body.yaw;self.roll=body.roll;self.tilt=body.tilt;
    self.beat=body.beat;self.rearBeat=body.rearBeat;self.rest=body.rest;
  });
  wings.glaze=true;
  wings.insectBody=body;
  for(const sign of [-1,1])for(const fore of [false,true]){
    const span=dragon?(fore?.565:.534):(fore?.333:.231);
    const root=dragon?(fore?.049:-.029):(fore?.034:-.018);
    const rake=dragon?(fore?.064:-.149):(fore?-.17:-.189);
    const ink=dragon?(fore?"b2d5d6":"d5d9bd"):(fore?"c7d3cc":"c3b695");
    surface(wings.mesh,6,18,(u,t)=>{
      const arc=4*t*(1.-t),v=2*u-1;
      const r=dragon?(fore?.063:.083):(fore?.074:.062);
      const growth=dragon&&!fore?.309+.796*pow(arc,.642):.19+1.13*pow(t,.731);
      const width=r*growth*sqrt(max(0,1.-t*t*t));
      const x=root+rake*t+v*width+(dragon&&!fore?-.029:.012)*arc;
      const y=.041+.013*arc+.217*width*(1.-v*v)+.029*t*t*v;
      const z=sign*(.037+t*span);
      const n=normalize([v*.413-.18*t,.93,-sign*.088*(1.-2*t)]);
      return {p:scale([x,y,z],s),n,c:tint(ink,"fff6d3",.16+.28*t),flex:fore?s:-s,aux:washUV(u,t)};
    },dragon?mat.dragonWing:mat.beeWing);
  }
}

// The first lantern in the Fujian courtyard doubles as an observation point.
// Its body has a fixed length. The pulsating abdomen keeps exactly the flight
// curve used by the distant point light, independently of wing and leg poses.
function lanternBeetle(w,emitter,s,phase,roam){
  const end=[-.336,-.137,0],size=s*1.166;
  const body=w.actor(emitter.p,(self,t)=>{
    const u=t+phase,dx=1.75*roam*cos(u*1.75),dz=-1.28*.65*roam*sin(u*1.28);
    const dy=.047*3.38*cos(u*3.38)+.078*2.1*cos(u*2.1);
    const yaw=Math.atan2(-dz,dx),rise=.213+.526*Math.atan2(dy,.324+hypot(dx,dz));
    const roll=.198*sin(u*2.153);
    const rot=heading(yaw,rise,roll);
    const center=subtract(emitter.p,scale(rotateVector(end,rot),size));
    setPart(self,center,rot,size);
    self.beat=.258+.733*sin(t*28.961+phase);
    self.rearBeat=emitter.stretch;
  });
  const shell=body.mesh;
  const oval=(p,r,c,material=mat.horn)=>ellipsoid(shell,p,r,c,material,0,15,9);
  const rim="a98a4e",ink="30242d";
  // The light is underneath, a few segments behind the thorax.
  for(let i=0;i<8;i++){
    const u=i/7,span=.128-.057*u*u;
    const x=-.046-.053*i,y=-.016-.117*u*u;
    oval([x,y,0],[.079,span*.686,span],i>=5?"adb35e":i%2?"574033":"312833",mat.bird);
    if(i===5||i===6)oval([x-.004,y-.036,0],[.063,.067,span*1.066],"e9ed77",mat.lantern);
  }
  oval([.048,.009,0],[.159,.103,.136],"38333a",mat.bird);
  oval([.219,.006,0],[.112,.08,.114],ink);
  oval([.166,.073,0],[.158,.083,.157],"b45727",mat.bird);
  oval([.17,.117,0],[.103,.053,.086],"382837",mat.bird);
  for(const d of [-1,1]){
    oval([.278,.016,.079*d],[.049,.054,.047],"221e2a",mat.lens);
    oval([.299,.043,.108*d],[.011,.013,.01],"d2c98e",mat.lens);
    oval([.225,.098,.091*d],[.047,.03,.026],"de833c",mat.bird);
    const feel=quadraticBezier([.29,.01,.062*d],[.435,.207,.106*d],[.574,.077,.243*d],12);
    line(shell,feel,feel.map((_,i)=>.011-.005*i/12),ink,mat.horn,6);
    for(const k of [4,6,8,10,12])oval(feel[k],[.011,.011,.013],k===12?rim:ink);
    for(let j=0;j<3;j++){
      const root=[.123-.084*j,-.043,d*.079],knee=[.172-.162*j,-.136,d*(.161+.019*j)];
      const heel=[.139-.171*j,-.214+.031*j,d*.174],foot=shift(heel,-.074,-.027,.026*d);
      line(shell,[root,knee,heel,foot],[.024,.018,.009,.005],"533333",mat.horn,7);
      oval(knee,[.019,.018,.019],"945231");
    }
    // Curved, lifted wing cases over the beating translucent hindwings.
    const edge=[];
    surface(shell,9,19,(u,t,i)=>{
      const arc=4*t*(1-t),v=2*u-1,band=(.058+.043*arc)*sqrt(max(.0001,1-t**5));
      const p=[.105-.518*t-.043*v*band,.084+.247*t+.033*arc+.33*band*(1-v*v),d*(.068+.19*t+v*band)];
      if(!i)edge.push(p);
      const c=tint("302b39","83735d",.22+.321*sin(u*17)*sin(u*17)+.15*arc);
      return {p,c:i===9?tint(c,"bf935e",.823):c};
    },mat.bird);
    line(shell,edge,.004,"c48c44",mat.horn,5);
  }
  const wing=w.actor(emitter.p,self=>{
    setPart(self,body.p,body.rotation,size);
    self.rearBeat=body.beat;self.rest=0;
  });
  wing.glaze=true;
  for(const d of [-1,1]){
    surface(wing.mesh,8,21,(u,t)=>{
      const arc=4*t*(1-t),v=2*u-1;
      const breadth=(.037+.142*pow(arc,.696))*sqrt(max(.0001,1-t**7));
      const p=[-.018-.21*t+.105*arc+v*breadth,.041+.056*arc+.049*(1-v*v)*arc+.092*v*t,d*(.037+t*.721)];
      const n=normalize([v*.512,.97,d*.042]);
      return {p,n,c:tint("868baa","fff9cb",.18+.38*t),flex:-1,aux:washUV(u,t)};
    },mat.beeWing);
  }
  body.fireflyPart=wing.fireflyPart=emitter;
  emitter.beetle=body;
  w.lanternStudy={body,wing,emitter,end,zoom:clamp(3.98/size,27,58)};
}

function insect(w,kind,p,s,phase=0,roam=.33,flowers=null) {
  const dragon=kind==="dragonfly",fire=kind==="firefly";
  if(fire){
    const a=w.actor(p,(self,t,age,gust)=>{
      const u=t+phase;
      const height=sin(u*3.38)*.047+.13+.078*sin(u*2.1)+gust*.16;
      self.p=shift(p,roam*sin(u*1.75),height,roam*.65*cos(1.28*u));
      self.stretch=.62+.52*sin(u*4.1)+.86*(w.evening||0)+1.21*gust;
    });
    a.lightOnly=true;
    if(w.id===19&&!w.lanternStudy)lanternBeetle(w,a,s,phase,roam);
    ellipsoid(a.mesh,[0,0,0],[.117*s,.116*s,.117*s],"f5c055",mat.lantern,0,6,3);
    ellipsoid(a.mesh,[0,.013*s,.037*s],[.088*s,.088*s,.088*s],"fff6ab",mat.glint,0,6,3);
    return a;
  }
  const {a,limb}=critter(w,p,s,(self,t,age,gust)=>{
    const u=t+phase;
    // The displayed cadence is deliberately slowed to read on a 30 Hz
    // drawing. Counter-stroke in hover, approach synchrony on a dart.
    if(dragon){
      const v=1.165*u+.452*sin(2.353*u);
      const speed=clamp(.525+.484*cos(2.353*u));
      const h=.169+.035*sin(2.13*u)+.021*sin(3.1*u)+.134*gust;
      const theta=.747*v;
      self.p=shift(p,roam*sin(2*theta),h,roam*.578*cos(theta+.271));
      let dx=2.*cos(2*theta),dz=-.578*sin(theta+.271);
      if(self.survey){
        self.canopy??=self.survey();
        self.p[1]=max(p[1],self.canopy(theta)+.036)+h;
      }
      if(self.stream){
        const z=p[2]+roam*cos(theta);
        self.p[2]=z;
        self.p[0]=self.stream(z)+.139*sin(theta);
        dz=-roam*sin(theta);
        dx=.139*cos(theta)+dz*(self.stream(z+.01)-self.stream(z-.01))*50;
      }
      self.yaw=Math.atan2(-dz,dx);
      self.tilt=-.248*speed*sin(1.494*v);
      self.roll=.047*cos(u*3.1)-.134*speed+.117*gust;
      const beat=36.3*u+.35*sin(6.94*u);
      self.beat=.153+(.398+.205*speed)*sin(beat);
      self.rearBeat=.071+.481*sin(beat+mix(2.81,.456,speed));
      self.rest=0;
    }else{
      const flight=u*.287,cycle=floor(flight),t0=flight-cycle;
      const travel=smooth(.316,.976,t0),height=sin(Math.PI*travel);
      const extend=smooth(.237,.499,t0)*(1.-smooth(.81,1,t0));
      const heading=.552+1.489*(cycle+travel);
      const from=flowers?flowers[cycle%flowers.length]:p;
      const to=flowers?flowers[(cycle+1)%flowers.length]:p;
      const home=blend3(from,to,travel),lift=height*(.137+.043*cos(3.2*u))+.113*gust;
      const v=heading-1.41*height;
      const reach=height*roam-.145*s;
      const rock=.061*sin(4.271*u);
      self.p=shift(home,reach*cos(v),s*.217+lift+.01*abs(rock),-reach*sin(v));
      self.yaw=heading+.28*height+rock;
      self.roll=mix(-.43+.073*sin(10.*u),.086,extend);
      self.tilt=height*.262*sin(heading);
      self.rest=1.-clamp(extend+gust);
      self.beat=.271+.11*(1.-extend)+mix(.066,.671,1.-self.rest)*sin(58.4*u);
      self.rearBeat=self.beat-.078;
    }
  });
  a.insect=kind;
  const ball=(p,size,c,m=mat.bird)=>ellipsoid(a.mesh,scale(p,s),scale(size,s),c,m,0,13,8);
  if(dragon){
    ball([0,0,0],[.103,.069,.066],"ac301e");
    ball([.127,.012,0],[.058,.044,.058],"b8411d");
    // A narrow black dorsal line follows the segments. Paired red
    // compound eyes meet over the face and catch the same sun as the rice.
    surface(a.mesh,15,50,(u,t)=>{
      const v=u*TAU;
      const r=(.034+.011*exp(-121.*(t-.11)**2)-.016*t)*(.927+.072*cos(t*TAU*10-.93));
      const z=sin(v),y=cos(v);
      const col=y>.98?"53211d":t>.971?"833229":"db4323";
      const toneAt=.92+.185*y-.24*pow(.5+.5*cos(t*TAU*10.),5);
      return {p:scale([-.067-.506*t,.019*sin(t*2.51)+r*y*.811,r*z],s),n:[-.03,y,z],c:tone(col,toneAt)};
    },mat.bird,true);
    for(const d of [-1,1]){
      ball([.134,.038,d*.036],[.044,.047,.042],"8c291d",mat.lens);
      ball([.161,.056,d*.061],[.011,.009,.009],"fbbaa0");
      limb([[-.54,.013,d*.014],[-.577,.008,d*.015],[-.594,.002,d*.023]],[.009,.006,.002],"7e321f");
      limb([[.175,.024,d*.014],[.208,.057,d*.023]],[.004,.001],"442a24");
      for(let j=0;j<3;j++){
        const x=.068-j*.058;
        limb([[x,-.026,d*.028],[x+.024,-.072,d*.076],[x-.028,-.105,d*.048],
          [x-.057,-.099,d*.036]],[.009,.007,.004,.002],"603527");
      }
    }
  }else{
    ball([0,0,0],[.104,.098,.089],"574238");
    ball([.128,-.005,0],[.072,.081,.077],"372921");
    surface(a.mesh,19,42,(u,t)=>{
      const v=TAU*u,y=cos(v),z=sin(v);
      const r=.114*pow(4.*t*(1.-t),.684)*(.914-.208*t);
      const hair=pow(.5+.5*cos(TAU*t*5.134),3)*smooth(.106,.244,t);
      const dye=tint("322422","b68b59",hair*.724);
      return {p:scale([-.042-.248*t,-.044*t+r*y,r*z*.935],s),n:normalize([.81-1.97*t,y,z]),c:tone(dye,.975+.194*y)};
    },mat.bird,true);
    const rng=randomSequence(5739);
    for(let i=0;i<138;i++){
      const phi=TAU*rng(),y=rng()*1.647-.647,l=sqrt(1.-y*y);
      const n=[l*cos(phi),y,l*sin(phi)],center=[n[0]*.102,n[1]*.097,n[2]*.089];
      const a0=add(center,scale(n,.008+.012*rng()));
      const pt=shift(a0,-.016,.005,0);
      a.mesh.tri(scale(center,s),scale(shift(center,.006,0,.005),s),scale(pt,s),
        i%4?"956939":"d2a564",mat.bird,0,n);
    }
    for(const d of [-1,1]){
      ball([.155,.011,d*.056],[.039,.061,.033],"1f1c1e",mat.lens);
      ball([.183,.037,d*.067],[.009,.009,.008],"fff2da");
      limb([[.179,.034,d*.022],[.224,.083,d*.061],[.276,.072,d*.087]],[.009,.006,.002],"32211a");
      for(let j=0;j<3;j++){
        const x=.074-j*.066;
        const foot=[x+.126-.106*j,-.143,d*(.081+.028*j)];
        const knee=[x+.041-j*.052,-.069,d*.111];
        const ankle=[foot[0]-.04,-.119,foot[2]+d*.032];
        limb([[x,-.026,d*.03],knee,ankle,foot,shift(foot,.029,.004,0)],
          [.014,.014,j===2?.023:.01,.006,.003],"483324");
        if(j===2)ball(ankle,[.041,.028,.023],"de9125");
      }
    }
    limb([[.158,-.048,0],[.204,-.091,0],[.223,-.133,0]],[.013,.009,.003],"704629");
  }
  fineWings(w,a,s,dragon);
  return a;
}
function minnow(w,p,s,rx=.4,rz=.28,phase=0) {
  const {a,ball,flap}=critter(w,p,s,(self,t,age,gust)=>{
    const u=phase+t*1.01;
    let x=p[0]+rx*cos(u), z=p[2]+rz*sin(u);
    for(const r of w.rings) {
      const seconds=w.now-r.at;
      const d=hypot(x-r.x,z-r.z);
      if(d<.88 && seconds<2.8){
        const push=smooth(.02,.30,seconds)*(1.-smooth(.39,2.8,seconds))*(.88-d)*.31/max(.022,d);
        x+=(x-r.x)*push;z+=(z-r.z)*push;
      }
    }
    self.yaw=Math.atan2(-rz*cos(u),-rx*sin(u))+.06*sin(u*12);
    const dx=s*cos(self.yaw),dz=-s*sin(self.yaw);
    const y=p[1]+.011*sin(u*2.7);
    const bottomAt=(px,pz)=>{
      let bottom=-.43;
      // Follow the bottom under head, belly and tail, including submerged
      // logs. Both free pebbles and the rigid scenery can divert a minnow.
      for(const u of [-.396,-.239,-.116,0,.154,.291]){
        const a=px+dx*u,b=pz+dz*u;
        bottom=max(bottom,w.collision.deck(a,b));
        if(bottom>-.064)return bottom;
        for(const stone of w.stones){
          const [sx,sy,sz]=stone.position;
          if(sy-stone.radius>.0 || sy+stone.radius<y-.037)continue;
          const r=stone.radius+.032;
          if((sx-a)**2+(sz-b)**2<r*r)return .1;
        }
      }
      return bottom;
    };
    // First shorten the excursion toward its sheltered home. A movable
    // stone can block the home too, so also search to either side.
    let bed=bottomAt(x,z);
    const fromX=x,fromZ=z;
    for(let k=1;bed>-.064 && k<=12;k++){
      x=mix(fromX,p[0],k/12);z=mix(fromZ,p[2],k/12);
      bed=bottomAt(x,z);
    }
    if(bed>-.064){
      for(let j=1;j<=72;j++){
        const r=.088*sqrt(j),angle=phase+j*2.399963;
        x=p[0]+r*cos(angle);z=p[2]+r*sin(angle);
        bed=bottomAt(x,z);
        if(bed<=-.064)break;
      }
    }
    let room=bed;
    if(w.collision.tailRoom)for(const u of [-.396,-.239,-.116,0,.154,.291]){
      room=max(room,w.collision.tailRoom(x+u*dx,z+u*dz));
    }
    self.p=[x,min(-.029,max(room+.028,y)),z];
    self.hidden=bed>-.064;
    self.beat=(.67+.331*gust)*sin(u*15+1.981*gust);
    self.roll=.096*cos(u*4);
  });
  a.swimSize=s;
  // The slim body, spine and forked tail all flex sideways around the gills.
  surface(a.mesh,12,13,(u,t)=>{
    const x=mix(-.327,.291,t),y=sin(u*TAU),z=cos(u*TAU);
    const h=pow(sin(t*Math.PI),.692)*(.55+.733*t);
    const r=.021*(1.-t)+.059*h;
    let color=tint("c1bc93","475842",smooth(-.591,.529,y));
    color=tint(color,"35473f",.476*(1.-smooth(.036,.235,abs(y-.11))));
    return {p:scale([x,r*y,r*z*.77],s),c:color};
  },mat.bird,true);
  ball(.199,.022,.041,.017,.02,.011,"192222");
  ball(.199,.022,-.041,.017,.02,.011,"192222");
  for(const d of [-1,1]){
    flap([[-.282,0,0,0],[-.408,.082*d,.009,0],[-.353,0,0,0]],"5b614c");
  }
  for(const j of [-1,1]){
    flap([[.089,.037,.034*j,0],[.19,.021,.042*j,0],[.021,.034,.051*j,0]],"b8b58b");
    flap([[.055,0,.04*j,0],[-.04,0,.142*j,.04],[-.11,0,.04*j,0]],"8d8256");
  }
  return a;
}
// The falling blades share the crown's pigments and folded geometry.
// Choose an actual release point after the branches have found clearance,
// then follow a fluttering path only as far as its first contact.
function releasePoint(w,target,seed){
  const mesh=w.canopy,random=randomSequence(seed);
  const material=w.id===18?mat.bloom:w.id===17?mat.fan:mat.foliage;
  let score=Infinity,origin=target;
  for(let j=0;j<815;j++){
    const i=floor(random()*mesh.count);
    if(mesh.data[STRIDE*i+9]!==material)continue;
    const p=mesh.point(i);
    const dx=p[0]-target[0],dy=p[1]-target[1],dz=p[2]-target[2];
    const cost=dx*dx+dz*dz+.539*dy*dy;
    if(cost>=score || p[1]<w.collision.deck(p[0],p[2])+.461)continue;
    score=cost;origin=p;
  }
  return origin;
}
function petalFlight(m,s,col,phase){
  const at=(u,t)=>{
    const v=u*2-1,r=pow(sin(Math.PI*t),.577)*(.186+.329*t);
    const p=[(t-.45)*s,s*(.24*t*t+.136*v*v+.084*v*sin(phase+t*4)),s*r*v];
    const n=normalize([-.45*t,1,-v*.579]);
    return {p,n,c:tint(col,"fff6d9",.076+t*.257+.079*abs(v)),aux:-leafUV(u,t,.57)};
  };
  surface(m,4,7,at,mat.bloom);
}
function falling(w,p,number,s,c,range=1,span=3){
  const litter=w.drifting??=[];
  const bamboo=w.id===3;
  for(let i=0;i<number;i++){
    const phase=w.seed(),x=w.rand(-range,range),z=w.rand(-range*.65,range*.65),speed=w.rand(.06,.13);
    const size=s*(.823+.15*cos(i*2.461+phase));
    const bearing=phase*TAU+i*2.39996,fx=cos(bearing),fz=sin(bearing);
    const turns=TAU*(2.618+1.4*phase),bias=phase*11.278;
    const width=size*(bamboo?.916:1.469+.619*sin(bias));
    const height=u=>span*(u+.174*(sin(turns*2*u+bias)-sin(bias))/(turns*2));
    const swing=u=>turns*u+bias;
    let from,last=1;
    function at(u,gust){
      const fall=height(u),angle=swing(u);
      const drift=width*(sin(angle)-sin(bias))*(.74+.26*cos(4.*u+bias));
      const ahead=range*(.127+.171*sin(phase*31.))*u+.091*(cos(angle)-cos(bias));
      const q=shift(from,fx*drift-fz*ahead+gust*.183,-fall,fz*drift+fx*ahead+gust*.079);
      if(w.id===1){
        const clear=smooth(1.92,1.53,q[1])*smooth(.74,.29,abs(q[0]+.49));
        q[2]=mix(q[2],min(-.692,q[2]),clear);
      }
      return q;
    }
    const clearance=q=>q[1]-max(w.waterTint?.0:-.53,w.collision.deck(q[0],q[2],size));
    const a=w.actor(p,(self,t,age,gust)=>{
      if(!from){
        from=releasePoint(w,shift(p,x,0,z),twigSeed(p,871+i));
        for(let k=1;k<=94;k++){
          if(clearance(at(k/94,0))<size*.382){last=k/94;break;}
        }
      }
      const u=(phase+t*speed*(bamboo?.842:1))%1;
      const flight=u/(bamboo?.758:.938);
      const angle=swing(flight);
      const falling=min(last,flight);
      self.p=at(falling,gust*sin(Math.PI*falling/last));
      // The direction reverses at the extremity of each sweep, while the
      // lower edge keeps rolling a little longer. Some leaves turn over.
      const flip=(i%4===1?Math.PI*smooth(.281,.414,flight):0.);
      self.yaw=bearing+.43*sin(.44*angle)+1.85*flight;
      self.tilt=.254+.36*sin(.816*angle+.53)+flip;
      self.roll=.811*cos(angle-.38)+.16*sin(3*angle)+.257*gust;
      const margin=clearance(self.p);
      self.stretch=smooth(0,.034,flight)*(1-smooth(last-.064,last,flight))*smooth(size*.144,size*1.43,margin);
      self.hidden=self.stretch<.027;
    });
    a.drifting=true;litter.push(a);
    const leaf={canopy:a.mesh},col=w.pick(c),twist=.166+.549*cos(7.38*phase);
    if(w.id===17)maidenhairLeaf(leaf,[-size*.53,0,0],[size*.51,0,0],size*.43,col,size*.133,twist,0,0,i%5===0);
    else if(w.id===8)palmate(a.mesh,[-.45*size,0,0],.532*size,col,0,-.087,0,0);
    else if(w.id===18)petalFlight(a.mesh,size,col,bias);
    else liveLeaf(leaf,[-.5*size,0,0],[.5*size,0,0],size*(bamboo?.077:.264),col,
      size*(.108+.061*sin(bias)),twist,0,bamboo?"lance":w.id===1?"heart":"oval");
  }
}
