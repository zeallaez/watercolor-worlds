"use strict";

function granite(w,x,z,r,h,c,opts={}) {
  const {lean=0,tilt=0,foot=-.02,flutes=.106,bend=0,rough=.132}=opts;
  const style=w.rand(.13,.92),turn=w.rand(-.48,.48),angle=w.rand(-.12,.12);
  const veins=[];
  crag(w,w.solid,[x,foot+h*.5,z],[r,h*.5,.83*r],c,{
    sides:24,rows:19,rough,leanX:lean,leanZ:tilt,flutes:flutes*1.32,angle,bend,exponent:.55,
    profile:t=>(1.14-(.55-style*.27)*t)*(1.-.211*smooth(.54,.62,t)*style)*pow(1.-pow(t,7.),.37),
    finish(v,{t,i,dx,dz,fold,k}){
      const cut=dx*turn+dz*.27+fold*.125;
      v.p[1]+=r*(cut-.37)*smooth(.55,.964,t)*k;
      v.p[0]+=r*.23*(sin(t*4.+style*3.2)-.57);
      v.p[2]+=.061*fold*smooth(.24,.74,t);
      const seam=pow(abs(cos(i/24*6*Math.PI+style)),12);
      v.c=tone(v.c,1.+(-.23*seam+.057*dx)*smooth(1,.929,t));
      if(t<.99 && t>.15 && (i===4 || i===7 || i===11)){
        (veins[i]??=[]).push(v.p);
      }
    }
  });
  veins.forEach(v=>{
    line(w.solid,v,v.map((p,i)=>i===v.length-1?.002:.008+r*.011),tone(c,.61),mat.rock,4);
  });
  w.cover(x,z,r,r*.87);
}

paintings[4]=function pineOnGranite(){
  const w=buildView(4,{
    height:(x,z)=>.035+.66*gauss(x,z,-1.56,.26,1.04,1.4)
      +.303*gauss(x,z,-1.23,1.386,1.342,.462)+.054*fnNoise(x*3,z*2),
    ground:(x,z)=>tint("d9d9cc","b1a287",smooth(.45,-1.46,x)),
    mist:.89,light:[-.58,1.01,.68]
  });
  for(const [x,z,h,r] of [[-2.02,-.88,3.68,.50],[-1.49,-1.09,3.14,.45],[-1.02,-1.17,3.24,.26],
    [-.42,-1.57,2.04,.33],[.23,-1.61,1.42,.31],[1.01,-1.27,1.88,.41],
    [1.56,-1.38,2.14,.51],[2.11,-.81,1.37,.46],[2.3,.04,1.03,.27],
    [.91,-.63,1.21,.31],[.42,-.44,.71,.28]]){
    granite(w,x,z,r,h,w.pick(["9caaba","899aa7","94a1ac","b3b3aa"]),{lean:w.rand(-.112,.14),tilt:.11});
  }
  for(const [x,z,h,r] of [[-1.82,.14,1.85,.62],[-.99,.30,1.56,.58],[-1.26,.86,1.14,.50],
    [-1.89,.84,1.28,.38],[-.65,.83,.85,.33],[-1.55,1.39,.79,.32],[-2.4,.20,1.14,.26]]){
    granite(w,x,z,r,h,w.pick(["947961","aa9473","ac9777","b0a08a"]),{lean:.081,tilt:-.08});
  }
  const tree=w.green;
  const trunk=[[-1.528,.781,.342],[-1.52,1.66,.31],[-1.34,1.72,.29],[-1.24,1.94,.28],
    [-1.11,2.23,.23],[-.92,2.35,.31],[-.66,2.4,.224],[-.49,2.62,.156],[-.24,2.67,.13],
    [.15,2.78,.13],[.51,2.74,.05],[.915,2.707,.08],[1.34,2.638,.012],[1.66,2.657,.03],[1.964,2.806,.114]];
  w.treeStudy=[.069,2.463,.207,1.647,.187,.242];
  const main=timber(tree,trunk,[.149,.208,.197,.192,.157,.148,.142,.124,.109,.093,.08,.066,.048,.033,.014],
    "65412b",{old:true,grooves:1.284,steps:10,sides:60,scars:true});
  // Walk each root across the actual granite triangles. The far end and
  // every offshoot vanish inside a fissure, even from below the crown.
  const bed=walkingSurface(w,-2.842,-.812,-.237,1.622);
  w.rootTips=[];
  function bury(pts,reach){
    let height=pts[0][1];
    for(let j=1;j<pts.length;j++){
      const t=j/(pts.length-1),p=pts[j];
      const end=bed(p[0],p[2]);
      const surface=min(1.78,end+reach*(1.-.83*t));
      p[1]=mix(p[1],surface,smooth(0,.441,t));
      p[1]=min(p[1],height+.104);
      if(t>=.999){
        p[1]=min(p[1],end-.061);
        w.rootTips.push({tip:p,rock:end});
      }
      height=p[1];
    }
    return pts;
  }
  for(let j=0;j<9;j++){
    const a=j*2.39996,run=w.rand(.417,.847);
    const bend=w.rand(-.36,.279);
    const path=[bud(main,(1.92+.39*sin(a+.241))/14).p];
    for(let i=1;i<=8;i++){
      const t=i/8;
      const angle=a+bend*sin(Math.PI*t)+.128*sin(t*7.+j);
      const p=polar(trunk[1],angle,.044-.131*t,run*t);
      path.push(p);
    }
    const root=timber(tree,bury(path,.081),[.119,.106,.097,.079,.057,.046,.029,.017,.004],
      "67432b",{grooves:1.147,old:true,parent:main,steps:4});
    for(const sign of [-1,1]){
      const joint=bud(root,sign<0?.5:.75).p;
      const length=.197+.086*sin(j*7.67+sign);
      const lateral=a+sign*(.846+.132*cos(j*3.07));
      const fork=[joint,polar(joint,lateral,-.053,length*.422),
        polar(joint,lateral+.163,-.122,length*.764),polar(joint,lateral,-.184,length)];
      timber(tree,bury(fork,.029),[.031,.022,.009,.001],"523c2a",{parent:root,steps:3});
    }
  }
  const boughs=[
    [5,[-1.25,2.696,.207],[-1.63,2.826,.293],.554],
    [7,[-.54,3.134,.127],[-.867,3.331,.142],.833],
    [8,[.085,3.21,-.016],[.352,3.219,.135],.783],
    [10,[.977,2.878,.124],[1.206,2.955,.27],.545],
    [12,[1.729,2.761,.087],[2.164,2.814,.136],.494],
    [5,[-.05,2.07,.58],[1.19,1.94,.54],.53],
    [11,[1.35,2.833,-.396],[1.53,2.89,-.567],.547],
    [2,[-1.81,1.914,.88],[-2.19,1.938,.88],.542],
    [4,[-.632,2.273,-.36],[-.317,2.287,-.636],.364],
    [6,[-.58,2.89,-.484],[-.873,3.144,-.494],.428],
    [8,[.007,2.984,.683],[.102,3.057,.721],.386]
  ];
  for(const [index,[i,knot,end,size]] of boughs.entries()){
    const attach=(i+[.183,-.348,.313,-.161,.17,0,.139,-.13,-.316,-.342,-.22][index])/14;
    const foot=index===5?trunk[i]:bud(main,attach).p;
    const branch=quadraticBezier(foot,knot,end,8);
    const thickness=index===5?.087:min(.084,.264*size*(1.06-.063*i));
    for(let j=1;j<8;j++){
      if(index===5)break;
      branch[j][1]+=.017*sin(j*1.16+i)*sin(j*Math.PI/8);
      branch[j][2]+=.039*sin(j*.832+i)*sin(j*Math.PI/8);
    }
    const start=tree.count;
    const limb=timber(tree,branch,branch.map((_,j)=>mix(thickness*(1+.395*(1.-smooth(0,2.1,j))),.013,j/8)),"543927",{old:thickness>.071,steps:index===5?5:3,parent:main});
    if(index===5){
      const cut={data:tree.data.subarray(start*STRIDE),count:tree.count-start};
      redBelliedSquirrel(w,limb.reduce((f,n)=>abs(n.u-.625)<abs(f.u-.625)?n:f),cut,.57);
    }
    const az=Math.atan2(end[2]-knot[2],end[0]-knot[0]);
    const count=size>.55?4:size>.416?3:2;
    for(let j=0;j<count;j++){
      const a=az+(j%2?-1:1)*(.264+.557*j);
      const from=bud(limb,[1,.779,.582,.411][j]);
      const tip=polar(end,a,size*(.075+.061*cos(j*2.6+i)),size*(.109+.201*j),size*(.082+.171*j));
      const stem=shoot(tree,from,tip,.027,"574132",{bend:-.374,curl:.182*cos(a),steps:8,tip:.584,wind:.009});
      const tintBase=w.pick(["385332","415c33","40552e","53652e","354928"]);
      pinePad(w,bud(stem,1),size*w.rand(.719,.997),tintBase);
    }
    // Small secondary tips break up the lit silhouette between heavier fans.
    if(index%2===0 && index!==8 && index!==4){
      const node=bud(limb,.274),joint=polar(node.p,az-.81,.086,.165);
      const tip=polar(joint,az+.14,.067,.168);
      const axis=timber(tree,[node.p,joint,tip],[.022,.013,.005],"5b3f2a",{steps:5,parent:limb});
      pinePad(w,bud(axis,1),size*.491,"41512c");
    }
  }
  // Slender secondary boughs form broken levels above and behind the
  // silhouette, leaving a light window around the squirrel's perch.
  const tips=[
    [4,[-1.386,2.353,.025],[-1.549,2.41,-.099],.301],
    [6,[-.883,2.591,.57],[-1.104,2.686,.653],.357],
    [7,[-.46,3.216,-.072],[-.274,3.517,-.08],.561],
    [7,[-.264,3.057,-.311],[.11,3.268,-.648],.479],
    [9,[.217,2.961,-.481],[.689,3.054,-.622],.468],
    [10,[.602,2.919,.422],[.867,2.988,.521],.289],
    [11,[1.116,2.817,-.294],[1.568,2.891,-.499],.358],
    [12,[1.46,2.692,.43],[1.821,2.874,.649],.339],
    [13,[1.939,2.637,.05],[2.292,2.73,-.023],.297]
  ];
  w.detail(46442,()=>{
    for(const [j,[i,elbow,tip,r]] of tips.entries()){
      const fork=shift(blend3(elbow,tip,.548),.059,-.044,.017);
      const joint=bud(main,(i+(j%2?.273:-.157))/14);
      const path=[joint.p,shift(blend3(joint.p,elbow,.342),-.044,.028,-.028),elbow,fork,tip];
      const brown=tint("68452d","453426",w.seed());
      const width=r*.102+.012;
      const arm=timber(tree,path,[width,.793*width,.571*width,.016,.006],brown,{parent:main,steps:4});
      pinePad(w,bud(arm,1),r,w.pick(["3e582e","576b31","43552f","385131"]),true);
      if(j%3!==1){
        const node=bud(arm,.636);
        const twig=polar(node.p,azimuth(node.dir)+(j%2?-1:1)*1.156,.07,r*.766);
        const axis=shoot(tree,node,twig,.014,brown,{bend:-.301,curl:-.172,wind:.018,tip:.414});
        pinePad(w,bud(axis,1),r*.624,tone("566537",1.+.127*w.seed()),true);
      }
    }
  });
  pinePad(w,bud(main,1),.38,"435631",true);
  w.stonesAt([[-.416,1.51,.18],[-.98,1.68,.217],[-2.13,.971,.163],[-1.62,1.47,.192]]);
  w.scatter(83,(x,z)=>x<-.18&&z>.36,["877f72","9a9181","c2b094","938674"],.029,.163);
  meadow(w,134,(x,z)=>x<-.27,["738040","8f8548","727240"]);
  for(const [x,z] of [[-2.14,.79],[-.571,1.214],[-.82,1.364],[-1.73,1.06]])bush(w,x,z,.216,"5f7134");
  for(const [x,z,s] of [[-1.83,1.18,.25],[-1.21,1.67,.23],[-.293,1.253,.224],[-2.276,.562,.329]]){
    const ledge=w.at(x,z,-.012);
    crag(w,w.solid,ledge,[s*1.27,s*.56,s],"a79474",{sides:14,rows:8,rough:.146,exponent:.59});
    grass(w,shift(ledge,.003,s*.52,-.053),.185,"9f9141",11,.073);
  }
  wildflowers(w,38,(x,z)=>x<-.528 && z>.02,["cc7c3c","d17a3b","eee2aa"],.87);
  return w;
};

function ironRing(mesh,p,r,angle){
  const pts=[];
  for(let i=0;i<=12;i++){
    const a=TAU*i/12;
    pts.push(add(p,spinY([cos(a)*r,sin(a)*r,0],angle)));
  }
  line(mesh,pts,.011,"383939",mat.tile,5);
}
function ribbon(mesh,start,len,c) {
  const narrow=len<.2;
  const angle=.71*sin(start[0]*5.4+start[2]*3.15)+(narrow?.723:0);
  const twist=narrow?-1.14:1.17;
  // The outer selvage frays as the cloth twists away from the iron ring.
  const at=(s,t)=>{
    const edge=t-.5,angleY=twist*(.48+1.21*sin(4.21*s+angle));
    const fold=sin(Math.PI*s*2.25+angle);
    const width=(narrow?.052:.063)*(.76+.194*sin(s*3.22));
    const cut=smooth(.934,1,s)*(.018*sin(t*15.91)+abs(edge)*.016);
    const p=shift(start,s*len*1.16+cut,
      s*(fold*.052-(narrow?.143:.084))+width*edge*cos(angleY),
      .086*s+.038*sin(5.6*s)+width*edge*sin(angleY));
    const rim=t<.193||t>.809;
    const red=tone(c,.95+fold*.108+.077*sin(11.*s+angle)+.126*cos(t*6.28));
    return {p,c:rim?tint(red,"f7c16b",.327):red,flex:s};
  };
  surface(mesh,27,6,at,mat.cloth);
  if(!narrow)ellipsoid(mesh,start,[.033,.029,.036],"982b1a",mat.cloth,0,10,6);
}
function chainLinks(m,curve){
  for(let j=0;j<curve.length-1;j++){
    const a=curve[j],b=curve[j+1],mid=blend3(a,b,.5);
    const along=scale(subtract(b,a),.598);
    const normal=normalize(cross(along,UP)),side=normalize(cross(normal,along));
    const twist=(j%2?.89:-.681)+.086*sin(j*3.2);
    const breadth=scale(add(scale(side,cos(twist)),scale(normal,sin(twist))),.016);
    const link=Array.from({length:15},(_,k)=>{
      const t=k*TAU/14;
      return add(mid,add(scale(along,sgnPow(cos(t),.69)),scale(breadth,sgnPow(sin(t),.71))));
    });
    line(m,link,.0062,j%3?"403937":"514237",mat.tile,5);
  }
}
// The ledges, chains and granite cut all share a single straight flight.
// Cut each tread from a section in the vertical plane. Only the arris and
// pigment are worn down in the centre. The two string lines stay parallel.
function graniteTread(w,mid,depth,shade,j) {
  const m=w.solid, half=.367, front=depth*.5;
  const section=[[-.121,-depth],[-.119,front-.006],[-.059,front-.003],
    [-.023,front],[-.010,front-.003],[-.003,front-.010],[0,front-.021],
    [0,front-.043],[0,-depth*.34],[0,-depth]];
  const grid=Array.from({length:27},(_,i)=>{
    const t=i/26,x=(t*2-1)*half,worn=exp(-((x*x)/.025));
    return section.map(([y,z],k)=>{
      const grain=fnNoise(x*28+3*j,k*.32,j+108);
      const wear=(.005+.004*cos(x*25+1.2*j))*worn;
      const lip=smooth(2,4,k)*smooth(7,5,k);
      return shift(mid,x,y+smooth(2,6,k)*(.0019*grain-wear-.003*lip),
        z-lip*(.0025-.002*grain+worn*.003));
    });
  });
  const light=[.65,.75,.83,.91,.995,1.087,1.038,1,.94];
  for(let i=1;i<grid.length;i++)for(let k=1;k<section.length;k++) {
    const a=grid[i-1],b=grid[i];
    const c=tone(shade,light[k-1]+.027*sin(i*12.5+j*4.62+k*.08));
    m.quad(a[k-1],b[k-1],b[k],a[k],c,mat.stonework);
  }
  for(const side of [0,26]){
    const pts=grid[side];
    for(let k=1;k<pts.length-1;k++)m.tri(pts[0],pts[k],pts[k+1],tone(shade,.81),mat.stonework,0,[side===0?-1:1,0,0]);
  }
  // Pin small chisel nicks to the face, clear of the walking surface.
  for(let i=0;i<9;i++) {
    const r=(i*11+j*7)%25,h=blend3(grid[r][2],grid[r+1][2],.38);
    const a=shift(h,.001,-.019,.0016);
    m.tri(a,shift(a,.003,.022,.001),shift(a,-.006,.019,.001),tone(shade,.56+.12*sin(i+j)),mat.stonework);
  }
}
// A low, wind-shaped spray inspired by Spiraea trilobata. Long shoots
// arch over the stone. Short lateral growth bears the white inflorescences.
// A few distal shoots remain vegetative and project beyond the blooms.
function cliffSpiraea(w,p){
  const bough=(parent,t,offsets,radii)=>{
    const origin=parent?bud(parent,t).p:shift(p,0,-.075,0);
    return timber(w.green,[origin,...offsets.map(v=>shift(p,...v))],radii,
      parent?"725340":"644937",{parent,steps:6});
  };
  const main=bough(null,0,[[.016,.085,.017],[.052,.172,.026],[.143,.253,.073],
    [.197,.348,.127],[.328,.426,.128],[.431,.437,.153]],
    [.051,.037,.029,.022,.015,.008,.0038]);
  const left=bough(main,.188,[[-.054,.169,.032],[-.078,.265,.113],
    [-.172,.339,.135],[-.327,.374,.191]],[.023,.017,.013,.008,.0034]);
  const near=bough(main,.377,[[.057,.249,.156],[.094,.311,.246],
    [.172,.337,.338],[.236,.326,.459]],[.016,.013,.008,.005,.0027]);
  const back=bough(main,.457,[[.101,.346,.024],[.061,.442,-.014],
    [.088,.525,-.049]],[.013,.009,.0056,.0036]);
  const low=bough(main,.27,[[.167,.192,-.014],[.305,.223,-.001],
    [.393,.224,.078]],[.017,.01,.007,.0026]);
  for(const [i,axis] of [main,left,near,back,low].entries()){
    const first=[.665,.572,.396,.492,.462][i],count=[5,5,4,3,4][i];
    const a=azimuth(bud(axis,.737).dir);
    const c=w.pick(["546835","64703a","73803f","819046","536532"]);
    for(let j=0;j<count;j++){
      const u=first+(1-first)*j/(count-1);
      const base=bud(axis,u),side=(i+j)%2?1:-1;
      const terminal=j===count-1;
      const len=(terminal?.151:i===2?.128:.141)*w.rand(.745,1.234);
      const theta=a+side*w.rand(.738,1.501)*(terminal?.314:1.);
      const tip=polar(base.p,theta,len*(terminal?.334:w.rand(.541,.964)),len*(terminal?1.073:.775));
      const extension=shoot(w.green,base,tip,.0047,"795331",{bend:.213,curl:side*.117,wind:.068,tip:.256});
      const bearing=azimuth(bud(extension,.57).dir);
      for(let k=0;k<8;k++){
        const node=bud(extension,.043+.134*k);
        const angle=bearing+(k%2?1:-1)*w.rand(.724,1.728);
        const l=w.rand(.073,.119)*(i===2?1.14:1.)*(1.-.227*abs(k-4)/4);
        const end=polar(node.p,angle,l*(.082+.057*k+w.rand(-.273,.149)),l);
        const start=w.canopy.count;
        liveLeaf(w,node.p,end,l*w.rand(.32,.435),tone(c,w.rand(.802,1.228)),
          l*w.rand(.05,.233),w.rand(-.827,.781),node.wind+.043,"lobed",node.wind);
        w.canopy.blades.push(start,w.canopy.count);
      }
      if(!terminal && (i===0||j!==i%3)){
        const node=bud(extension,1);
        blossom(w,polar(node.p,bearing,.047,.019),w.rand(.052,.076),
          w.pick(["fff8dd","fff7df","fffbe8"]),w.pick([6,7,8]),node);
      }
    }
  }
}

paintings[5]=function ridgeSteps() {
  const axis=-.09;
  const spine=z=>.255+(1.52-z)*.874;
  const w=buildView(5,{
    height:(x,z)=>{
      const d=abs(x-axis);
      const tilt=clamp(1.-(d-.33)*1.41+.17*fnNoise(x*3,z*3));
      const path=smooth(.36,.73,d);
      return .045+max(0,spine(z)-.19)*mix(1,tilt,path)*smooth(-2.3,-1.61,z)
        +.12*path*fnNoise(x*4,z*4)
        +path*.239*gauss(x,z,-1.323,1.227,1.16,.62)+.14*gauss(x,z,1.932,1.085,.45,.624);
    },
    ground:(x,z,h)=>tint("adb7c1","bcac91",smooth(.42,1.9,h)),
    groundMat:mat.graniteFloor,resolution:154,mist:.65,light:[-.55,.91,.41]
  });
  const n=29,ds=3.17/n;
  w.treads=[];
  for(let j=0;j<n;j++){
    const z=1.58-j*ds,x=axis,h=spine(z);
    const col=w.pick(["b1a58f","c8baa2","bab5aa","c6b79d","c9bcab"]);
    const first=w.solid.count;
    graniteTread(w,[x,h,z],ds,col,j);
    w.treads.push({first,end:w.solid.count});
  }
  for(const side of [-1,1]){
    let last;
    for(let j=0;j<n;j+=4){
      const z=1.58-j*ds,edge=axis+side*.319;
      const base=[edge,spine(z)-.053,z];
      const top=shift(base,0,.495,0);
      rod(w.solid,base,top,.023,"373432",mat.tile,8,.017);
      ironRing(w.solid,top,.043,1.467);
      if(last){
        const curve=quadraticBezier(last,shift(blend3(last,top,.5),0,-.139,0),top,10);
        chainLinks(w.solid,curve);
        if(j%8===0||side===1&&j===4){
          ribbon(w.green,top,.268,"c14322");
          ribbon(w.green,shift(top,0,-.032,-.004),.172,"db5626");
        }
      }
      last=top;
    }
  }
  for(const side of [-1,1]){
    for(let k=0;k<16;k++){
      const z=w.rand(-1.78,1.62),x=axis+side*w.rand(1.04,1.49);
      if(w.radius(x,z)>.88)continue;
      const h=max(.32,spine(z)*w.rand(.32,.72));
      granite(w,x,z,w.rand(.23,.45),h,w.pick(["a5a4a2","a19a87","a5947a","9da3af"]),
        {lean:side*.077,rough:.112,flutes:.18});
    }
  }
  granite(w,-1.89,-1.53,.32,3.35,"b7b1a1",{lean:.13});
  granite(w,-1.66,-1.73,.36,3.21,"b0a088",{lean:.082});
  for(const [x,z,r] of [[.828,1.43,.314],[.807,1.85,.23],[1.87,1.09,.27],[-2.0,-.40,.23],[-1.46,-1.66,.24]]){
    const group=bush(w,x,z,r,"687136");
    blossom(w,w.at(x,z,.96*r),.11,"ffffdb",6);
    group.woodEnd=w.green.count;
  }
  w.stonesAt([[2.16,.88,.161],[-.681,1.93,.154],[-1.48,.91,.195],[-.94,1.57,.176]]);
  w.scatter(79,(x,z)=>z>.60&&abs(x-axis)>.62,silverStone,.041,.15);
  meadow(w,156,(x,z)=>abs(x-axis)>.78&&z>.33,["8e8a42","65733a","ad9148"]);
  w.detail(6182,()=>cliffSpiraea(w,w.at(-1.13,1.072)));
  for(let i=0;i<3;i++) {
    const angle=i*.79;
    const a=flyer(w,"swift",[0,0,0],.285-i*.029,(t,g)=>{
      const theta=t*.77+angle;
      return [1.47+cos(theta)*.96,2.34+.44*sin(theta*1.57)+i*.27+g*.44,-.59+sin(theta)*1.18];
    },angle);
    if(!i)w.follow=a;
  }
  w.focus(1.44,2.3,-.55,2.36);
  return w;
};

// Do not germinate a ledge shrub inside the next peak. Keep a root
// anchored in its crevice and allow one longer, rising stem if the
// original extension meets stone. Reject a whole shoot before opening
// any leaves. This also avoids isolated leaf shapes on the reverse side.
function plantLedges(w,sites){
  const hits=vegetationClearance(w);
  const wood=w.green,leaves=w.canopy;
  let kept=0,lifted=0;
  for(const {p,direction,span,hue,size,top} of sites){
    const r=span*(top?.928:.777);
    const root=add(p,scale(direction,-.022));
    const start=wood.count,first=leaves.count,blade=leaves.blades.length;
    for(const extend of [0,.674]){
      const base=add(p,scale(direction,span*(top?.719:.935)+r*extend*.686));
      base[1]+=extend*r*.791;
      if(base[1]<w.soilAt(base[0],base[2])+.014)continue;
      const knee=shift(blend3(p,base,.48),-.051*r,.034*r,.094*r);
      timber(wood,[root,knee,base],[.093*r,.064*r,.029*r],"524e33",{steps:2});
      const twig=wood.count;
      crown(w,base,[r,r*(top?.686:.842),r*.933],hue,size,
        {leaf:min(.103,.633*r),sway:top?.155:.094,ledge:true});
      // Cup both branchlets and leaves, with a smooth shoulder instead
      // of clipping individual vertices to a tangent plane.
      if(!top)for(const [mesh,from] of [[wood,twig],[leaves,first]]){
        const a=mesh.data;
        const available=dot(subtract(base,p),direction);
        const shoulder=min(.57*available,.025+.234*r);
        for(let j=from*STRIDE;j<mesh.count*STRIDE;j+=STRIDE){
          const d=(a[j]-p[0])*direction[0]+(a[j+1]-p[1])*direction[1]+(a[j+2]-p[2])*direction[2];
          if(d>shoulder)continue;
          const lift=shoulder*(exp((d/shoulder)-1.)-d/shoulder);
          a[j]+=direction[0]*lift;
          a[j+1]+=direction[1]*lift;
          a[j+2]+=direction[2]*lift;
        }
      }
      let clear=true;
      for(let k=twig*STRIDE;k<wood.count*STRIDE;k+=3*STRIDE){
        if(hits(wood.data,k,k+3*STRIDE)){clear=false;break;}
      }
      if(clear){
        kept++;if(extend)lifted++;
        break;
      }
      wood.count=start;leaves.count=first;leaves.blades.length=blade;
    }
  }
  w.ledgeStats={tested:sites.length,kept,lifted};
}
// Creeping fig habit. Follow an actual mesh edge, with short alternating
// petioles in two ranks. The rooting portion is fastened to the rock.
function climbingShoot(w,start,end,outer,size,color,seeds){
  const dir=subtract(end,start),extent=hypot(...dir);
  if(extent<.012||extent>.438)return;
  const along=scale(dir,1/extent);
  const side=normalize(cross(along,outer));
  if(hypot(...side)<.8)return;
  const face=normalize(cross(side,along));
  const run=min(extent,.198,1.71*size);
  const seed=seeds[0][0];
  const base=add(start,scale(dir,.43*seed*(1.-run/extent)));
  if(base[1]<w.soilAt(base[0],base[2])+.026)return;
  const at=t=>add(add(base,scale(along,run*t)),scale(face,size*(.029+.214*sin(t*2.976))));
  const count=clamp(Math.round(1.4+run/(.214*size)),3,7);
  const pts=Array.from({length:count+1},(_,i)=>at(i/count));
  line(w.green,pts,pts.map((_,i)=>size*mix(.024,.01,i/count)),tint(color,"644834",.496),mat.frond,3);
  const sign=seed<.5?-1:1;
  for(let i=0;i<count;i++){
    const [angle,length,toneKey,twist]=seeds[i];
    const s=(i%2?-1:1)*sign;
    const t=(i+.479+.142*(angle-.5))/count;
    const source=blend3(pts[i],pts[i+1],t*count-i);
    const len=clamp(size*(.566+.284*length)*(.727+.244*sin(Math.PI*t)),.014,.088);
    const ray=normalize(add(scale(side,s*(.647+.238*angle)),add(scale(along,.715-.314*t),scale(face,.214+.379*twist))));
    const end=add(source,scale(ray,len));
    const axis=normalize(cross(ray,abs(ray[1])>.9999?[1,0,0]:UP));
    const desired=normalize(cross(ray,face));
    const rotation=Math.atan2(dot(desired,cross(axis,ray)),dot(desired,axis))+.307*(twist-.5);
    const first=w.canopy.count;
    const tintLeaf=tint(color,"bbc162",.249*t*t+.078*angle);
    liveLeaf(w,source,end,len*(.256+.097*angle),tone(tintLeaf,.866+.251*toneKey),
      len*(.027+.048*twist),rotation,.027+len*.31,"climber",0);
    w.canopy.blades.push(first,w.canopy.count);
  }
}
// A free end hangs away from the ledge. Its lateral leaves share the
// wind weight at the attachment, right through the light/shadow passes.
function trailingTip(w,p,end,a,size,hue){
  const d=hypot(...subtract(end,p)),seed=leafPhase(p,end),steps=7;
  const tilt=.82*sin(seed),b=a+tilt;
  const side=[-sin(a),0,cos(a)];
  const pts=[],r=[],weights=[];
  for(let j=0;j<=steps;j++){
    const t=j/steps;
    const out=size*(.846*sin(t*2.346)+.38*t);
    const u=polar(p,a-.076*cos(seed)*t,-d*t*(.488+.512*t),out);
    pts.push(add(u,scale(side,tilt*t*size*.466)));
    r.push(size*(.033-.024*t));weights.push(.108*t);
  }
  line(w.green,pts,r,tint(hue,"805432",.36),mat.frond,4,.108,0,weights);
  for(let i=1;i<=steps;i++){
    const t=i/steps,s=i%2?1:-1;
    const twist=sin(seed+i*2.399);
    const len=size*(.741-.319*t+.083*twist);
    const point=polar(pts[i],b+s*1.042,-len*(.31+.451*t),len*.792);
    const first=w.canopy.count;
    liveLeaf(w,pts[i],point,len*.359,tone(hue,.922+.18*twist),len*.149,
      .653*s+.426*twist,weights[i]+.046,"climber",weights[i]);
    w.canopy.blades.push(first,w.canopy.count);
  }
}
function karstPeak(w,x,z,r,h,sites){
  const lean=w.rand(-.12,.17);
  const col=w.pick(["9b9274","a49373","aba08b","959379"]);
  const profile=t=>pow(.0001+1.-pow(t,3.12),.437)*(.93+.43*exp(-t*6.5));
  const growth=[],ridges=[],knots=[];
  const phase=w.rand(0,TAU);
  crag(w,w.solid,[x,h*.5-.08,z],[r,h*.5,r*.81],col,{
    sides:32,rows:24,flutes:.16,angle:0,rough:.157,profile,leanX:lean,m:mat.limestone,
    finish(v,{t,i,j,theta:a,fold}){
      const ribbons=sin(5*a+phase)*.086+.11*sin(3*a+phase+t*4.3)+.13*fold;
      const top=smooth(.627,.90,t+ribbons);
      const skirt=1.-smooth(.066,.33,t+ribbons*.68);
      const flank=smooth(.46,.96,cos(2*a+phase*.22+t)+ribbons*2.1);
      const wet=clamp(max(top,skirt,flank)*1.15);
      v.c=tint(v.c,tint("284631","668047",t*.82+fold*.21),wet);
      v.p[0]+=.101*sin(t*5.+phase);
      knots[i+33*j]=v.p;
      if(i<32 && t>.06 && wet>.15)growth.push({p:v.p,a,t,wet,sample:v,i,j});
      if(i<32 && j===23)ridges.push(v);
    }
  });
  function scrub(p,direction,span,hue,size,top=false){
    sites.push({p,direction,span,hue,size,top});
  }
  for(const {p,a,t,wet,sample,i,j} of growth) {
    const hue=w.pick(["49602e","657d36","4a6437","2f5333","73823a"]);
    const span=r*w.rand(.061,.151)*(.46+wet);
    if(w.rand()<.093*wet){
      const radial=normalize([cos(a),smooth(.62,1,t)*1.37,sin(a)]);
      const normal=dot(radial,sample.n)>.44?normalize(blend3(radial,sample.n,.631)):radial;
      scrub(p,normal,span,hue,23);
    }else{
      const seeds=Array.from({length:7},()=>[w.rand(),w.rand(),w.rand(),w.rand()]);
      if(j<24&&seeds[0][2]<.327+.56*wet){
        const k=33*j+i;
        const end=knots[k+(seeds[0][3]<.57?33:seeds[0][3]<.83?34:1)];
        const normal=normalize([cos(a),.972*smooth(.43,.95,t),sin(a)]);
        const out=dot(sample.n,normal)>.253?normalize(blend3(normal,sample.n,.649)):normal;
        climbingShoot(w,p,end,out,span,hue,seeds);
      }
    }
    if(t>.55&&t<.87&&w.rand()<.21*wet){
      const end=shift(p,.018,-span*w.rand(1.1,2.46),.026);
      trailingTip(w,p,end,a,span,hue);
    }
  }
  for(let i=0;i<11;i++){
    const sample=ridges[(i*13)%32];
    const s=w.rand(-.041,.056),a=2.4*i+w.rand(.05,.361);
    const n=normalize([.191*cos(a),1,.191*sin(a)]);
    const p=sample.p;
    scrub(p,n,r*.241+s*.68,w.pick(["597a36","415d35","5d6d32"]),45,true);
  }
  w.cover(x,z,r*1.15,r);
}
function skiff(w,p,yaw,length,col,hood="none") {
  const s=length;
  const a=w.actor(p,(self,t,age,gust)=>{
    self.p=shift(p,.037*sin(.77*t)+.076*gust,.008*sin(t*1.27),.041*cos(t*.67));
    self.yaw=yaw+.042*sin(t*.73);
    self.tilt=.032*sin(t*2.18)+gust*.090;
    self.roll=.018*sin(t*1.63);
  });
  const m=a.mesh;
  if(hood==="raft") {
    for(let i=-4;i<=4;i++) {
      const z=i*s*.034;
      const pts=[[-.5*s,.088*s,z],[-.36*s,.032*s,z],[.33*s,.032*s,z],[.49*s,.063*s,z]];
      line(m,pts,s*.019,w.pick(["bb883f","b09651","e4b364"]),mat.wood,7);
    }
    for(const x of [-.26,.24])rod(m,[x*s,s*.051,-.161*s],[x*s,s*.051,.161*s],.013,"71512c");
  }else{
    surface(m,22,10,(u,v)=>{
      const x=2*u-1,theta=(v-.5)*Math.PI,beam=.17*(1-.94*x*x);
      return {p:[x*.5*s,s*(.096-.14*cos(theta)+.073*x*x),beam*s*sin(theta)],c:col};
    },mat.wood);
    for(const side of [-1,1]){
      const rim=Array.from({length:17},(_,j)=>{
        const x=j/8-1;
        return [x*.5*s,s*(.096+.073*x*x),.17*(1-.94*x*x)*s*side];
      });
      line(m,rim,.014,"5b3924",mat.wood,6);
    }
    for(const x of [-.27,0,.24])box(m,[x*s,.082*s,0],[.087*s,.038*s,(.30-.22*abs(x))*s],"ae8357");
  }
  if(hood==="raft"||hood==="covered"){
    const shade=hood==="raft"?"c39353":"413b39";
    surface(m,16,9,(u,v)=>{
      const a=u*Math.PI;
      return {p:[(v-.5)*.42*s,.065*s+sin(a)*.227*s,cos(a)*s*.152],
        c:tone(shade,.83+.21*abs(sin(v*9)))};
    },mat.cloth);
    for(const x of [-.21,0,.21]){
      const ribs=Array.from({length:13},(_,i)=>[x*s,s*(.062+.23*sin(i*Math.PI/12)),s*.155*cos(i*Math.PI/12)]);
      line(m,ribs,.011,hood==="raft"?"6e4e27":"a48458",mat.wood,5);
    }
  }
  return a;
}

paintings[6]=function riverPeaks(){
  const center=z=>.32*sin(z*1.84+.16);
  const w=buildView(6,{
    height:(x,z)=>-.32+.49*smooth(.99,1.89,abs(x-center(z)))+.15*gauss(x,z,-1.62,1.2,.57,.51)+.047*fnNoise(x*2,z*3),
    ground:(x,z,h)=>tint("aea377","627843",smooth(.02,.32,h)),
    waterTint:["86b29b","466f6b"],chop:.38,drift:.42,mist:.72
  });
  const sites=[];
  karstPeak(w,-1.68,-.52,.89,2.91,sites);
  karstPeak(w,-.63,-1.57,.58,1.83,sites);
  karstPeak(w,.61,-1.54,.64,2.28,sites);
  karstPeak(w,1.86,-.34,.77,1.89,sites);
  plantLedges(w,sites);
  for(let j=0;j<9;j++)bamboo(w,-2.08+w.rand(-.30,.25),1.05+w.rand(-.18,.32),w.rand(.81,1.61),w.rand(-.45,.51),"7c8c49",.264);
  const boat=skiff(w,[.58,0,1.23],.18,1.24,"ab7b34","raft");
  w.onStir.push(()=>w.ripple(boat.p[0]-.45,boat.p[2]+.14,.64));
  littleEgret(w,false);
  w.cover(-1.347,1.618,.221,.251);
  w.stonesAt([[-1.73,1.42,.172],[1.96,1.01,.189],[2.23,.71,.13],[-.756,1.296,.13]]);
  w.scatter(86,(x,z,h)=>h>-.124&&(z<1.427||abs(x+1.308)>.33),silverStone,.033,.136);
  meadow(w,195,(x,z,h)=>h>.019);
  return w;
};

function dripstone(w,x,z,anchor,h,r,hanging,paint) {
  const sign=hanging?-1:1;
  const phase=w.rand(0,23),dip=w.rand(-.21,.21)*r;
  surface(w.solid,14,13,(s,t)=>{
    const a=s*TAU;
    const growth=hanging?1.-pow(t,.70):pow(1-t,.62);
    const lip=.78+.24*noise2(phase,t*12,122);
    const ribs=1.+.096*sin(a*6+phase)+.105*cos(a*4+t*2.5)+.081*cos(3*a-t*.44);
    const radius=r*lip*ribs*(.014+growth);
    const pos=[x+radius*cos(a)+dip*t,anchor+sign*h*t,z+radius*.84*sin(a)];
    return {p:pos,c:tone(paint,1.+.12*t+.07*sin(t*9))};
  },mat.limestone,true);
}
paintings[7]=function limestoneGrotto(){
  const w=buildView(7,{
    height:(x,z)=>-.44+.575*smooth(.48,.85,ellipse(x,z,-.05,.26,2.53,2.22))+.058*fnNoise(x*2,z*3),
    ground:(x,z,h)=>tint("564738","a18662",smooth(.0,.16,h)),
    waterTint:["42858a","093f51"],mist:.23,chop:.21,drift:.19,light:[-.89,.51,1.2]
  });
  const arc=(u,v,outer)=>{
    const a=u*Math.PI, x=cos(a), y=sin(a);
    const radius=1.+(outer?.124:0)-.32*v+.052*fnNoise(u*16,v*5,83)+.017*sin(24*a);
    return [2.83*radius*x,.051+3.04*radius*pow(y,.69)+.055*sin(7*a+v*8),.34-2.15*v+.12*cos(7*a+v*4)];
  };
  for(const out of [false,true])surface(w.solid,76,30,(s,t)=>({
    p:arc(s,t,out),c:out?tint("886a4b","ae8f6a",.33+.31*fnNoise(s*14,t*5)+.32*t)
      :tint("a78964","403f44",smooth(.18,.94,t))
  }),mat.limestone);
  for(const v of [0,1])surface(w.solid,76,4,(s,t)=>({
    p:blend3(arc(s,v,false),arc(s,v,true),t),c:tint("ab9273","705944",t)
  }),mat.limestone);
  // Close the shell inside the arch. The darker, fluted rear wall is visible
  // between the columns, including when looking through the entrance from below.
  surface(w.solid,76,29,(u,t)=>{
    const edge=arc(u,1,true);
    const wave=sin(u*81.+t*1.71)+.50*sin(u*147.);
    const p=[edge[0],mix(-.123,edge[1],t),edge[2]-(1-t)*.17+sin(Math.PI*t)*wave*.071];
    return {p,c:tone(tint("2c3842","5b5349",smooth(.14,.96,t)),.97+.091*wave)};
  },mat.limestone);
  // The back of the cave is a weathered limestone outcrop. Join the crest to
  // the arch, keeping the cool, fluted interior behind the new outer strata.
  const mantle=(u,t)=>{
    const section=min(75,floor(u*76));
    const edge=blend3(arc(section/76,1,true),arc((section+1)/76,1,true),u*76-section);
    const base=1-t;
    const y=mix(-.068,edge[1],t);
    const erode=fnNoise(u*18.38,y*1.41,83)+.315*fnNoise(42*u,y*3.18,173);
    const ridge=sin(66*u+.514*sin(2.12*y))+.282*sin(127*u-1.63*y);
    const layer=smooth(-.47,.92,sin(18*y+.95*sin(u*11))+.372*erode);
    const x=edge[0]*(1.+.014*base+.008*base*ridge);
    const depth=.496+.137*erode+.096*ridge+.067*layer-.192*abs(cos(u*Math.PI))**2;
    const z=edge[2]-pow(base,.47)*depth;
    const rock=tint("735e48","bfa078",.51+.18*ridge+.11*layer-.13*erode);
    const moss=smooth(.28,1.067,erode+.432*sin(28*u+y))*(1.-t*.43);
    return {p:[x,y,z],c:tint(rock,"687245",moss*.79)};
  };
  surface(w.solid,152,45,mantle,mat.limestone);
  w.detail(2408,()=>{
    const colors=["957957","ab8e67","887057","806957","806b48"];
    const leaves=["747636","838743","5c6c32","95a74a"];
    for(let i=0;i<27;i++){
      const u=(i+.3)/27.1,v=w.rand(.015,.109);
      const [x,,z]=mantle(u,v).p;
      const height=.223+(i%4===0?.951:.686)*w.seed()+.35*abs(cos(u*TAU));
      const span=w.rand(.139,.339),cz=mix(z,-1.813,.218);
      const p=[x,.478*height-.034,cz];
      crag(w,w.solid,p,[span,height*.54,.229],w.pick(colors),{
        rough:.184,leanZ:.038,flutes:.116,exponent:.594,sides:19,rows:10,m:mat.limestone,
        finish:(v,{t,fold})=>{
          v.p[2]+=.021*sin(t*22.81+.23*fold);
          v.c=tint(v.c,"718234",.57*smooth(.21,.92,fold)*smooth(.58,.92,t));
        }});
      const root=[x,height*.941-.024,cz-.062];
      if(i%4===0)fern(w,root,w.rand(.157,.241),5,leaves,false);
      else grass(w,root,w.rand(.064,.211),w.pick(leaves),10,.074);
    }
    for(const s of [-1,1])for(let k=0;k<8;k++){
      const f=k/7,z=-1.799+1.719*f;
      const x=s*(2.141+.691*f),r=w.rand(.135,.317),h=w.rand(.299,.856);
      const pos=[x,h*.41,z];
      crag(w,w.solid,pos,[r,h*.51,r*1.66],w.pick(colors),
        {flutes:.124,rough:.191,m:mat.limestone,leanX:-.036*s,angle:.22*s});
      const root=shift(pos,.054*s,h*.429,0);
      if(k%3===0)fern(w,root,.231,5,leaves,false);
      else grass(w,root,w.rand(.091,.22),w.pick(leaves),11,.113);
    }
    for(let i=0;i<22;i++){
      const u=w.rand(.108,.84),v=w.rand(.17,.947);
      const q=arc(u,v,true);
      grass(w,shift(q,0,-.038,0),w.rand(.071,.162),w.pick(leaves),12,.066);
    }
  });
  for(let i=0;i<58;i++){
    const u=w.rand(.163,.852),p=arc(u,w.rand(.0,.81),false);
    const len=w.rand(.22,1.21)*(1.-.37*abs(u-.5));
    dripstone(w,p[0],p[2],p[1]+.102,len,w.rand(.081,.244),true,w.pick(["c3a47c","d3b38a","a78053","cfb084"]));
  }
  for(let i=0;i<27;i++) {
    const x=w.rand(-1.91,1.8),z=w.rand(-1.81,-1.25);
    dripstone(w,x,z,-.092,w.rand(.67,2.0),w.rand(.134,.372),false,w.pick(["61534a","7e654f","574f4d"]));
  }
  for(let i=0;i<26;i++){
    const x=w.rand(1.39,2.32),z=w.rand(-.72,.96);
    const h=1.13+(x-1.4)*.94+.23*sin(z*4.);
    dripstone(w,x,z,-.09,h,.246,false,w.pick(["a8825e","ae8a5e","c29e6a"]));
  }
  for(const [x,z,h,r] of [[-.68,.85,1.42,.31],[-.98,.59,.84,.22],[-1.26,.72,.58,.19],
    [-.41,.97,.52,.12],[.52,1.46,.74,.21],[.71,1.36,.37,.15],[-1.98,-.11,1.23,.26],[-1.85,.40,.67,.15]]) {
    dripstone(w,x,z,-.176,h,r,false,"c4a076");
    for(let i=0;i<7;i++)dripstone(w,x+w.rand(-.38,.38),z+w.rand(-.27,.19),-.124,h*w.rand(.17,.54),r*.49,false,"b6915c");
  }
  for(let j=0;j<6;j++){
    const y=.28+.24*j;
    const shelf=(s,t)=>{
      const a=.33+s*1.78;
      return [2.21-(.90-j*.069)*sin(a)+.16*t,y-.087*t+.088*cos(2*a),-.116+.84*cos(a)];
    };
    surface(w.solid,34,4,(s,t)=>({p:shelf(s,t),c:tint("e5bf80","926b41",t)}),mat.limestone);
    for(let i=0;i<31;i++){
      const p=shelf(i/30,.04);
      dripstone(w,p[0],p[2],p[1]+.018,w.rand(.16,.43),w.rand(.027,.071),true,w.pick(["cfb483","c2a67c","debd8b"]));
    }
  }
  w.stonesAt([[-1.54,1.55,.193],[-2.07,1.10,.164],[1.45,1.51,.191],[1.96,1.04,.175]]);
  w.scatter(103,(x,z,h)=>h>-.177,["826b54","ad835b","bfad91"],.037,.194);
  meadow(w,47,(x,z,h)=>x< -1.65 && z>.6 && h>.044,["63712f","86812e"],.043,.114);
  const bat=flyer(w,"bat",[0,0,0],.344,(t,g)=>[sin(.94*t)*.86,1.553+.251*sin(1.83*t)+g*.25,.051+.383*cos(t*.94)]);
  w.focus(0,1.56,.05,3.22);w.follow=bat;
  const bead=w.actor([0,2.31,0],(self,t)=>{
    const u=(t*.45)%1;
    if(u<.13 && self.fell){w.ripple(.144,.46,.72);self.fell=false;}
    if(u>.95)self.fell=true;
    self.p=[.144,1.88*(1.-u*u),.46];
  });
  ellipsoid(bead.mesh,ORIGIN,[.014,.035,.015],"ede4bb",mat.foam,0,7,4);
  w.onStir.push(()=>w.ripple(.19,.46));
  return w;
};
