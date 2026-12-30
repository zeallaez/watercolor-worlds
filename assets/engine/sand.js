"use strict";

// Equal distances along a looping spline, independently of the run/rest
// timing. The diagonal pairs can keep a foot in the same world-space print.
function sandTrack(surface) {
  const path=[[.742,1.074],[.913,1.086],[1.066,1.243],[1.113,1.412],
    [.954,1.562],[.69,1.598],[.471,1.53],[.259,1.38],[.291,1.192],[.488,1.106]];
  const points=[path.at(-1),...path,path[0],path[1]];
  const samples=240,table=[];
  let length=0;
  for(let j=0;j<=samples;j++){
    const [x,z]=fair(points,(1+path.length*j/samples)/(points.length-1));
    const p=[x,surface(x,z),z];
    if(j)length+=hypot(...subtract(p,table.at(-1).p));
    table.push({p,d:length});
  }
  const at=s=>{
    const d=(s%length+length)%length;
    let a=0,b=table.length-1;
    while(b-a>1){
      const mid=(a+b)>>1;
      if(table[mid].d>d)b=mid;else a=mid;
    }
    return blend3(table[a].p,table[b].p,(d-table[a].d)/(table[b].d-table[a].d));
  };
  const track=(s,width=0,range=.047)=>{
    const p=at(s),dir=subtract(at(s+range),at(s-range));
    const yaw=Math.atan2(-dir[2],dir[0]);
    const x=p[0]+width*sin(yaw),z=p[2]+width*cos(yaw);
    return {x,z,y:surface(x,z),yaw};
  };
  return {length,track};
}

function sandColors(t,f,[up,side]){
  const ash=fnNoise(17.41*t+side,18.73*side+up*19,92);
  const stipple=sin(f*54.81+4.72*t+.535*ash);
  const cloud=.493+.371*fnNoise(t*4.7,side*2.771,17)+.16*stipple;
  const sand=tint("a97447","ead29b",cloud);
  const seam=tint(sand,"725338",smooth(.21,.902,ash)*.92);
  const tooth=tint(seam,"f6d798",smooth(.71,.18,ash)*.18);
  let ink=tint("e4c996",tooth,smooth(-.68,-.13,up));
  for(let j=0;j<5;j++){
    const dist=(t-.137-.148*j)*12.263;
    const width=(abs(side)-.446+.113*sin(t*11.38+j)-ash*.073)*4.72;
    const r=hypot(dist,width);
    const spot=(1-smooth(.411,.98,r+.131*ash))*smooth(.27,.69,up);
    const rim=smooth(.641,.893,r)*smooth(1.32,.91,r)*smooth(.33,.731,up);
    ink=tint(ink,"e8c990",rim*.594);
    ink=tint(ink,"4e392d",spot);
  }
  return tone(ink,.974+.13*ash);
}
function desertSkull(w){
  const head=w.actor(ORIGIN);
  const m=head.mesh;
  const width=contour(m,[
    [-.093,.024,-.033,.049],[-.067,.049,-.046,.096],[-.028,.066,-.054,.112],
    [.031,.069,-.054,.103],[.078,.052,-.046,.083],[.115,.027,-.028,.057],
    [.131,.009,-.013,.031],[.135,-.003,-.01,.01]
  ],(x,y,z,h,t,f)=>{
    const freckle=fnNoise(z*97,x*62,67)+.47*fnNoise(z*137,x*165,96);
    const patch=fnNoise(x*29,abs(z)*29,901)+.207*sin(f*43+t*31);
    const base=tint("9b693f","dfb67e",smooth(-1,1,patch));
    const top=tint(base,"594333",smooth(.344,.902,freckle));
    return tint("efd39c",top,smooth(-.036,.006,y));
  },mat.scales,39,42);
  const eyes=w.actor(ORIGIN);
  for(const sign of [-1,1]){
    const eye=[.046,.042,.074*sign];
    const brow=shift(eye,-.007,0,-.001*sign);
    ellipsoid(m,brow,[.049,.041,.042],"ad8055",mat.scales,0,21,12);
    // A deep socket beneath a sand-coloured supraocular ridge.
    const rimColor=["896342","bd9362","d2ad74"];
    for(let j=0;j<4;j++){
      const arch=Array.from({length:19},(_,k)=>{
        const a=Math.PI*k/18;
        return shift(brow,.046*cos(a),.005+j*.006+.023*sin(a),sign*(.025-.006*j+.006*sin(a)));
      });
      line(m,arch,arch.map((_,i)=>.0038+.0037*sin(i*Math.PI/18)),rimColor[min(j,2)],mat.scales,8);
    }
    const p=[.046,0,.108*sign];
    ellipsoid(eyes.mesh,p,[.026,.022,.011],"735438",mat.horn,0,20,12);
    ellipsoid(eyes.mesh,shift(p,.002,0,sign*.005),[.021,.018,.009],"c09550",mat.lens,0,18,12);
    ellipsoid(eyes.mesh,shift(p,.003,0,sign*.012),[.012,.013,.005],"211913",mat.lens,0,18,11);
    ellipsoid(eyes.mesh,shift(p,.008,.007,sign*.016),[.0038,.003,.0021],"fffada",mat.lens,0,10,6);
    const jaw=Array.from({length:33},(_,i)=>{
      const t=i/32,x=mix(-.066,.134,t),y=-.012+.003*sin(8.282*t)-.005*sin(t*Math.PI);
      return [x,y,sign*(width(x,y)+.0007)];
    });
    line(m,jaw,jaw.map((_,i)=>.0014+.0011*sin(i*Math.PI/32)),"65422b",mat.horn,6);
    for(let i=2;i<29;i++){
      const p=shift(jaw[i],.004,-.005,0);
      ellipsoid(m,p,[.0053,.004,.0029],i%4?"dfb879":"94714c",mat.horn,0,7,4);
    }
    const nose=[.106,.018,sign*width(.106,.018)];
    ellipsoid(m,nose,[.011,.008,.011],"dbb77c",mat.scales,0,14,8);
    ellipsoid(m,shift(nose,.004,.004,sign*.006),[.006,.003,.005],"62452f",mat.horn,0,13,7);
    // A subtle band from the orbit to the angle of the jaw.
    for(let i=0;i<36;i++) {
      const u=i/36,x=-.089+.109*u,y=.006+.026*u+.009*sin(i*2.499);
      const z=width(x,y);
      const col=i%7===2?"e7c095":i%4?"856040":"684c37";
      ellipsoid(m,[x,y,sign*z],[.006,.004,.0034],col,mat.scales,0,6,4);
    }
  }
  return {head,eyes};
}
function desertToe(front,sign,j,t) {
  const a=(j-1.831)*.361*sign;
  const length=(front?[.039,.052,.064,.06,.046]:[.053,.068,.086,.108,.054])[j];
  const f=a+sign*.191*sin(3.742*t);
  return [.029+t*length*cos(f),.008+.0037*sin(6.78*t)+.0011*cos(t*18.),(j-2)*.007*sign+t*length*sin(f)];
}

// Both the sole and its impression use these planted frames. Inverting the
// step clock once gives the exact contact times even after a seek or pause.
function desertFootprints(w,legs,s,course,floorAt,moves) {
  const marks=w.actor(ORIGIN),m=marks.mesh;
  marks.glaze=true;
  const [period,steps]=moves.at(-1);
  const stride=course.length/steps;
  for(const leg of legs) {
    const {sign,front}=leg;
    const offset=((sign===1)===front?.04:.538)+(front?0:.026);
    leg.offset=offset;
    leg.anchors=[];
    const forward=s*(front?.148:-.149)*.907;
    const side=(front?.158:.191)*s*sign;
    for(let j=0;j<steps;j++){
      const anchor=course.track((j-offset+.296)*stride,0,.09);
      const x=anchor.x+forward*cos(anchor.yaw)+side*sin(anchor.yaw);
      const z=anchor.z-forward*sin(anchor.yaw)+side*cos(anchor.yaw);
      const p=[x,floorAt(x,z),z],yaw=anchor.yaw;
      const rotation=groundFrame(floorAt,x,z,yaw-sign*(front?.33:.719),.025);
      let lo=0,hi=period;
      const phase=(j+steps-offset)%steps;
      for(let i=0;i<22;i++){
        const mid=(lo+hi)*.5;
        if(timedCurve(mid,moves)<phase)lo=mid;else hi=mid;
      }
      const stamp={p,yaw,rotation,stretch:s,at:hi};
      leg.anchors.push(stamp);
      const emit=(v,pressure,normal)=>{
        const [px,,pz]=localPoint(stamp,v);
        const y=floorAt(px,pz)+.0012;
        m.vertex([px,y,pz],rotateVector(normal,rotation),[pressure,period,0],mat.track,0,hi);
      };
      const pad=[.016,0,0];
      for(let k=0;k<10;k++){
        emit(pad,.857,UP);
        for(let i=k;i<=k+1;i++){
          const a=i*TAU/10;
          emit(polar(pad,a,0,.029,.023),.009,[-cos(a),.13,-sin(a)]);
        }
      }
      for(let toe=0;toe<5;toe++){
        const finger=t=>desertToe(front,sign,toe,t);
        for(let i=0;i<4;i++){
          const a=finger(i*.25),b=finger((i+1)*.25),dx=b[0]-a[0],dz=b[2]-a[2];
          const normal=normalize([dz,0,-dx]);
          for(const k of [-1,1]){
            const v=scale(normal,k),n=[-v[0],.33,-v[2]];
            const l=add(a,scale(v,.009-i*.00081)),r=add(b,scale(v,.00819-i*.00081));
            emit(a,.94,UP);emit(l,0,n);emit(r,0,n);
            emit(r,0,n);emit(b,i===3?.31:.94,UP);emit(a,.94,UP);
          }
        }
      }
    }
  }
  return stride;
}
function sandLimbs(w){
  const legs=[];
  for(const sign of [-1,1])for(const front of [true,false]) {
    const upper=movingLimb(w,front?[.015,.036,.032,.025,.016]:[.019,.043,.041,.028,.021],"ab7b50",mat.scales);
    const lower=movingLimb(w,front?[.018,.026,.018,.013,.012]:[.019,.032,.024,.018,.014],"c59a64",mat.scales);
    const heel=w.actor(ORIGIN),foot=w.actor(ORIGIN),m=foot.mesh;
    const size=front?.0216:.026;
    ellipsoid(heel.mesh,ORIGIN,[size*.811,size,size],"bc8b54",mat.scales,0,13,9);
    ellipsoid(m,[.011,.014,0],[.032,.012,.023],"c28d58",mat.scales,0,17,9);
    // Five unfused toes. Long fourth digit on the hind foot.
    for(let j=0;j<5;j++){
      const a=(j-1.831)*.361*sign;
      const points=Array.from({length:8},(_,i)=>desertToe(front,sign,j,i/7));
      line(m,points,points.map((_,i)=>.0068-.00056*i),j%2?"d8ab6b":"c69965",mat.horn,6);
      const tip=points.at(-1);
      line(m,[tip,polar(tip,a,.001,.007),polar(tip,a,-.005,.013)],[.0033,.0027,.0004],"65432b",mat.horn,6);
    }
    legs.push({upper,lower,heel,foot,sign,front});
  }
  return legs;
}

// The tail is laid down from hips to tip on the sand. Arc lengths are
// measured in 3D so a steeper dune does not stretch it along the slope.
function trailingTail(s,root,at,headingYaw,distance,track,floorAt,turn,motion,time) {
  const count=19,ds=s*.682/count;
  let px=root[0],py=root[1],pz=root[2],yaw=headingYaw;
  const knots=[[px,py,pz,s*.048,s*.057]];
  for(let i=1;i<=count;i++){
    const t=i/count;
    const direction=track(distance-.19*s-ds*(i-1)).yaw;
    yaw+=Math.atan2(sin(direction-yaw),cos(direction-yaw))*(.091+.19*t);
    const wave=sin(at*TAU-4.1*t)*motion*.379*(1-t);
    const curl=(.856+.34*sin(.61*time)+turn*.481)*smooth(.46,.97,t);
    const theta=yaw+wave+curl;
    const dx=-cos(theta),dz=sin(theta),radius=s*(.003+.045*pow(1-t,1.46));
    let d=ds,x,z,y;
    for(let k=0;k<3;k++){
      x=px+dx*d;z=pz+dz*d;
      const h=floorAt(x,z);
      const bend=radius*1.032+.00051+s*(.026*(1.-smooth(0,.17,t))+.033*turn*smooth(.718,1,t));
      y=h+bend;
      d*=ds/max(.00001,hypot(d,y-py));
    }
    knots.push([x,y,z,radius,radius*(1.05+.124*(1-t))]);
    px=x;py=y;pz=z;
  }
  return knots;
}
function sandLizard(w,s=.562) {
  // One continuous skin from the black tail tip to the base of the skull.
  const skin=flexTube(w,143,36,mat.scales,(u,f,[up,side])=>{
    const t=1-u*28/19,torso=(u*28-19)/9;
    const mottled=fnNoise(t*26,f*17.9,87);
    const hue=tint("a1724e","ddae71",.51+.54*mottled);
    const underside=tint("eddfb9","372d28",smooth(-.27,.136,cos(33*t))*smooth(.59,.661,t));
    const ring=tint(hue,underside,smooth(-.17,-.671,up));
    const tail=tint(ring,"3e322a",smooth(.892,.986,t));
    if(t>.094)return tail;
    return tint(tail,sandColors(torso,f,[up,side]),smooth(.074,-.13,t));
  });
  const {head,eyes}=desertSkull(w);
  const legs=sandLimbs(w);
  const rig=w.animal={species:"sandLizard",head,body:skin,legs};
  const moves=[[0,0],[1.527,0],[2.371,3],[3.098,3],[4.09,7],[6.133,7],[6.882,10],
    [7.37,10],[8.08,12],[10.83,12],[11.98,16],[12.61,16],[13.309,18],[15.473,18]];
  const feet=[];
  const floorAt=walkingSurface(w,-.407,.254,1.793,2.127),course=sandTrack(floorAt);
  const stride=desertFootprints(w,legs,s,course,floorAt,moves);
  const aim={p:[.742,.39,1.074]};
  const backbone=[[-.232,.047,.056],[-.186,.058,.066],[-.136,.062,.079],
    [-.093,.066,.102],[-.022,.071,.113],[.044,.067,.106],
    [.094,.06,.084],[.147,.056,.067],[.177,.049,.061],[.221,.032,.046]];
  skin.animate=(_,time,age)=>{
    const period=moves.at(-1)[0],t=time%period;
    const phase=timedCurve(t,moves),d=phase*stride;
    const motion=clamp((timedCurve(t+.015,moves)-timedCurve(t-.015,moves))*9);
    const wave=sin(phase*TAU)*motion,alert=easeCycle(age,.025,.142,.458,.65);
    const look=timedCurve(t,[[0,.19],[.64,.28],[.811,-.34],[1.359,-.28],[1.524,.02],[4.091,.061],
      [4.444,.539],[5.36,.483],[5.614,-.228],[6.051,-.185],[6.461,0],[8.217,.024],[8.607,-.41],
      [9.617,-.419],[9.893,.264],[10.655,.218],[11.74,0],[13.521,-.02],[14.217,.213],[15.473,.19]]);
    const turn=look*(1-motion)+.336*alert;
    const alertness=clamp(.188+.62*abs(look)*(1-motion)+alert+.243*easeCycle(t,8.183,.236,1.53,.49));
    const chest=sin(time*5.46)*.0032*(1-motion);
    const route=course.track(d),yaw=route.yaw;
    const u=spinY(nearSide,yaw);
    const forwardScale=cos(Math.atan((course.track(d+.059).y-course.track(d-.059).y)/.118));
    // The pelvis and shoulder girdle swing to opposite sides of the
    // midline and pitch with the ground under each end of the trunk.
    const trunk=backbone.map(([long,r,b],i)=>{
      const a=long/.231;
      const span=s*(wave*(.022-.065*a*a)+.019*turn*a);
      const bend=course.track(d+long*s,span,.08);
      const f=forwardScale*long*s;
      const x=mix(route.x+cos(yaw)*f+sin(yaw)*span,bend.x,.23);
      const z=mix(route.z-sin(yaw)*f+cos(yaw)*span,bend.z,.23);
      const node={x,z,y:floorAt(x,z)};
      const p=smooth(.072,.226,long);
      const h=s*(.087+.016*motion+.049*alertness*p+.037*p+chest- .017*smooth(-.119,-.259,long));
      return [node.x,node.y+h,node.z,r*s,b*s*(1+chest*4)];
    });
    const nose=trunk.at(-1).slice(0,3);
    const neck=trunk.at(-3).slice(0,3);
    const headYaw=course.track(d+.165*s).yaw+turn-.106*wave;
    const direction=groundFrame(floorAt,nose[0],nose[2],headYaw,.062);
    const q=compose(direction,heading(0,.027+alertness*.221-.054*motion+.017*sin(t*5.62),.094*turn-.059*wave));
    const chin=add(nose,scale(rotateVector([.034,.001,0],q),s));
    chin[1]=max(chin[1],floorAt(chin[0],chin[2])+s*.071);
    const joint=blend3(chin,neck,.699);
    trunk.at(-2).splice(0,3,...joint);
    trunk.at(-1).splice(0,3,...chin);
    setPart(head,chin,q,s*.759);
    followPart(eyes,head,[0,.042,0],identityRotation,[1,eyelid(time,2.631),1]);
    const delta=subtract(trunk[1],trunk[0]);
    const hipYaw=Math.atan2(-delta[2],delta[0]);
    const tip=trailingTail(s,trunk[0],phase,hipYaw,d,course.track,floorAt,alertness,motion,time);
    skin.bend([...tip.slice(1).reverse(),...trunk],u,floorAt);
    for(const [index,leg] of legs.entries()){
      const {sign,front,foot,upper,heel,lower}=leg;
      const {offset,anchors}=leg;
      const step=floor(phase+offset),frac=(phase+offset)-step;
      const swing=clamp((frac-.596)/.404),lift=sin(swing*Math.PI);
      const a=anchors[step%anchors.length],b=anchors[(step+1)%anchors.length];
      const v=smooth(.033,.946,swing);
      const [px,py,pz]=blend3(a.p,b.p,v);
      const h=lift>.0001?max(floorAt(px,pz),py)+lift*s*(front?.043:.056):py;
      const angle=a.yaw+Math.atan2(sin(b.yaw-a.yaw),cos(b.yaw-a.yaw))*v;
      const aim=angle-sign*(front?.33:.719);
      const orientation=groundFrame(floorAt,px,pz,aim,.025);
      const point=[px,h,pz];
      setPart(foot,point,compose(orientation,heading(0,.151*lift)),s);
      conformSole(foot,floorAt,lift);
      const ankle=localPoint(foot,[0,.017,0]);
      const shoulder=trunk[front?7:2];
      const mount=shift(shoulder,sign*shoulder[4]*.681*sin(angle),-.012*s,sign*shoulder[4]*.681*cos(angle));
      const bend=groundFrame(floorAt,px,pz,angle,.063);
      const bias=rotateVector([front?-1.18:.97,.267,sign*.891],bend);
      const knee=surfaceJoint(mount,ankle,s*(front?.136:.155),s*(front?.149:.176),bias,floorAt,.029*s);
      spanPart(upper,mount,knee,s);
      spanPart(lower,knee,ankle,s);
      setPart(heel,knee,identityRotation,s);
      feet[index]={p:point,lift:lift<.0001?0:lift,side:sign};
    }
    // Follow the centre of mass with a small look-ahead. The camera does
    // not oscillate with individual footfalls or snap on a change of bearing.
    const focus=course.track(d-.057);
    aim.p=[focus.x,focus.y+.065,focus.z];
    rig.step={feet,yaw};rig.surface=floorAt;rig.path=tip;rig.spine=trunk;rig.speed=motion;
    rig.nose=localPoint(head,[.131,0,0]);
  };
  w.follow=aim;
  w.focus(.708,.406,1.086,5.763);
  w.focusPoint.angles=[-.236,.529];
}
