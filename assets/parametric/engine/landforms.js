"use strict";
// Small parameterized forms. Coordinates are shared by picking, shadow,
// foliage clearance and slice generation. Neither images nor DOM are read.
const Landforms=(()=>{
  const rad=Math.PI/180;
  // Across each section: outer x/y, inner x/y and local depth scale.
  // Rows follow the left foot up to the crown and down to the right foot.
  const natural=[
    [-.99,-.1,-.51,-.1,.73],[-.94,.24,-.55,.23,.69],[-.91,.56,-.495,.46,.64],
    [-.78,.84,-.37,.586,.67],[-.54,.96,-.211,.691,.83],[-.167,1,-.042,.705,.79],
    [.179,.944,.196,.624,.753],[.504,.827,.299,.513,.843],
    [.804,.574,.364,.36,.92],[.946,.271,.326,.226,.948],[.986,-.111,.296,-.105,1]
  ];
  function arch(w,r,seed){
    const [x,z]=r.at,[a,h,b]=r.size,theta=(r.rotation||0)*rad;
    const coastal=r.form==="coastal";
    const beds=r.sections||natural;
    const slope=Math.tan((r.tilt||0)*rad);
    const rough=r.roughness??.112,lean=r.lean??0;
    const pos=(u,v,d)=>add([x,0,z],spinY([u*a+v*lean,0,d*b],theta));
    const land=(row)=>{
      const p=pos((row[0]+row[2])*.5,0,0);
      return w.y(p[0],p[2]);
    };
    const left=land(beds[0]),right=land(beds.at(-1));
    const base=min(left,right);
    const salt=seed%197;
    // A swept super-ellipse, including two pinched end caps under the soil.
    // The through-hole is intentional and stays open in shadows and rear views.
    const rows=max(92,beds.length*8),sides=58;
    surface(w.solid,sides,rows,(s,t,i,j)=>{
      const f=clamp((j-1)/(rows-2));
      const [ox,oy,ix,iy,depth]=fair(beds,f);
      const cx=(ox+ix)*.5,cy=(oy+iy)*.5;
      const cap=j===0||j===rows;
      const phi=s*TAU,edge=sgnPow(cos(phi),.71),wall=-sgnPow(sin(phi),.71);
      const under=clamp((1-cy)*1.26);
      const lift=mix(left,right,smooth(-.52,.48,cx));
      const root=mix(base,lift,under);
      const cut=cy*h+root-slope*a*cx+.029*sin(cx*6.13+wall)*.64;
      const lobe=fnNoise(cx*2.87+wall*.37+salt,cy*3.08+edge*.94,seed);
      const skin=fnNoise(4.32*wall+cx*6.63+salt,edge*1.13+cut*5.61,178);
      const seam=abs(cut*2.62-.442-floor(cut*2.62+.058));
      const lost=.061*(1-smooth(.007,.087,seam))*(.71+.272*lobe);
      const gust=1+rough*(lobe*.92+skin*.368+.214*sin(5*phi+f*7.19))-lost;
      const worn=cap?0:gust;
      const u=cx+(ox-ix)*.5*edge*worn;
      const v=cy+(oy-iy)*.5*edge*worn;
      const d=wall*worn*depth+.097*sin(f*4.73)-.093*cos(f*2.87);
      const p=pos(u,v,d);
      p[1]=root+h*(v+rough*.093*skin*(cap?0:1))-((cap?.267:0)*h);
      const flat=p[1]-slope*p[0]+.022*sin(p[2]*4.82);
      const drift=.51+.166*sin(flat*8.62)+.076*cos(flat*18.4+.41)+.229*lobe+.088*skin;
      let pigment=tint(r.color,tint("884029","efa95b",clamp(drift)),.527);
      pigment=tint(pigment,"703a3a",clamp(lost*5.2+.216*(1-smooth(-.66,.67,edge))+.101*sin(flat*21.81)));
      const crack=pos(-.23+.045*sin(4.*flat),v,0)[0];
      if(coastal){
        pigment=tint(r.color,"394757",clamp(.193+.141*lobe+.104*skin+lost*4.+.161*(1-smooth(-.66,.67,edge))));
        pigment=tint(pigment,"c5b08a",.268*smooth(.691,1.,edge)*smooth(.411,.86,cy));
      }
      return {p,c:pigment,aux:coastal?2:slope,flex:coastal?0:crack};
    },coastal?mat.rock:mat.shore,true);
    for(const end of [beds[0],beds.at(-1)]){
      const p=pos((end[0]+end[2])*.5,0,0);
      w.cover(p[0],p[2],max(.07,.59*a*abs(end[0]-end[2])),b*end[4]);
    }
  }
  function karst(w,r,seed){
    const [x,z]=r.at,[a,h,b]=r.size;
    const az=(r.rotation||0)*rad,salt=seed%173;
    const tilt=r.lean||0;
    const ground=max(0,w.y(x,z)),foot=min(-.18,w.y(x,z)-.196),rise=h+ground-foot;
    const knob=(r.form||"peak")==="tower";
    const profile=t=>{
      const dome=pow(max(0,1-pow(t,knob?5.71:2.028)),knob?.285:.627);
      return dome*(.921+.637*exp(-t*6.21)+.086*sin(8.1*t+salt)*sin(Math.PI*t));
    };
    const cols=48,rows=32,knots=[],vines=[],pockets=w.karstPockets??=[];
    const phase=w.rand(0,TAU),hx=sin(phase),hz=cos(phase);
    w.rock(x,z,[a,rise*.5,b],r.color,{m:mat.limestone,y:(ground+h+foot)*.5,angle:az,
      rough:r.roughness??.136,exponent:.81,profile,flutes:.058,sides:cols,rows,baseTint:"42545b",topTint:"ced2b1",
      finish(v,{theta,t,dx,dz,k,fold,i,j}){
        const p=v.p,q=spinY([dx*a,0,dz*b],az);
        const stripe=fnNoise(dx*3.1+salt+t*.877,dz*3.98+t,288);
        const facet=fnNoise(dx*7.8+salt+t*.49,dz*7.68+t*.921,202);
        const lobe=.099*sin(theta*3.0+phase+3.76*t)+.096*cos(5.*theta+phase)+.113*fold;
        const joint=(1-smooth(.012,.152,abs(.522*dx+.591*dz+.112*stripe+.18*hx)))*.118;
        const cast=(.213*lobe+.082*stripe+.027*facet-joint);
        p[0]+=t*tilt+q[0]*k*cast+a*.108*sin(t*6.24+phase);
        p[2]+=q[2]*k*cast+.09*b*cos(3.14*t+phase);
        p[1]+=h*k*(.081*lobe-.066*dz*hz+.021*stripe+.009*facet);
        const ridge=smooth(.611,.903,t+lobe);
        const toe=1-smooth(.066,.312,t+lobe*.42);
        const lateral=smooth(.518,.991,cos(theta*2.41+t+phase*.18)+lobe*1.87+.33*stripe);
        const green=clamp(max(ridge,toe,lateral)*1.114);
        const grove=tint("203f3b","657c48",clamp(.22+.273*fold+.27*ridge+.168*stripe));
        const vein=tint("53666b","c6bda3",clamp(.6+.272*stripe-.168*fold));
        v.c=tint(tint(v.c,vein,.462),grove,.921*green);
        v.c=tone(v.c,1.-1.71*joint);
        v.aux=green;
        knots[i+j*(cols+1)]=v;
        if(i<cols&&j<rows&&green>.279&&t>.084)vines.push({v,i,j,t,theta,green});
      }});
    // Short creeping shoots follow actual ledges, not a ring of little
    // full-grown trees. Low, soil-filled pockets are reserved for bushes.
    for(const {v,i,j,t,theta,green} of vines){
      const p=v.p;
      if(p[1]<w.soilAt(p[0],p[2])+.077)continue;
      const dir=spinY([cos(theta),smooth(.58,.967,t)*.855,sin(theta)],az);
      const outward=normalize(blend3(normalize(dir),v.n,.54));
      const size=clamp(a*(.067+.081*green)*w.rand(.528,1.41),.029,.158);
      const hue=w.pick(["48613e","547446","809057","375642","5b723b"]);
      const value=w.rand();
      if(value<.029*green&&v.n[1]>.053){
        pockets.push({p,direction:outward,span:size*.906,hue,size:20,top:v.n[1]>.68});
      }else if(value<.428*green){
        const other=knots[i+(cols+1)*j+w.pick([1,cols+1,cols+2])];
        const seeds=Array.from({length:7},()=>[w.rand(),w.rand(),w.rand(),w.rand()]);
        climbingShoot(w,p,other.p,outward,size,hue,seeds);
      }
      if(t>.44&&t<.816&&green>.62&&w.rand()<.062){
        trailingTip(w,p,shift(p,.019,-size*w.rand(.82,2.42),.022),theta+az,size,hue);
      }
    }
    w.cover(x,z,a*1.164,b*1.17);
    w.mountainHaze=true;
  }
  // Adapt the stone bridge used in the hand-built canal. The transformation
  // touches only new triangles. Normals rotate, vertex paint stays in place.
  function bridge(w,prop){
    const [x,z]=prop.at,angle=prop.angle*rad,s=prop.scale;
    const meshes=[w.solid,w.green],starts=meshes.map(m=>m.count);
    archedBridge(w,0,.67);
    for(const [n,m] of meshes.entries()){
      const a=m.data;
      for(let i=starts[n]*STRIDE;i<m.count*STRIDE;i+=STRIDE){
        const p=spinY([a[i]*s,a[i+1]*s,a[i+2]*s],angle);
        const normal=spinY([a[i+3],a[i+4],a[i+5]],angle);
        a[i]=x+p[0];a[i+1]=p[1];a[i+2]=z+p[2];
        a.set(normal,i+3);
      }
    }
    for(let i=-5;i<=5;i++){
      const p=spinY([i*.328*s,0,0],angle);
      w.cover(x+p[0],z+p[2],s*.444);
    }
  }
  // The prevailing wind defines the edge of a group of cypress sprays.
  // Lower laterals die back. The leader divides high above a weathered trunk.
  function cypress(w,p,h,lean,c,bed){
    const stem="685140",m=w.green,dir=lean>0?1:-1;
    const at=(x,y,z)=>shift(p,dir*x*h+y*y*lean,h*y,z*h);
    const tree=timber(m,[
      at(.01,-.068,0),at(0,.059,0),at(-.007,.19,.006),at(-.009,.34,.014),
      at(-.017,.478,.023),at(.003,.591,.016),at(.014,.686,.031),
      at(-.025,.8,.044),at(.027,.887,.024),at(.063,.921,.036)
    ],[.059,.046,.038,.034,.029,.024,.022,.017,.011,.005].map(r=>h*r),stem,
      {steps:6,sides:19,old:true,grooves:1.26,scars:true});
    for(let j=0;j<6;j++){
      const origin=bud(tree,.135),a=j*2.4,start=origin.p,points=[start];
      for(let n=1;n<=6;n++){
        const t=n/6,q=polar(p,a+.164*sin(t*5.2),0,t*h*.15);
        const y=bed(q[0],q[2]);
        q[1]=min(points.at(-1)[1],max(p[1]-h*.189,y+h*(.027-.051*t)));
        points.push(q);
      }
      timber(m,points,[.034,.028,.021,.017,.014,.011,.002].map(v=>h*v),stem,{parent:tree,steps:3,sides:8});
    }
    const spurs=[
      [.432,-.177,.58,.054,.112],[.564,.126,.649,-.058,.139],[.674,-.161,.725,-.133,.133],
      [.713,-.078,.752,.147,.136],[.763,.147,.843,.077,.13],[.822,-.091,.912,.034,.157],
      [.876,.042,.928,-.129,.156],[.92,-.033,.958,.102,.14],[.979,.162,.933,-.034,.169]
    ];
    for(const [i,[t,x,y,z,r]] of spurs.entries()){
      const old=i===0;
      const node=bud(tree,t),end=at(x,y,z);
      const size=min(node.r*.75,h*r*.122);
      const limb=grownLimb(m,tree,node,end,size,.19*size,stem,
        {carry:.55,spring:.147,load:.282,phase:i*1.371,curl:i%2?.203:-.181});
      for(let j=0;j<4;j++){
        const n=bud(limb,.363+.21*j);
        const a=.016*(j-1.5),moved=shift(n.p,dir*h*r*(j<1?-.47:j===1?.36:.83),h*r*(.093+.16*(j%3)),a*h*3.12);
        const twig=shoot(m,n,moved,h*r*.022,stem,{bend:-.276,curl:.176,wind:.012,tip:.211});
        if(old&&j<3||i===1&&j===0)continue;
        pinePad(w,bud(twig,1),h*r*(.813+.136*(j%2)),tone(c,w.rand(.721,1.169)),j%2===0);
      }
    }
  }
  return {arch,karst,bridge,cypress};
})();
