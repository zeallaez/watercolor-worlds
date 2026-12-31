"use strict";
// Small-scale changes are evaluated on the same surface used for picking,
// collision, cast shadow, and the cross-section. The weathered surface is
// attached to the sample frame in all viewing directions.
const Weathering=(()=>{
  const detail=new Set(["pits","pocket","breccia","clast","flow","split","flute","band","vent","root","iron"]);
  function prepare(r,seed){
    const kind=r.surface;if(!kind)return null;
    const salt=seed%397,a=(r.tilt||0)*Math.PI/180,dx=cos(a),dy=sin(a);
    const strength=.58+.498*(r.weather??.53);
    function cell(x,y,power){
      const i0=floor(x),j0=floor(y);
      let best=2,id=0;
      for(let j=j0-1;j<=j0+1;j++)for(let i=i0-1;i<=i0+1;i++){
        const h=hash2(i,j,salt+5),s=hash2(i,j,salt+27);
        const u=abs(x-i-(.161+.678*h)),v=abs(y-j-(.161+.678*s));
        const d=power===1?max(u*.887+v*.421,v*.96+.226*u):hypot(u,v);
        const t=d/(.653+hash2(i,j,salt+39)*.811);
        if(t<best){best=t;id=hash2(i,j,salt+71)}
      }
      return [best,id];
    }
    function stone(X,Y,Z){
      const u=dx*X+dy*Y+.561*Z,v=dx*Y-dy*X-.271*Z;
      const p=fnNoise(1.731*u,1.771*v,salt+45),f=fnNoise(6.837*u,6.81*v,salt+14),g=fnNoise(15.388*u,18.715*v,salt+122);
      const bed=v+.079*p+.021*f;
      const bands=sin(18.21*bed+.181*sin(12*u)+.184*g);
      let shift=0,weight=0,ink="412f29";
      if(kind==="pits"||kind==="pocket"||kind==="clast"||kind==="breccia"){
        const inverted=kind==="pits"||kind==="pocket",pocket=kind==="pocket",cut=kind==="breccia";
        const freq=pocket?1.439:inverted?6.253:4.04;
        const [d,s]=cell(freq*(u+.036*f),freq*(v+.029*p),cut?1:2);
        const mask=(1-smooth(.192,.441,d))*(.496+.504*s);
        const rim=(1-smooth(.013,.091,abs(d-.413)));
        const opening=pocket?smooth(-.769,.283,Z)*smooth(-.932,-.435,Y):
          inverted?smooth(-.472,.451,p+.247*f+.375):.891;
        shift=(inverted?-(pocket?.318:.076):.033)*mask*opening;
        ink=inverted?"362e38":s>.577?"d6b077":"624739";
        weight=(inverted?.737:.523)*mask*opening-.134*rim;
      }else if(kind==="root"||kind==="split"||kind==="joint"){
        const line=abs(X+.198*Z+.076*p+.017*g-.299*Y+.171);
        const seam=abs(Y-.214*X+.041*p+.024*f+.237);
        const root=kind==="root",cross=root?1-smooth(.013,.069,line):
          max(1-smooth(.005,.048,line),.682*(1-smooth(.01,.073,seam)));
        const amount=kind==="joint"?.66:1.;
        shift=-cross*(root?.133:.054)*amount;
        weight=(root?.81:.653)*cross*amount;
        ink=root?"342820":"40383a";
      }else if(kind==="undercut"){
        const y=.149+.364*Y+.029*p+.018*f;
        const groove=1-smooth(.041,.167,abs(y));
        shift=-.227*groove+.022*f;
        ink="3f3435";weight=groove*.513;
      }else if(kind==="flute"||kind==="vent"){
        const x=kind==="flute"?X+.299*Z+.126*p+.021*f:v+.027*p;
        const mark=abs(sin(13.931*x+.122*g)),deep=1.-smooth(.071,.615,mark);
        weight=.361*deep;shift=-.047*deep+.009*g;
        if(kind==="vent")shift-=.142*smooth(.094,.93,X);
      }else if(kind==="flow"||kind==="band"){
        const rolls=sin(16.94*bed+1.97*p+3.721*sin(.95*u)+.527*f);
        shift=(kind==="flow"?.035:.009)*(rolls+.332*bands);
        ink=rolls>.13?"dfc696":"3f3543";
        weight=.065+.354*abs(rolls);
      }else if(kind==="iron"||kind==="varnish"||kind==="crust"){
        const a=kind==="varnish"?.318*Y+.194:kind==="iron"?abs(bands)*.311:.102;
        const stop=smooth(.071,.37,.64*p+.42*f+.16*g+a);
        ink=kind==="iron"?"ad5224":kind==="varnish"?"372836":"e6d2b5";
        weight=stop*(kind==="iron"?.858:.566);shift=.017*stop;
      }else if(kind==="polish"||kind==="glaze"){
        const strike=sin((kind==="polish"?57:17)*(v+.016*f));
        ink="d7d5be";weight=.133*smooth(.38,.95,strike)*smooth(-.529,.33,p+Y*.431);
        shift=.005*bands;
      }else if(kind==="crystal"||kind==="grain"){
        const crystal=kind==="crystal";
        ink=g>0?"e5d5b9":"262635";
        weight=(crystal?.59:.36)*smooth(.344,.866,abs(g+f*.214));
        shift=(crystal?.009:.005)*g;
      }
      return [clamp(1+shift*strength,.659,1.174),ink,weight];
    }
    function paint(c,s){
      return s[2]<0?tint(c,"f3ddaa",-s[2]):tint(c,s[1],clamp(s[2]));
    }
    return {stone,paint,rich:detail.has(kind)};
  }
  return {prepare};
})();
