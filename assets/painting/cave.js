"use strict";
// A roof and a floor can share x,z. Build the ends and the ceiling as
// actual surfaces instead of squeezing a cave into one height sample.
const StoneHollow=(()=>{
  function build(w,v,apply){
    const m=w.solid,start=m.count,rx=(v.width??2.56)*.5,h=v.height??1.814,
      d=(v.depth??1.84)*.5,r=v.radius??.661,c=v.color||"81918b";
    function point(s,t,a){
      const angle=(s-.5)*Math.PI;
      const u=sin(angle),arch=max(.0,cos(angle)),span=(t*2-1)*d;
      const grain=fnNoise(u*5.11,span*2.11,971)+.31*fnNoise(u*18.3,span*9.3,601);
      const seam=pow(.5+.5*sin(u*34.+.217*grain+1.8*span),8);
      const front=.129*sin(4.3*s+.27*t)+.077*sin(18.*s+2.7*a)+.061*grain+.052*sin(38.*s+3.*a-1.8*t);
      const z=span+front*(.73+.27*abs(t*2-1));
      const hollow=1.-.071*grain-.043*cos(5.*angle+.51*z)+.029*sin(z*6.52);
      const outside=.907+.076*grain+.081*sin(5.*angle+.61*z)-.046*seam+.035*sin(17.*angle+.28*z);
      let x=mix(r*u*hollow+.048*sin(z*3.5),rx*sgnPow(u,.76)*outside,a);
      const crown=max(0,1-pow(abs(x/rx),3.61));
      const base=-.171;
      let roof=h*pow(crown,.297)*(.96+.03*grain+.015*sin(5.4*z))-.012;
      roof=mix(roof,h-.006,(1.-smooth(.13,.523,abs(x/rx)))*(1.-smooth(.32,.82,abs(z/d))));
      roof=mix(base,roof,smooth(0,.238,arch));
      const inside=base+(h*.57+.171)*pow(arch,.855)*hollow+.041*sin(6.3*u-2.45*z);
      let y=mix(inside,roof,a);
      const rib=a*(1.-smooth(.19,.92,arch));
      // Erosion contracts a shoulder in stages. Keep each line of strata in
      // the same rock and let it taper off into the surrounding colour.
      x+=rib*(.067*grain+.046*sin(7.31*y+.81*z)-.047*sin(2.54*z+1.2*y));
      const cleft=pow(.5+.5*sin(y*19.7-.87*x+2.86*z+.84*grain),14);
      // A knuckle of eroded limestone at the mouth. Its inner and outer
      // boundaries are shared with the corresponding front/back panels.
      y+=a*(1-a)*.137*(grain+.34*sin(8.7*u+z*3.1));
      const p=[x,y,z],ochre=tint("c39c68",c,.698+.079*grain);
      const ground=tint(ochre,"394858",.64*(1-a)+.13*seam+.122*cleft);
      const moss=smooth(.34,.89,fnNoise(4.9*x,6.1*z+4.2*y,8042));
      const color=tint(ground,"708344",.48*moss*(.57+.43*arch));
      return {p,c:tint(color,"b2b28e",.231*smooth(.77,.97,arch)*a)};
    }
    surface(m,129,52,(u,t)=>point(1-u,t,1),mat.limestone);
    surface(m,121,49,(u,t)=>point(u,t,0),mat.limestone);
    for(const sign of [0,1]){
      surface(m,121,34,(s,a)=>point(sign?s:1-s,sign,a),mat.limestone);
      surface(m,26,9,(t,a)=>point(sign,t,a),mat.limestone);
    }
    // Let the rear of the blind cave retain a real seam and ledge. Ambient
    // occlusion is painted into stone at its foot, never onto the screen.
    surface(m,110,41,(u,t)=>{
      const q=point(u,0,0);
      q.p[2]-=.101*sin(t*Math.PI)*sin(u*Math.PI);
      q.p[1]=mix(-.225,q.p[1],t);
      q.c=tint("3e5351","5c696c",.28+.43*t);
      return q;
    },mat.limestone);
    for(let i=0;i<15;i++){
      const u=.065+.868*(i+.26*w.seed())/15,t=.856+.129*w.seed();
      const p=point(u,t,0).p;
      const length=h*w.rand(.039,.124),radius=w.rand(.018,.051);
      const path=[shift(p,0,.041,0),p,shift(p,.018,-length*.34,.003),shift(p,.023,-length,0)];
      line(m,path,[radius*1.42,radius,radius*.678,.0025],tint(c,"a6af92",w.seed()),mat.limestone,9);
    }
    // Broken deposits follow cracks, with occasional hanging ferns only
    // where a ledge catches moisture. Do not draw repeated latitude lines.
    for(let i=0;i<21;i++){
      const u=w.pick([.154,.867]) + w.rand(-.116,.11),t=w.rand(.046,.964);
      const p=point(u,t,1).p;
      const R=w.rand(.032,.129);
      ellipsoid(m,p,[R,.573*R,.956*R],tint(c,"687842",w.rand(.41,.91)),mat.rock,0,11,8);
      if(w.seed()>.54)continue;
      for(let l=0;l<5;l++){
        const dx=u<.5?-1:1,dz=w.rand(-.095,.092),len=w.rand(.052,.208);
        const q=[p,shift(p,dx*.057,.039,dz*.56),shift(p,dx*.098,-.026,dz),shift(p,dx*.107,-len,dz*1.25)];
        const branch=Array.from({length:12},(_,j)=>fair(q,j/11));
        const color=w.pick(["718342","859449","607541","687e55"]);
        line(m,branch,branch.map((_,k)=>.0046*(1-.069*k)),color,mat.wood,5);
        for(let j=2;j<11;j+=2){
          const src=branch[j];
          for(const sign of [-1,1]){
            const leaf=shift(src,dx*.016,-.027,sign*.026*(1-j*.049));
            blade(m,src,leaf,.012,tone(color,w.rand(.87,1.28)),.011,.02,.0,mat.leaf);
          }
        }
      }
    }
    // The rock breaks into fluted shoulders as it meets the stream. Each
    // foot follows the inside curve and leaves the middle of the opening free.
    for(let i=0;i<18;i++){
      const sign=i%2===0?1:-1;
      const t=i<10?w.rand(-.72,.78):w.rand(.77,1.01);
      const b=i<10?w.rand(.057,.157):w.rand(.041,.117);
      const x=sign*(r-b*.75+w.rand(-.046,.087));
      const h0=(i<10?.137:.113)+w.rand(.046,i<10?.44:.168);
      crag(w,m,[x,-.207+h0,t*d],[b*1.52,h0+.075,b*2.12],tint(c,"57715c",w.rand(.18,.63)),
        {sides:23,rows:14,exponent:.683,flutes:.052,leanX:sign*b*.283,rough:.177});
    }
    for(let j=0;j<9;j++){
      const t=(j+.28)/9,x=(t-.5)*r*1.92,z=-.887*d+.097*sin(7.23*j);
      const height=h*(.196+.316*(1-abs(2*t-1)))*(.859+.267*w.seed());
      const R=.064+.145*w.seed();
      crag(w,m,[x,.5*height-.143,z],[R,.5*height+.12,R*1.29],tone(c,w.rand(.71,.983)),
        {sides:27,rows:22,exponent:.641,flutes:.134,leanX:w.rand(-.062,.071),rough:.167});
    }
    apply(m,start,v,v.at);
    const span=v.scale??1;
    w.cover(v.at[0],v.at[2],rx*span,d*span);
  }
  function peak(w,v){
    const [x,y,z]=v.at,k=v.scale??1,h=(v.height??1.21)*k,r=(v.radius??.46)*k;
    const c=v.color||"92918a",a=(v.angle??0)*Math.PI/180;
    const phase=w.rand(-2.15,2.15),knee=w.rand(.514,.785);
    const lean=k*(v.lean??.054),axis=w.rand(-.291,.237)+a;
    const steep=clamp(h/(r*6),.277,1);
    const n=r>.31?57:39,rows=h>1.21?42:29;
    w.highCliffs=true;
    const foot=.17+min(.27,r*.28);
    const length=h+foot;
    crag(w,w.solid,[x,y+(h-foot)*.5,z],[r,length*.5,r*.86],c,{
      m:mat.rock,sides:n,rows,angle:axis,exponent:.667,waterworn:true,
      leanX:lean*cos(a),leanZ:-lean*sin(a),flutes:.089,rough:.112,
      bend:r*.126*sin(phase),
      profile(t){
        const cut=1-.125*smooth(knee-.06,knee+.018,t)-.08*smooth(.783,.914,t);
        const crown=pow(max(0.,1-t**6.56),.406);
        return (1.06-t*.367*steep)*cut*crown;
      },
      finish(o,{t,theta,dx,dz,k,fold}){
        const groove=theta*7+phase+.661*t+sin(3.*theta+.26*t);
        const vein=pow(max(0.,cos(groove)),15);
        const cut=pow(.5+.5*cos(theta*14.+phase+.836*t),11);
        const ridge=(.21*dx-.12*dz+.068*fold-.06*vein)*r;
        o.p[1]+=k*ridge*smooth(.28,.875,t);
        const granule=fnNoise(3.92*dx+phase+t*1.9,3.61*dz+t*4.16,613);
        const chip=(.039*granule-vein*.076-cut*.029)*k*r;
        o.p[0]+=dx*chip;o.p[2]+=dz*chip;
        const stain=.30*smooth(.033,.64,granule)*(1-.61*t);
        const damp=.37*(1.-smooth(-.13,.22,o.p[1]));
        const wash=tint(o.c,"687851",stain);
        o.c=tone(tint(wash,"245465",damp),1.+(.068*dx-.13*vein-.081*cut+.029*granule)*k);
      }
    });
    w.cover(x,z,r,r*.913);
  }
  return {build,peak};
})();
