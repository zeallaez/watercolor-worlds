"use strict";

// A thin flexible ribbon with independent pressure at each node. Heads, stems
// and awns share the same wind phase so the floating grains never detach.
function reedStroke(mesh,p,q,radius,color,a,b,windKind=mat.grass){
  const normal=[0,.77,.64];
  const side=scale(normalize(cross(subtract(q,p),[.11,.21,1])),radius);
  const ink=rgb(color);
  const l=subtract(p,side),r=add(p,side),l1=subtract(q,side),r1=add(q,side);
  mesh.vertex(l,normal,ink,windKind,a);mesh.vertex(r,normal,ink,windKind,a);mesh.vertex(l1,normal,ink,windKind,b);
  mesh.vertex(l1,normal,ink,windKind,b);mesh.vertex(r,normal,ink,windKind,a);mesh.vertex(r1,normal,ink,windKind,b);
}
// A laterally compressed spikelet. Smooth normals on a four-point cross
// section keep the papery husk light enough for a field of many panicles.
function spikelet(mesh,p,q,r,hue,start,wind){
  const axis=normalize(subtract(q,p)),side=normalize(cross(axis,[.22,.96,-.164]));
  const face=normalize(cross(side,axis)),mid=blend3(p,q,.539);
  const rim=[side,face,scale(side,-1),scale(face,-1)].map((n,j)=>[
    add(mid,scale(n,r*(j%2?.657:1.))),n,tone(hue,.986+.081*n[1]),mat.grass,mix(start,wind,.539)]);
  const stem=[p,scale(axis,-1),tone(hue,.822),mat.grass,start];
  const tip=[q,axis,tint(hue,"fce9ac",.201),mat.grass,wind];
  for(let i=0;i<4;i++){
    const a=rim[i],b=rim[(i+1)%4];
    for(const vertex of [stem,a,b,b,a,tip])mesh.vertex(...vertex);
  }
}
function riceSheaf(w,p,h,a) {
  const m=w.green,begin=m.count;
  const c=w.pick(["b98421","c18e24","a9a234","b99622","bdab3c"]);
  for(let j=0;j<8;j++){
    const end=polar(p,a+w.rand(-1.82,1.82),h*w.rand(.36,.91),h*w.rand(.23,.71));
    blade(m,p,end,h*.033,tone(c,w.rand(.67,1.34)),.132,w.rand(-.78,.89),h*1.53,mat.grass);
  }
  for(let i=0;i<3;i++){
    const theta=a+w.rand(-.94,.94),len=h*w.rand(.75,1.22);
    const stalk=polar(p,theta,len,len*w.rand(.12,.52));
    const tip=polar(stalk,theta,-len*w.rand(.12,.36),len*w.rand(.29,.56));
    // The carrier curves into a hanging panicle without a right angle.
    // A few secondary rays are enough to suggest the longer sprays.
    const base=polar(p,theta,len*.688,len*.081);
    const upper=shift(blend3(stalk,tip,.364),0,len*.217,0);
    const stem=quadraticBezier(p,base,stalk,4);
    const curve=quadraticBezier(stalk,upper,tip,7);
    const gold=w.pick(["e5b94b","e1a52a","edbc48","ecc159","c59127","d9a037"]);
    for(let j=0;j<4;j++){
      const u=j/4;
      reedStroke(m,stem[j],stem[j+1],.0048-.0011*u,c,len*1.087*u*u,len*1.087*(u+.25)**2);
    }
    const grainRng=randomSequence(twigSeed(stalk,393));
    for(let k=0;k<7;k++){
      const u=k/7,head=curve[k],q=curve[k+1];
      const wind=len*(1.087+u*.59);
      reedStroke(m,head,q,.0042-.0024*u,gold,wind,wind+len*.59/7);
      const coat=tint(gold,"fff0a3",w.rand(.152,.453));
      const side=k%2?1:-1;
      const a=theta+side*(.467+grainRng()*.696);
      const reach=len*(.137-.083*u)*(.774+.369*grainRng());
      const end=polar(head,a,-reach*(.346+.824*u),reach);
      const tipWind=wind+.088*len;
      reedStroke(m,head,end,.00196,tone(gold,.931),wind,tipWind);
      const n=k<3?3:2;
      for(let j=0;j<n;j++){
        const t=(j+.68)/(n-.32);
        const joint=blend3(head,end,t),v=mix(wind,tipWind,t);
        const grain=len*(.053+.023*grainRng());
        const turn=a+(j%2?1:-1)*(.243+.386*grainRng());
        const tail=polar(joint,turn,-grain*(.543+.342*grainRng()+.215*u),grain*(1.-.524*u));
        const dye=tone(coat,.911+.181*grainRng());
        spikelet(m,joint,tail,.182*grain,dye,v,v+.016);
        if(i===0&&j===n-1){
          const terminal=polar(tail,turn,-grain*.741,grain*.583);
          reedStroke(m,tail,terminal,.00123,gold,v+.016,v+.043);
        }
      }
    }
  }
  w.root(begin,p);
}
// Sample the swept tips along a closed patrol, including the space taken
// by the outstretched wings. Bake once after the rice is seated. Smoothing
// the envelope over time prevents a jerk at an individual panicle.
function overGrain(w,a,roam){
  const n=72,high=new Float32Array(n),az=TAU/n;
  const path=Array.from({length:n},()=>[...a.origin]);
  for(let i=0;i<n;i++){
    path[i][0]+=roam*sin(2*i*az);
    path[i][2]+=roam*.578*cos(i*az+.271);
  }
  const data=w.green.data;
  for(let j=0;j<w.green.count*STRIDE;j+=STRIDE){
    const y=data[j+1],x=data[j],z=data[j+2];
    if(y<.518||data[j+9]!==mat.grass||abs(x-a.origin[0])>.97||abs(z-a.origin[2])>.711)continue;
    const sway=data[j+10];
    for(let i=0;i<n;i++){
      if(high[i]>=y)continue;
      const dx=path[i][0]-x,dz=path[i][2]-z;
      const d=clamp((dx+.47*dz)/1.2209,-.036*sway,.18*sway);
      if((dx-d)**2+(dz-d*.47)**2<.071)high[i]=y;
    }
  }
  const envelope=high.map((v,i)=>{
    let y=v;
    for(let j=-9;j<=9;j++)y=max(y,high[(i+n+j)%n]-.0027*j*j);
    return y;
  });
  return t=>{
    const u=(t/az+n)%n,i=floor(u);
    const at=j=>envelope[(i+j+n)%n];
    const smoothAt=j=>.26*at(j-1)+.48*at(j)+.26*at(j+1);
    return mix(smoothAt(0),smoothAt(1),u-i);
  };
}
paintings[12]=function goldenRice(){
  const channel=z=>.22+.58*sin(z*1.78+.11);
  const canal=(x,z)=>abs(x-channel(z));
  const w=buildView(12,{
    height:(x,z)=>-.247+.424*smooth(.34,.782,canal(x,z))+.118*gauss(x,z,1.93,-.082,.58,.62)+.019*fnNoise(x*4,z*3),
    ground:(x,z,h)=>tint("8f8956","998a2a",smooth(.015,.19,h)),
    waterTint:["91ad88","496d67"],mud:"795731",chop:.36,drift:.56,mist:.29
  });
  const x0=channel(1.015),z0=1.015;
  for(const side of [-1,1]){
    const z=z0+side*.121;
    rod(w.solid,[x0-.987,.193,z],[x0+1.04,.19,z],.043,"64472d",mat.wood,7);
    for(const s of [-1,1]){
      const p=[x0+.681*s,.272,z];
      rod(w.solid,[p[0],-.23,p[2]],p,.043,"7a5a3e",mat.wood,7);
    }
  }
  for(let j=0;j<4;j++){
    const z=z0+(j-1.5)*.103;
    box(w.solid,[x0,.253+sin(7*j)*.006,z],[2.001+.092*sin(j*11),.059,.096],w.pick(["9e7648","b48b5c","b6916a"]),mat.wood,.004*sin(j));
    for(const x of [-.64,.64])ellipsoid(w.solid,[x0+x,.284,z],[.011,.008,.011],"594333",mat.wood,0,5,3);
  }
  w.cover(x0,z0,1.22,.341);
  willow(w,1.833,-.402,2.55);
  w.treeStudy=[1.382,1.529,-.407,1.873,.091,.216];
  const foot=[x0-.511,.289,z0-.012];
  // Continue the support plane across the narrow joints between boards.
  const planks=walkingSurface(w,x0-1,z0-.25,x0+.18,z0+.25,[w.solid]);
  frog(w,foot,.559,-.308,(x,z)=>{
    const h=planks(x,z);
    return h>.27?h:max(planks(x,z+.006),planks(x,z-.006),.277);
  });
  const red=insect(w,"dragonfly",[-.87,.64,1.36],.371,2,.397);
  red.survey=()=>overGrain(w,red,.397);
  const blueWater=insect(w,"dragonfly",[channel(-.236),.308,-.236],.239,.5,.406);
  blueWater.stream=channel;
  w.onStir.push(()=>w.ripple(x0-.169,z0+.34));
  w.stonesAt([[-.296,1.63,.183],[.997,1.67,.18],[-.523,.38,.149],[1.87,.828,.147],[1.59,1.35,.169]],
    ["807c60","947f5a","9e9176","877453"]);
  w.scatter(94,(x,z,h)=>h>-.13 && canal(x,z)<.96,["85705c","958468","82734c","726450"],.018,.084);
  for(let j=0;j<34;j++)for(let k=0;k<37;k++){
    const x=-2.92+k*.161+.021*sin(j*.63)+w.rand(-.025,.025);
    const z=-2.21+j*.131+w.rand(-.021,.021);
    if(w.radius(x,z)>.934 || !w.clear(x,z,.11) || canal(x,z)<.76 || (x>1&&z>.44) || (x>1 && abs(z)<.72))continue;
    const p=w.at(x,z);
    const h=(.441+.072*sin(x*5.21+z*2.06))*w.rand(.84,1.18);
    riceSheaf(w,p,h,.96+.613*sin(x*1.08+z*.47));
  }
  meadow(w,493,(x,z,h)=>h>.01&&(canal(x,z)<.89 || x>1.12),["87913d","9d9137","afae43","62702f"],.072,.275);
  wildflowers(w,141,(x,z,h)=>h>.035&&canal(x,z)<1.12,["efe7c3","fcdf65"],.87);
  for(let i=0;i<3;i++)minnow(w,[.44+i*.081,-.06,.22+i*.081],.194,.197,.168,i*1.39);
  return w;
};

function mushroomHouse(w,p,s) {
  const [x,y,z]=p;
  const c=w.pick(["b18354","a9794e","ae8356"]);
  rod(w.solid,p,shift(p,0,.432*s,0),.302*s,c,mat.plaster,16,.303*s);
  for(let j=0;j<15;j++){
    const a=j*TAU/15,q=polar(p,a,.006,.302*s);
    rod(w.solid,q,shift(q,0,.48*s,0),.014*s,"66462d",mat.wood,5);
  }
  box(w.solid,shift(p,0,.16*s,.303*s),[.147*s,.32*s,.027],"533729",mat.wood);
  for(let j=0;j<4;j++){
    const a=j*TAU/4+.73,q=polar(p,a,.264*s,.306*s);
    box(w.solid,q,[.096*s,.103*s,.021],"593e2b",mat.wood,Math.PI/2-a);
  }
  surface(w.solid,36,9,(u,v)=>{
    const a=u*TAU,r=(.46-.439*pow(v,1.14))*s;
    const p1=polar(p,a,(.373+v*.371+.026*sin(a*5+v))*s,r);
    return {p:p1,c:tint("794525","bd945e",.29+sin(a*7.85)*.094+v*.51)};
  },mat.wood,true);
  for(let j=0;j<123;j++){
    const a=j*TAU/123;
    const points=[[.465,.334],[.39,.437],[.17,.635],[.016,.744]].map(([r,h])=>polar(p,a,s*(h+w.rand(-.034,.028)),r*s));
    line(w.solid,points,[.011,.012,.009,.002].map(n=>s*n),w.pick(["ae7541","cb9e62","916636","8f5431"]),mat.wood,4);
  }
  w.cover(x,z,s*.43);
}

paintings[13]=function terracedMirrors(){
  const lane=(x,k)=>2.48-.702*k+.261*sin(1.62*x+k*.61)+.144*x+.133*sin(3.1*x-.34*k)
    +.164*cos(1.26*x+.68*k)-.122*cos(2.76-.49*k+x);
  function tier(x,z) {
    let k=(2.48-z+.14*x)/.702;
    for(let j=0;j<8;j++) k+=(lane(x,k)-z)/.702;
    return k;
  }
  const step=.203, elevation=k=>.051+k*step;
  // A curving footpath separates the ends of the paddies from the slope.
  // Water, the collision test and the lip of the ground use the same contour.
  const boundary=(x,z,d=outline(x,z,3.08,2.36))=>
    d+.028*sin(3.24*x+z*.577)+.017*fnNoise(x*2.1,z*2.92);
  const shoulder=(x,z)=>smooth(.771,.833,boundary(x,z));
  const treeBanks=[[-.389,-1.71],[2.04,.74],[-1.68,-1.14],[1.842,-1.409],[-1.39,-1.4],[2.14,-.924]];
  const island=(x,z)=>{
    let h=0;
    for(const [a,b] of treeBanks)h=max(h,smooth(.295,.067,hypot(x-a,z-b)));
    return h;
  };
  const w=buildView(13,{
    resolution:204,mud:"87653f",
    falloff:(x,z,d)=>{
      const t=smooth(.822,1.022,boundary(x,z,d));
      return t+.029*sin(t*TAU*3.05);
    },
    height:(x,z)=>{
      const t=tier(x,z),k=floor(t),f=t-k;
      const terrace=elevation(k)+step*smooth(.782,.958,f)+.083*(1.-smooth(.018,.137,min(f,1-f)));
      const bank=shoulder(x,z);
      const soil=.102*bank+.036*bank*fnNoise(x*5.86,z*5.9)+.113*island(x,z);
      return max(.049,terrace)+.012*fnNoise(x*7,z*6)+soil+.164*smooth(5.71,6.36,t)+.166*gauss(x,z,.89,-1.144,.74,.43);
    },
    ground:(x,z,h)=>{
      const t=tier(x,z), f=t-floor(t);
      const turf=max(smooth(.72,.96,f),1-smooth(.012,.163,f),island(x,z),smooth(.709,.833,boundary(x,z)));
      const bank=tint("6b7443","b4a54a",noise2(x*2.1,z*3.42,95));
      const woodland=tint("566935","858a40",noise2(x*5.2,z*4.3,71));
      const green=tint(bank,woodland,smooth(.78,.94,boundary(x,z))*smooth(.04,-.73,z));
      return tint("856038",green,turf*.95);
    },
    light:[-.71,.96,.30],mist:.41
  });
  w.tideLevel=(x,z)=>{
    const u=tier(x,z),k=floor(u),f=u-k;
    const level=elevation(k)+.055;
    if(k<0 || k>6 || f<=.032 || f>=.89 || boundary(x,z)>.835)return null;
    return w.y(x,z)<level?level:null;
  };
  for(let i=0;i<7;i++) {
    surface(w.solid,114,9,(s,t)=>{
      const x=(s-.5)*6.36,z=lane(x,i+.032+.858*t);
      const y=elevation(i)+.055;
      const pink=.54+.47*sin(x*1.77+z*1.06+i*.45);
      const col=tint(tint("446488","a1afc9",smooth(.14,.53,pink)),"eca692",smooth(.49,.94,pink));
      const bank=1.-.21*smooth(.74,.83,boundary(x,z));
      return {p:[x,y,z],n:UP,c:tone(col,bank*(.652+.348*sin(.46+t*2.48))),aux:boundary(x,z)};
    },mat.pool);
    for(let j=0;j<139;j++){
      const x=-3+j*.043,z=lane(x,i+.967+w.rand(-.039,.04));
      if(w.radius(x,z)>.924)continue;
      const p=w.at(x,z,-.019);
      grass(w,p,w.rand(.033,.099),w.pick(["6d822e","a7a341","90832b","b59d38"]),6,.121);
      if(w.rand()<.23){
        flower(w,shift(p,.034,.056,.023),.033,w.pick(["f2d44b","f7d47c","efdfab"]),true);
      }
    }
  }
  const thatch=[];
  for(const [x,z,s] of [[.49,-1.506,1.032],[1.271,-1.297,.848]]) {
    const p=w.at(x,z,.005);
    mushroomHouse(w,p,s);
    thatch.push({center:[x,z],span:.851,at:y=>{
      const h=(y-p[1])/s;
      return s*(.392+.112*smooth(.056,.271,h)-.58*smooth(.428,.894,h));
    }});
  }
  guideGrove(w,thatch,()=>{
    for(const [x,z,h] of [[-.07,-1.844,1.17],[.227,-2.006,1.282],[1.842,-1.409,.86],[-1.39,-1.4,.87],[2.117,-.739,.83]]){
      broadleaf(w,x,z,h,["576832","90802e","5c6f37","8d8834"],{spread:.34,amount:7,lean:.028});
    }
    for(const [x,z] of treeBanks.slice(0,3))broadleaf(w,x,z,.898,["b9635a","cc7572","bac04a"],{petals:true,amount:7});
  });
  w.treeStudy=[-1.255,1.829,-1.247,3.488,-.318,.357];
  const ducks=w.ducks=[0,1].map(j=>paddyDuck(w,lane,elevation(1)+.055,j));
  w.follow={get p(){
    const a=blend3(ducks[0].p,ducks[1].p,.339);
    return shift(a,0,.051,0);
  }};
  w.focus(...w.follow.p,4.947);
  w.focusPoint.angles=[.117,.451];
  w.onStir.push(()=>{for(const a of ducks)w.ripple(a.p[0],a.p[2],.77,a.p[1]);});
  w.stonesAt([[-1.638,lane(-1.638,1),.134],[.928,lane(.928,2),.133],[1.94,lane(1.94,3.024),.154],
    [-2.346,lane(-2.346,3),.158]],["82684d","836748","92805c"]);
  w.detail(1853,()=>{
    const hedge=["64722a","7a7d28","878d30","9b913d","5c6c3c"];
    const edgePoint=(a,r)=>{
      const x=cos(a)*w.rx,z=sin(a)*w.rz;
      const u=r/w.radius(x,z);
      return w.at(x*u,z*u);
    };
    for(let j=0;j<133;j++) {
      const a=j*.04724;
      const [x,h,z]=edgePoint(a,w.rand(.805,.953));
      if(h<.049 || !w.clear(x,z,.061) || w.tideLevel(x,z)!==null)continue;
      if(sin(a)<.22&&w.rand()<.53) {
        const r=w.rand(.085,.262);
        bush(w,x,z,r,w.pick(hedge));
      }else if(w.rand()<(sin(a)>.14?.327:.54)){
        const r=w.rand(.029,.087);
        w.rock(x,z,[r*1.6,r,r*1.14],w.pick(["a49367","79704c","8e7e5f"]),{rows:5,sides:9,rough:.203});
      }
    }
    for(let j=0;j<511;j++){
      const a=w.rand(0,TAU);
      const p=edgePoint(a,w.rand(.775,.966)), [x,h,z]=p;
      if(!w.clear(x,z,.02) || w.tideLevel(x,z)!==null)continue;
      const length=w.rand(.049,.138)*(1-.26*sin(a));
      grass(w,p,length,w.pick(hedge),6,.116);
      if(j%9===0 && h>.096) {
        const start=w.green.count;
        const q=shift(p,.01,length,.013);
        rod(w.green,p,q,.003,"697833",mat.grass,3);
        flower(w,q,length*.28,w.pick(["fae8a1","ffda70","e7a193"]),true);
        w.root(start,p);
      }
    }
    // Secondary vegetation breaks the descending outline of the wooded hill.
    for(const [x,z,h] of [[-1.9,-1.338,.52],[-1.158,-1.768,.764],[-.773,-1.813,.656],[2.021,-1.306,.496],[2.48,-.407,.55]]){
      if(w.tideLevel(x,z)===null)broadleaf(w,x,z,h,hedge,{spread:.375,amount:5,lean:.077});
    }
  });
  // Narrow rushes follow the contours. A few spent heads and creeping leaves
  // gather in pockets, keeping the reflected sky between the banks open.
  w.detail(8437,()=>{
    function fringe(x,z,scale,number) {
      if(w.tideLevel(x,z)!==null || w.radius(x,z)>.938)return;
      const start=w.green.count,p=w.at(x,z,-.006);
      const a=w.rand(0,TAU);
      const dye=w.pick(["778447","617536","829247","77904e","515f31","94964a"]);
      const lean=.86+.37*cos(x*5+z);
      for(let k=0;k<number;k++){
        const b=a+2.4*k,h=scale*w.rand(.46,1.15);
        const hue=tone(dye,w.rand(.856,1.206));
        const knee=polar(p,b,h*.62,h*.20);
        const end=polar(knee,b+.21,h*w.rand(-.41,.293),h*w.rand(.17,.674));
        end[0]+=lean*h*.28;
        const guide=polar(p,b,h*.993,h*.179);
        blade(w.green,p,end,.052*h,hue,0,.652*sin(b),.924*h,mat.grass,0,guide);
        if(k%3===0) {
          const q=polar(p,b-1.147,h*.157,h*.464);
          blade(w.green,p,q,h*.098,hue,h*.168,.631*sin(b),.31*h,mat.grass);
        }
      }
      if(number>4 && w.seed()<.44){
        const q=shift(p,scale*.089,scale*1.19,scale*.026);
        reedStroke(w.green,p,q,.0024,"808246",0,scale);
        const tip=shift(q,scale*.228,scale*.27,0);
        const c=w.pick(["d5c38a","ada052","d8bf63","c6b770"]);
        reedStroke(w.green,q,tip,.0012,tone(c,.79),scale,1.238*scale);
        for(let j=0;j<5;j++) {
          const r=blend3(q,tip,j/5),base=scale*(1.+.238*j/5);
          const end=polar(r,a+j*2.718,.173*scale,(.118-.015*j)*scale);
          blade(w.green,r,end,.046*scale,c,.002,j*.627,base+.047*scale,mat.leaf,base);
        }
      }
      w.root(start,p);
    }
    for(let i=0;i<7;i++)for(let j=0;j<136;j++){
      const x=-3.02+j*.044+w.rand(-.011,.011),z=lane(x,i+.994+w.rand(-.018,.016));
      const cluster=noise2(x*4.3,z*4.03,27);
      if(cluster<.336)continue;
      fringe(x,z,(.034+.086*cluster)*w.rand(.77,1.21),cluster>.582?7:4);
    }
    for(const [x,z] of treeBanks)for(let i=0;i<24;i++){
      const a=2.39*i,d=w.rand(.083,.319);
      fringe(x+d*cos(a),z+d*sin(a),.135*w.rand(.58,1.19),6);
    }
    // A smaller understory follows the outside of the steep banks. Seat
    // tufts on the rendered surface so each cluster wraps the local slope.
    for(let j=0;j<467;j++){
      const a=w.rand(-3.39,-.17);
      const d=w.rand(.75,.929);
      const x=cos(a)*d*w.rx,z=sin(a)*d*w.rz;
      if(hypot(x-.49,z+1.51)<.572||hypot(x-1.271,z+1.297)<.512)continue;
      if(w.tideLevel(x,z)!==null||w.radius(x,z)>.937)continue;
      const h=w.soilAt(x,z),cover=noise2(x*11,z*12,29);
      if(h<.127||cover<.232)continue;
      const size=(.047+.115*cover)*w.rand(.72,1.21);
      fringe(x,z,size,5);
      if(cover>.582&&w.seed()<.28){
        const start=w.green.count;
        rosette(w,[x,h-.018,z],size*.83,w.pick(["5b762e","a4a348","73813e","59723e"]),8);
        w.root(start,[x,h,z]);
      }
    }
    for(let j=0;j<113;j++){
      const x=w.rand(-.41,1.9),z=w.rand(-1.96,-.943);
      if(hypot(x-.49,z+1.506)<.381||hypot(x-1.271,z+1.297)<.32)continue;
      fringe(x,z,w.rand(.069,.146),5);
    }
  });
  return w;
};

function feltYurt(w,foot,s) {
  const m=w.solid;
  const loc=(a,y,r)=>polar(foot,a,s*y,r*s);
  const profile=[[0,.78],[.039,.782],[.591,.765],[.636,.75],[.726,.60],[.924,.235],[.936,.201],[.946,.001]];
  surface(m,80,profile.length-1,(u,v,i,j)=>{
    const a=u*TAU,[y,r]=profile[j];
    const fold=.013*sin(26*a+.18*y)+.006*sin(48*a+1.7*y);
    return {p:loc(a,y,r+fold*(1-v)),c:tint("cab69a","ede3cb",.39+v*.53+.068*sin(a*34))};
  },mat.cloth,true);
  function band(y,r,h,c){
    surface(m,80,1,(u,v)=>({p:loc(u*TAU,y+v*h,r),c}),mat.cloth,true);
  }
  for(const [y,r] of [[.025,.802],[.486,.782]]){
    band(y,r,.123,"873222");band(y+.016,r+.003,.091,"e7d3a4");
    for(let i=0;i<47;i++){
      const a=i*TAU/47;
      const mark=(u,v)=>loc(a+.063*u,y+.061+.039*v,r+.007);
      m.quad(mark(0,1),mark(-1,0),mark(0,-1),mark(1,0),"a13821",mat.cloth);
      const p=mark(0,0);
      m.tri(shift(p,0,.015,0),mark(-.34,-.19),mark(.34,-.19),"f1ab54",mat.cloth);
    }
  }
  for(let j=0;j<15;j++){
    const a=j*TAU/15;
    line(m,[loc(a,.636,.767),loc(a,.742,.606),loc(a,.933,.242)],[.008,.007,.005],j%3?"bd9a74":"8c4833",mat.cloth,5);
  }
  band(.938,.252,.058,"a45435");
  rod(m,loc(0,.99,0),loc(0,1.01,0),.236*s,"806247",mat.tile,24,.195*s);
  const door=shift(foot,0,.302*s,.79*s);
  box(m,door,[.329*s,.587*s,.071*s],"7d311c",mat.wood);
  box(m,shift(door,.011,.004,.041),[.25*s,.51*s,.014],"bd5522",mat.wood);
  for(let k=0;k<3;k++){
    const q=shift(door,0,s*(k-1)*.158,.051);
    box(m,q,[.206*s,.114*s,.019],"eb992d",mat.wood);
    box(m,shift(q,0,0,.012),[.177*s,.089*s,.012],"a84921",mat.wood);
  }
  box(m,shift(door,0,-.295*s,.058*s),[.47*s,.047,.189*s],"93714d",mat.wood);
  w.cover(foot[0],foot[2],s*.816,s*.977);
}
function pastureFence(w,x0,z0,x1,z1,n){
  let prev;
  for(let i=0;i<=n;i++){
    const f=i/n,x=mix(x0,x1,f),z=mix(z0,z1,f)+.109*sin(f*4.);
    const p=w.at(x,z,-.054),q=shift(p,w.rand(-.041,.054),w.rand(.336,.433),.007);
    rod(w.solid,p,q,.028,"624331",mat.wood,6,.021);
    if(prev)for(const v of [.43,.81]){
      const a=blend3(...prev,v),b=blend3(p,q,v);
      rod(w.solid,blend3(a,b,-.04),blend3(a,b,1.08),.019,"8a613a",mat.wood,5);
    }
    prev=[p,q];w.cover(x,z,.061);
  }
}
paintings[14]=function summerPasture(){
  const alps=(x,z)=>{
    const u=(x+1.074)*.673;
    const range=1-smooth(.08,1.01,abs(u));
    const center=z+1.638-.072*sin(x*6.157)-.035*fnNoise(x*8.78,0,235);
    const d=abs(center)/.614;
    const ridge=max(0,1-pow(d,1.034));
    const drift=x+.318*center+.129*sin(x*6.)*d+.036*fnNoise(x*6.84,z*2.9,406);
    const cleft=(s,k)=>1-abs(fnNoise(drift*s,z*s*.23,k));
    const cut=cleft(14.1,327)*.135+cleft(35,30)*.066;
    const spine=max(1.58-.951*abs(drift+1.326),1.37-1.23*abs(drift+.699),.977-1.46*abs(drift+.093));
    const spur=.081*cos(drift*16.24)+.078*fnNoise(drift*8,z*3.34,41);
    return max(0,spine+spur-cut)*ridge*pow(range,.563);
  };
  const w=buildView(14,{
    resolution:202,
    height:(x,z)=>{
      const hill=.142+.677*gauss(x,z,1.52,-.984,2.33,1.138)+.43*gauss(x,z,-1.45,-.729,1.67,1.52)
        +.069*sin(x*2.+z*3.341)+.038*fnNoise(x*2.5,z*3.18);
      return mix(hill,.591,1.-smooth(.744,1.17,hypot(x+.822,z+.46)))+alps(x,z);
    },
    ground:(x,z)=>{
      const peak=alps(x,z);
      const meadow=tint("62712d","b5ac39",noise2(x*1.38,z*2.73,124));
      const slope=abs(alps(x+.016,z)-alps(x-.016,z))/.057;
      const channel=fnNoise(x*14.18+z*5,z*4.73)+.517*fnNoise(x*42,z*9,19);
      const cap=smooth(.642,.874,peak+.318*channel-.214*slope);
      const rock=tint("5d7083","b2b6b6",smooth(-.713,.683,channel+.267));
      return tint(meadow,tint(rock,"f3f1eb",cap),smooth(.013,.274,peak));
    },mud:"966737",
    mist:.49,light:[-.548,.935,.418]
  });
  const center=w.at(-.822,-.46,-.014);
  feltYurt(w,center,.982);
  for(const [x,z,h,c] of [[.532,-1.564,1.36,"3f5d32"],[1.02,-1.294,1.735,"2e523c"],
    [1.58,-1.17,1.315,"345436"],[1.94,-.79,1.64,"2c4a34"],[2.182,-.418,.884,"435331"]]){
    conifer(w,x,z,h,c,{width:.211,whorls:12});
  }
  pastureFence(w,-2.42,.29,1.981,1.26,10);
  pastureFence(w,-2.39,.296,-2.188,-.612,3);
  w.stonesAt([[-.323,1.679,.159],[1.133,1.182,.159],[1.321,1.428,.171],[-1.864,.978,.181]],
    ["937c64","b8a381","998667","a68868"]);
  w.scatter(91,(x,z,h)=>h<.58 && z>.017,["926e48","928160","9b855f"],.032,.101);
  meadow(w,1525,(x,z)=>alps(x,z)<.19,["99a640","adb543","6f8926","778834","99a33b"],.087,.247);
  wildflowers(w,683,(x,z)=>z>-.011 || x>1.18,["f3c644","e6ae25","f6dd78","eee6d1"],1.);
  for(let i=0;i<103;i++){
    const x=w.rand(-2.15,.32),z=w.rand(.58,2.011);
    if(w.radius(x,z)>.921||!w.clear(x,z,.027))continue;
    const p=w.at(x,z),h=w.rand(.166,.41);
    const tip=shift(p,h*.113,h,0),c=w.pick(["5064a3","5354a3","6757b7","6c578e"]);
    rod(w.green,p,tip,.005,"687431",mat.grass,3);
    for(let j=0;j<7;j++)flower(w,polar(blend3(p,tip,.69+.051*j),j*2.43,.014,.013),.042-j*.0028,c,true);
  }
  const flowerP=w.at(-.93,1.313,.364),beeStops=[];
  for(let i=0;i<5;i++){
    const p=shift(flowerP,w.rand(-.12,.131),w.rand(-.044,.029),w.rand(-.066,.112));
    rod(w.green,w.at(p[0],p[2]),p,.007,"757438",mat.grass,4);
    flower(w,p,.059,"f8c238",true);
    beeStops.push(p);
  }
  const bee=insect(w,"bee",flowerP,.278,0,.184,beeStops);
  insect(w,"bee",w.at(.412,1.386,.262),.236,2.1,.42);
  insect(w,"bee",w.at(.671,.36,.184),.204,.46,.34);
  w.focus(...shift(flowerP,0,.085,0),5.726);
  w.focusPoint.angles=[.31,.392];
  w.follow=bee;
  return w;
};

function laverRack(w,lane,n,height){
  const m=w.solid;
  let previous=null;
  for(let j=0;j<=n;j++){
    const [x,z]=lane(j/n);
    const p=w.at(x,z,-.18),q=[x+w.rand(-.071,.046),height+w.rand(.079,.32),z+w.rand(-.044,.066)];
    const paint=w.pick(["5e4834","765234","67482c","614025"]);
    rod(m,p,q,.017,paint,mat.wood,6,.012);
    for(const t of [.33,.56,.77,.88]){
      const node=blend3(p,q,t);
      rod(m,node,shift(node,0,.014,0),.019,"aa8c5e",mat.wood,6);
    }
    const tie=blend3(p,q,.815);
    w.cover(x,z,.036);
    if(previous) {
      const bend=shift(blend3(previous,tie,.46),.011,w.rand(-.116,-.046),.017);
      const rope=quadraticBezier(previous,bend,tie,12);
      line(m,rope,.008,"463e32",mat.wood,4);
      for(let k=0;k<13;k++){
        const start=rope[k],length=w.rand(.133,.336);
        const dir=normalize(subtract(tie,previous)),side=scale(dir,w.rand(.011,.023)),toneSea=w.pick(["31252b","443534","30262b","555041","362b2b"]);
        const twist=sin(k*2.177+j*.75);
        const curve=t=>shift(start,.015*twist*sin(t*5.21),-t*length,.026*sin(t*8.11+.84*k));
        surface(w.green,1,5,(u,t)=>{
          const width=scale(side,(u*2-1)*(1.-.514*t+.29*sin(12.7*t)));
          return {p:add(curve(t),width),c:tint(toneSea,"735346",.28*t),flex:t*.22};
        },mat.frond);
        if(k%3===0)line(m,[start,curve(.41),curve(.96)],[.004,.006,.002],"413334",mat.frond,3);
      }
    }
    previous=tie;
  }
}
paintings[15]=function silverTide(){
  function flat(x,z) {
    const thread=abs(x-.82*sin(z*2.24-.63));
    return -.198+.212*smooth(.714,1.681,thread)+.049*fnNoise(x*1.22,z*3.391)+.021*sin(6*x+18*z);
  }
  const w=buildView(15,{
    height:flat,ground:(x,z,h)=>tint("85736f","d1a97d",smooth(-.169,.053,h)),
    waterTint:["b19a83","637894"],chop:.308,drift:.41,light:[.78,.67,.38],mist:.45
  });
  laverRack(w,t=>[-2.51+3.21*t,-.11-1.48*t+.13*sin(t*6.)],10,.59);
  laverRack(w,t=>[1.74-1.28*sin(t*3.49)-.861*smooth(.689,1,t),-1.31+2.49*t],10,.52);
  laverRack(w,t=>[-1.85+1.32*t,1.446-1.031*t+.157*sin(t*4.17)],6,.51);
  const boat=skiff(w,[-.512,0,1.477],.553,1.084,"994925");
  rod(boat.mesh,[-.281,.146,.144],[.378,.087,-.186],.012,"814124",mat.wood,6);
  rod(boat.mesh,[.337,.087,-.172],[.538,.012,-.26],.031,"7f5c3b",mat.wood,6,.012);
  const point=w.at(1.989,.13,-.005);
  point[1]=max(-.138,point[1]);
  littleEgret(w,true);
  w.onStir.push(()=>w.ripple(point[0],point[2],.54));
  w.stonesAt([[-1.348,1.678,.144],[-1.991,1.011,.119],[.953,1.352,.146],[2.487,.491,.119]],
    ["866452","827466","795b46","927459"]);
  w.scatter(79,(x,z,y)=>y>-.073,["8b765e","ac9471","b08b64"],.014,.067);
  return w;
};
