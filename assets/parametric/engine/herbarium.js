"use strict";
// Parametric plant studies. Every organ grows from its parent in model space.
// All variations are local to a particular seed, including the wind phase.
const Herbarium=(()=>{
  const turn=2.399963,rad=Math.PI/180;
  const sequence=(n,fn)=>Array.from({length:n},(_,i)=>fn(i/(n-1),i));
  function stem(m,pts,thickness,hue,wind=.06,k=mat.wood,segments=5){
    const radii=pts.map((p,i)=>thickness*(1-.782*i/(pts.length-1)));
    line(m,pts,radii,hue,k,segments,wind);
  }
  function tree(w,t,p,bed){
    const {type:name,width,clear,droop,density}=t.figure;
    const h=t.height,m=w.green,lean=t.lean||0,c=t.color,span=h*width*.005;
    const load=droop/100,dense=density/100,foot=clear*.01;
    if(name==="bamboo"){
      const stems=3+Math.round(4*dense);
      for(let i=0;i<stems;i++){
        const a=i*turn,d=i===0?0:w.rand(.064,.23)*span;
        const b=polar(p,a,0,d),y=w.soilAt(b[0],b[2]);
        if(y<0||bed(b[0],b[2])-y>.052)continue;
        WatercolorGarden.bamboo(w,b[0],b[2],h*(i===0?1:w.rand(.697,.965)),lean+span*cos(a)*w.rand(.327,1.091),tone(c,w.rand(.817,1.043)));
      }
      return;
    }
    const tiers=["spire","tiers","column","pine","tables"].includes(name);
    const flat=name==="tables"||name==="umbrella";
    const birch=name==="birch",bloom=name==="flower",fan=name==="fan";
    const palm=name==="palm",old=name==="irregular",weeping=name==="curtain";
    if(["spire","tiers","column"].includes(name)){
      conifer(w,p[0],p[2],h,c,{start:shift(p,0,-.041,0),incline:lean/h,width:width*.0059,
        whorls:Math.round(7+6*dense),sparse:dense<.61,figure:t.figure,salt:t.seed});
      return;
    }
    const trunkColor=birch?"ded3bc":old?"513628":palm?"796142":tiers?"564336":"604734";
    const trunkH=h*(palm?.795:tiers&&!flat?.983:fan?.904:old?.743:flat?.79:.812);
    const radius=h*(palm?.027:birch?.024:tiers&&!flat?.037:old?.067:.052);
    const phase=w.rand(-.913,TAU),bend=h*(old?.094:flat?.061:tiers?.012:.033);
    const path=sequence(12,u=>shift(p,lean*u+bend*sin(6.823*u+phase)*sin(u*2.94),
      u*trunkH-h*.019,bend*.59*(sin(5.393*u+phase)+.29*sin(11*u))*sin(u*2.617)));
    const shaft=timber(m,path,sequence(12,u=>radius*(.086+1.15*pow(1-u,1.477)+(palm?.586:0))),
      trunkColor,{sides:19,steps:4,old,material:birch?mat.birch:mat.trunk,grooves:old?1.21:.863,scars:old});
    for(let i=0;i<5;i++){
      const a=phase+turn*i,base=bud(shaft,.048+.027*sin(i+1));
      const end=polar(p,a,0,radius*w.rand(1.7,2.939));
      end[1]=bed(end[0],end[2])-.019;
      if(abs(end[1]-p[1])<.112*h)grownLimb(m,shaft,base,end,radius*.523,radius*.074,trunkColor,{phase:i,load:.27,spring:.19});
    }
    HiddenColor.crown(w,name,()=>{
      if(palm){
        for(let i=0;i<14;i++){
          const a=i*turn+phase,u=i/13,l=span*(.443+.325*u);
          const start=bud(shaft,.913+.082*(1-u)),base=polar(start.p,a,h*(.167-u*.174),l);
          const palmTip=shoot(m,start,base,h*.0096,"746034",{bend:.24,carry:.332,curl:.03});
          const hub=bud(palmTip,1);
          for(let j=-8;j<=8;j++){
            const angle=a+j*.092,len=span*(.594-.15*abs(j)/8);
            const end=polar(hub.p,angle,len*(.728-u*(.871+load)),len);
            liveLeaf(w,hub.p,end,len*.076,tone(c,w.rand(.79,1.11)),len*.231,j*.097,.167,"lance");
          }
        }
        return;
      }
      const count=tiers?(name==="column"?17:flat?7:13+Math.round(5*dense)):old?6:7+Math.round(dense*3);
      const prev=[];
      for(let i=0;i<count;i++){
        const f=clamp((i+.147+w.rand(0,.201))/count);
        const u=mix(clamp(foot*h/trunkH,.082,.743),.987,f);
        const node=bud(shaft,u);
        const profile=tiers?(flat?.92-.348*f:name==="pine"?.951-.489*f:name==="column"?.72+.196*sin(Math.PI*f):.123+.863*pow(1-f,.793)):
          name==="vase"?.96-.566*f:name==="oval"?.44+.481*sin((.174+f)*Math.PI):flat?.942-.171*f:weeping?.822-.369*f:.711+.208*sin(f*4.36);
        const length=max(.071*h,span*profile*w.rand(.719,.978));
        const up=tiers?(flat?.017+.097*f:name==="column"?.159:.017+.018*f):flat?.118+.074*(1-f):name==="vase"?.156+.239*(1-f):.154+.076*(1-f);
        const rise=h*(up+w.rand(-.039,.042))-length*load*(weeping?.046:.19);
        const start=phase+turn*i;
        let az=start,best=Infinity,q;
        for(const add of [0,.24,-.24,.48,-.48]){
          const a=start+add,b=polar(node.p,a,rise,length);
          let cost=.131*abs(add)+max(0,bed(b[0],b[2])+.106*h-b[1])*1.824/h;
          for(const tip of prev)cost+=max(0,.177-hypot(...subtract(b,tip))/h);
          if(cost<best){q=b;az=a;best=cost}
        }
        if(bed(q[0],q[2])>q[1]+.147*h)continue;
        q[1]=max(q[1],bed(q[0],q[2])+.096*h);
        prev.push(q);
        const thick=node.r*(tiers?.363:.616);
        const arm=grownLimb(m,shaft,node,q,thick,thick*.188,trunkColor,
          {phase:i+phase,load:load*.713+.047,spring:tiers?.149:.378,curl:(old?.494:.169)*cos(i*4.318),carry:flat?.332:.55});
        const n=tiers?3:2+Math.round(2*dense);
        for(let j=0;j<n;j++){
          const at=bud(arm,.276+.696*(j+.491)/n);
          const a=az+(j%2?-1:1)*w.rand(.476,1.353);
          const l=length*w.rand(.227,.439)+h*.015;
          const end=polar(at.p,a,(tiers&&!flat?.041:.439)*l+w.rand(-.021,.027)*h,l);
          const twig=shoot(m,at,end,min(thick*.427,h*.008),trunkColor,{bend:.196-load*.159,curl:.213*sin(j+phase),wind:.059});
          const joint=bud(twig,1),ink=tone(c,w.rand(.816,1.08));
          if(tiers){
            pinePad(w,joint,min(span*.523,(.068+.167*(1-f))*h)*(.624+.604*dense)*(name==="column"?.819:1.),ink,!flat);
          }else if(weeping){
            curtain(w,joint,a,h,ink,load,dense,bed);
          }else{
            const width=h*(.084+.111*dense)*(flat?1.117:1)*(.874+.197*sin(j+phase));
            crown(w,joint.p,[width,width*(flat?.518:.846),width*.942],ink,Math.round(23+dense*29),
              {base:joint,leaf:h*(birch?.041:fan?.048:.057),kind:fan?"ginkgo":birch?"birch":"oval",open:dense<.6,wide:birch?.331:.347});
            if(bloom||old)for(let k=0;k<7;k++){
              const spot=bud(twig,.35+.63*k/7);
              const bloomEnd=polar(spot.p,a+k*turn,h*.021,h*.025);
              stem(m,[spot.p,bloomEnd],h*.0022,trunkColor);
              flower(w,bloomEnd,h*(old?.021:.027),old?"bd4b5b":w.pick(["f0bcb5","f1e0c9","ecd9d7"]),true);
            }
          }
        }
      }
      if(tiers&&!flat){
        const node=bud(shaft,.992);
        pinePad(w,node,min(span*.61,h*.107),tone(c,1.047),true);
      }
    });
  }
  function curtain(w,node,a,h,c,load,dense,bed){
    for(let i=0;i<3+Math.round(dense*2);i++){
      const dir=a+.531*i-.984,d=h*w.rand(.071,.149);
      const reach=min(node.p[1]-bed(node.p[0],node.p[2])-.067,h*load*w.rand(.379,.722));
      if(reach<.094*h)continue;
      const path=sequence(12,t=>polar(node.p,dir+.271*sin(3*t),-reach*t**1.49,d*(1-exp(-5.1*t))+.07*d*sin(7*t)));
      for(const p of path)p[1]=max(p[1],bed(p[0],p[2])+.047*h);
      stem(w.green,path,.0026*h,"765e41",.186);
      for(let k=1;k<path.length;k++){
        const p=path[k],q=polar(p,dir+(k%2?.844:-.997),-h*.041,h*.033);
        liveLeaf(w,p,q,h*.0073,tone(c,w.rand(.76,1.18)),h*.003,k*.648,.232,"lance",.074);
      }
    }
  }
  function shrub(w,p,s,bed){
    const {type:k,height:h,color:c,leaf:L,stems:n,angle=0,accent}=s;
    const bend=s.bend*.01,span=h*s.width*.005,thick=h*.014;
    const carpet=k==="carpet",arc=k==="cascade"||carpet,twig=k==="twig",spire=k==="upright",fan=k==="whorl";
    const x0=angle*rad,phase=w.rand(.11,TAU),wood=twig&&c.startsWith("9")?c:"654733";
    HiddenColor.crown(w,"shrub-"+k,()=>{
      for(let i=0;i<n;i++){
        const a=i*turn+x0+phase,u=(i+.571)/n;
        const r=span*sqrt(u)*w.rand(.72,1.059);
        const H=h*(carpet?.26:k==="mound"?sqrt(1.-.871*u):spire?1.-.23*u:.91-.212*u)*w.rand(.813,1.108);
        const spread=arc?.854:.658;
        const path=sequence(9,t=>{
          const f=r*(.106+.893*pow(t,carpet?.863:1.478));
          const dir=a+.123*sin(t*3.351+i);
          const y=H*(t+bend*(arc?.181:.077)*sin(t*Math.PI))-h*pow(t,2.767)*bend*u*spread;
          const q=polar(p,dir,y,f);
          const support=bed(q[0],q[2]);
          if(carpet)q[1]=min(q[1]+.043*h,support+h*(.062+.064*abs(sin(t*5.33+i))));
          q[1]=max(q[1],support+h*.063);
          if(t===0)q[1]=w.soilAt(q[0],q[2])-h*.012;
          return q;
        });
        if(bed(path[0][0],path[0][2])-path[0][1]>.044+h*.026)continue;
        const stem0=timber(w.green,path,sequence(9,t=>thick*(1.18-t)),wood,{steps:3,sides:7});
        const nshoot=fan?3:carpet?7:5;
        for(let j=0;j<nshoot;j++){
          const node=bud(stem0,.234+.748*(j+.632)/nshoot);
          const side=j%2?1:-1,b=a+side*w.rand(.689,1.37);
          const d=(carpet?.273:.214)*h*w.rand(.752,1.197);
          const q=polar(node.p,b,d*(carpet?.253:arc?.341:spire?1.124:.693),d);
          q[1]=max(q[1],bed(q[0],q[2])+.043*h);
          const twig0=shoot(w.green,node,q,thick*.467,wood,{bend:.216-bend*.17,curl:side*.128,wind:.073});
          const hue=tone(c,w.rand(.834,1.099));
          const nleaf=twig?2:fan?6:7;
          for(let b0=0;b0<nleaf;b0++){
            if(twig&&w.seed()<.762)continue;
            const z=bud(twig0,fan?.945:.135+.829*(b0+.59)/nleaf);
            const az=fan?b+b0*turn:b+(b0%2?1:-1)*w.rand(.586,1.261);
            const l=h*(.068+.00219*L)*w.rand(.776,1.173);
            const tip=polar(z.p,az,l*w.rand(-.051,.599),l);
            tip[1]=max(tip[1],bed(tip[0],tip[2])+.019*h);
            liveLeaf(w,z.p,tip,l*(fan?.401:L<22?.209:.311),tone(hue,.781+.388*b0/nleaf),l*.18,w.rand(-.876,.873),.173,fan?"lobed":L<17?"lance":"oval",z.wind);
          }
          if(!accent)continue;
          const end=bud(twig0,1).p;
          if(k==="berry"||carpet||spire){
            if(j%2===0)for(let i=0;i<5;i++){
              const rr=h*.019;
              const at=polar(node.p,i*turn,rr*(i*.42-.646),rr*1.421);
              rod(w.green,node.p,at,rr*.156,"67452d",mat.wood,4);
              ellipsoid(w.green,at,[rr,rr*1.135,rr],tone(accent,w.rand(.821,1.1)),mat.bloom,0,7,5);
            }
          }else if(k==="panicle"&&j>2){
            const branch=polar(end,b,h*.29,h*.118);
            stem(w.green,[end,branch],thick*.321,hue,.11);
            for(let m=0;m<17;m++){
              const t=m/17,from=blend3(end,branch,t);
              const tip=polar(from,m*turn,h*.023,h*.068*(1.-t)+h*.017);
              rod(w.green,from,tip,thick*.149,hue,mat.wood,4);
              flower(w,tip,h*.032,tone(accent,w.rand(.837,1.08)),m%2===0);
            }
          }else if(k==="cluster"&&j===nshoot-1){
            for(let m=0;m<21;m++){
              const t=(m+.3)/21,tip=polar(end,turn*m,h*.116*sqrt(1-t),h*.146*sqrt(t));
              rod(w.green,end,tip,thick*.173,hue,mat.wood,4);
              flower(w,tip,h*.052,tone(accent,w.rand(.816,1.065)),t>.56);
            }
          }else if(k==="bowl"&&j===nshoot-1){
            for(let m=0;m<3;m++)flower(w,shift(end,0,m*.012*h,0),h*(.119-.022*m),tint(accent,"f1d59a",m*.093),true);
          }else if(!["panicle","cluster","bowl"].includes(k)&&j%2===0)
            flower(w,twig?node.p:end,h*(twig?.063:.047),accent,i%3!==0);
        }
      }
    });
  }
  function spike(w,s,base,az,h,width,ink){
    const k=s.type,c=s.accent||ink;
    const straight=k==="cattail"||k==="reed"||k==="umbel"||k==="rush",airy=k==="mist"||k==="silk";
    const upright=straight?.419:k==="plume"?.829:k==="bristle"?.881:airy?.766:.553;
    const curve=s.bend*.01,drop=k==="pendant"?.513:k==="grain"?.261:.148;
    const lean=width*w.rand(.281,1.082)*upright;
    const points=sequence(10,t=>polar(base,az,h*(t-curve*drop*pow(t,3.761)),lean*pow(t,1.483)));
    const R=h*(airy?.0026:straight?.0071:.0053);
    const emit=(p,q,r,hue)=>rod(w.green,p,q,r,hue,mat.grass,4,r*.35);
    stem(w.green,points,R,tint(ink,c,.217),.094,mat.grass);
    const top=points.at(-1);
    if(k==="reed"||k==="grain")for(let i=1;i<=5;i++){
      const base=points[i];
      blade(w.green,base,polar(base,az+i*2.743,h*.134,h*.276),s.blade*.00074*h,ink,h*.052,az,.116,mat.grass);
    }
    if(!s.accent&&k!=="umbel")return;
    if(k==="cattail"){
      const tip=shift(top,0,.032*h,0),p=points[7];
      const stem0=sequence(9,t=>blend3(p,tip,t));
      line(w.green,stem0,sequence(9,t=>h*.024*pow(max(.0001,sin(Math.PI*t)),.193)),c,mat.bloom,10,.081);
      emit(tip,shift(tip,0,h*.067,0),h*.0049,tone(c,1.18));
    }else if(k==="umbel"){
      for(let j=0;j<16;j++){
        const l=h*w.rand(.125,.236),q=polar(top,az+j*turn,l*w.rand(-.471,.392),l);
        blade(w.green,top,q,l*(s.blade<14?.031:.084),j%3?ink:c,.196*l,j*.72,.194,mat.grass);
      }
    }else if(k==="fanblade"||k==="ribbon"){
      for(let i=0;i<2;i++)flower(w,shift(top,0,i*.015*h,0),h*(.092-.027*i),tone(c,1.+.096*i),true);
    }else if(k==="rush"){
      for(let j=0;j<7;j++){
        const start=points[7],tip=polar(start,az+j*.19,.046*h*w.rand(.61,1.2),h*w.rand(.038,.114));
        emit(start,tip,R*.314,ink);
        ellipsoid(w.green,tip,[.007*h,.014*h,.007*h],c,mat.bloom,0,5,3);
      }
    }else{
      const amount=airy?29:k==="plume"?32:k==="pendant"?11:22;
      const f=(k==="mist"?.434:k==="plume"?.36:.227);
      for(let j=0;j<amount;j++){
        const t=(j+.253)/amount;
        const a=az+j*turn,l=h*w.rand(.78,1.21);
        const from=blend3(points[k==="mist"?5:7],top,t);
        const tip=polar(from,a,l*(k==="pendant"?-.074:airy?.109:.069),
          l*(airy?.149:k==="pendant"?.116:k==="bristle"?.023:k==="grain"?.026:.072)*(1.037-.642*t));
        const tone0=tone(c,w.rand(.87,1.084));
        emit(from,tip,R*(airy?.533:.74),tone0);
        if(k==="grain"||k==="pendant"){
          ellipsoid(w.green,tip,[.009*h,.019*h,.007*h],tone0,mat.bloom,a,6,4,.067);
          emit(tip,polar(tip,a,l*.028,l*.007),R*.193,tone0);
        }else{
          const N=airy?2:3;
          for(let i=0;i<N;i++)blade(w.green,tip,polar(tip,a+.694*i,l*f*w.rand(.078,.233),l*(airy?.027:.016)),h*(airy?.0033:.0047),tone0,h*.005,a,.127,mat.needle);
        }
      }
    }
  }
  function herb(w,p,s,bed){
    const h=s.height,k=s.type,W=h*s.width*.005,b=s.bend*.01,c=s.color;
    const n=s.stems,a0=(s.angle||0)*rad,fan=k==="fanblade";
    const run=k==="runner"||k==="sod",tall=k==="reed"||k==="umbel"||k==="cattail"||k==="rush";
    const patch=k==="sod"?16:run?9:tall?4:1;
    const flowerRatio=k==="mist"?.642:tall?.788:s.accent?.737:.983;
    let count=0;
    for(let m=0;m<patch;m++){
      const a=a0+m*turn;
      const origin=polar(p,a,0,patch===1?0:W*sqrt(m/patch)*w.rand(.728,1.04));
      const floorY=w.soilAt(origin[0],origin[2]);
      if(floorY<(tall?-.063:.006)||bed(origin[0],origin[2])-floorY>.047||w.plan?.blocked(origin[0],origin[2],h*.059))continue;
      origin[1]=floorY-.006;
      const N=run?max(4,floor(n*.327)):tall?max(4,floor(n*.419)):n;
      const shape=k==="sod"?h*.48:W*(tall?1.24:run?1.:1.184);
      for(let j=0;j<N;j++){
        const u=(j+.671)/N,ang=fan?a0+(j%2?Math.PI:0)+.134*sin(j):a+j*turn+.117*cos(5.217*j);
        const curved=k==="ribbon"?a0+.843*sin(ang):ang;
        const start=polar(origin,ang,0,h*w.rand(.006,run?.076:.102));
        start[1]=w.soilAt(start[0],start[2])-.004;
        if(bed(start[0],start[2])>start[1]+.038)continue;
        const reach=shape*(tall?.483:1)*w.rand(.722,1.139)*sqrt(u);
        const high=flowerRatio*h*w.rand(.774,1.079);
        const tip=polar(start,curved,high*(1-b*u*.92),reach);
        tip[1]=max(tip[1],bed(tip[0],tip[2])+h*.046);
        const guide=polar(start,curved,high*(.713+b*.657),reach*(.337+.157*u));
        const first=w.green.count;
        const shade=tint(tone(c,w.rand(.838,1.128)),u>.57?"507477":"f5c760",w.rand(.034,.214));
        blade(w.green,start,tip,h*s.blade*.000779,shade,h*b*.266,ang*.784,.222,mat.grass,0,guide);
        w.root(first,start,"blade");count++;
      }
      const heads=run&&m%3?0:(tall||run?2:k==="mist"||k==="silk"?16:k==="plume"?8:k==="fanblade"?3:5);
      if(tall||s.accent)for(let j=0;j<heads;j++){
        const q=polar(origin,a+j*turn,0,h*w.rand(.014,.143));
        q[1]=w.soilAt(q[0],q[2])-.004;
        if(bed(q[0],q[2])>q[1]+.037)continue;
        const first=w.green.count;
        spike(w,s,q,a+j*turn,h*w.rand(.849,1.167),W,tone(c,w.rand(.817,1.081)));
        w.root(first,q,"earth");
      }
    }
    return count;
  }
  function border(w,spec,bed){
    for(const [list,makePlant] of [[spec.shrubs,shrub],[spec.herbs,herb]]){
      if(!list?.length)continue;
      const audit=w.borderLog??=[];
      for(const [i,s] of list.entries()){
        const [x,z]=s.at,seed=s.seed??spec.seed+i*431+713;
        const radius=s.height*s.width*.005;
        const aquatic=["umbel","cattail","rush","reed"].includes(s.type);
        const canGrow=(X,Z)=>{
          const y=w.soilAt(X,Z);
          return w.radius(X,Z)<.929&&y>(aquatic?-.061:.017)&&bed(X,Z)-y<.032&&w.clear(X,Z,.094*radius)&&!w.plan.blocked(X,Z,.629*radius);
        };
        let X=x,Z=z,valid=canGrow(x,z);
        for(let j=0;j<96&&!valid;j++){
          const a=j*turn,d=.483*sqrt((j+1)/96);
          X=x+d*cos(a);Z=z+d*sin(a);valid=canGrow(X,Z);
        }
        if(!valid)throw Error("植株 "+s.type+" 找不到露土且避开通路的生长点 "+s.at);
        const p=[X,w.soilAt(X,Z),Z],start=w.green.count;
        w.detail(seed,()=>makePlant(w,p,s,bed));
        if(start===w.green.count)throw Error("草木所在的土面太窄 "+s.at);
        w.cover(X,Z,.542*radius);
        audit.push({kind:s.type,at:[X,Z],height:p[1],radius,adj:hypot(x-X,z-Z)});
      }
    }
  }
  return {border,tree};
})();
