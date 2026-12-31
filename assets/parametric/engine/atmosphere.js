"use strict";
// A small local density volume. Coordinates are (-1..1,0..1,-1..1)
// in the wind frame. Shape rules are illustrative, not a weather forecast.
const SkyStudy=(()=>{
  function volume(o,fallback=73){
    if(!o)return null;
    const nx=112,ny=48,nz=64,N=nx*ny*nz;
    const grid=new Float32Array(N),output=new Uint8Array(N*2);
    const seed=o.seed??fallback,rnd=randomSequence(seed),r=(a,b)=>mix(a,b,rnd());
    const size=o.size*.01,d=o.depth*.01,cov=o.coverage*.01,k=o.type,f=o.feature;
    const low=k==="wisps",flat=k==="deck"||k==="veil",storm=k==="rain"||k==="anvil";
    const vHeight=(.122+(k==="cumulus"||storm?.564:low?.293:.424)*d)*o.span;
    const halfDepth=o.span*((k==="roll"||low?.14:.25)+.196*cov);
    const axis=o.bearing*Math.PI/180,origin=[o.at[0],o.base+.5*vHeight,o.at[1]];
    const dims=[o.span,vHeight,2*halfDepth];
    let count=0;
    // Bounded splats merge smoothly where adjacent volumes touch. An
    // asymmetric support can have a flat base and a sunlit cauliflower top.
    function puff(x,y,z,rx,ry,rz,strength=1,bottom=1){
      count++;
      const x0=max(0,Math.floor(.5*(1+x-rx)*nx)),x1=min(nx,Math.ceil(.5*(1+x+rx)*nx));
      const y0=max(0,Math.floor((y-ry*bottom)*ny)),y1=min(ny,Math.ceil((y+ry)*ny));
      const z0=max(0,Math.floor(.5*(1+z-rz)*nz)),z1=min(nz,Math.ceil(.5*(1+z+rz)*nz));
      for(let iz=z0;iz<z1;iz++){
        const zz=((2*(iz+.5)/nz-1-z)/rz)**2;
        for(let iy=y0;iy<y1;iy++){
          const u=(iy+.5)/ny-y,base=1.-zz-(u/(ry*(u<0?bottom:1)))**2;
          if(base<=0)continue;
          let pos=nx*(iy+ny*iz)+x0;
          for(let ix=x0;ix<x1;ix++,pos++){
            let a=base-((2*(ix+.5)/nx-1-x)/rx)**2;
            if(a<=0)continue;
            let val=a*strength;
            grid[pos]=max(grid[pos],val)+.17*min(grid[pos],val);
          }
        }
      }
    }
    function arc(x,y,z,sx,sy,sz,shape="plain",strength=.75){
      const skew=r(-.16,.16),ph=r(0,6.28);
      for(let i=0;i<=29;i++){
        const t=i/29,straight=shape==="smooth";
        const u=x+(t-.5)*sx;
        const e=sy*(.29+.76*sin(.053+Math.PI*t*.956));
        const cut=shape==="hook"?Math.pow(max(0,1.-t*4),2):0;
        let h=sy*(straight?0:.56*sin(4.65*t+ph))+.026*sin(t*3.14);
        if(shape==="twist")h+=.083*sin(ph+10.63*t);
        const bend=shape==="rays"?z*(.576+t):z+skew*(t-.5);
        puff(u+.144*cut,y+h+.297*cut,bend,.066+e,e+.043*cut,sz,strength);
      }
    }
    function trailing(x,y,z,a=.313,shade=.39){
      for(let j=0;j<8;j++){
        const t=j/7;
        puff(x+t*.115,y-t*a,z,.058+.058*(1-t),.079,.053+.077*(1-t),shade*(1-.85*t));
      }
    }
    function pads(x,y,z,s,h,spread,unit=1){
      puff(x,y,z,s,h,spread,.96,.27);
      for(let j=0;j<10;j++){
        const a=j*2.39+r(-.25,.25);
        const u=x+cos(a)*s*.694,v=z+sin(a)*spread*.615;
        puff(u,y+h*r(.019,.468),v,s*r(.266,.579),h*r(.302,.782),spread*r(.39,.741),r(.784,1.32)*unit,.52);
      }
    }
    if(low){
      const n=3+Math.round(cov*11);
      for(let i=0;i<n;i++){
        const a=(i+.5)/n-.5;
        let y=.467+.19*a+r(-.124,.124)+(f==="double"?(i%2?.149:-.149):0);
        const u=f==="spine"?a*.795:r(-.324,.218),z=f==="spine"?(i%2?.148:-.148):a*1.43;
        arc(u,y,z,r(.69,1.43),r(.031,.082),r(.061,.138),f,r(.593,1.057));
        if(f==="hook"||f==="strand")arc(u+.069,y+.057,z+.032,1.226,.03,.038,f,.433);
      }
      if(f==="spine")arc(0,.48,0,1.779,.071,.138,"plain",.923);
    }else if(k==="lens"){
      const n=f==="pearls"?5:1+Math.floor(cov*3);
      for(let i=0;i<n;i++){
        const u=i/max(1,n-1);
        const x=f==="pearls"?(u-.5)*1.197:.156*sin(u*3.76+.72)-.101;
        puff(x,.304+.372*u,.097-.221*u,f==="pearls"?.196:.859-.317*u,.106+.074*size,.524-.094*u,.985,.88);
      }
    }else if(k==="ripples"||k==="roll"){
      const n=k==="roll"?1:Math.round(4+(1-size)*4);
      for(let i=0;i<n;i++){
        const z=1.58*((i+.5)/n-.5),h=.421+.096*sin(i*2.7);
        const u=f==="rays"?0:r(-.16,.206);
        arc(u,h,z,r(1.086,1.664),k==="roll"?.339:.097+.029*size,k==="roll"?.51:.062+.078*cov,f,.988);
        if(f==="pearls")for(let j=-4;j<=4;j++)puff(u+j*.155,h+.082,z,.081,.077,.065,.76);
      }
    }else if(k==="broken"||k==="turret"){
      const n=Math.round(3+cov*5);
      for(let j=0;j<n;j++){
        const x=((j+.5)/n-.5)*1.524+r(-.079,.073),z=r(-.578,.548);
        const y=k==="turret"?.286:r(.332,.592);
        const a=.071+.226*size,b=k==="turret"?r(.246,.61):r(.126,.27);
        if(k==="turret")puff(x,y-.058,z*.552,.281,.138,.422,.827);
        pads(x,y,z,a*r(.73,1.32),b,.177+.318*size,.963);
        if(f==="trail"||f==="strand")trailing(x,y,z,r(.148,.391));
      }
    }else if(k==="cumulus"||k==="anvil"){
      const heavy=k==="anvil",tower=heavy||d>.67;
      const m=tower?-.161:.011;
      const n=4+Math.floor(cov*4);
      for(let i=0;i<n;i++){
        const x=(i/(n-1)-.5)*1.288;
        const bell=Math.exp(-((x-m)**2)/.107);
        const top=.182+(.13+.332*d)*bell+r(-.051,.069);
        pads(x,.182+r(-.027,.028),r(-.332,.35),r(.129,.253),top,r(.227,.482));
      }
      if(tower){
        pads(m,.413,0,.255,.398,.477);
        for(let j=0;j<18;j++){
          const y=r(.296,.682),u=m+r(-.25,.28)+.232*(y-.3);
          puff(u,y,r(.208,.381),r(.061,.18),r(.074,.131),r(.101,.232),r(.746,1.193),.79);
        }
      }
      if(f==="cap")puff(m+.104,.878,-.035,.52,.087,.511,.678);
      if(heavy){
        puff(.106,.695,-.078,.712,.144,.613,1.084);
        puff(.153,.501,-.056,.396,.269,.536,.947);
        puff(.265,.791,-.081,.69,.118,.527,.753);
        if(f==="strand")for(let j=0;j<6;j++)arc(.254,.843+r(-.058,.05),r(-.32,.32),1.254,.024,.078,"plain",.495);
        if(f==="arc")arc(.094,.329,.541,1.69,.124,.173,"smooth",1.31);
      }
      if(f==="rays")for(let j=-3;j<=3;j++)pads(.138*j,.316,-.764,.13,.16,.155);
    }else if(k==="cells"){
      const n=Math.round(4+1.78/max(.171,size)),m=Math.round(n*.516);
      for(let j=0;j<m;j++)for(let i=0;i<n;i++){
        if(rnd()>cov+.174&&f!=="merge")continue;
        const x=1.721*((i+r(.23,.774))/n-.5),z=1.619*((j+r(.17,.858))/m-.5);
        if(f==="holes"&&(cos(x*14.)*sin(z*9.)>.43||x*x+z*z<.051))continue;
        const y=.493+.09*sin(x*4.74+z*3.4)+r(-.05,.05)+(f==="double"?(j%2?.129:-.129):0);
        const s=(f==="break"?.719:.725+.716*cov)*r(.852,1.284);
        puff(x,y,z,s/n,r(.108,.213),s/m,r(.626,1.25));
        if(f==="trail"&&rnd()<.319)trailing(x,y,z);
      }
    }else if(flat||k==="rain"){
      const rag=k==="rain"||f==="billow";
      const y=k==="rain"?.698:f==="pouches"?.595:.467;
      puff(-.049,y,0,.926,low?.112:.231,.96,.717);
      const n=5+Math.floor(cov*17);
      for(let j=0;j<n;j++){
        const x=r(-.69,.648),z=r(-.637,.561);
        const u=f==="double"?(j%2?.183:-.183):0;
        const h=y+(rag?.085*sin(x*6+z*2):0)+u+r(-.079,.077);
        puff(x,h,z,r(.146,.467),r(.113,.209),r(.189,.421),r(.536,1.117));
        if(f==="strand"&&j%3===0)arc(x,h,z,.546,.026,.067,"plain",.47);
        if(f==="billow")puff(x,h-.133,z,.222,.238,.232,.81);
        if(k==="rain"&&x<.246)trailing(x,h-.124,z,r(.226,.524),f==="shaft"?.701:.43);
      }
      if(f==="hole")trailing(-.149,.433,-.178,.289,.552);
      if(f==="ragged")for(let i=0;i<7;i++)puff(r(-.61,.62),.35,r(-.596,.517),.145,.077,.22,.578);
    }else throw Error("未知的云形 "+k);
    if(f==="pouches")for(let j=0;j<28;j++){
      const x=r(-.61,.57),z=r(-.54,.485);
      puff(x,k==="anvil"?.22:.351,z,r(.067,.19),.146,r(.112,.278),.97,1.255);
    }
    // Keep all texture coordinates attached to the same volume as it
    // turns. The second channel measures sky exposure from above.
    let total=0,occupied=0;
    const detail=(f==="smooth"||k==="lens"?.106:low?.247:.492);
    for(let iz=0;iz<nz;iz++)for(let ix=0;ix<nx;ix++){
      let lid=0;
      const x=(ix+.5)*2/nx-1,z=(iz+.5)*2/nz-1;
      const atHole=f==="hole"?smooth(.07,.178,hypot(x+.138,(z+.183)*.654)):1;
      const edge=smooth(.012,.142,1-max(abs(x),abs(z)));
      const shift=.071*(noise2(x*5,z*4,seed+9)-.5);
      for(let iy=ny-1;iy>=0;iy--){
        const i=ix+nx*(iy+ny*iz),a=grid[i];
        if(a<.036)continue;
        const y=(iy+.5)/ny;
        const rain=k==="rain"&&y<.467;
        const n1=noise2(x*7.37+z*2.713,y*(rain?.89:6.94)+4.78*z,seed);
        const n2=noise2(16.7*z+x*12.1,x*15.73+y*(rain?1.56:9.7),seed+7);
        const n3=noise2(x*35.1-17.76*y,y*19.47+z*27.61,seed+4);
        let v=clamp(a+detail*(1.013*n1+.79*n2+.4*n3-1.287)-.043);
        v*=edge*smooth(.014,.079,min(y,1.-y))*atHole;
        if(k==="cumulus"||k==="anvil")v*=smooth(.104+shift,.188+shift,y);
        if(v<.019)continue;
        const alpha=Math.round(255*v);
        lid+=v/ny;
        output[i*2]=alpha;
        output[i*2+1]=Math.round(255*v*Math.exp(-6.271*lid));
        total+=alpha;occupied++;
      }
    }
    return {origin,dims,wind:[cos(axis),sin(axis)],nx,ny,nz,data:output,total,occupied,count,
      strength:(low?3.74:k==="ripples"?1.479:1.)*(1.425+o.density*.065)*Math.sqrt(4.71/o.span),dark:.01*o.density,aspect:storm?.788:.18};
  }
  const shader=`
uniform highp sampler3D uVapour;
uniform vec3 uSkyO,uSkyDim,uSkyView,uSkyRight,uSkyUp,uSkyLight,uSkyTarget;
uniform vec2 uSkyWind,uSkySpan,uSkyShift;
uniform vec4 uSky; // optical thickness, load, storm, time
vec3 windBasis(vec3 a){
  return vec3(dot(a.xz,uSkyWind),a.y,dot(a.xz,vec2(-uSkyWind.y,uSkyWind.x)))/uSkyDim;
}
vec3 cloudPaint(vec3 base,vec2 uv,float granule){
  if(uSky.x<=0.)return base;
  vec2 pp=(2.*uv-1.-uSkyShift)*uSkySpan;
  vec3 root=uSkyTarget+pp.x*uSkyRight+pp.y*uSkyUp;
  vec3 eye=windBasis(uSkyView);
  vec3 ori=windBasis(root-uSkyO)+.5;
  vec3 inv=1./mix(eye,vec3(.000001),lessThan(abs(eye),vec3(.000001)));
  vec3 a=-ori*inv,b=(1.-ori)*inv;
  vec3 low=min(a,b),high=max(a,b);
  float end=min(high.x,min(high.y,high.z));
  float start=max(low.x,max(low.y,low.z));
  float surface=(.5-textureLod(uSurfaceDepth,uv,0.).r)*88.;
  start=max(start,surface);
  if(start>=end)return base;
  vec3 sun=windBasis(uSkyLight)*.067;
  float dt=(end-start)/36.;
  float T=1.;
  vec3 col=vec3(0.);
  vec3 skyBlue=mix(vec3(.492,.629,.758),vec3(.561,.396,.527),uEvening);
  vec3 cream=mix(vec3(.995,.976,.916),vec3(1.,.771,.506),uEvening);
  vec3 shadow=mix(skyBlue,mix(vec3(.251,.328,.467),vec3(.294,.233,.409),uEvening),.51*uSky.y+.37*uSky.z);
  for(int j=0;j<36;j++){
    vec3 p=ori+eye*(end-dt*(float(j)+.5+.593*granule));
    float textile=pulp(vec2(p.x*13.91-p.z*3.61,p.y*9.9-2.79*p.z));
    p+=.0347*(textile-.5)*vec3(.531,1.,.243);
    p.x+=.0073*sin(uSky.w*.114+p.z*5.+p.y);
    p.z+=.0067*cos(uSky.w*.129-p.y*1.47+p.x*3.927);
    vec2 v=textureLod(uVapour,p,0.).rg;
    if(v.x<.005)continue;
    float op=1.-exp(-v.x*uSky.x*dt);
    float facing=clamp(.48+(v.x-textureLod(uVapour,p+sun,0.).r)*1.57,0.,1.);
    float expSky=v.y/max(.018,v.x);
    float power=clamp(.041+.386*expSky+.478*facing+.274*(p.y-.447)-.099*uSky.z+.19*(textile-.43),0.,1.);
    vec3 hue=mix(shadow,cream,power);
    hue+=vec3(.039,.015,.003)*smoothstep(.069,.26,p.y)*(1.-smoothstep(.31,.519,p.y));
    hue+=vec3(.015,.006,-.016)*facing;
    col+=T*op*hue;
    T*=1.-op;
    if(T<.017)break;
  }
  float alpha=1.-T;
  // Leave some of the cream paper at the rim. The blue that settles in
  // the thinner edge makes pale cirrus legible against unpainted paper.
  float rim=smoothstep(.03,.21,alpha)*(1.-smoothstep(.229,.69,alpha));
  col+=alpha*(.008*granule-vec3(.064,.046,.026)*rim);
  return T*base+col;
}`;
  function upload(gl,tex,w){
    const v=volume(w.cloud,w.natureSeed);
    w.vapour=v?{...v,data:undefined}:null;
    gl.activeTexture(gl.TEXTURE11);
    gl.bindTexture(gl.TEXTURE_3D,tex);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])
      gl.texParameteri(gl.TEXTURE_3D,key,gl.CLAMP_TO_EDGE);
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_3D,key,gl.LINEAR);
    gl.texImage3D(gl.TEXTURE_3D,0,gl.RG8,v?.nx||1,v?.ny||1,v?.nz||1,0,gl.RG,gl.UNSIGNED_BYTE,v?.data||new Uint8Array(4));
    gl.activeTexture(gl.TEXTURE0);
  }
  function bind(gl,u,w,eye,light){
    gl.uniform1i(u.uVapour,11);
    const v=w.vapour;
    if(!v||w.hideCloud){gl.uniform4f(u.uSky,0,0,0,0);return;}
    gl.uniform3fv(u.uSkyO,v.origin);gl.uniform3fv(u.uSkyDim,v.dims);
    gl.uniform3fv(u.uSkyView,eye.view);gl.uniform3fv(u.uSkyRight,eye.right);
    gl.uniform3fv(u.uSkyUp,eye.up);gl.uniform3fv(u.uSkyLight,light);
    gl.uniform3fv(u.uSkyTarget,eye.target);gl.uniform2fv(u.uSkyWind,v.wind);
    gl.uniform2fv(u.uSkySpan,eye.extent);gl.uniform2fv(u.uSkyShift,eye.center);
    gl.uniform4f(u.uSky,v.strength,v.dark,v.aspect,w.time);
  }
  return {shader,volume,upload,bind};
})();
