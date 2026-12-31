
"use strict";
// Radial veins are part of each curved leaf. Stems and flowers are geometry,
// visible in the reflection and shadow passes, including at low angles.
const LotusPond=(()=>{
  function pad(w,x,z,r,angle,color,height=.035){
    const m=w.green;
    const p=[x,height,z],phase=x*12+z*19,notch=.124+.052*Math.sin(phase);
    const tilt=.074*Math.cos(phase);
    const point=(t,u)=>{
      const a=angle+notch+t*(TAU-2*notch);
      const scallop=.013*Math.cos(t*TAU*15+phase)+.021*Math.sin(t*TAU*7);
      const spread=u*r*(1+.07*Math.cos(a*4.1+phase)+scallop*u*u);
      const lift=r*(.046*u+.064*u**3+tilt*u*Math.cos(a+phase)+.046*Math.sin(a*4+phase)*u**3);
      return polar(p,a,lift,spread,spread*.918);
    };
    // The submerged petiole leans to meet the centre of the blade.
    line(m,[shift(p,-.084,-.47,.117),shift(p,-.041,-.15,.06),p],r*.024,"827747",mat.wood,7);
    surface(m,76,11,(t,u)=>{
      const q=point(t,u),pigment=.07+.132*Math.sin(42*t+phase)+.083*Math.sin(u*19+t*5.47)+.276*u;
      const wash=tint(color,"c3bc61",clamp(pigment*.663)+.14*(1-u)**3);
      return {p:q,c:tint(wash,"d2c079",smooth(.94,1,u)*.21),flex:0};
    },mat.leaf);
    for(let j=0;j<13;j++){
      const arc=Array.from({length:9},(_,i)=>shift(point((j+.21)/13+.006*Math.sin(i*.63+j*.91),.042+i*.105),0,.0013,0));
      line(m,arc,arc.map((_,k)=>r*.0057*(1-k/9)),tint(color,"dbd995",.52),mat.leaf,3);
    }
    ellipsoid(m,shift(p,0,.002,0),[r*.059,.004,r*.059],"dac06a",mat.bloom,0,9,5);
    for(let j=0;j<4;j++){
      const t=.191+.129*j,q=point(.27+t*.66,.27+.063*Math.cos(j*3));
      const a=r*(.011+.019*(j===1));
      ellipsoid(m,shift(q,0,a*.82,0),[a,a*.84,a],"e0efdc",mat.lens,0,7,5);
    }
  }
  function flower3d(w,x,z,r,phase){
    const m=w.green,p=[x,r*.91+.16,z];
    line(m,[[x+.047,-.49,z+.024],[x+.017,.025,z+.018],p],r*.047,"90903b",mat.wood,8);
    for(let n=0;n<3;n++){
      const count=10-n;
      for(let j=0;j<count;j++){
        const a=TAU*j/count+phase+n*1.941,pattern=.78+.12*Math.sin(j*4.5+n);
        const c0=tint("e58f93","faf0d8",.37+.27*Math.sin(j*7.4));
        surface(m,7,9,(s,t)=>{
          const lateral=s*2-1,taper=pow(max(0,sin(t*Math.PI)),.78);
          const length=r*(1.12-n*.261)*(.91+.123*cos(j*4.16));
          const lift=r*(n*.043+t*(.32+.187*n)+taper*(lateral*lateral*.134-.151)+t**3*.124);
          const q=polar(p,a,lift,.084*r+length*t);
          const v=polar(q,a+Math.PI/2,0,lateral*r*(.322-.053*n)*taper);
          const center=tint(c0,"fff4da",(.871-.47*t)*pattern);
          const hue=tint(center,"bb375b",.92*t**4+.027*cos(25*s)+.064*abs(lateral));
          return {p:v,c:hue};
        },mat.bloom);
      }
    }
    const center=shift(p,0,.253*r,0);
    ellipsoid(m,center,[.262*r,.125*r,.251*r],"e5982c",mat.bloom,0,17,7);
    for(let i=0;i<27;i++){
      const q=polar(center,TAU*i/27,.067*r,.258*r),a=polar(q,TAU*i/27,.163*r,.041*r);
      rod(m,q,a,.009*r,"ffbd55",mat.bloom,4);
      ellipsoid(m,a,[.033*r,.033*r,.033*r],"fced69",mat.bloom,0,6,4);
    }
  }
  // Keep all visible geometry outside the logical surface. The caller can
  // give each species its own arrangement in the game artwork file.
  function arrange(w,layout){
    for(const item of layout) {
      const [kind,x,z,r,a,c,h]=item;
      if(kind==="lotus")flower3d(w,x,z,r,a);else pad(w,x,z,r,a,c,h);
    }
  }
  return {arrange,pad,flower:flower3d};
})();
