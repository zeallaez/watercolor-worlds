"use strict";
// Shape priors, not an erosion solver. All distances are local stage units.
// u points downwind/down dip, v along strike. Valleys take their axis from
// the river spline so a camera change never reorients a bed or drift.
const Geomorph=(()=>{
  const fract=x=>x-floor(x);
  function dune(u,v,w=1){
    // The two narrow horns outrun the central body. Measured along u the
    // stoss is longer than the lee face at every non-zero cross section.
    const t=v/w,b=t*t;if(b>=1)return 0;
    const h=pow(1-b,.77),nose=.11+.918*b;
    const d=(u/w-nose)/h;
    return h*(d<0?smooth(-1.33,.12,d):1-smooth(-.017,.387,d));
  }
  function create(spec){
    const cfg=spec.terrain.relief;
    if(!cfg)return null;
    const {kind,at:[x0,z0]=[0,0],rise:H=1.05,scale:r=1,cut=.56,bearing=0,seed=spec.seed}=cfg;
    const a=bearing*Math.PI/180,cs=cos(a),sn=sin(a),phase=(seed%71)*.114;
    const valley=kind==="fjord"||kind==="gorge",ice=kind==="fjord";
    const loc=(x,z)=>[((x-x0)*cs-(z-z0)*sn)/r,((x-x0)*sn+(z-z0)*cs)/r];
    // Relative to the surveyed waterline, never to distance from the camera.
    function bank(x,z,d,m,depth){
      const [u,v]=loc(x,z);
      const f=fnNoise(1.51*u,1.284*v,seed+18),g=fnNoise(4.2*u,3.7*v,seed);
      const side=u<0?-1:1;
      if(d<=0){
        const width=max(.04,spec.water.bank);
        const part=ice?smooth(0,.863*width,-d):clamp(-d/(width*1.476));
        return -depth*part*(.951+.021*f+.013*g);
      }
      const off=d/r;
      const trench=abs(v+.472+.52*u-.105*f-.084*sin(3.69*u));
      const spur=abs(v-.91-.251*u+.127*f);
      const hanging=(1-smooth(.037,.284,trench))*smooth(.34,.975,u);
      const sideCut=(1-smooth(.043,.38,spur))*smooth(.15,.85,-u);
      const shelf=ice?max(0,.842-spec.water.bank)*.471:0;
      const slope=ice?pow(smooth(shelf-.012,shelf+.682+.057*f+.032*g,off),.636):pow(clamp(off/1.62),.983);
      const shoulder=.63+.081*side+.222*f+.045*g+.152*off+.076*cos(v*4.7+1.1*side);
      const flutes=.042*cut*abs(sin(18*v+1.32*u+2.4*f))**.392;
      const s=max(.21,shoulder+flutes-cut*(ice?.548:.93)*(hanging+sideCut));
      return max(.001,H*slope*s+m*smooth(0,.322,d));
    }
    const seeds=randomSequence(seed),ribs=[];
    for(let j=-5;j<=5;j++){
      const offset=j*.566+.138*(seeds()-.5),l=.868+seeds()*1.25;
      const center=(seeds()-.53)*2.53;
      for(let k=-1;k<=1;k++){
        const len=k===0?l:.576+seeds()*1.035;
        const m=center+k*(.5*(l+len)+.161+seeds()*.514);
        ribs.push([m,offset+.098*(seeds()-.5),.136+seeds()*.106,len,.48+seeds()*.563]);
      }
    }
    // Channels join the trunk explicitly. Distances to segments replace
    // repeating sine ridges so a catchment has real branching tributaries.
    const drains=[];
    function feeder(x,z,dx,dz,width,depth,strength){
      const mx=x+.56*dx+.127*(seeds()-.5),mz=z+.51*dz+.197*(seeds()-.5);
      drains.push([x,z,mx,mz,width,width*.681,strength]);
      drains.push([mx,mz,x+dx,z+dz,width*.681,width*.216,strength*.85]);
      if(depth<=0)return;
      for(const s of [-1,1]){
        const a=.33+s*(.45+.546*seeds()),f=.234+seeds()*.233;
        feeder(mx,mz,(dx*cos(a)-dz*sin(a))*f,(dz*cos(a)+dx*sin(a))*f,width*.397,depth-1,strength*.771);
      }
    }
    if(kind==="loess"){
      for(const side of [-1,1])for(let i=-4;i<=4;i++)
        feeder(i*.951+seeds()*.362,0,.334+seeds()*.993,side*(.794+seeds()*1.344),.296+seeds()*.184,2,.691+seeds()*.219);
    }
    // Distances to a polyline ridge define valleys between secondary peaks.
    // Long irregular shoulders stay connected; neighbouring summits have
    // different aspect ratios and their own saddles.
    const horns=[
      [-1.984,-.52,.203],[-1.36,-.773,.464],[-1.048,-.463,.758],
      [-.63,-.294,.46],[-.481,-.239,.569],[-.238,-.109,.493],
      [.04,-.176,.831],[.192,-.09,1.02],[.31,-.146,.809],[.424,-.109,.845],
      [.639,-.048,.571],[.943,.144,.641],[1.238,.169,.39],[1.518,.51,.497],[1.941,.41,.126]
    ];
    function ridge(U,V){
      let result=0;
      for(let i=1;i<horns.length;i++){
        const [a,b,h0]=horns[i-1],[c,d,h1]=horns[i],du=c-a,dv=d-b;
        const t=clamp(((U-a)*du+(V-b)*dv)/(du*du+dv*dv));
        const dl=hypot(U-a-t*du,V-b-t*dv);
        const h=mix(h0,h1,t);
        result=max(result,h*pow(clamp(1-dl/(.479+1.039*h)),1.62));
      }
      return result;
    }
    function height(x,z){
      const [u,v]=loc(x,z),p=fnNoise(.85*u,.884*v,seed),f=fnNoise(2.314*u,2.16*v,seed+99),g=fnNoise(5.837*u,5.41*v,seed+18);
      const rift=.161*p+.048*f+.018*g;
      let h=0;
      if(kind==="barchan"){
        h=dune(u+.019*f,v+.02*p,1.269)+.157*dune(u+1.41,v+.877,.622)+.118*dune(u-1.5,v-.273,.535);
      }else if(kind==="sandsea"){
        const long=cos(2.84*v+.963*sin(.913*u)+.165*p)*.5+.5;
        const t=fract(.701*u-.204*sin(v*2.918)-.143*sin(6.923*v+.67*u)-.114*p);
        const drift=t<.728?smooth(.012,.745,t):1-smooth(.728,1,t);
        h=.36*long+.046*p+.696*drift*(.758+.22*sin(4.68*v+.91*u)+.17*p);
      }else if(kind==="star"){
        const az=Math.atan2(v,u),d=hypot(u,v),t=az+d*.436+rift*.274;
        const ridge=pow(.5+.5*cos(4*t+.487*sin(az*2)+.285*phase),1.517);
        h=pow(clamp(1.-d/2.17),1.41)*(.467+.533*ridge)+.391*exp(-d*3.33);
      }else if(kind==="parabolic"){
        const arc=.907*u+.923*v*v-.612+.357*rift,depth=1-smooth(.652,1.621,abs(v));
        h=depth*(arc<0?smooth(-.494,.097,arc):1.-smooth(.061,.989,arc))*(1-.26*v*v);
      }else if(kind==="reverse"||kind==="longitudinal"){
        const f0=kind==="reverse"?u+.241*sin(2.764*v):v+.239*sin(1.688*u)+.053*sin(u*4.583);
        const curve=fract(.748*(f0+.137*p));
        h=(.58+.274*p+.089*f)*pow(1-abs(curve*2-1.),1.249);
        if(kind==="longitudinal")h+=.116*abs(sin(7*u+v*4+.912*p));
      }else if(kind==="sinkhole"||kind==="doline"){
        const ravine=kind==="sinkhole";
        const ring=hypot(.923*u,1.2*v)+rift*.849;
        h=smooth(ravine?.72:.123,ravine?.965:1.217,ring)*(.871+rift+.127*g*cut)*smooth(2.754,1.16,ring);
      }else if(kind==="fan"||kind==="bajada"){
        const n=kind==="fan"?0:1;
        for(let i=-n;i<=n;i++){
          const ds=u-1.19*i,depth=v+1.32+.171*i;
          const reach=max(0,hypot(ds*.753,depth));
          const width=1-smooth(.117+.641*depth,.539+.893*depth,abs(ds+.071*p));
          const branches=abs(sin(11.*Math.atan2(ds+.027*g,depth+.111)+.614*f));
          const back=smooth(-.253,.221,depth);
          const apron=width*back*clamp(1.-reach/2.68)**1.178*(.397+.063*p-.084*cut*branches);
          const shoulder=exp(-(((depth+.216)/.496)**2))*(1.-.67*exp(-34.*ds*ds))*(.741+.83*rift+.153*g);
          h=max(h,apron+shoulder);
        }
      }else if(kind==="playa"){
        const d=hypot(u*.796,v)+rift;
        h=smooth(.762,1.897,d)*(.672+p*.22+g*.078);
      }else if(kind==="moraine"||kind==="esker"){
        const hook=kind==="moraine",axis=hook?v+.427*u*u-.541:v+.467*sin(1.84*u)+.148*sin(3.147*u);
        const y=abs(axis+rift),wall=clamp(1.-y/(hook?.551:.339));
        h=wall**1.491*(.752+.137*p+.186*g)+.103*abs(f);
      }else if(kind==="cinder"||kind==="caldera"||kind==="lavaDome"){
        const d=hypot(u+.137*p,v+.071*p)*(1.+rift*.43);
        if(kind==="lavaDome")h=clamp(1.-(d/1.32)**2.83)**.634*(.92+.061*p+.082*g);
        if(kind==="cinder")h=max(.0,clamp(1.-d*.648)-cut*.487*(1.-smooth(.097,.421,d)))+.023*g;
        if(kind==="caldera")h=(.062+.931*smooth(.573,.968,d)*(1.-smooth(1.043,1.86,d)))*(.813+.114*g+.313*p);
      }else if(kind==="yardang"){
        for(const [cx,cz,w,l,y] of ribs){
          const side=abs(v-cz-.079*sin(.9*u+cz*2.4)-.297*rift);
          if(side>w*1.47)continue;
          const along=(u-cx+.461*l)/l;
          const fade=pow(smooth(-.135,.042,along),.36)*(1-smooth(.198,1.092,along));
          const width=w*(.33+.81*sqrt(fade))*(1+.13*f);
          const crown=(1-smooth(.327,1.018,side/width))**.342;
          let rock=y*fade**.736*crown*(.91+.11*f+.147*g*cut);
          rock+=.022*sin(rock*21.32)*min(1,rock*11.);
          h=max(h,rock);
        }
      }else if(kind==="mesa"||kind==="cuesta"){
        const dist=pow(abs(u/.889)**3.7+abs(v/1.264)**3.7,1/3.7)+rift*cut*1.52;
        const base=.257*clamp(1.753-dist)**1.6;
        const wall=.581*(1-smooth(.831,1.071,dist));
        const cap=.151*(1-smooth(.829,.927,dist));
        h=(base+wall+cap)*(kind==="cuesta"?clamp(.869-.461*u):1)+.034*p;
      }else if(kind==="rainbow"||kind==="fold"){
        const stripe=2.578*u+.184*sin(2.27*v)+.311*p+.31*phase;
        const bed=clamp(.486+.482*cos(stripe)+.047*sin(2.33*stripe));
        const rill=abs(fnNoise(1.131*u+v,5.416*v+.244*f+.771*p,seed+709));
        h=(.083+.752*bed**.643+.138*p+.035*f)*(1-(1-rill**.42)*.187*cut);
        h*=.882+.183*sin(1.64*v+.56*u)+.14*g;
        if(kind==="fold"){
          const ridge=(.084+.713*bed**1.52+.086*p+.036*f)*(.897+.149*sin(1.679*v+.462*u)+.062*g);
          h=mix(h,ridge,.716);
        }
        if(kind==="rainbow")h+=.134*sin(4.079*v+u*.672)+.106*p+.023*g;
      }else if(kind==="loess"){
        const U=u+.176*p+.116*f+.036*g,V=v+.113*sin(3.1*u)+.139*p+.043*g;
        let drain=.879*(1.-smooth(.048,.471,abs(V)))+.053;
        for(const [a,b,c,d,w0,w1,strength] of drains){
          if(U<min(a,c)-w0||U>max(a,c)+w0||V<min(b,d)-w0||V>max(b,d)+w0)continue;
          const dx=c-a,dz=d-b,l=clamp(((U-a)*dx+(V-b)*dz)/(dx*dx+dz*dz));
          const gap=hypot(U-a-l*dx,V-b-l*dz)/mix(w0,w1,l);
          const m=strength*(1-l*.225)*(1.-smooth(.043,1.09,gap)**.478);
          drain=max(drain,m);
        }
        h=max(.017,.914+.123*p+.068*f+.054*g-cut*drain-.064*abs(u));
      }else if(kind==="horn"){
        const U=u+.173*p+.111*f+.046*g,V=v+.152*p+.076*f+.023*g;
        const core=ridge(U,V);
        const edge=abs(fnNoise(U*8.49+V*1.14,V*1.97+.93*f,seed+53));
        const rill=abs(fnNoise(U*18.6+g*.687,V*5.277-u*2.17,seed+226));
        const plates=abs(fnNoise(U*1.89+V*1.42,.269*U+V*1.77,seed+331));
        const erode=(.31*edge+.197*rill+.49*plates)*smooth(.103,.513,abs(V+.159));
        const cirque=max(0,.168+.169*f+.111*p)*smooth(1.98,.625,hypot(U,V));
        h=core*(1.-.797*erode*cut+.157*g+.039*edge)+cirque*.574;
      }else if(kind==="fault"){
        const line=u+.082*p+.067*sin(3.287*v)+.04*f;
        const gully=abs(fnNoise(.931*u+.183*v,3.89*v-.451*u+.78*p+.201*f,seed+114));
        const ridge=smooth(-.413,.241,line)*(1-smooth(.136,2.124,line));
        h=ridge*(.937+1.723*rift+.181*cos(3.26*v)-.191*cut*(1-sqrt(gully))+.093*g);
      }else if(kind==="cone"||kind==="shield"){
        const shield=kind==="shield",d=hypot(u,v),az=Math.atan2(v,u);
        const gullies=abs(sin(10*az+2*p+.377*f+.323*sin(6*az)))*.72+.28*abs(sin(24*az+2*g));
        const range=d*(1.+.106*p+.048*cos(3*az)+.066*f);
        const cone=shield?clamp(1-(range/2.38)**1.56)**1.53:clamp(1.-range/2.126)**1.96;
        const mouth=1-smooth(.113,shield?.458:.269,range+.019*f);
        h=cone*(1.-.292*cut*(1.-gullies**.491)*smooth(.184,.43,d)+.059*f+.069*g)-(shield?.282:.506)*mouth*cut;
      }
      return H*max(0,h);
    }
    function pigment(x,z,h,color){
      const [u,v]=loc(x,z),p=fnNoise(.926*u,.934*v,seed+2),high=h/H;
      if(kind==="rainbow"){
        // Height intersected by oblique depositional planes. The very same
        // contact crosses the far slope and the face exposed by a gully.
        const q=fract((h+.377*u+.073*v+.052*p+.112*sin(u*1.62))*1.136+.175);
        const cols=["ad6241","b96b47","d68c4b","d3a465","b9a879","879899","ae8b87","9b5949","af6650","bd7b48","d1a460","ad6241"];
        const t=q*(cols.length-1),i=floor(t);
        return tint(color,tint(cols[i],cols[i+1],smooth(.188,.84,t-i)),.846);
      }
      if(kind==="yardang"||kind==="mesa"||kind==="cuesta"||kind==="fold"){
        const dip=kind==="fold"?.27*cos(2.52*u+.26*p):kind==="cuesta"?-.36*u:.028*u;
        const y=h-dip*H+.018*p;
        const seam=abs(fract(y*5.91+.042*sin(v*2.51))-.5);
        const warm=.351+.218*cos(y*17.58)+.113*p;
        return tint(color,tint("85514a","e7b879",warm),(.26+.168*(1-smooth(.046,.081,seam)))*smooth(.051,.388,high));
      }
      if(kind==="horn"||kind==="cone"||kind==="fjord"){
        const frost=smooth(kind==="fjord"?.744:.399,kind==="fjord"?.858:.524,high+.163*p+.173*fnNoise(u*5,v*5,seed));
        return tint(tint(color,"53616a",.283*(1.-frost)), "f5edde",frost*.919);
      }
      if(kind==="barchan"||kind==="sandsea")
        return tint(color,"f7d592",clamp(.084+.226*high+.092*p));
      return color;
    }
    function falloff(x,z,d){
      if(d<.52)return 0;
      if(valley||["fold","fault","rainbow","loess","moraine","esker","yardang"].includes(kind)){
        // Turn the cropped back of the ridge into a terminus with real
        // shoulders. Keep the near-bank silhouette distinct from the paper.
        const end=.966+.021*fnNoise(3.41*x,2.91*z,seed+118);
        return smooth((valley?.584:.644)+.037*fnNoise(1.73*x,z,seed+67),end,d);
      }
      return smooth(.878,1.009,d);
    }
    return {kind,valley,bank,height,pigment,falloff,loc,parameters:cfg};
  }
  return {create,dune};
})();
