"use strict";

// Local outline stations join the snout, jaw and body. The two studies share
// an articulated pose, with different markings, toes and dorsal structure.
function frog(w,p,s,angle,floorAt){
  const tree=w.id===0,green=tree?"489349":"8c993b",shadow=tree?"285837":"545626";
  const lower=tree?"ccad87":"e3d89e",ochre=tree?"a4ae45":"b5843c";
  const body=w.actor(p),head=w.actor(p),throat=w.actor(p),hands=[];
  const spots=tree?10:29;
  const patches=Array.from({length:spots},(_,j)=>[
    -.227+.286*hash2(38,j,6),(.72*hash2(311,j,9)+.09)*(j%2?1:-1),
    (tree?.006:.015)*(.722+hash2(44,j,8)),tree?.052:.105
  ]);
  const back=[
    [-.269,.087,.067,.009],[-.235,.138,.035,.064],[-.15,.184,.014,.113],[-.057,.198,.017,.13],
    [.032,.204,.034,.117],[.089,.213,.066,.136],[.168,.217,.091,.14],[.229,.194,.113,.104],
    [.282,.17,.132,.066],[.298,.156,.138,.028],[.301,.149,.145,.004]
  ];
  function mouth(x){return .113+.027*smooth(.027,.281,x)+.007*sin((x-.043)*22);}
  const shape=contour(body.mesh,back,(x,y,z,h,t,u)=>{
    const side=sin(TAU*u);
    const crest=.5+.245*sin(61*x+side*7.93)+.111*cos(75*z-19*x);
    let c=tint(shadow,green,.54+crest*.494);
    if(!tree)c=tint(c,"e0cb73",smooth(.008,.002,abs(z))*.877);
    if(h>-.24){
      for(const [ax,az,rx,rz] of patches){
        if(abs(x-ax)>rx*1.461)continue;
        const d=hypot((x-ax)/rx,(side-az)/rz);
        c=tint(c,tree?"644332":"332f26",smooth(1.12,.61,d+.21*sin(93*z))*.819);
      }
    }
    const stripe=smooth(.066,.125,x)*smooth(.014,.006,abs(y-.181+.132*(x-.154)))*smooth(.311,.22,x)*smooth(.012,.066,abs(z));
    if(!tree)c=tint(c,"433020",stripe);
    const throat=smooth(mouth(x)+.002,mouth(x)-.008,y)*smooth(-.025,.081,x);
    return tint(c,lower,max(throat,smooth(-.435,-.876,h)));
  },mat.skin,79,72);
  for(const side of [-1,1]){
    const at=(x,y,depth=.001)=>[x,y,side*(shape(x,y)+depth)];
    const rim=Array.from({length:23},(_,j)=>{
      const x=.045+.251*j/22;return at(x,mouth(x));
    });
    line(body.mesh,rim,rim.map((_,j)=>.0015+.0023*sin(j*.142)),"5e462e",mat.skin,7);
    const brow=Array.from({length:24},(_,j)=>{
      const x=.05+.237*j/23;return at(x,.165+.029*sin(.16*j)+.003*cos(.34*j));
    });
    line(body.mesh,brow,brow.map((_,j)=>.002+.004*sin(.133*j)),tree?"888341":"a47630",mat.skin,6);
    const ear=at(.064,.154,-.002);
    ellipsoid(body.mesh,ear,[.034,.033,.013],tree?"647837":"7c6631",mat.skin,0,19,10);
    ellipsoid(body.mesh,shift(ear,0,0,.007*side),[.026,.025,.009],tree?"739341":"827243",mat.skin,0,15,9);
    const nostril=at(.261,.17,-.001);
    ellipsoid(body.mesh,nostril,[.011,.007,.008],ochre,mat.skin,0,13,7);
    ellipsoid(body.mesh,shift(nostril,.002,.002,.005*side),[.007,.004,.006],"302b18",mat.skin,0,12,7);
    const arc=Array.from({length:21},(_,j)=>{
      const t=j/20,x=-.236+.367*t,y=.108+.093*sin(t*1.46)+.013*sin(t*4.91);
      return at(x,y);
    });
    line(body.mesh,arc,arc.map((_,i)=>.0024+(tree?.0031:.0076)*sin(i*.151)),tree?"8ca644":"cfaa4e",mat.skin,7);
    for(let j=0;j<13;j++){
      const x=-.219+.247*hash2(37,j,38),y=.061+.068*hash2(j,40,5);
      const r=.003+.009*hash2(77,j,19);
      const a=at(x,y,-.0014);
      ellipsoid(body.mesh,a,[r*1.26,r,r*.59],tree?"694437":"373322",mat.skin,0,9,6);
      if(tree)ellipsoid(body.mesh,shift(a,0,0,r*.289*side),[r,r*.751,r*.41],"f4d48d",mat.skin,0,9,5);
    }
    // A raised orbit, horizontal pupil, two glints and a retracting iris.
    ellipsoid(body.mesh,[.155,.199,side*.094],[.069,.065,.062],green,mat.skin,0,26,14);
    const c=tree?"b9b43e":"c28a2f";
    const ring=[.006,0,.124*side];
    const put=(x,y,z,rx,ry,rz,col)=>ellipsoid(head.mesh,shift(ring,x,y,z*side),[rx,ry,rz],col,mat.lens,.517*side,23,13);
    put(0,0,0,.053,.052,.035,"312f1f");
    put(.002,0,.005,.049,.047,.034,c);
    put(.009,0,.012,.044,.04,.028,tree?"9ca044":"ba812e");
    put(.021,.001,.027,.036,.016,.016,"10161b");
    put(.029,.019,.035,.0063,.0053,.0051,"fff9d8");
    put(-.013,-.012,.034,.0033,.002,.002,"e5d8b4");
  }
  ellipsoid(throat.mesh,ORIGIN,[.13,.053,.108],tree?"e6c584":"ebdfaf",mat.skin,0,31,16);

  // Hind legs fold twice. Feet stay planted on the host leaf or plank
  // through the crouch, then trail at takeoff and reach forward to land.
  const limb=(profile,base,bands)=>{
    const a=w.actor(ORIGIN);
    contour(a.mesh,profile.map((r,i)=>[i/(profile.length-1),r,-r,r*.91]),
      (x,y,z,h,t,u)=>{
        const stripe=smooth(.22,.86,sin(6*Math.PI*x+.734*cos(14*u)));
        return tint(tint(lower,base,smooth(-.872,.065,h)),tree?"416e33":"463922",bands*stripe);
      },mat.skin,24,15);
    return a;
  };
  const facing=heading(angle);
  const base=[p[0],floorAt(p[0],p[2]),p[2]];
  const localToWorld=q=>add(base,spinY(scale(q,s),angle));
  for(const rear of [false,true])for(const side of [-1,1]){
    const upper=limb(rear?[.034,.055,.069,.064,.051,.029]:[.031,.038,.036,.031,.019],green,.429);
    const lowerLeg=limb(rear?[.031,.047,.051,.044,.032,.02]:[.021,.032,.029,.023,.013],tree?"70983e":"998438",.667);
    const hand=w.actor(p),m=hand.mesh;
    const skin=tree?"8c592b":"a98a4f";
    const elbow=w.actor(p),radius=rear?.035:.023;
    ellipsoid(elbow.mesh,ORIGIN,[radius,radius,radius],tree?"71943d":"776331",mat.skin,0,14,8);
    const ankle=[0,rear?(tree?.049:.034):.018,0],palm=rear?[.141,.018,.016*side]:[.042,.013,0];
    line(m,[ankle,blend3(ankle,palm,.48),palm],[rear?.024:.015,rear?.018:.016,.012],tree?"859134":"a18a42",mat.skin,10);
    const toes=rear?[[-.056,.069],[-.027,.091],[.001,.118],[.031,.14],[.066,.097]]:
      [[-.064,.043],[-.022,.081],[.018,.08],[.055,.063]];
    let last;
    for(const [z,x] of toes){
      const tip=shift(palm,x,rear?-.011:-.006,z*side);
      const joint=shift(blend3(palm,tip,.53),.009,-.004,.004*side);
      line(m,[palm,joint,tip],[.01,.0068,.0049],skin,mat.skin,7);
      if(rear && last){
        const curve=shift(blend3(tip,last,.5),-.027,0,0);
        m.tri(palm,curve,tip,tone(skin,.846),mat.skin);
        m.tri(palm,last,curve,tone(skin,.808),mat.skin);
      }
      const r=tree?rear?.011:.015:.006;
      ellipsoid(m,tip,[r,.006,r*.858],tree?"a97134":"ad8c49",mat.skin,0,11,6);
      last=tip;
    }
    const seat=localToWorld(rear?[-.235,0,.187*side]:[.106,0,.168*side]);
    seat[1]=floorAt(seat[0],seat[2])+.001;
    hands.push({upper,lowerLeg,hand,elbow,rear,side,seat,ankle});
  }
  const rig=w.animal={species:tree?"treeFrog":"fieldFrog",body,head,hands,surface:floorAt};
  body.animate=(_,time,age)=>{
    const u=clamp((age-.133)/.458),hop=4*u*(1-u);
    const compress=easeCycle(age,.003,.077,.038,.044)+.739*easeCycle(age,.555,.079,.017,.233);
    const breath=.64*sin(time*3.27)+.36*cos(time*4.38);
    const incline=.028*sin(time*1.87)+.294*hop*(1-2*u)+.062*compress;
    const turn=.056*sin(2.46*time)*(1-hop);
    const h=.297*hop+.003;
    setPart(body,localToWorld([.043*hop,h,0]),compose(facing,heading(0,incline)),s,
      [1,1+.037*breath-.188*compress,1+.014*breath]);
    const blink=min(eyelid(time,1.843),1-.86*compress);
    followPart(head,body,[.155,.209-.013*(1-blink),0],heading(turn*.46,-incline*.41),[1,max(.047,blink),1]);
    const throatPulse=pow(.5+.5*cos(6.183*time),3)*(1-hop);
    followPart(throat,body,[.141,.099-.013*throatPulse,0],heading(0,.22),[1,1+.349*throatPulse,1+.086*throatPulse]);
    const pads=[];
    for(const {upper,lowerLeg,hand,elbow,rear,side,seat,ankle} of hands){
      const phase=rear?u:1-u;
      const reach=(rear?-.149:.103)*hop*(1.379-.61*phase);
      const fly=h*(rear?.548+.39*u:1.165-.785*u)*hop;
      const pos=add(seat,spinY(scale([reach,fly,.033*hop*side],s),angle));
      pos[1]=max(pos[1],floorAt(pos[0],pos[2])+.001);
      setPart(hand,pos,compose(facing,heading((rear?-.096:-.198)*side,(rear?-.246:.187)*hop)),s);
      conformSole(hand,floorAt,hop);
      const wrist=localPoint(hand,ankle);
      const hip=localPoint(body,rear?[-.188,.103,.081*side]:[.078,.133,.094*side]);
      const bias=spinY([rear?1:-1,rear?.32:-.18,side*(rear?.41:.63)],angle);
      const joint=surfaceJoint(hip,wrist,(rear?.216:.106)*s,(rear?.23:.108)*s,bias,floorAt,(rear?(tree?.121:.098):.038)*s);
      setPart(elbow,joint,identityRotation,s);
      spanPart(upper,hip,joint,s);
      spanPart(lowerLeg,joint,wrist,s);
      pads.push(pos);
    }
    rig.pads=pads;rig.lift=hop;
  };
  w.focus(...shift(base,0,.129*s,0),tree?5.53:5.868);
  w.focusPoint.angles=tree?[-.049,.316]:[.068,.286];
}
