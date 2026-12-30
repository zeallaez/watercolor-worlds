"use strict";

// The orbital ring, iris, pupil, lids and a very small catchlight are
// modelled on both sides. Only the exposed part of the eye closes.
function flightEyes(w,head,p,r,ring,iris,eyeline){
  const a=w.actor(ORIGIN);
  for(const s of [-1,1]){
    const eye=[0,0,p[2]*s];
    const place=(dx,dy,dz)=>shift(eye,dx*r,dy*r,s*dz*r);
    const ellipse=(p,x,y,z,c,k=mat.lens)=>ellipsoid(a.mesh,p,scale([x,y,z],r),c,k,0,23,13);
    ellipse(place(0,0,-.059),1.253,1.111,.51,ring,mat.horn);
    ellipse(place(0,0,.174),1.02,.99,.452,iris);
    ellipse(place(.074,.023,.397),.747,.807,.291,"110f11");
    ellipse(place(.311,.371,.693),.155,.146,.078,"fff7d9");
    ellipse(place(-.284,-.39,.608),.071,.047,.022,"a6bcba");
    if(eyeline)for(const j of [-1,1]){
      const pts=Array.from({length:14},(_,i)=>{
        const f=i/13;
        return shift(p,(f-.5)*r*2.87,j*r*sqrt(max(0,sin(f*Math.PI)))*1.13,
          (s-1)*p[2]-s*r*(.05+1.3*(f-.5)**2));
      });
      line(head.mesh,pts,pts.map((_,i)=>r*(.041+.08*sin(i/13*Math.PI))),eyeline,mat.feather,6);
    }
  }
  return (open=1)=>followPart(a,head,[p[0],p[1],0],identityRotation,[1,max(.024,open),1]);
}

function sculptBill(w,head,knots,upper,lower,nare,depth=.57) {
  const jaw=w.actor(ORIGIN),base=knots[0],tip=knots.at(-1);
  // Separate maxilla and mandible meet at a fine dark seam. Each can pivot
  // independently at the gape, without rotating the bird's entire head.
  const top=[],bottom=[];
  for(const [x,y,h,b] of knots){
    top.push([x,y+h,y-.0013,b]);
    bottom.push([x-base[0],y-base[1]-.001,y-base[1]-h*depth,b*.918]);
  }
  const tintBill=(color,t,up)=>tint(tone(color,.797+up*.236+.087*sin(t*Math.PI)),tone(color,.52),smooth(.811,1,t));
  contour(head.mesh,top,(x,y,z,h,t)=>tintBill(upper,t,h),mat.horn,21,17);
  contour(jaw.mesh,bottom,(x,y,z,h,t)=>tintBill(lower,t,h),mat.horn,17,15);
  for(const sign of [-1,1]){
    line(head.mesh,knots.map(([x,y,h,b])=>[x,y,sign*b*.992]),knots.map((v,i)=>i===knots.length-1?.0005:.00169),"3b2824",mat.horn,6);
    const [x,y,h,r]=knots[1];
    ellipsoid(head.mesh,[x+.002,y+h*.39,sign*r*.994],[min(.012,(tip[0]-base[0])*.083),h*.11,.0021],nare,mat.horn,0,13,6);
  }
  return (opening=0)=>followPart(jaw,head,[base[0],base[1],0],heading(0,-opening));
}

// Overlapping coverts and tapered primaries are laid directly against the
// flank contour. The underside of each wing follows the body's silhouette.
function foldedWings(m,body,spec) {
  const {length=.374,height=.16,front=.151,mid=.036,lift=.024,bulge=.152,
    coat="706442",tip="34302f",edge="998561",type="song"}=spec;
  const offset=(u,v)=>mid+lift*u+height*(v-.45)*pow(max(.001,sin(u*Math.PI)),.69)
    -.19*height*sin(u*Math.PI);
  const wingPoint=(s,u,v,extra=0)=>{
    const x=front-length*u,y=offset(u,v);
    const inside=body(x,y);
    const volume=pow(max(0,sin(u*Math.PI)),.729)*1.008;
    const z=max(inside,bulge*(.18+.82*volume)*(1-.784*(v-.55)**2));
    const depth=extra+.0025+.017*volume*(1-.82*(v-.5)**2);
    return [x,y,s*(z+depth)];
  };
  const wood=type==="wood",red=type==="leiothrix",rock=type==="chukar";
  for(const s of [-1,1]){
    surface(m,16,28,(v,t)=>({p:wingPoint(s,t,v),c:tint(coat,tip,smooth(.03,.8,t)),aux:washUV(v,t)}),mat.feather);
    const quill=(a,b,start,end,width,color,outer=false)=>{
      surface(m,6,outer?26:11,(u,t)=>{
        const v=u*2-1,sw=pow(max(.0001,sin(t*Math.PI)),.386);
        const f=mix(a,b,t);
        const row=mix(start,end,t)+width*v*sw-.039*sin(t*Math.PI);
        const pos=wingPoint(s,f,row,(outer?.0029:a<.082?.0128:.0077)+.00183*(1.-v*v)*sw);
        const hue=color(t,v,f,row);
        return {p:pos,c:hue,aux:washUV(u,t)};
      },mat.plume);
    };
    for(let j=0;j<10;j++){
      const k=j/9,c=tone(tip,.965+.115*sin(k*18.422));
      quill(.269-.084*k,.746+.251*k,.052+k*.898,.039+.821*k,.093,(t,v,u)=>{
        const white=wood&&k<.84?max(0,cos((t*3.56+j*.043)*TAU)):0;
        let dye=tint(c,wood?"586070":edge,smooth(.32,.92,v)*.62);
        if(wood){
          const mark=smooth(.251,.69,white)*smooth(.212,.31,t)*smooth(.98,.891,t)*smooth(.846,.426,abs(v+.03));
          dye=tint(dye,"ede7d7",mark);
        }
        if(red) {
          const band=smooth(-.68,-.978,v)*smooth(.914,.826,t);
          dye=tint(dye,k>.49?"d7a326":"a7863d",band);
          if(j>4&&j<9)dye=tint(dye,j===6?"df4720":"e79816",smooth(.137,.247,t)*smooth(.62,.48,t)*smooth(.92,.54,v));
        }
        return dye;
      },true);
    }
    for(let j=0;j<8;j++){
      const k=j/7;
      quill(.083,.544+.206*k,.116+k*.823,.056+.941*k,.117,(t,v)=>{
        let c=tone(coat,.917+.104*k);
        if(wood)c=tint("171e2a","252f40",k);
        if(red)c=tint("3d4230","848039",k);
        const strike=red?(j>3?"f1b530":"ce6823"):edge;
        c=tint(c,strike,(red?.891:wood?.32:.477)*smooth(.49,.87,v));
        if(red && j>2)c=tint(c,j>4?"f5c422":"d85817",smooth(.387,.485,t)*smooth(.856,.772,t)*.92);
        if(wood&&j<4)c=tint(c,"e9dfca",smooth(.81,.93,t)*.923);
        return c;
      });
    }
    for(let j=0;j<10;j++){
      const k=j/9;
      quill(.008+.061*k,.382+.18*sin(k*2.97),.356+.646*k,.017+.972*k,.109,(t,v)=>{
        let c=tone(coat,.877+.224*k+.066*sin(j*4.2));
        if(wood){
          const white=smooth(.201,.327,k)*smooth(1.04,.878,k)*smooth(.011,.139,t);
          c=tint(c,"f8f5e9",white);
        }
        if(red)c=tint(c,"a6a34f",.419);
        if(rock)c=tint(c,"b99c81",k*.34);
        return tint(c,edge,smooth(.787,.991,t)*.36);
      });
    }
    if(red){
      // Two narrow scarlet edges and the yellow tertials mark a folded wing.
      for(let k=0;k<5;k++){
        const start=.249+.052*k,span=.459-.033*k;
        surface(m,4,18,(u,t)=>{
          const f=start+t*span;
          const y=.41+.093*k+.065*sin(t*Math.PI)-t*.109+.046*(2*u-1)*pow(max(.001,sin(t*Math.PI)),.536);
          const pos=wingPoint(s,f,y,.016+.0008*k);
          const edge=smooth(.732,1,abs(2*u-1));
          const hue=k===0?"a74621":k===1?"df3a18":k===2?"ea7620":k===3?"f3bb28":"90852a";
          const dye=tint(hue,"645e29",smooth(.49,1,t)*.51+edge*.239);
          return {p:pos,c:dye,aux:washUV(u,t)};
        },mat.plume);
      }
    }
    if(type==="pigeon"){
      // The two oblique dark wing bars follow the folded feathers.
      for(let j=0;j<2;j++)surface(m,6,18,(u,t)=>{
        const q=u*2-1,h=pow(max(.0001,sin(t*Math.PI)),.421);
        const f=.519+.127*j+.146*(1-t)+q*h*(.037+.017*t)-.012*sin(t*3.61);
        const dye=tint("292a39","565866",.716*smooth(.706,.988,abs(q))+.114*cos(31*t));
        return {p:wingPoint(s,f,.024+.915*t,.0173),c:dye,aux:washUV(u,t)};
      },mat.feather);
    }
    if(wood || type==="magpie"){
      // An unbroken scapular patch, finely scalloped along the hind edge.
      surface(m,19,23,(u,t)=>{
        const w=(2*u-1)*pow(max(.0001,sin(Math.PI*t)),.55);
        const y=(wood?.637:.663)+(wood?.227:.297)*w-.018*cos(3.85*t);
        const x=(wood?.107:.033)+(wood?.399:.51)*t+.012*sin(29*u)*t*t;
        const shade=tint("f6f3ec","c1c6c5",.328*abs(w)+.084*sin(u*30));
        return {p:wingPoint(s,x,y,.0162+.0019*(1-w*w)),c:shade,aux:washUV(u,t)};
      },mat.feather);
    }
  }
}
function fanTail(w,base,length,width,col,trim,options={}){
  const {fork=0,curve=-.025,count=11,bars=false,band=null,breadth=.208}=options;
  const a=w.actor(base);
  for(let j=0;j<count;j++){
    const k=j/(count-1)*2-1;
    const dx=length*(1.+fork*k*k-.026*sin(j*2.74));
    const reach=width*k;
    const tip=[-dx,curve*k*k+.008*k,reach];
    const q=[.016,-.023*k*k,reach*.227];
    feather(a.mesh,q,tip,width*breadth,[0,0,-1],(t,v)=>{
      let c=tone(col,.903+.207*sin(j*3.822));
      if(band)c=tint(c,band,smooth(.741,.791,t)*smooth(.998,.969,t));
      if(bars && abs(k)>.684)c=tint(c,"f0ead8",smooth(.52,.551,t)*smooth(.128,.474,cos(t*16.54)));
      return tint(c,trim,(smooth(.511,.903,abs(v))*.298+smooth(.967,.993,t)*.364));
    },[0,.019,0],17);
  }
  return a;
}

function spottedWoodpecker(w,foot,crown,radius) {
  const s=.661,u=.334;
  const tree=subtract(crown,foot),up=normalize(tree);
  const outward=rotateVector(normalize(cross(up,nearSide)),swivel(up,-.281));
  const rotation=axisFrame(scale(outward,-1),up);
  const r=t=>radius*(1-.78*pow(t,2.74));
  const base=add(blend3(foot,crown,u),scale(outward,r(u)));
  const pivot=w.actor(base);
  setPart(pivot,base,rotation,s);
  const body=w.actor(base),head=w.actor(base);
  const ink="191f29",coal="222732",ivory="ede5cf";
  const skin=contour(body.mesh,[
    [-.317,-.013,-.039,.018],[-.269,.038,-.094,.061],[-.188,.088,-.141,.111],
    [-.086,.128,-.188,.145],[.047,.149,-.174,.151],[.154,.133,-.114,.113],
    [.216,.092,-.069,.086],[.261,.049,-.021,.043],[.269,.017,.014,.006]
  ],(x,y,z,h)=>{
    const mantle=tint(ink,"373c47",smooth(-.16,.165,x)*.591);
    const belly=tint("d3b89d",ivory,smooth(-.147,.084,x));
    const scarlet=tint("9f2620","d63828",smooth(-.256,-.13,x));
    const c=tint(belly,scarlet,smooth(-.086,-.167,x));
    return tint(c,mantle,smooth(.013,.16,h+.073*sin(x*31)));
  });
  foldedWings(body.mesh,skin,{type:"wood",front:.173,length:.541,height:.169,mid:.043,lift:.017,
    bulge:.139,coat:"1e2531",tip:"1e2029",edge:"727889"});
  const tail=fanTail(w,base,.463,.071,"23222a","645e59",{bars:true,curve:-.015});
  const headSpan=contour(head.mesh,[
    [-.147,.009,-.025,.011],[-.119,.074,-.092,.069],[-.073,.113,-.117,.101],
    [-.014,.123,-.116,.114],[.055,.104,-.097,.101],[.104,.068,-.063,.071],
    [.133,.037,-.036,.044],[.147,.007,-.015,.018]
  ],(x,y,z,h)=>{
    const pale=tint("e5d8bc","fff7df",smooth(-.042,.061,y));
    const cap=smooth(.03,.049,y-x*.211-.016*cos(x*26));
    const moustache=smooth(.018,.008,abs(y+.022-.42*min(.0,x-.038)));
    const neckStripe=smooth(.051,.027,x+.063-.116*y)*smooth(-.137,-.067,y);
    const blaze=smooth(.051,.068,x)*smooth(.071,.046,y);
    const crownColor=tint(ink,"c02f21",smooth(-.07,-.103,x)*smooth(.004,.026,y)*smooth(.109,.079,y));
    const cheek=tint(pale,ink,max(moustache,neckStripe));
    return tint(cheek,crownColor,max(cap*(1.-blaze),smooth(-.096,-.14,x)));
  },mat.feather,54,64);
  const eyes=flightEyes(w,head,[.032,.019,headSpan(.032,.019)],.0184,"685644","653922",null);
  const bill=sculptBill(w,head,[[.088,-.018,.023,.047],[.138,-.015,.036,.036],
    [.181,-.014,.028,.025],[.241,-.014,.014,.013],[.286,-.013,.003,.004]],
    "56585c","827e75","292a2d",.682);
  for(const side of [-1,1]){
    // The dark bristle at the gape turns down behind the cheek.
    const path=Array.from({length:28},(_,i)=>{
      const t=i/27,x=.098-.178*t,y=-.019-.013*t-.052*t*t;
      return [x,y,side*(headSpan(x,y)-.001)];
    });
    line(head.mesh,path,path.map((_,i)=>.002+.008*sin(Math.PI*i/27)),"27252b",mat.feather,7);
    for(let n=0;n<6;n++){
      const y=.005+n*.0052;
      const q=[.138+.016*sin(n*2.39),y-.005,side*(.033-.0026*n)];
      feather(head.mesh,[.073,y+.005,side*headSpan(.073,y)],q,.0054,UP,n%2?"d2cbb5":"666458");
    }
  }
  const collar=flexTube(w,16,28,mat.feather,(t,f,[up])=>{
    const c=tint(ivory,"242630",smooth(-.014,-.189,up));
    return tint(c,"25232b",smooth(.143,.244,t)*smooth(.411,.324,t)*smooth(.79,.392,up));
  });
  function barkX(y,z) {
    const width=r(u+s*y/hypot(...tree));
    return (r(u)-sqrt(max(0,width*width-(s*z)**2)))/s;
  }
  const feet=[];
  for(const side of [-1,1]) {
    const z=.071*side,h=side>0?-.036:.028;
    const heel=[-.034,h,z],joint=[-.129,h-.063,z*1.28];
    line(pivot.mesh,[[-.224,.013,z],joint,[-.069,h-.01,z],heel],
      [.039,.023,.016,.013],"636465",mat.horn,10);
    ellipsoid(pivot.mesh,heel,[.016,.015,.017],"707273",mat.horn,0,12,8);
    for(let k=0;k<4;k++){
      const t=k<2?1:-1;
      const v=(k%2?.031:-.021)*side;
      const reach=t*(k%2?.07:.089);
      const pts=Array.from({length:9},(_,j)=>{
        const f=j/8,y=h+reach*f,zz=z+v*f;
        const x=mix(heel[0],barkX(y,zz)-.005,smooth(0,.879,f))-.014*sin(f*Math.PI);
        return [x,y,zz];
      });
      line(pivot.mesh,pts,pts.map((_,j)=>.0091-.00051*j),"8a8880",mat.horn,8);
      const tip=pts[8],end=shift(tip,0,.014*t,.003*side);
      end[0]=barkX(end[1],end[2])+.001;
      line(pivot.mesh,[tip,shift(tip,-.002,.011*t,0),end],[.007,.004,.001],"383735",mat.horn,7);
      feet.push(localPoint(pivot,end));
    }
  }
  const tailEnd=[barkX(-.526,0)-.001,-.526,0];
  const tip=[.286,-.013,0];
  const holeY=.319;
  const hole=localPoint(pivot,[barkX(holeY,0)-.001,holeY,0]);
  const holeBase=shift(hole,0,.002,0);
  ellipsoid(w.green,holeBase,[.0028,.012,.009],"483731",mat.wood,-.261,17,11);
  for(let i=0;i<13;i++){
    const angle=i*2.4,d=.021+.004*sin(i*1.8);
    const y=holeY+cos(angle)*d,z=sin(angle)*d*.683;
    const p=localPoint(pivot,[barkX(y,z)-.002,y,z]);
    ellipsoid(w.green,p,[.0021,.0033,.0016],i%2?"a37d51":"856b46",mat.wood,0,6,5);
  }
  const rig=w.animal={species:"woodpecker",body,head,feet,tail,hole,tailEnd:localPoint(pivot,tailEnd)};
  pivot.animate=(_,t,age)=>{
    const phase=t%8.731;
    let strike=0;
    for(const at of [.931,1.192,1.442,1.701,3.464,3.803,6.242,6.482,6.735]){
      strike=max(strike,easeCycle(phase,at,.088,.035,.133));
    }
    const alert=easeCycle(age,.023,.224,.463,.698);
    strike*=1-alert;
    const listen=timedCurve(phase,[[0,.02],[.47,.26],[.771,.0],[1.932,.0],[2.376,.489],
      [2.862,.447],[3.411,0],[4.07,.0],[4.56,-.166],[5.003,.243],[5.69,.142],[6.041,0],
      [7.152,0],[7.54,.179],[8.197,.193],[8.731,.02]]);
    const breath=sin(t*4.16)*.003;
    const loc=[-.272+.013*strike,.024+breath,.0];
    const incline=1.806-.026*strike-.022*alert;
    followPart(body,pivot,loc,heading(0,incline),[1,1+breath*.81,1+breath]);
    const anchor=add(loc,rotateVector([-.185,.009,0],heading(0,incline)));
    const delta=subtract(anchor,tailEnd);
    followPart(tail,pivot,anchor,heading(0,Math.atan2(delta[1],delta[0])),[hypot(...delta)/.463,1,1]);
    const turn=(.093*sin(t*1.71)+.678*alert+.52*listen)*(1-strike);
    const nod=(listen+.046*sin(t*3.361)+.113*alert)*(1-strike);
    const hq=heading(turn,nod,-.17*listen);
    const headLoc=[mix(-.366+listen*.066-.026*alert,barkX(holeY,0)-tip[0],strike),
      mix(.323+breath+.048*listen,holeY-tip[1],strike),-.041*turn];
    followPart(head,pivot,headLoc,hq);
    eyes(min(eyelid(t,1.9),1-.74*strike));bill(0);
    const a=add(loc,rotateVector([.084,0,0],heading(0,incline)));
    const b=add(headLoc,rotateVector([-.027,-.029,0],hq));
    const middle=blend3(a,b,.511);
    followPart(collar,pivot,ORIGIN);
    collar.bend([[...a,.139,.119],[...shift(middle,.007,-.009,0),.123,.107],[...b,.107,.094]], [0,0,-1]);
    rig.contact=strike;rig.beak=localPoint(head,tip);rig.tailTip=localPoint(tail,[-.463,0,0]);
  };
  w.focus(...localPoint(pivot,[-.213,-.031,0]),5.96);
  w.focusPoint.angles=[-.039,.102];
}

// Leiothrix sits across its perch. Two opposing sets of toes enclose the
// actual radius of the cane, while the hocks accommodate the body shifts.
function redBilledLeiothrix(w,p,s=.571) {
  const yaw=-.286,orientation=heading(yaw);
  const feet=w.actor(p);
  setPart(feet,p,orientation,s);
  const body=w.actor(p),head=w.actor(p);
  const bark="716040",toe="9d5541",olive="737b32";
  const bodyWidth=contour(body.mesh,[
    [-.326,.004,-.034,.026],[-.278,.041,-.087,.063],[-.201,.092,-.132,.101],
    [-.088,.126,-.161,.139],[.034,.136,-.16,.143],[.121,.131,-.132,.133],
    [.186,.11,-.082,.106],[.231,.069,-.026,.066],[.251,.047,.009,.029]
  ],(x,y,z,h,t)=>{
    const back=tint("676c30","888a32",smooth(-.09,.135,x));
    const breast=tint("e6aa25","e98322",smooth(.051,.173,x));
    const belly=tint(tint("ccc49e","eee3b6",smooth(-.312,-.087,x)),breast,smooth(-.037,.127,x));
    const cheek=tint(belly,"ffd549",smooth(.151,.228,x));
    return tint(cheek,back,smooth(-.26,.577,h+.08*sin(t*8.354)));
  });
  foldedWings(body.mesh,bodyWidth,{type:"leiothrix",front:.135,length:.502,
    mid:.038,lift:.048,height:.164,bulge:.148,coat:"626934",tip:"2c3535",edge:"84935a"});
  const tail=fanTail(w,p,.423,.077,"353d3c","b3ab87",{fork:.118,curve:-.024});
  contour(tail.mesh,[[-.443,.004,-.013,.025],[-.397,.009,-.014,.06],[-.264,.02,-.026,.058],
    [-.148,.043,-.059,.059],[-.082,.055,-.076,.076],[.005,.022,-.021,.049]],
    (x,y,z,h)=>tint(tint("424646","8d914d",smooth(-.326,-.108,x)),h<0?"e7d997":"6f743b",smooth(-.211,-.129,x)),mat.feather,21,21);
  for(const side of [-1,1]){
    feather(tail.mesh,[0,.026,0],[-.297,.008,side*.046],.024,nearSide,(t,v)=>tint(olive,"373d38",smooth(.21,.91,t)));
  }
  const headWidth=contour(head.mesh,[
    [-.157,.019,-.024,.021],[-.127,.078,-.09,.074],[-.072,.115,-.12,.11],[-.009,.128,-.13,.127],
    [.052,.108,-.119,.114],[.099,.075,-.089,.086],[.127,.035,-.057,.053],[.143,.006,-.024,.03]
  ],(x,y,z,h)=>{
    const black=smooth(.02,.007,abs(y+.023-.173*x))*smooth(.029,.115,x);
    const crown=tint("72772e","a8a238",smooth(-.076,.125,x));
    const mask=tint("8e9176","dad7b0",smooth(-.141,.038,x));
    const ear=tint(mask,"f9dd85",smooth(-.101,.036,x)*smooth(-.037,.024,y));
    const cheek=tint(ear,crown,smooth(.019,.062,y-.063*x));
    const chin=tint(cheek,"ffcf2d",smooth(-.035,-.066,y-x*.163)*smooth(-.093,.076,x)*.98);
    return tint(chin,"454534",black*.79);
  },mat.feather,48,52);
  const eyes=flightEyes(w,head,[.046,.017,headWidth(.046,.017)],.026,"ecd477","392621");
  for(const side of [-1,1]) {
    // A fine pale eye-stripe breaks into short strokes at the ear.
    for(let j=0;j<7;j++){
      const welt=Array.from({length:12},(_,i)=>{
        const t=i/11,x=.102-.174*t,y=.029+.016*sin(t*Math.PI)+.0027*j-.017*t;
        return [x,y,(headWidth(x,y)+.0014)*side];
      });
      line(head.mesh,welt,welt.map((_,i)=>.00028+.0022*sin(i/11*Math.PI)),j<3?"e7cf70":"b8ae47",mat.feather,4);
    }
    for(let i=0;i<6;i++){
      const h=-.045+.009*i;
      const path=Array.from({length:9},(_,j)=>{
        const x=.019-.013*j+.01*sin(i*1.86),y=h-.00167*j;
        return [x,y,side*(headWidth(x,y)+.0012)];
      });
      line(head.mesh,path,path.map((_,j)=>.00061+.0012*sin(j*.393)),i%2?"c6c195":"adae91",mat.feather,4);
    }
  }
  const bill=sculptBill(w,head,[[.092,-.031,.018,.047],[.127,-.024,.031,.039],
    [.171,-.028,.032,.027],[.218,-.039,.017,.015],[.243,-.053,.004,.002]],
    "ec3c20","f67332","872f1d",.716);
  const throat=flexTube(w,15,32,mat.feather,(t,f,[h])=>tint(tint("e98e2a","f9ce32",smooth(.039,.724,t)),olive,smooth(-.33,.231,h)));
  // Carve an unobstructed landing branch with the same axis as the claws.
  const cp=z=>localPoint(feet,[0,0,z]);
  const radius=.029;
  const start=cp(-.263),end=cp(.278);
  line(feet.mesh,[[0,0,-.266],[0,0,.282]],radius,bark,mat.wood,17);
  for(const z of [-.18,.164]){
    rod(feet.mesh,[0,0,z],[0,0,z+.012],radius*1.19,"a29155",mat.wood,17);
  }
  const joint=[-1.23,1.67,1.03];
  const tangent=normalize(subtract(end,start));
  timber(w.green,[w.at(-1.87,.74),[-1.61,1.31,.81],joint,[-.907,1.658,.893],
    subtract(start,scale(tangent,.207)),start],[.041,.037,.031,.024,.02,radius*s],bark,{steps:8,sides:12});
  const outer=shoot(w.green,{p:end,r:radius*s,dir:tangent,u:1},shift(end,.195,.068,.281),
    radius*s,"776335",{bend:-.183,curl:.243,wind:.049,steps:14,sides:9});
  for(let i=0;i<7;i++) {
    const joint=bud(outer,.153+.138*i);
    const a=azimuth(joint.dir)+(i%2?-1:1)*(.916+.239*cos(3.617*i));
    const tip=polar(joint.p,a,-.117-.046*sin(i*1.522),.148+.049*sin(i*3.28));
    liveLeaf(w,joint.p,tip,.017,tone("657a39",.91+.18*cos(i)),.048,sin(a),.231,"lance",joint.wind);
  }
  const legs=[];
  for(const sign of [-1,1]){
    const z=.074*sign,ankle=[.003,.051,z];
    ellipsoid(feet.mesh,ankle,[.016,.018,.019],toe,mat.horn,0,11,6);
    for(let i=-1;i<=2;i++){
      const rear=i===2,dx=rear?-1:1,drift=rear?.011:i*.023;
      const points=Array.from({length:10},(_,k)=>{
        const t=k/9,theta=t*(rear?2.278:1.764+(i===0?.45:0));
        const d=radius+.007+.011*(1-t)**4;
        return [dx*d*sin(theta),d*cos(theta),z+drift*t];
      });
      line(feet.mesh,points,points.map((_,i)=>.0087-i*.00042),toe,mat.horn,7);
      const last=points[9];
      const clamped=[last[0]*.667,last[1]-.009,last[2]];
      line(feet.mesh,[last,shift(last,-dx*.004,-.008,0),clamped],[.006,.0044,.001],"553323",mat.horn,6);
    }
    const hock=movingLimb(w,[.016,.013,.011,.01],"ab6247");
    const thigh=movingLimb(w,[.037,.04,.022,.015],"c4ad74",mat.feather);
    legs.push({sign,ankle:localPoint(feet,ankle),hock,thigh});
  }
  const rig=w.animal={species:"leiothrix",head,body,tail,legs};
  feet.animate=(_,t,age)=>{
    const u=t%10.27,v=t%6.49,alert=easeCycle(age,.018,.159,.58,.99);
    const look=timedCurve(u,[[0,.05],[.636,.014],[.849,-.636],[1.494,-.577],[1.724,-.083],[2.711,-.03],
      [2.913,.513],[3.376,.481],[3.67,.056],[4.87,.037],[5.1,-.455],[5.68,-.392],[5.98,.016],
      [6.931,.015],[7.14,-.926],[7.916,-.918],[8.19,-.336],[9.21,-.27],[9.382,.058],[10.27,.05]]);
    const chirp=max(easeCycle(v,.843,.046,.081,.096),easeCycle(v,1.124,.061,.037,.113),
      easeCycle(v,3.712,.047,.084,.163),easeCycle(v,4.039,.038,.062,.108),easeCycle(v,4.249,.051,.044,.097));
    const dip=easeCycle(u,6.031,.262,.22,.237)+.37*easeCycle(u,9.073,.14,.163,.194);
    const tailBeat=easeCycle(u,2.84,.07,.07,.206)+easeCycle(u,5.831,.142,.083,.226)+easeCycle(u,8.433,.085,.045,.129);
    const breath=sin(t*5.42)*.0027+.0013*sin(t*8.561);
    const rise=.337+.028*chirp+.034*alert-.24*dip+.024*sin(t*1.834);
    const point=[-.009+.02*dip+.006*sin(t*2.1),.263+breath-.031*dip+.014*alert,-.014*look];
    followPart(body,feet,point,heading(.081*look,rise,-.034*look),[1,1+breath*2.3,1+breath*1.7]);
    const headPoint=shift(point,.187+.072*dip-.014*alert,.143+.027*chirp-.117*dip+.027*alert,-.033*look+.011*alert);
    const turn=look*.91-.466*alert+.021*sin(t*4.623);
    const nod=.058+.144*chirp+.11*alert+.083*sin(2.676*t)-.526*dip;
    followPart(head,feet,headPoint,heading(turn,nod,.106*look+.086*alert));
    followPart(throat,feet,ORIGIN);
    throat.bend([[...shift(point,.052,.028,0),.074,.081],
      [...shift(blend3(point,headPoint,.523),-.006,-.011,0),.116,.112],
      [...shift(blend3(point,headPoint,.716),-.006,-.006,0),.126,.111],
      [...shift(headPoint,-.019,-.031,0),.087,.081],
      [...shift(headPoint,-.011,-.014,0),.054,.054]]);
    eyes(eyelid(t,.653));bill(chirp*.244);
    const anchor=localPoint(body,[-.192,.009,0]);
    setPart(tail,anchor,compose(orientation,heading(-look*.179,.347-.18*dip-.202*tailBeat+.057*sin(3.346*t),.184+.124*turn)),s);
    for(const {sign,ankle,hock,thigh} of legs){
      const hip=localPoint(body,[.02,-.087,sign*.064]);
      const knee=jointBetween(hip,ankle,s*.11,s*.096,rotateVector([-1,.15,.11*sign],orientation));
      spanPart(hock,knee,ankle,s);
      spanPart(thigh,hip,knee,s);
    }
    rig.gape=chirp;
  };
  w.focus(...localPoint(feet,[-.091,.261,.0]),6.19);
  w.focusPoint.angles=[-.063,.232];
}

// Alectoris chukar. The black gorget follows the throat as the head turns.
// The flank bands curve around the barrel of the breast, beneath the wing.
function chukar(w,s=.594){
  const start=[-1.44,.802,1.109];
  const body=w.actor(start),head=w.actor(start);
  const fawn="bda688",mantle="8f826d",cream="efe0b9",dark="282128";
  const span=contour(body.mesh,[
    [-.389,.033,-.025,.016],[-.334,.074,-.063,.074],[-.239,.122,-.127,.133],
    [-.13,.165,-.178,.17],[.011,.166,-.198,.181],[.132,.153,-.187,.156],
    [.214,.123,-.12,.121],[.251,.092,-.068,.083],[.271,.038,-.018,.033],[.276,.018,.013,.004]
  ],(x,y,z,h)=>{
    const breast=tint("a7a39c","c2a987",smooth(-.073,-.16,y));
    const under=tint("d4bf9b",breast,smooth(-.21,.062,x));
    return tint(under,mantle,smooth(.118,.775,h-x*.739));
  },mat.feather,57,53);
  foldedWings(body.mesh,span,{type:"chukar",front:.116,length:.493,height:.175,mid:.099,lift:-.063,bulge:.148,
    coat:"9b8872",tip:"746855",edge:"b2a797"});
  for(const sign of [-1,1]){
    surface(body.mesh,124,26,(u,v)=>{
      const f=pow(max(.001,sin(Math.PI*u)),.333);
      const x=mix(-.258,.153,u)+v*(.048-.091*u)+.009*sin(v*4.81+3*u)-.026*sin(Math.PI*v);
      const y0=-.071-.058*sin(Math.PI*u);
      const y=mix(y0,mix(-.119-.061*sin(u*2.96),-.018+.127*u+.016*sin(u*3.57),v),f);
      const sharp=.012*sin(v*17.31+u*7.57)+.019*sin(v*6.32-u*17.437);
      const phase=9.13*pow(u,.921)+.154*sin(8.94*u)+sharp-.162*v;
      const bar=(phase%1+1)%1;
      const fade=smooth(.01,.083,u)*smooth(1,.958,u)*smooth(.0,.197,v)*smooth(.998,.922,v);
      const thickness=.009+.027*(1-u)*v+.0047*(1.-cos(bar*TAU))+.0039*f;
      const z=sign*(span(x,y)+thickness);
      const line=smooth(.194,.338,bar)*smooth(.746,.568,bar);
      const stripe=tint("e7cc9f","fff3d6",smooth(.469,.794,bar));
      const ochre=tint(stripe,"8d3d1f",smooth(.069,.233,bar)*smooth(.552,.308,bar));
      const paint=tint(ochre,"231e23",line);
      const base=tint("c9b58f","a68a71",v);
      return {p:[x,y,z],c:tint(base,paint,fade),aux:washUV(u,v)};
    },mat.feather);
  }
  const tail=fanTail(w,start,.264,.094,"906444","d6b787",{curve:-.023,fork:-.117});
  contour(tail.mesh,[[-.248,.006,-.009,.019],[-.211,.018,-.014,.056],[-.09,.052,-.042,.072],[.01,.022,-.018,.076]],
    (x,y,z,h)=>tint("936448","8d8574",smooth(-.17,.73,h)),mat.feather,19,19);
  const face=contour(head.mesh,[
    [-.145,.013,-.037,.019],[-.118,.058,-.09,.069],[-.061,.099,-.117,.095],
    [.002,.108,-.117,.104],[.055,.096,-.093,.093],[.105,.065,-.071,.076],
    [.131,.016,-.041,.043],[.139,.004,-.024,.022]
  ],(x,y,z,h)=>{
    const neck=tint("878783","b4a289",smooth(-.081,.068,y));
    const maskY=.0176+.127*x-.004*sin(27*x);
    const band=smooth(.024,.013,abs(y-maskY))*smooth(-.097,-.035,x);
    const sweep=smooth(-.088,-.039,x+.378*y);
    const bib=smooth(-.06,-.017,x+.396*y)*smooth(.02,-.015,y);
    const eye=tint(neck,cream,bib);
    return tint(eye,dark,max(band,sweep*(1-bib)*smooth(.029,-.006,y)));
  },mat.feather,57,65);
  for(const sign of [-1,1]){
    const points=[[.133,.008],[.101,.018],[.057,.025],[.012,.026],[-.037,.011],[-.059,-.015],
      [-.056,-.046],[-.034,-.081],[.019,-.102],[.067,-.083]];
    const lineOfCheek=Array.from({length:45},(_,i)=>{
      const [x,y]=fair(points,i/44);
      return [x,y,sign*(face(x,y)+.0007)];
    });
    line(head.mesh,lineOfCheek,lineOfCheek.map((_,i)=>.0065+.011*sin(Math.PI*i/44)),dark,mat.feather,9);
    line(head.mesh,[[.069,-.018,.071*sign],[.111,-.027,.052*sign],[.146,-.033,.039*sign]],
      [.003,.009,.004],dark,mat.feather,6);
  }
  const eyes=flightEyes(w,head,[.046,.021,face(.046,.021)+.004],.022,"d1351e","5f301f");
  const bill=sculptBill(w,head,[[.083,-.019,.03,.056],[.119,-.017,.04,.049],[.159,-.024,.044,.039],
    [.198,-.031,.032,.025],[.219,-.046,.021,.013],[.229,-.057,.004,.002]],"d92e20","ae332a","772622",.601);
  const neck=flexTube(w,17,40,mat.feather,(t,f,[h])=>{
    const edge=.632+.199*h;
    const collar=smooth(.132,.056,abs(t-edge))*smooth(.523,.162,h);
    const bib=tint("aaa192",cream,smooth(.026,-.537,h)*smooth(.427,.804,t));
    const base=tint(bib,"908871",smooth(-.136,.911,h)*.89);
    return tint(base,dark,collar);
  });
  const legs=pairOfLegs(w);
  // Two short runs on the upper ledge, separated by a fore-and-aft weight
  // shift and a turn made in small alternating steps around the inside foot.
  const route=[
    [0,-1.44,1.109,-.23],
    [1.67,-1.389,1.122,-.24,.19],[1.923,-1.316,1.144,-.236,.194],
    [2.161,-1.245,1.158,-.19,.193],[2.379,-1.216,1.164,-.18,.169],[2.624,-1.215,1.164,-.18,.172],
    [4.14,-1.191,1.171,-.56,.194],[4.397,-1.174,1.187,-1.415,.206],[4.632,-1.186,1.194,-2.183,.193],
    [4.858,-1.202,1.194,-2.89,.181],[5.11,-1.226,1.185,-3.16,.217],[5.34,-1.213,1.188,-3.19,.187],
    [7.99,-1.272,1.185,-3.34,.203],[8.217,-1.352,1.156,-3.403,.181],[8.473,-1.408,1.14,-3.456,.186],
    [8.694,-1.453,1.128,-3.63,.187],[9.238,-1.477,1.11,-4.397,.194],[9.472,-1.473,1.087,-5.001,.196],
    [9.731,-1.464,1.087,-5.73,.191],[9.99,-1.44,1.109,-TAU-.23,.214],[10.23,-1.44,1.109,-TAU-.23,.18],
    [12.672,-1.44,1.109,-TAU-.23,.18]
  ];
  const rig=w.animal={species:"chukar",body,head,legs,tail};
  let floorAt,walk;
  const tip=[.229,-.057,0];
  body.animate=(_,time,age)=>{
    if(!walk){
      floorAt=walkingSurface(w,-1.94,.71,-.74,1.59);
      walk=gaitPlan(route,.073*s,floorAt,.066*s);
    }
    const step=walk(time),{x,z,height,yaw,t,weight,lift}=step;
    const alert=easeCycle(age,.06,.19,.53,.439);
    const dip=max(easeCycle(t,.556,.193,.077,.216),easeCycle(t,1.108,.147,.048,.17),
      easeCycle(t,5.997,.221,.09,.256),easeCycle(t,6.589,.174,.064,.193),easeCycle(t,10.834,.209,.119,.247))*(1-alert);
    const glance=timedCurve(t,[[0,.02],[.312,-.133],[.473,0],[2.589,.056],[2.839,-.681],[3.271,-.641],
      [3.538,.342],[3.991,.254],[4.363,-.596],[4.968,-.079],[5.57,.035],[6.889,.0],[7.113,.589],
      [7.706,.569],[7.984,.044],[8.794,.0],[9.191,-.571],[9.979,-.151],[10.332,0],[11.45,.043],
      [11.67,-.546],[12.113,-.516],[12.672,.02]]);
    const roll=.249-.471*dip-.093*lift+.009*sin(t*4.424);
    const origin=[x,height+s*(.338+.018*lift+.023*alert-.061*dip),z];
    setPart(body,origin,heading(yaw,roll,.043*weight),s,[1,1+.0091*sin(4.12*t),1]);
    const neckBase=localPoint(body,[.114,.032,0]);
    const survey=.19*alert-.04+.078*sin(t*2.713)+.037*weight;
    const turn=yaw+(glance-.294*alert)*(1-dip);
    const headRotation=heading(turn,mix(survey,-1.049,dip),.086*glance);
    const stretch=.032*alert+.014*sin(3.28*t)+.023*lift;
    const headPoint=add(origin,spinY(scale([.176+.022*lift+.187*dip,.316+stretch-.058*lift,.017*weight],s),yaw));
    const beakOffset=scale(rotateVector(tip,headRotation),s);
    const floor=floorAt(headPoint[0]+beakOffset[0],headPoint[2]+beakOffset[2]);
    headPoint[1]=mix(headPoint[1],floor-beakOffset[1]+.0013,dip);
    setPart(head,headPoint,headRotation,s);
    const mid=blend3(neckBase,headPoint,.586);
    const loc=localPoint(head,[-.016,-.027,0]);
    const throat=add(mid,spinY(scale([.003-.027*dip,-.016,0],s),yaw));
    neck.bend([[...neckBase,.101*s,.104*s],[...blend3(neckBase,throat,.537),.117*s,.114*s],
      [...throat,.107*s,.106*s],[...loc,.097*s,.093*s],[...headPoint,.057*s,.058*s]],spinY(nearSide,yaw));
    eyes(eyelid(t,.717));bill(.087*easeCycle(t,1.348,.057,.039,.085));
    setPart(tail,localPoint(body,[-.224,.012,0]),heading(yaw-.063*weight,roll+.095-.063*lift),s);
    placeLegs(legs,step,body,s,floorAt);
    rig.contact=dip;rig.step=step;rig.surface=floorAt;rig.beak=localPoint(head,tip);
  };
  w.focus(-1.315,.993,1.14,5.87);
  w.focusPoint.angles=[-.061,.176];
}

// Little egret. The footfalls, gaze shifts, neck draw and bill contact have
// distinct timings. A folded neck straightens into a short fishing strike.
function littleEgret(w,coast){
  const s=coast?.553:.447;
  const start=coast?[2.043,0,.038]:[-1.392,.051,1.574];
  const body=w.actor(start),head=w.actor(start),crest=w.actor(start);
  const chalk="f1f0e9",light="fffcf3",grey="becad0",deep="8a9da4";
  const span=contour(body.mesh,[
    [-.413,.021,-.024,.022],[-.371,.072,-.044,.066],[-.262,.119,-.097,.121],
    [-.147,.152,-.135,.148],[-.031,.164,-.162,.153],[.087,.148,-.161,.148],
    [.168,.112,-.137,.116],[.223,.071,-.102,.083],[.262,.033,-.047,.063],[.272,0,-.013,.007]
  ],(x,y,z,h)=>tint(grey,light,smooth(-1.19,.727,h)));
  foldedWings(body.mesh,span,{type:"egret",front:.173,length:.602,height:.223,mid:.05,lift:.011,bulge:.156,
    coat:"ebece4",tip:"d3dcdc",edge:"fffdf1"});
  const tail=fanTail(w,start,.275,.105,"dcdfdd","fffbec",{curve:-.015,fork:-.136});
  for(const sign of [-1,1]){
    // Loose scapular plumes curve independently of the folded wing.
    for(let j=0;j<21;j++){
      const u=j/20,theta=u*1.15;
      const p=[.067+.037*sin(j*8.7),.131*cos(theta),sign*(.021+.116*sin(theta))];
      const q=[-.421-.094*cos(theta)+.025*sin(j*3.91),.022+.091*cos(theta)-.061*u,sign*(.021+.077*sin(theta))];
      feather(body.mesh,p,q,.0089,[0,-sin(theta),sign*cos(theta)],j%3?chalk:light,
        [0,.056+.006*sin(4.15*j),sign*.043],12,3);
    }
    for(let j=0;j<11;j++){
      const a=j/10;
      const p=[.191,.029-.082*a,sign*(.025+.071*a)];
      const q=[.114-.169*a,-.195-.039*sin(j*2.74),sign*(.037+.104*a)];
      feather(body.mesh,p,q,.009,[0,0,sign],j%2?chalk:"e0e6df",[.057,.016,.024*sign],13,3);
    }
  }
  const shape=contour(head.mesh,[
    [-.128,.004,-.017,.021],[-.099,.056,-.039,.051],[-.036,.082,-.065,.071],
    [.021,.076,-.068,.067],[.078,.047,-.048,.053],
    [.106,.019,-.037,.033],[.124,-.007,-.025,.019]
  ],(x,y,z,h)=>{
    const wash=tint("d0d9d8","fffdf5",smooth(-1,.81,h));
    const mask=smooth(.024,.006,abs(y-x*.14+.014))*smooth(.022,.082,x);
    return tint(wash,"a79457",mask);
  },mat.feather,39,36);
  const eyes=flightEyes(w,head,[.049,.007,shape(.049,.007)],.0148,"d7ac41","af8534","c1aa65");
  const tip=[.462,-.039,0];
  const bill=sculptBill(w,head,[[.038,-.028,.014,.039],[.091,-.023,.031,.041],[.124,-.021,.034,.034],
    [.239,-.024,.024,.021],[.398,-.032,.011,.009],[tip[0],tip[1],.0019,.0018]],"282f34","53565a","221e21",.627);
  for(const sign of [-1,1]){
    line(head.mesh,[[.047,.003,.066*sign],[.094,-.01,.044*sign],[.128,-.027,.027*sign]],
      [.0048,.009,.003],"8d894d",mat.horn,6);
    line(head.mesh,[[.033,-.016,.061*sign],[.068,-.019,.056*sign],[.102,-.024,.041*sign],[.147,-.026,.03*sign]],
      [.001,.004,.0026,.001],"4a3837",mat.horn,7);
    const a=[-.04,.039,sign*.024],b=[-.342,-.139,sign*.053];
    feather(crest.mesh,a,b,.0054,UP,light,[-.008,.087,.039*sign],18);
    for(let i=0;i<11;i++){
      const u=i/10;
      const end=[-.144-.036*sin(i*2.76),.066-.112*u,.035*sign];
      feather(head.mesh,[-.024,.076-.091*u,sign*.044],end,.0068,UP,i%3?light:chalk,[0,.011,sign*.006],8,2);
    }
  }
  const neck=flexTube(w,43,24,mat.feather,(t,f,[h])=>{
    const soft=tint("c9d5da",light,.605+.33*h);
    const plume=pow(abs(sin(f*37.699+.76*t)),11);
    return tint(soft,"faf9f2",.195*plume);
  });
  const legs=pairOfLegs(w,true);
  const angle=Math.PI+.109;
  const route=coast?[
    [0,2.043,.038,angle],[1.661,1.965,.049,3.21,.761],[2.728,1.813,.047,3.218,.739],
    [3.797,1.722,.064,3.31,.752],[4.532,1.724,.067,3.306,.432],
    [8.208,1.681,.102,3.929,.48],[8.831,1.689,.137,4.736,.416],
    [9.472,1.722,.166,5.668,.413],[10.125,1.804,.162,6.423,.558],
    [11.057,1.932,.127,6.572,.711],[12.021,2.029,.079,6.517,.687],[12.718,2.043,.044,6.57,.472],
    [13.831,2.069,.039,7.314,.488],[14.457,2.049,.011,8.117,.448],[15.041,2.039,.013,8.893,.416],
    [15.658,2.043,.038,angle+TAU,.41],[16.212,2.043,.038,angle+TAU,.391],[18.553,2.043,.038,angle+TAU,.41]
  ]:[
    [0,-1.392,1.574,-.37],[1.793,-1.359,1.601,-.429,.769],[2.861,-1.318,1.627,-.385,.736],
    [7.897,-1.328,1.635,-.758,.521],[9.33,-1.353,1.594,-.318,.61],
    [10.36,-1.392,1.574,-.37,.587],[11.34,-1.392,1.574,-.37,.649],[13.26,-1.392,1.574,-.37,.5]
  ];
  const rig=w.animal={species:"egret",head,body,legs,tail};
  let floorAt,walk,inWater=false;
  const waiting=[
    [.169,.013,.119],[.252,-.017,.102],[.328,.018,.084],[.359,.129,.064],
    [.301,.267,.053],[.263,.395,.047],[.302,.512,.049],[.368,.563,.053],[.425,.567,.048]
  ];
  const stalking=[
    [.169,.013,.119],[.256,-.032,.097],[.367,-.051,.078],[.473,-.007,.058],
    [.51,.089,.051],[.558,.179,.047],[.636,.229,.047],[.712,.244,.056],[.764,.231,.047]
  ];
  const dart=[
    [.164,-.046,.111],[.261,-.105,.101],[.361,-.162,.078],[.453,-.196,.06],
    [.536,-.197,.053],[.617,-.158,.049],[.704,-.105,.047],[.786,-.13,.057],[.832,-.181,.049]
  ];
  body.animate=(_,time,age)=>{
    if(!walk){
      floorAt=coast?walkingSurface(w,.49,-.72,2.71,.771):walkingSurface(w,-1.983,.971,-.495,2.151);
      walk=gaitPlan(route,s*.069,floorAt,s*.152);
    }
    const step=walk(time),{x,z,height,yaw,t,weight,lift}=step;
    const alert=easeCycle(age,.04,.191,.673,.671);
    const watch=easeCycle(t,2.752,1.563,2.145,.641)*(1-alert);
    const plunge=easeCycle(t,5.049,.226,.148,.381)*(1-alert);
    const glance=.153*sin(t*1.858)+.129*sin(t*3.135)+alert*.426;
    const roll=-.083-.203*watch-.227*plunge+.041*lift;
    const origin=[x,height+s*(.616-.044*watch-.084*plunge+.021*lift+.009*alert),z];
    setPart(body,origin,heading(yaw,roll,.047*weight),s,[1,1+.008*sin(t*4.31),1]);
    setPart(tail,localPoint(body,[-.229,.013,0]),heading(yaw-.038*weight,roll-.074+.033*sin(t*2.443)),s);
    const turn=glance*(1-watch)+.068*watch+.049*weight;
    const pitch=mix(-.087+.073*sin(t*2.877),-.467,watch)-.656*plunge;
    const hq=heading(yaw+turn,pitch,-.141*glance);
    const guide=spinY(nearSide,yaw+turn*.5);
    const knots=waiting.map((pt,j)=>{
      const [x,y,r]=blend3(blend3(pt,stalking[j],watch),dart[j],plunge);
      const u=j/(waiting.length-1);
      const drift=weight*.019*cos(t*3.7)+.014*sin(t*2.63)-.067*alert;
      const off=spinY([x+u*drift,y+u*(alert*.082+.009*sin(t*2.1)),-.126*turn*u*u],yaw);
      return [...add(origin,scale(off,s)),r*s];
    });
    const base=localPoint(body,[.163,.021,0]);
    knots[0]=[...base,s*.109];
    const p=knots.at(-1).slice(0,3);
    const reach=scale(rotateVector(tip,hq),s);
    const floor=floorAt(p[0]+reach[0],p[2]+reach[2]);
    const target=max(floor+.004,-.012)-reach[1];
    const delta=(target-p[1])*plunge;
    for(let j=4;j<knots.length;j++)knots[j][1]+=delta*smooth(3,8,j);
    p[1]+=delta;
    neck.bend(knots,guide);
    setPart(head,p,hq,s);
    followPart(crest,head,ORIGIN,heading(-.051*sin(3*t),.051*sin(t*4.3)+.063*weight));
    eyes(eyelid(t,.39));bill(.047+.131*easeCycle(t,5.49,.169,.097,.194));
    placeLegs(legs,step,body,s,floorAt,true);
    const beak=localPoint(head,tip);
    const wet=beak[1]<.003&&floor<0;
    if(wet&&!inWater)w.ripple(beak[0],beak[2],.68);
    inWater=wet;
    for(const [i,leg] of legs.entries()) {
      const f=step.feet[i],wet=f.lift<.11&&f.p[1]<.007;
      if(wet&&!leg.splash&&leg.splash!==undefined)w.ripple(f.p[0],f.p[2],.361);
      leg.splash=wet;
    }
    rig.step=step;rig.surface=floorAt;rig.contact=plunge;rig.beak=beak;
  };
  w.focus(...(coast?[1.762,.321,.112]:[-1.221,.319,1.577]),coast?4.991:5.41);
  w.focusPoint.angles=coast?[.486,.231]:[-.22,.296];
}
