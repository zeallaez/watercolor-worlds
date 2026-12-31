"use strict";
// Each profile is a construction rule. Shape and incisions are in local
// coordinates. Tilt, orientation and exposed height are chosen at placement.
const StoneForms=(()=>{
  const rad=Math.PI/180;
  const rules=Object.freeze({
    // side planes, joint slope, rounding exponent, bedding, aspect of chips
    granite:[7,.29,12,0,.039], basalt:[6,.053,26,0,.012],
    schist:[7,.176,17,9,.081], sandstone:[8,.29,10,6,.074],
    reef:[6,.343,17,3,.123], shale:[6,.188,19,13,.059]
  });
  function support(w,r){
    const [x,z]=r.at,[a,h,b]=r.size,angle=(r.rotation||0)*rad;
    let floor=w.soilAt(x,z);
    for(let i=0;i<14;i++){
      const d=spinY([a*.789*cos(TAU*i/14),0,b*.789*sin(TAU*i/14)],angle);
      floor=min(floor,w.soilAt(x+d[0],z+d[2]));
    }
    const above=max(...[w.y(x,z),floor+.01])+h;
    const bottom=floor-max(.061,.173*h);
    const up=(above-bottom)*.5;
    const center=(above+bottom)*.5;
    const lean=r.lean||0;
    function place(u,v,d){
      const q=spinY([a*u+lean*(v*.5+.5),0,b*d],angle);
      return [x+q[0],center+up*v,z+q[2]];
    }
    return {angle,place,center,up,bottom};
  }
  function outcrop(w,r,seed){
    const [x,z]=r.at,[a,h,b]=r.size;
    const {place,up}=support(w,r);
    const rng=randomSequence(seed>>>0),rand=(l,h)=>mix(l,h,rng());
    const [count,tip,power,layers,chip]=rules[r.kind];
    const quartz=r.form==="quartz",core=r.form==="core";
    const column=r.kind==="basalt",red=r.kind==="sandstone"&&!quartz&&!r.surface,split=r.kind==="schist"||r.kind==="shale";
    const worn=r.weather??(column?.15:red?.63:split?.22:.446);
    const exponent=quartz?19:core?3.24:power*mix(1.32,.647,worn);
    const strength=r.roughness??(column?.049:split?.107:.089);
    const az=quartz?rand(-.097,.093):rand(.3,1.87),phase=rand(-2.,3.),angle=r.rotation||0;
    const slope=Math.tan((r.tilt??(column?3:split?18:8))*rad);
    const row=[];
    // A soft intersection of a parent block with inclined joint planes.
    // Positive supports make every radial line meet exactly one surface.
    const planeCount=quartz?4:column?[5,6,6,6,7][floor(rand(0,5))]:count;
    for(let j=0;j<planeCount;j++){
      const t=(j+rand(-.091,.091))*TAU/planeCount+az;
      row.push([cos(t),rand(-tip,tip)*(quartz?.34:1),sin(t),rand(.779,1.004)]);
    }
    row.push([slope*.49,1,rand(-.226,.163),.96],[rand(-.23,.23),-1,rand(-.183,.17),1.026]);
    if(!column&&!quartz&&!core){
      for(let j=0;j<5;j++){
        const a=az+j*2.399963;
        row.push([cos(a),rand(.427,1.27),sin(a),rand(.951,1.392)]);
      }
    }
    const material=column?mat.basalt:red?mat.shore:mat.rock;
    const weather=Weathering.prepare(r,seed);
    const big=max(a,b,h)>.36;
    const sides=big?(weather?.rich?117:72):38,rows=big?(weather?.rich?81:layers?66:43):27;
    const origin=seed%721;
    const erode=1.-worn*.701;
    const jointX=rand(-.429,.113),jointZ=rand(-.433,.29),jointY=rand(-.25,.216);
    const edgeWidth=rand(.035,.07);
    surface(w.solid,sides,rows,(s,t,i,j)=>{
      const theta=TAU*s,phi=(t-.5)*Math.PI;
      const u=cos(phi)*cos(theta),v=sin(phi),d=cos(phi)*sin(theta);
      let basis=0;
      for(let p=0;p<row.length;p++){
        const a=row[p];
        basis+=pow(max(0,(u*a[0]+v*a[1]+d*a[2])/a[3]),exponent);
      }
      const reach=core?mix(1.04,1/pow(basis,1/exponent),.553):1/pow(basis,1/exponent);
      const X=u*reach,Y=v*reach,Z=d*reach;
      const slant=Y-X*slope*.672-.127*Z;
      const bow=fnNoise(X*1.231+Z*.772+origin,Y*.966-Z,161);
      const dust=fnNoise(X*6.31+Z*5.494,Y*4.111-X*.291,seed);
      const fleck=fnNoise(X*10.759+Z*4.428,Y*8.455+Z*3.49,seed+101);
      // Two scales of erosion share the same axes as the pigment seams.
      const stratum=slant*(layers*.541)+phase+.146*bow+.043*dust;
      const interval=stratum-floor(stratum);
      const crevice=layers?(1-smooth(.026,.174,min(interval,1.-interval))):0;
      const line=X+jointY*Y+jointZ*Z-jointX+.059*bow+.011*dust;
      const joint=(1.-smooth(.003,edgeWidth,abs(line)))*smooth(-.483,.359,Y+.51*Z);
      const nick=erode*(chip*crevice*(r.surface?.42:1)*(.652+.297*bow)+joint*(column?.048:.086));
      const field=weather?.stone(X,Y,Z),gain=field?.[0]??1;
      const decay=(1+strength*(.614*bow+.247*dust+.106*fleck)-nick)*gain;
      const far=(red?.084:column?.034:.016)*sin(slant*5.308+phase);
      const barrel=1.-(column?.039:core?.027:.092)*Y+far;
      const bevel=split?.103:column?.042:.127;
      const offset=quartz?.064*sin(3.721*Y+phase)+.014*dust:0;
      const p=place(X*decay*barrel+offset,Y*(1-nick*.45)*gain+bevel*(.483*bow+.133*dust-.79*slope*X),Z*decay*barrel);
      p[1]+=min(.027,up*.14)*(.31*fleck-.37*joint+.172*dust);
      let c=tint(r.color,column?"27323c":"423c46",.258*(1.-smooth(-.9,.441,Y)));
      if(layers)c=tint(c,red?"eca564":"cab78f",.19*smooth(.53,.934,interval));
      if(quartz){
        const lateral=sin(p[1]*14.616-.311*p[0]+.311*bow+.046*dust);
        c=tint(c,"524736",.261*smooth(.814,.977,lateral));
      }
      c=tint(c,red?"653233":"333940",clamp(.52*joint+.24*crevice+.038*fleck));
      c=tint(c,"dfd5a8",clamp(.113*smooth(.335,1.,Y)+.074*dust));
      c=tone(c,clamp(1+.071*bow+.029*dust+.019*fleck,.786,1.131));
      if(field)c=weather.paint(c,field);
      const aux=red?slope:column?0.:split?3.:r.kind==="reef"?2.:1.;
      return {p,c,aux,flex:red?place(jointX-jointZ*Z-jointY*Y,Y,Z)[0]:0};
    },material,true);
    w.cover(x,z,a*.926,b*.925);
  }
  // Taihu-style stone. Form a connected spine and bulges, then bore irregular
  // through-passages in different directions. A dual grid gives smooth normals
  // on the inner surfaces, so paper and shadow can pass through real holes.
  function pierced(w,r,seed){
    const [x,z]=r.at,[a,h,b]=r.size;
    const {place,up,angle}=support(w,r);
    const spin=(seed%951)*.471;
    const force=(r.roughness??.129)*.534,weather=r.weather??.563;
    const open=r.form==="window";
    const masks=open?
      [[.019,.081,.452,.313,-.112],[-.251,.693,.153,.098,.031],[.577,.41,.094,.144,-.041]]:
      [[-.318,.589,.246,.147,.071],[.097,.081,.249,.207,.015],[-.29,-.408,.216,.149,.047],
       [.347,.533,.117,.128,-.031],[.406,-.374,.125,.084,-.027]];
    const smoothMin=(a,b,k)=>min(a,b)-max(k-abs(a-b),0)**2/(4*k);
    const field=(u,v,d)=>{
      const X=u-.045*sin(v*4.21+spin);
      const Z=d+.111*sin(4.78*v+.632*u);
      const ell=(x,y,z,a,b,c,shear=0)=>Math.hypot((X-x-shear*(v-y))/a,(v-y)/b,(Z-z)/c)-1;
      let f=ell(-.097,-.56,.016,.61,.573,.714,.144);
      f=smoothMin(f,ell(.01,.035,.064,open?.755:.633,.673,.76,.268),.38);
      f=smoothMin(f,ell(-.186,.553,-.018,.766,.349,.694,-.342),.319);
      f=smoothMin(f,ell(.359,.483,-.052,.356,.425,.594,.351),.256);
      f=smoothMin(f,ell(-.486,.771,-.036,.265,.326,.437,.316),.177);
      f=smoothMin(f,ell(-.712,.327,.011,.327,.374,.53,.56),.153);
      f=smoothMin(f,ell(.41,-.404,.036,.269,.39,.476,-.369),.133);
      f=smoothMin(f,ell(-.449,-.652,-.063,.364,.246,.391,-.296),.231);
      const crack=.11*cos(11*X+1.46*sin(v*4.3+Z))+.064*sin(16.33*Z-3.67*v+5.03*X);
      const grain=.67*fnNoise(X*4.373+Z*.819+spin,v*4.338+2.59*Z,817)+
        .411*fnNoise(X*10.739+Z*4.379,v*9.623-1.538*Z,447);
      f+=force*(grain*1.28+crack*4.13);
      // The openings do not follow the waving spine. Their axes
      // continue right through it, revealing the far side on rotation.
      for(const [cx,cy,rx,ry,leak] of masks){
        const bore=1.-hypot((u-cx+leak*d+.04*sin(v*13.+d*.696)+.327*(v-cy))/rx,
          (v-cy+.023*sin(9.1*u+spin)+.043*d)/ry);
        f=max(f,.413*(bore+.183*grain+.114*weather));
      }
      return f;
    };
    const n=49,ny=71,nz=41,W=n+1,D=W*(ny+1);
    const voxels=new Float32Array(D*(nz+1));
    const stride=[1,W,D],off=[0,1,W,W+1,D,D+1,D+W,D+W+1];
    const du=3.13/n,dv=2.56/ny,dd=3.04/nz;
    const local=(i,j,k)=>[i*du-1.565,j*dv-1.28,k*dd-1.52];
    for(let k=0;k<=nz;k++)for(let j=0;j<=ny;j++)for(let i=0;i<=n;i++){
      voxels[i+j*W+k*D]=field(...local(i,j,k));
    }
    const net=new Array(voxels.length);
    const sample=(i,j,k,idx)=>{
      const vals=off.map(q=>voxels[idx+q]);
      if(vals.every(x=>x>=0)||vals.every(x=>x<0))return;
      let count=0;
      const mean=[0,0,0],norm=[0,0,0];
      for(let axis=0;axis<3;axis++)for(let corner=0;corner<8;corner++){
        const mask=1<<axis;
        if(corner&mask)continue;
        const fa=vals[corner],fb=vals[corner+mask];
        norm[axis]+=fb-fa;
        if((fa<0)===(fb<0))continue;
        const t=fa/(fa-fb);
        for(let c=0;c<3;c++)mean[c]+=c===axis?t:(corner>>c)&1;
        count++;
      }
      const [u,v,d]=local(i+mean[0]/count,j+mean[1]/count,k+mean[2]/count);
      const p=place(u,v,d);
      const normal=spinY(normalize([norm[0]/(du*a),norm[1]/(dv*up),norm[2]/(dd*b)]),angle);
      const shadow=clamp(.12+.52*(abs(d)<.53?1:0)+.19*fnNoise(u*3.6+d,v*6.53,seed));
      const c=tint(tint(r.color,"ded4b1",.226*smooth(.18,.98,normal[1])),"38424c",shadow*.691);
      net[idx]={p,normal,c};
    };
    for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<n;i++)sample(i,j,k,i+j*W+k*D);
    function put(key){
      const {p,normal,c}=net[key];w.solid.vertex(p,normal,c,mat.rock,0,4);
    }
    for(let k=1;k<nz;k++)for(let j=1;j<ny;j++)for(let i=1;i<n;i++){
      const idx=i+j*W+k*D;
      if(!net[idx])continue;
      for(let axis=0;axis<3;axis++){
        if((voxels[idx]<0)===(voxels[idx+stride[axis]]<0))continue;
        const a=stride[(axis+1)%3],b=stride[(axis+2)%3];
        const p=idx-a,q=idx-a-b,t=idx-b;
        if(!net[p]||!net[q]||!net[t])continue;
        const [f,g]=voxels[idx]<0?[p,t]:[t,p];
        put(idx);put(f);put(q);put(idx);put(q);put(g);
      }
    }
    w.cover(x,z,a*1.158,b*1.08);
  }
  function sculpt(w,r,seed){
    const k=r.seed??seed;
    if(r.kind==="taihu")pierced(w,r,k);
    else if(Object.hasOwn(rules,r.kind))outcrop(w,r,k);
    else return false;
    return true;
  }
  return {sculpt};
})();
