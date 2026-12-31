"use strict";
// Exposed limestone cross section. Only the roof and the surveyed soil can
// seed speleothems. No world-space spray of unrelated spikes.
const Dripstone=(()=>{
  function chamber(w,r,seed){
    const [x,z]=r.at,[a,h,b]=r.size,angle=(r.rotation||0)*Math.PI/180;
    const rough=r.roughness??.112,base=max(0,w.soilAt(x,z)),salt=seed%307;
    const tilt=Math.tan((r.tilt||0)*Math.PI/180);
    const place=(u,y,v)=>add([x,base,z],spinY([a*u,h*y,b*v],angle));
    const noise=(u,v)=>fnNoise(u+salt,v,seed+11);
    const stains=(u,v)=>noise(6.4*u,4.41*v)+.462*noise(16.41*u,9.92*v);
    const roof=(s,t,out=0)=>{
      const phi=s*Math.PI,dx=-cos(phi),lift=max(0,sin(phi));
      const joint=.028*abs(sin(phi*11+t*.73));
      const vein=.146*abs(sin(phi*26+t*2.4))+.55*stains(s,t);
      const detach=rough*vein;
      const sh=.019*sin(5.621*t)+.081*sin(2.122*t+.14);
      const width=.71+.205*out-.102*t+detach+.041*sin(5.21*t+salt);
      const u=dx*width+sh;
      const y=(.822+.189*out-.119*t+detach+joint)*lift**.698-.137*(1-lift)-u*tilt*.187;
      return place(u+(r.lean||0)*lift*.327,y,.849-t*1.469+.052*noise(s*8.561,t*3.31)+.056*cos(4*phi));
    };
    const color=(s,t,o)=>{
      const flow=stains(s,t);
      const band=sin(25*sin(s*Math.PI)+1.73*t+flow*.64);
      const rock=tint(r.color,"cca36c",clamp(.324+.137*band+.107*flow));
      if(o)return tint(rock,"716959",clamp(.256+.125*flow+.162*t));
      return tint(rock,"263947",clamp(.171+.657*t+.051*flow));
    };
    for(const o of [0,1])surface(w.solid,108,44,(q,t)=>{
      const s=o?1-q:q;
      return {p:roof(s,t,o),c:color(s,t,o)};
    },mat.limestone);
    surface(w.solid,108,8,(q,t)=>{
      const s=1-q,p=roof(s,0,t);
      return {p,c:tint(color(s,0,1),"e9c594",.16+.191*noise(s*12,t))};
    },mat.limestone);
    // Both sides of the rear wall end at exactly the same rim as the roof.
    for(const o of [0,1])surface(w.solid,108,34,(q,t)=>{
      const s=o?1-q:q,top=roof(s,1,1);
      const edge=max(0,sin(Math.PI*s)),flow=.068*sin(71*s+1.7*t)+.034*sin(143*s+t*.83);
      const drift=(1-t)*(o?-.386:.108)+.41*flow*sin(Math.PI*t);
      const p=add(top,spinY([0,0,drift*b],angle));
      p[1]=mix(-.246,top[1],t);
      const c=o?tint(r.color,"817158",.21+.221*stains(s,t)):tint("263341","705946",clamp(.383+.135*stains(s,t)+flow+edge*.108));
      return {p,c};
    },mat.limestone);
    const registry=(w.caveDrips??=[]),spots=[];
    const mode=r.deposit||"mixed";
    const count=r.drips??22;
    const h0=min(a,b,h);
    const cast=(p,length,rad,up,pigment)=>{
      const salt=w.rand(0,TAU),k=up?1:-1;
      const rows=18,cols=22;
      surface(w.solid,cols,rows,(u,t,i,j)=>{
        const phi=u*TAU*k;
        const lobe=.087*cos(5*phi+salt+.381*t)+.065*sin(7*phi+2.16*t+salt)+.071*sin(3*phi+salt+t);
        const bulge=up?.079*cos(27*t+.173*cos(phi)):.045*cos(21*t+salt);
        const flow=(1.+lobe+bulge)*(up?.289+.72*(1-t)**1.823:(1-t)**1.368+.039);
        const f=rad*(j===rows?0:flow)*(up?1.-.296*smooth(.862,1,t):1);
        const y=p[1]+k*(length*t-.367*rad*(1.-t));
        const q=[p[0]+f*cos(phi),y,p[2]+.913*f*sin(phi)];
        const c=tint(pigment,"f6deab",clamp(.235+.202*t+.562*lobe+bulge+.046*sin(t*42+phi)));
        return {p:q,c};
      },mat.limestone,true);
    };
    for(let i=0;i<count;i++){
      const vein=i%3;
      const s=[.263,.699,.461][vein]+.032*sin(2.2*i)+w.rand(-.027,.027);
      const t=.054+.801*(floor(i/3)+w.rand(.012,.944))/Math.ceil(count/3);
      const p=roof(s+.081*t,t),floorY=w.soilAt(p[0],p[2]);
      const room=p[1]-floorY;
      if(room<h*.18)continue;
      const space=spots.reduce((d,q)=>min(d,hypot(p[0]-q[0],p[2]-q[2])),1e3);
      const rad=min(h0*w.rand(.034,.085)*(i%5===0?1.456:.926)*(mode==="straws"?.263:mode==="colonnade"?1.36:1.),.381*space);
      if(rad<.007*h0)continue;
      const dry=floorY>.007,join=dry&&(mode==="colonnade"?i%3!==1:mode==="mixed"&&i%9===0);
      const pair=dry&&(join||mode==="floor"||mode!=="straws"&&w.seed()<.651);
      const down=room*(join?.656:mode==="floor"?.086:i%4===1?.521:w.rand(.106,.376));
      const up=pair?(join?room-down+min(rad*.81,room*.069):room*(mode==="floor"?w.rand(.244,.616):w.rand(.128,.317))):0;
      const pigment=tint("9d7457","847465",t*.741);
      cast(p,down,rad,false,pigment);
      if(pair)cast([p[0],floorY,p[2]],up,rad*1.37,true,pigment);
      registry.push({vein,p,floorY,rad,down,up,join,wet:!dry});
      spots.push(p);
    }
    // Fluted wet sheet which shares a sloping joint and the arch soffit.
    for(const side of [0,1])surface(w.solid,54,21,(q,t)=>{
      const s=.119+.152*q,v=.716-.513*q;
      const p=roof(side?1-s:s,v);
      const folds=.034*sin(q*71+.713*t)+.014*sin(q*103+1.431*t);
      const shift=spinY([a*(side?-1:1)*folds,0,b*(.012*sin(35*q)-folds)],angle);
      const k=.096+.451*q+.074*sin(11*q)+.045*cos(42*q);
      const h1=h*k*(1-.63*q)*(mode==="curtain"?1.923:mode==="flowstone"?2.519:1.);
      const y=max(w.soilAt(p[0],p[2])-.018,p[1]+h*.029-h1*t);
      const c=tint("9d7855","f2d39c",clamp(.381+.129*t+folds*5+.166*noise(q*5,t*2)));
      if(mode==="flowstone"){shift[2]+=.321*b*(t**2)+.021*sin(q*44);shift[0]+=a*.085*t;}
      return {p:add([p[0],y,p[2]],shift),c};
    },mat.limestone);
    w.cover(x,z,abs(a*cos(angle))+abs(b*sin(angle)),abs(b*cos(angle))+abs(a*sin(angle)));
  }
  return {chamber};
})();
