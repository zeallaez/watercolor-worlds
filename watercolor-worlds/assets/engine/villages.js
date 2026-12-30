"use strict";

// Architectural details use metres in the same little stage as the landscapes.
// Radius profiles here are interpolated in order of height, including eaves.
function lathe(m,origin,profile,c,material,segments=32,detail=null,start=0,arc=TAU){
  surface(m,segments,profile.length-1,(s,t,i,j)=>{
    const a=start+arc*s,[h,r,rz=r,offset=0]=profile[j];
    const vertex={p:shift(origin,r*cos(a),h,rz*sin(a)+offset),c};
    if(detail)detail(vertex,a,j,t);
    return vertex;
  },material,arc===TAU);
}
paintings[16]=function sandstoneSanctuary(){
  const w=buildView(16,{
    height:(x,z)=>.109+.18*smooth(1.416,-.134,z)+.039*fnNoise(x*2.6,z*2.89),
    ground:(x,z,h)=>tint("a7724c","c79c62",noise2(x*3.,z*2.,51)),mud:"926a46",mist:.218,
    light:[-.743,1.155,.793],sunset:[1.104,.416,.856]
  });
  const x0=-.216;
  const top=x=>3.98-.213*x*x+.091*sin(x*3.17)+.079*fnNoise(x*6.,0.,189);
  const niche=(x,y,cx,cy,r,h)=>{
    const dx=(x-cx)/r,d=max(0,y-cy-h+r)/r;
    return max(hypot(dx,d),(cy-y)/.109);
  };
  const small=[[1.743,1.04,.34,1.44],[2.302,.767,.141,.613],[2.291,1.536,.154,.366],
    [-2.211,.77,.27,.974],[1.396,2.59,.179,.436],[1.898,2.52,.153,.356]];
  const wall=(x,y)=>{
    const bowl=niche(x,y,x0,.519,1.498,3.241);
    const strata=fnNoise(x*1.84,y*13.87+x*.345,124);
    const chips=fnNoise(x*14.16,y*24.14,251);
    const fracture=.017*fnNoise(x*2.29,y*3.8,345)+.029*strata+.015*chips;
    const outside=smooth(.72,1.023,bowl);
    let h=.123-1.014*(1.-outside)+(.16+.84*outside)*fracture;
    h+=.104*outside*fnNoise(x*1.77,y*2.52,137);
    h-=.083*outside*smooth(.47,.98,fnNoise(x*1.49,y*9.606,148)+strata*.36);
    let recess=0;
    for(const [cx,cy,r,height] of small)recess=max(recess,1.-smooth(.746,1.042,niche(x,y,cx,cy,r,height)));
    h-=.436*recess;
    const bed=sin(22.71*y+.91*sin(x*.51)+x*1.21);
    const col=tint("886448","d4b78e",.61+bed*.052+.137*strata+.069*chips);
    return {z:h,c:tone(col,.716+.284*smooth(.61,1.03,bowl)-recess*.16),bowl};
  };
  const front=(u,v)=>{
    const x=(u-.5)*5.295;
    const y=.037+top(x)*v,face=wall(x,y);
    return {p:[x, y,face.z],c:face.c};
  };
  const back=(u,v)=>{
    const x0=(u-.5)*5.295;
    const x=x0*(.922-.143*v**2+.021*sin(9*v)+.008*cos(v*21));
    const y=.037+(top(x0)-.265-.145*cos(u*7))*v;
    // Dipping beds cut across harder ribs where the cliff turns away from the niche.
    const bed=y+.091*sin(x*1.66)+.033*fnNoise(x*3.71,y*2.11,107);
    const line=sin(12.41*bed)+.37*sin(21.8*bed+1.92);
    const ledge=.528*smooth(-.551,.528,line)+.252*sin(12.4*bed)+.22*fnNoise(x*5.19,y*14.1);
    const rib=fnNoise(x*3.318+sin(3*y)*.11,y*.56,411)+.37*fnNoise(x*9.28,y*1.222);
    const z=-1.703+.674*smooth(1.349,2.682,abs(x))+.218*smooth(.87,1,v)
      -.21*(1-v)**2-.101*ledge-.14*rib+.063*sin(2.734*x+y);
    return {p:[x,y,z],c:tone(tint("9d6a43","d4a571",.36+.28*ledge+.132*rib),.89+.11*v)};
  };
  surface(w.solid,173,133,front,mat.limestone);
  aureole(w,wall,x0);
  surface(w.solid,173,133,back,mat.limestone);
  for(const edge of [0,1,2]){
    surface(w.solid,edge===2?173:133,22,(u,v)=>{
      const a=edge===2?[u,1]:[edge,u];
      const p=blend3(front(...a).p,back(...a).p,v);
      p[edge===2?1:0]+=(edge===0?-1:1)*sin(v*Math.PI)*(.227+.067*fnNoise(11*u,v*3));
      return {p,c:tint("9b6239","deae73",noise2(p[0]*1.2+p[2],p[1]*8.6))};
    },mat.limestone);
  }
  for(let j=0;j<4;j++){
    const q=[x0,.333+j*.068,.095];
    box(w.solid,q,[3.26-j*.098,.134,1.594-j*.144],j%2?"bb9268":"bc8651",mat.stonework);
  }
  carvedFigure(w,[x0,.586,-.155],1.005);
  for(const door of small)attendant(w,door);
  for(const side of [-1,1])for(let i=0;i<19;i++){
    const x=side*w.rand(2.451,2.71),z=w.rand(-.978,.463),r=w.rand(.185,.42),y=w.rand(.193,1.131);
    w.rock(x,z,[r,y,r],"ad7548",{y:y*.82,m:mat.limestone,rough:.238});
  }
  for(let j=0;j<44;j++){
    const x=w.rand(-2.29,2.22),p=[x,top(x)-.014,w.rand(-.491,-.099)];
    grass(w,p,w.rand(.074,.229),w.pick(["8c7436","69612d","aa903d"]),9,.056);
  }
  w.detail(2288,()=>{
    const sand=["ba8752","a46b44","b97e4d","cf9c63","b88758"];
    // Fallen beds are wider at the foot. A few tufts take hold at the breaks.
    for(const [x,z,h,r] of [[-2.15,-1.226,1.43,.37],[-1.816,-1.434,2.094,.349],
      [-1.426,-1.706,1.234,.441],[-.918,-1.851,.489,.39],[-.257,-1.912,.71,.42],
      [.604,-1.8,1.16,.68],[1.28,-1.635,1.91,.359],[1.772,-1.478,2.57,.323],
      [2.121,-1.296,1.95,.297],[2.385,-.981,1.412,.262]]) {
      const layers=Math.ceil(2.86*h);
      let base=.004;
      for(let k=0;k<layers;k++){
        const f=k/layers,dx=w.rand(-.076,.076);
        const span=r*(1-.361*f),rh=(.542+.14*w.rand())*h/layers;
        const cz=z+.123*f;
        w.rock(x+dx,cz,[span,rh,span*.625],w.pick(sand),
          {y:base+.63*rh,exponent:.52,rough:.194,m:mat.limestone,angle:.067*x,cover:false});
        if(k===layers-1 || (k%3===1 && w.seed()<.69)){
          grass(w,[x+dx,base+1.36*rh,cz-span*(k===layers-1?.273:.529)],w.rand(.103,.268),
            w.pick(["9c853c","756f37","8c7234"]),13,.077);
        }
        base+=h/layers;
      }
    }
    for(let i=0;i<64;i++) {
      const x=w.rand(-1.851,1.88),z=-2.019+.113*x*x+w.rand(-.208,.154);
      const r=w.rand(.027,.128);
      w.rock(x,z,[r*1.38,r*.69,r],w.pick(sand),{exponent:.62,m:mat.limestone,cover:false,rows:4,sides:8});
      if(i%3===0)grass(w,w.at(x,z+.049),w.rand(.059,.229),w.pick(["aba055","8e8035","757347"]),9,.053);
    }
  });
  const y=w.rock(-1.712,1.112,[.451,.314,.347],"876653",{m:mat.limestone});
  const pigeon=[-1.712,y-.014,1.112];
  courtyardBird(w,pigeon);
  w.stonesAt([[-1.086,1.476,.181],[1.342,1.391,.2],[1.71,1.011,.186],[.042,1.763,.169]],
    ["987657","95643e","b88556","b28c6d"]);
  w.scatter(117,(x,z)=>(z>.741 && ellipse(x,z,.443,1.658,.587,.436)>.888) || abs(x)>1.834,
    ["b78958","b7875a","bb9a7b","c3966a","94623d"],.037,.194);
  meadow(w,204,(x,z)=>z>.73&&abs(x)>.533,["6e7834","b28131","9d8336"],.083,.263);
  wildflowers(w,173,(x,z)=>z>.881 && x<1.513,["eee5cb","f2c047","eed9d7","c78c97"],1.026);
  return w;
};

// Hip and gable roofs share a curved elevation. Rounded tiles are independent
// strips, including the end caps and shadows beneath the eaves.
function slateCanopy(w,center,rx,rz,rise,hip,spacing=.067,uplift=.1) {
  const m=w.solid, ridge=rx-hip;
  const slate=["43484f","54575c","53535a","4a4e57","686669","51545b"];
  const path=(side,sign,u,v,dy=0)=>{
    const k=u*2-1;
    const y=rise*(.69*v+.31*v*v)+uplift*pow(abs(k),4)*(1.-v)+dy;
    return side===0?shift(center,k*(rx-hip*v),y,sign*rz*(1.-v)):
      shift(center,sign*(rx-hip*v),y,k*rz*(1.-v));
  };
  for(const sign of [-1,1]){
    for(const side of [0,1]) {
      if(side===1 && hip<.001)continue;
      const point=(u,v,y)=>path(side,sign,u,v,y);
      const n=max(9,Math.round((side===0?rx:rz)*2/spacing));
      for(const h of [0,-.061])surface(m,n,10,(u,v,i,j)=>({
        p:point(u,v,h),c:h?"54362a":tone(slate[i%6],.87+.117*(j%2))
      }),h?mat.wood:mat.tile);
      for(let j=0;j<n;j++){
        const f=(j+.5)/n;
        const roofline=Array.from({length:10},(_,i)=>point(f,i/9,.005));
        const col=w.pick(slate);
        line(m,roofline,roofline.map((q,i)=>spacing*(side===0?.231:.212)*(1.-(side===0?.17:.92)*i/9)),col,mat.tile,5);
        const tip=point(f,0,-.024);
        const tipBack=point(f,.037,-.024);
        rod(m,tip,tipBack,spacing*.31,w.pick(["7f7364","555255","615650"]),mat.tile,8);
        const beam=point(f,.17,-.089);
        if(j%2===0) {
          rod(m,point(f,.046,-.071),beam,.016,"93573a",mat.wood,5);
        }
      }
      for(let i=1;i<13;i++){
        const seam=Array.from({length:21},(_,k)=>point(k/20,i/13,.006));
        line(m,seam,.0051,"8b8178",mat.tile,4);
      }
      const gutter=Array.from({length:25},(_,i)=>point(i/24,.008,-.05));
      line(m,gutter,.022,"69605a",mat.tile,6);
    }
    for(let j=0;j<=1;j++){
      const a=Array.from({length:16},(_,i)=>path(0,sign,j,i/15,.028));
      line(m,a,.041,"656568",mat.tile,7);
    }
  }
  const left=shift(center,-ridge,rise+.046,0),right=shift(center,ridge,rise+.046,0);
  rod(m,left,right,.056,"706b65",mat.tile,8);
  for(const sign of [-1,1]){
    const end=shift(center,sign*ridge,rise+.039,0);
    line(m,[end,shift(end,sign*.079,.029,0),shift(end,sign*.124,.117,0),shift(end,sign*.104,.149,0)],
      [.055,.056,.034,.012],"736e6a",mat.tile,8);
  }
}
function lantern(w,p,s){
  const m=w.solid;
  const q=shift(p,0,-.163*s,0);
  w.lamps.push([...q,-s]);
  rod(m,p,q,.006,"704b2c",mat.wood,5);
  ellipsoid(m,q,scale([.108,.145,.108],s),"bd2b1b",mat.lantern,0,15,9);
  for(const sign of [-1,1]){
    const c=shift(q,0,sign*.134*s,0);
    rod(m,c,shift(c,0,-sign*.027*s,0),.068*s,"8b4921",mat.wood,12);
  }
  for(let j=0;j<8;j++){
    const a=j*TAU/8;
    const rib=Array.from({length:7},(_,i)=>{
      const b=(i/6-.5)*2.12;
      return polar(q,a,.146*s*sin(b),.109*s*cos(b));
    });
    line(m,rib,.0033,"991f13",mat.cloth,3);
  }
  const end=shift(q,0,-.136*s,0);
  line(w.green,[end,shift(end,.002,-.047*s,0),shift(end,.016,-.108*s,.007)],
    [.009,.018,.011],"b1351b",mat.cloth,7,.21);
}
function brackets(w,p,s){
  const m=w.solid;
  for(let j=0;j<3;j++){
    const y=j*.092*s;
    const len=.197+.113*j;
    box(m,shift(p,0,y,0),scale([.136,.063,.133],s),"6b2e1e",mat.wood);
    for(let k=0;k<2;k++){
      const a=k*Math.PI*.5;
      const left=shift(p,0,y+.026*s,0);
      const reach=t=>add(left,spinY([t*len*s,.055*pow(abs(t*2),2)*s,0],a));
      const path=Array.from({length:7},(_,i)=>reach(i/6-.5));
      line(m,path,.036*s,j%2?"904229":"79341e",mat.wood,4);
      for(const d of [-1,1])box(m,reach(.486*d),scale([.081,.054,.078],s),"a05332",mat.wood);
    }
  }
}
function stonePillar(w,x,z) {
  const m=w.solid,foot=w.at(x,z,-.049);
  const levels=[[0,.246],[.107,.243],[.14,.224],[.168,.197],[.229,.218],
    [.264,.221],[.291,.179],[.336,.136],[.371,.161],[.42,.153],[.443,.135],
    [1.276,.135],[1.296,.161],[1.351,.161],[1.369,.21],[1.42,.221],[1.517,.091],
    [1.55,.095],[1.583,.052],[1.641,.036],[1.66,.005]];
  lathe(m,foot,levels,"b5a388",mat.stonework,8,(v,a,j)=>{v.c=tone("aea18b",j%3===0?.77:1.076);},Math.PI/8);
  for(let j=0;j<8;j++){
    const a=TAU*j/8;
    const base=polar(foot,a,.53,.126);
    box(m,shift(base,0,.336,0),[.071,.642,.0031],"978367",mat.stonework,Math.PI/2-a);
    for(let k=0;k<13;k++){
      const p=shift(base,0,.068+k*.044,0);
      rod(m,polar(p,a+1.57,0,.019),polar(p,a-1.57,.002,.019),.0041,"645747",mat.stonework,4);
    }
    ellipsoid(m,polar(foot,a,.287,.173),[.053,.079,.041],"bbae94",mat.stonework,Math.PI/2-a,8,5);
  }
  w.cover(x,z,.268);
}
paintings[17]=function oldMonastery(){
  const w=buildView(17,{
    height:(x,z)=>.159+.156*smooth(1.096,-.116,z)+.023*fnNoise(x*2,z*3),
    ground:(x,z,h)=>tint("8c7860","b3966e",noise2(x*3,z*2.4,71)),mud:"87603d",
    light:[-.713,.868,1.059],mist:.316
  });
  const m=w.solid,cen=[0,.49,-.531],stone=["998d78","9b8973","b39e81","a69279"];
  for(let i=0;i<3;i++){
    const y=.351+i*.119;
    box(m,[0,y,-.522],[4.236-.111*i,.132,2.164-i*.043],w.pick(stone),mat.stonework);
  }
  for(let i=0;i<6;i++){
    const z=1.39-i*.147,y=.209+i*.072;
    for(let k=0;k<4;k++)box(m,[(k-1.5)*.425,y,z],[.418,.112,.176],w.pick(stone),mat.stonework);
  }
  for(const d of [-1,1]){
    const base=[d*.908,.212,1.521];
    rod(m,base,[d*.908,.629,.575],.089,"a59782",mat.stonework,4);
  }
  const hall=[0,1.217,-.648];
  box(m,hall,[3.417,1.15,1.395],"d1b386",mat.plaster);
  for(const y of [.732,1.643,1.832]){
    box(m,[0,y,-.638],[3.56,.079,1.506],"763625",mat.wood);
    box(m,[0,y+.057,-.637],[3.572,.028,1.537],"994426",mat.wood);
  }
  for(let i=0;i<=7;i++){
    const x=(i-3.5)*.504;
    for(const z of [.207,-1.427]){
      const foot=[x,.652,z];
      rod(m,foot,shift(foot,0,.072,0),.096,"897c68",mat.stonework,10);
      rod(m,shift(foot,0,.071,0),shift(foot,0,1.086,0),.061,"813222",mat.wood,12,.052);
      brackets(w,shift(foot,0,1.041,0),.965);
    }
  }
  for(const x of [-1.772,1.772]){
    for(const z of [-.863,-.326]){
      rod(m,[x,.642,z],[x,1.734,z],.061,"85351e",mat.wood,11,.052);
      brackets(w,[x,1.694,z],.966);
    }
  }
  for(let j=0;j<6;j++){
    const x=(j-2.5)*.242;
    box(m,[x,1.164,.097],[.237,1.027,.044],"743422");
    box(m,[x,1.371,.124],[.19,.471,.022],"392920",mat.wood);
    box(m,[x,.89,.126],[.183,.348,.027],"974c2b",mat.wood);
    for(let k=0;k<5;k++)box(m,[x+(k-2)*.034,1.377,.146],[.009,.487,.014],"9c542e");
    for(let k=0;k<10;k++)box(m,[x,1.161+k*.046,.147],[.196,.009,.014],"a75a37");
    for(const s of [-1,1])box(m,[x+s*.087,.892,.142],[.013,.364,.014],"632b1a");
    if(j===2 || j===3)ellipsoid(m,[x*.42,1.112,.172],[.029,.033,.021],"b18342",mat.wood,0,9,6);
  }
  // Rear elevation, seen between the trunks when the sheet is turned.
  // Leave two bays as lime plaster so the lattice catches the eye quietly.
  for(const sign of [-1,1]){
    for(const d of [1,2]){
      const x=.504*sign*d,h=d===1?.469:.418;
      box(m,[x,1.266,-1.366],[.431,h,.044],"382827");
      for(let j=-4;j<=4;j++) {
        box(m,[x+.044*j,1.266,-1.395],[.013,h+.015,.022],"89452b");
      }
      for(const edge of [-1,1]){
        box(m,[x,1.266+edge*h*.497,-1.389],[.459,.033,.079],"753420");
        box(m,[x+.203*edge,1.266,-1.393],[.027,h,.048],"7e3621");
        box(m,[x,1.266+edge*h*.307,-1.406],[.419,.015,.012],"a85631");
      }
      box(m,[x,1.23-h*.5,-1.409],[.454,.04,.129],"7b4125");
    }
    const leaf=sign*.108;
    box(m,[leaf,1.146,-1.372],[.211,.888,.041],"692b1e");
    for(let j=-2;j<=2;j++)box(m,[leaf+j*.04,1.142,-1.402],[.038,.849,.018],j%2?"88341f":"8d3821");
    for(const h of [.749,1.16,1.54])box(m,[leaf,h,-1.42],[.21,.029,.026],"612f22");
    const ring=[.041*sign,1.151,-1.449];
    ellipsoid(m,shift(ring,0,.024,0),[.021,.021,.018],"caa251",mat.wood,0,8,5);
    line(m,Array.from({length:15},(_,k)=>shift(ring,.024*cos(TAU*k/14),.032*sin(TAU*k/14),-.009)),
      .0049,"bc8b3a",mat.wood,5);
  }
  w.detail(4130,()=>{
    for(let j=0;j<3;j++){
      for(let i=-5;i<=5;i++) {
        const x=i*(.377-.0085*j);
        box(m,[x,.35+.119*j,-1.614+.0215*j],[.371-.0085*j,.111,.059],
          w.pick(stone),mat.stonework);
      }
    }
    for(const side of [-1,1]){
      for(let j=0;j<6;j++){
        const x=side*(.622+j*.185),z=-1.824+w.rand(-.081,.021);
        bush(w,x,z,.193+w.rand(-.062,.086),w.pick(["818435","837726","626c32","81743c"]));
      }
      for(let k=0;k<22;k++){
        const x=side*w.rand(.27,1.553),z=w.rand(-2.106,-1.654);
        if(w.radius(x,z)<.967)inkLeaf(w.green,w.at(x,z,.013),.074,
          w.pick(["d78e18","edb826","e99b35"]),w.rand(0,TAU),.091,.042,3);
      }
    }
  });
  for(const z of [-1.477,.252]){
    box(m,[0,1.93,z],[3.971,.063,.191],"69331f");
    box(m,[0,1.997,z],[4.004,.067,.251],"833a23");
  }
  slateCanopy(w,[0,2.014,-.601],2.253,1.384,.738,.889,.064,.113);
  stonePillar(w,1.433,.91);
  w.cover(0,-.546,2.39,1.399);
  w.cover(0,.741,1.19,.877);
  const gable=sign=>({axis:"x",sign,span:2.786,
    at:y=>{
      // Keep the trunks round beside the plinth. Only the outer tips
      // need to turn away from the eave or grow over the ridge.
      if(y<1.43)return 2.166-.253*smooth(.61,1.04,y);
      const eave=1.913+.491*smooth(1.43,1.887,y);
      return max(1.623,eave-1.187*max(0,y-2.166))*(1.-smooth(2.927,3.373,y));
    }});
  guideGrove(w,[gable(1)],()=>{
    broadleaf(w,2.496,-.442,3.093,["e79c23","db7b1d","f2ae26","e8a431"],{
      lean:.081,spread:.252,amount:14,leaf:.146
    });
  });
  guideGrove(w,[gable(-1)],()=>{
    const p=w.at(-2.429,.111,-.048);
    const tree=[p,[-2.474,.581,.117],[-2.463,1.112,.083],[-2.573,1.968,.095],[-2.536,2.329,-.193],
      [-2.415,2.499,-.263],[-2.342,2.823,-.487],[-2.163,3.113,-.718]];
    const stem=timber(w.green,tree,[.165,.139,.117,.102,.084,.078,.061,.041],"664334",
      {old:true,steps:9,grooves:1.17});
    w.cover(p[0],p[2],.231);
    for(let j=0;j<6;j++){
      const a=2.39*j,end=polar(p,a,0,.327+.067*sin(j*4));
      end[1]=w.y(end[0],end[2])-.031;
      const knee=shift(blend3(p,end,.56),0,.116,.017);
      timber(w.green,[bud(stem,.15+.039*cos(a+.68)).p,knee,end],[.064,.047,.007],"694637",{parent:stem,steps:5});
    }
    for(let i=0;i<9;i++){
      const a=i*2.44,head=polar(tree[i<3?4:7],a,w.rand(.091,.38),w.rand(.27,.701));
      const joint=bud(stem,[.391,.466,.541,.647,.714,.817,.885,.946,1][i]),base=joint.p;
      if(i<3)head[0]=min(head[0],-2.428);
      const elbow=i===8?add(base,scale(joint.dir,.069)):shift(blend3(base,head,.423),-.063,-.044,.027);
      const mid=shift(blend3(base,head,.681),-.089,.053,.017);
      const r=min(.049,joint.r*(i===8?.965:.657));
      const axis=timber(w.green,[base,elbow,mid,head],[r,.798*r,r*.507,r*.227],"5f4230",
        {parent:stem,steps:5});
      pinePad(w,bud(axis,1),.486,w.pick(["677333","3b492b","4d602b"]));
    }
  });
  w.stonesAt([[-1.476,1.138,.172],[-.946,1.606,.16],[.901,1.718,.148],[1.91,1.059,.156]],stone);
  w.scatter(117,(x,z,h)=>abs(x)>1.51 && z>-.134,stone,.023,.197);
  meadow(w,219,(x,z,y)=>abs(x)>1.21,["667134","8c7c30","976226"],.045,.233);
  // Seat each fallen fan on the actual tread or soil. Discard a blade
  // whose span would go through a riser, vessel or the eave overhead.
  const yard=walkingSurface(w,-1.69,.177,2.43,2.199);
  const scatter=w.green;
  for(let i=0;i<163;i++){
    const x=w.rand(-1.37,2.076),z=w.rand(.43,1.831),y=yard(x,z);
    if(y>.696 || w.radius(x,z)>.947 || ellipse(x,z,-.251,1.738,.237,.142)<1)continue;
    const start=scatter.count,length=w.rand(.067,.117),p=[x,y,z];
    const q=polar(p,w.rand(0,TAU),0,length);
    maidenhairLeaf({canopy:scatter},p,q,length*.419,w.pick(["d99429","daa726","d9ac46","c88329"]),.002,.016,0,0);
    const a=scatter.data;
    for(let j=start*STRIDE;j<scatter.count*STRIDE;j+=STRIDE){
      const ground=yard(a[j],a[j+2]);
      if(abs(ground-y)>.026){scatter.count=start;break;}
      a[j+1]=ground+.0021+.24*(a[j+1]-y)+.003;
    }
  }
  falling(w,[1.779,3.051,.554],24,.093,["eca623","cc7023","dda329"],1.286,2.81);
  const bird=w.at(-.297,1.721,.017);
  courtyardBird(w,bird,true);
  return w;
};

function archedBridge(w,z0,width){
  const m=w.solid;
  const reach=1.86;
  const hump=x=>1.376-.296*x*x;
  const vault=x=>.039+.992*sqrt(max(.00001,1.-(x/1.056)**2));
  const lower=x=>abs(x)<1.056?vault(x):-.055;
  const masonry=["898983","a09884","a6a18d","a79578","837d70"];
  for(const sign of [-1,1]){
    const z=z0+sign*width*.5;
    surface(m,126,12,(u,v)=>{
      const x=(u-.5)*reach*2;
      const y=mix(lower(x),hump(x),v);
      return {p:[x,y,z],c:tint("77705d","b3a786",.56*v+.172*fnNoise(x*8,v*2))};
    },mat.stonework);
    const arch=(a,depth,front=.031)=>[(1.056+depth)*cos(a),.039+(.992+depth)*sin(a),z+front*sign];
    for(let i=0;i<21;i++){
      const a=i/21*Math.PI+.003,b=(i+1)/21*Math.PI-.003;
      const r=i===10?.181:.131;
      const p=arch(a,0),q=arch(b,0);
      const color=w.pick(masonry);
      m.quad(p,q,arch(b,r),arch(a,r),color,mat.stonework);
      m.quad(arch(a,0,0),arch(b,0,0),q,p,tone(color,.78),mat.stonework);
      m.quad(arch(a,r,0),arch(b,r,0),arch(b,r),arch(a,r),tone(color,1.18),mat.stonework);
      rod(m,p,arch(a,r),.006,"695b43",mat.stonework,4);
    }
    const cap=x=>[x,hump(x)+.013,z];
    const stone=x=>[x,hump(x)+.266,z];
    for(let i=0;i<8;i++){
      const x=-reach+i*reach/4,n=x+reach/4;
      m.quad(cap(x),cap(n),stone(n),stone(x),w.pick(masonry),mat.stonework);
      rod(m,stone(x),stone(n),.033,"b4a390",mat.stonework,6);
      rod(m,cap(x),cap(n),.026,"7d7769",mat.stonework,6);
    }
    for(let i=0;i<=8;i+=2){
      const x=-reach+i*reach/4;
      const post=cap(x);
      box(m,shift(post,0,.173,0),[.089,.412,.09],"988b74",mat.stonework);
      box(m,shift(post,0,.39,0),[.098,.047,.103],"b6a991",mat.stonework);
      ellipsoid(m,shift(post,0,.44,0),[.052,.063,.052],"b0a287",mat.stonework,0,8,5);
    }
    for(let j=0;j<37;j++){
      const x=w.pick([-1,1])*w.rand(.596,1.548);
      const p=shift(cap(x),0,.01,sign*.05);
      const len=w.rand(.106,.40);
      const tip=shift(p,.096,-len,.014);
      const vine=quadraticBezier(p,shift(p,.073,-.053,.021*sign),tip,6);
      line(w.green,vine,.006,"505727",mat.frond,4);
      for(let i=0;i<6;i++)blade(w.green,vine[i],shift(vine[i],(i%2?1:-1)*.061,-.041,.02),.019,w.pick(["5d732c","909048","606e39"]),.014,0,.24);
    }
  }
  for(const f of [hump,lower])surface(m,98,6,(u,v)=>{
    const x=reach*(2*u-1);
    return {p:[x,f(x),z0+width*(v-.5)],c:f===hump?"b5ac98":"767263"};
  },mat.stonework);
  for(const sign of [-1,1]){
    for(let i=0;i<14;i++){
      const x=sign*(i+.5)*reach/14;
      const height=hump(x)+.022;
      box(m,[x,height,z0],[reach/14,.066,width-.038],w.pick(masonry),mat.stonework);
    }
  }
}
function canalHome(w,x,z,s,h) {
  const m=w.solid;
  const side=x<0?1:-1;
  box(m,[x,.248,z],[1.166*s,.399,1.131*s],"847f70",mat.stonework);
  box(m,[x,.422+h/2,z],[1.077*s,h,1.037*s],"e4dfce",mat.plaster);
  const ridge=.42*s,top=[x,.413+h,z];
  for(const d of [-1,1]) {
    const gable=shift(top,d*.536*s,0,0);
    m.tri(shift(gable,0,-.027,.516*s),shift(gable,0,-.027,-.516*s),shift(gable,0,ridge,0),"d4cfbd",mat.plaster);
  }
  slateCanopy(w,top,.677*s,.694*s,ridge,0,.059,.063);
  function grid(x1,y1,z1,a,run,height) {
    const p=[x1,y1,z1];
    const local=(u,v,d)=>add(p,spinY([u,v,d],a));
    box(m,p,[run,height,.033],"3e3024",mat.wood,a);
    for(let j=-3;j<=3;j++){
      box(m,local(run*j/6,0,.027),[.014,height,.013],"7d5437",mat.wood,a);
    }
    for(let k=-2;k<=2;k++)box(m,local(0,height*k/4,.029),[run,.017,.016],"744528",mat.wood,a);
    box(m,local(0,-height/2,.032),[run+.043,.04,.061],"523521",mat.wood,a);
  }
  for(const d of [-1,1])grid(x+d*.256*s,.379+h*.68,z+.519*s,0,.264*s,.338*s);
  grid(x+side*.541*s,.378+h*.678,z,side*Math.PI/2,.351*s,.411*s);
  grid(x-.113*side*s,.441+h*.633,z-.526*s,Math.PI,.452*s,.321*s);
  // A recessed round wooden lattice under the blank end of each gable.
  const moon=[x-side*.546*s,.42+.611*h,z],r=.217*s;
  const disk=(y,span=0,depth=.029)=>shift(moon,-side*depth,y,span);
  const ring=(radius,depth)=>Array.from({length:29},(_,i)=>disk(radius*cos(TAU*i/28),radius*sin(TAU*i/28),depth));
  const points=ring(r,.014);
  for(let i=1;i<points.length;i++)m.tri(disk(0,0,.014),points[i-1],points[i],"463a30",mat.wood);
  line(m,ring(r,.033),.021,"574234",mat.wood,6);
  line(m,ring(r*.813,.037),.007,"90714a",mat.wood,5);
  for(let k=-2;k<=2;k++){
    const d=k*r*.302,e=sqrt(r*r-d*d)*.938;
    rod(m,disk(-e,d,.04),disk(e,d,.04),.008,"956842",mat.wood,5);
    if(k%2===0)rod(m,disk(d,-e,.042),disk(d,e,.042),.009,"835b3f",mat.wood,5);
  }
  w.detail(side<0?1700:1701,()=>{
    const stone=["827964","a3977f","928773","b1a487","78705b"];
    for(let k=0;k<5;k++){
      for(let j=0;j<2;j++){
        box(m,[x+(k-2)*.222*s,.489+j*.102,z-.534*s],[.213*s,.098,.036],w.pick(stone),mat.stonework);
        box(m,[x-side*.546*s,.489+j*.102,z+(k-2)*.205*s],[.054,.096,.198*s],w.pick(stone),mat.stonework);
      }
    }
    const a=w.at(x+side*.404*s,z-.627*s,-.022);
    const vine=Array.from({length:12},(_,i)=>[a[0]+.039*sin(i*1.29),mix(a[1],h*.69+.356,i/11),z-.565*s]);
    line(w.green,vine,vine.map((p,i)=>.016-i*.0011),"725635",mat.trunk,5);
    for(const [i,p] of vine.entries()){
      const dx=i%2?1:-1;
      const b=shift(p,.078*s*dx,.091,-.02);
      rod(w.green,p,b,.005,"546634",mat.leaf,4);
      for(let k=-1;k<=1;k++)blade(w.green,b,shift(b,dx*(.061+.041*k),.081*k,-.051),.041,
        w.pick(["586f3c","697d36","6b8239"]),.025,-.17,.133);
    }
  });
  box(m,[x+.136*side,.728,z+.521*s],[.314*s,.608,.043],"614230",mat.wood);
  for(const u of [-1,1])box(m,[x+.136*side+.081*s*u,.726,z+.546*s],[.129*s,.532,.019],"835038",mat.wood);
  for(let i=0;i<3;i++) {
    for(let j=0;j<4;j++){
      box(m,[x+side*.582*s,.123+i*.126,z+(j-1.5)*.267*s],[.052,.118,.252*s],
        w.pick(["86785d","ae9a79","90826d"]),mat.stonework);
    }
  }
  lantern(w,[x+side*.613*s,.379+h,z+.431*s],.961*s);
  w.cover(x,z,s*.855,s*.798);
}

function canalBlossoms(w){
  const origin=w.at(-1.731,-.947,-.046);
  const wood=w.green;
  const main=[origin,[-1.777,.792,-.934],[-1.611,1.255,-.927],[-1.807,1.73,-.912],
    [-1.712,2.117,-.923],[-1.421,2.417,-.817],[-1.378,2.671,-.911],[-1.131,2.878,-.854]];
  const trunk=timber(wood,main,[.152,.141,.126,.111,.093,.071,.055,.013],"56402e",{old:true});
  const studies=[
    [3,[-1.994,1.98,-.742],[-2.436,2.161,-.671],[-2.653,2.366,-.779]],
    [4,[-1.921,2.336,-1.192],[-2.013,2.659,-1.091],[-2.328,2.826,-1.021]],
    [5,[-1.331,2.426,-.631],[-.992,2.521,-.464],[-.496,2.39,-.448]],
    [5,[-1.352,2.798,-1.132],[-1.726,3.003,-1.026],[-1.651,3.224,-1.133]],
    [6,[-1.056,2.743,-.798],[-.736,2.892,-.733],[-.352,2.951,-.471]],
    [6,[-1.538,2.61,-.729],[-1.779,2.702,-.59],[-2.09,2.791,-.437]],
    [4,[-1.455,2.318,-1.411],[-1.581,2.698,-1.484],[-1.326,2.874,-1.422]],
    [7,[-1.064,2.967,-.834],[-1.056,3.142,-.751],[-.827,3.369,-.668]]
  ];
  const petals=["dd7a81","e88786","c35162","f4a69b","eba3a3"];
  for(const [i,[index,elbow,fork,end]] of studies.entries()){
    const node=bud(trunk,(index+[-.143,-.189,-.399,.259,.217,-.147,.218,0][i])/7);
    const radius=min(.052,node.r*(index===7?.97:.561));
    const first=index===7?add(node.p,scale(node.dir,.139)):elbow;
    // The flower-laden limb rises from the older stem, bows over the
    // canal and ends in a young upturned shoot.
    const arm=i===2?timber(wood,[node.p,first,fork,[-.838,2.439,-.416],[-.647,2.352,-.462],end],
      [radius,radius*.863,radius*.651,radius*.524,radius*.314,radius*.157],"543b2a",{parent:trunk,steps:6})
      :timber(wood,[node.p,first,fork,end],[radius,radius*.803,radius*.48,radius*.181],
        "4d382e",{parent:trunk,steps:6});
    for(let k=0;k<11;k++){
      const origin=bud(arm,k===10?1:.248+.723*(k+w.rand(.26,.719))/10);
      const a=azimuth(origin.dir)+(k===10?.086:(k%2?-1:1)*w.rand(.583,1.461));
      const next=polar(origin.p,a,w.rand(.064,.276),w.rand(.177,.386));
      const twig=shoot(wood,origin,next,.0126,"77442e",{bend:-.323,curl:.134*sin(k),
        steps:7,wind:.064,tip:.184,seek:.072});
      const spray=w.pick(petals);
      for(let f=0;f<7;f++){
        const stem=bud(twig,.188+.809*(f+w.rand(.271,.927))/7);
        const dir=azimuth(stem.dir)+(f%2?-1:1)*w.rand(.647,1.468);
        const point=polar(stem.p,dir,w.rand(-.027,.074),w.rand(.027,.114));
        const stalk=shoot(wood,stem,point,.0023,"a05241",{wind:.087,bend:.317,tip:.29});
        const tip=bud(stalk,1),c=w.rand()<.7?spray:w.pick(petals);
        const first=w.canopy.count;
        inkLeaf(w.canopy,tip.p,w.rand(.047,.083),tone(c,w.rand(.829,1.138)),dir+w.rand(-.39,.417),
          w.rand(-1.144,1.091),tip.wind);
        if(f%2===0)flower(w,tip.p,w.rand(.037,.068),tint(c,"fff1df",w.rand(.17,.574)),true,w.canopy,tip.wind);
        if(f%3===0)liveLeaf(w,stem.p,polar(stem.p,dir+.549,.053,.114),.023,
          w.pick(["697c37","91883f","95a541"]),.018,.541,.153,"oval",stem.wind);
        w.canopy.blades.push(first,w.canopy.count);
      }
    }
  }
  w.cover(origin[0],origin[2],.19);
}

paintings[18]=function waterAlley(){
  const w=buildView(18,{
    height:(x,z)=>-.32+.68*smooth(.933,1.628,abs(x))+.021*fnNoise(3*x,z*4),
    ground:(x,z,h)=>tint("766e52","b2a384",smooth(.123,.36,h)),
    waterTint:["91a890","466658"],drift:.361,chop:.32,mist:.30,light:[-.483,.867,.66]
  });
  archedBridge(w,-.295,.629);
  canalHome(w,-2.11,.546,.949,1.334);
  canalHome(w,2.073,-.629,1.006,1.738);
  for(const sign of [-1,1]){
    for(let i=0;i<6;i++){
      const x=sign*(1.29+.09*i),z=.96+.12*i;
      box(w.solid,[x,.16+.033*i,z],[.557,.241,.20],w.pick(["8f836c","ada384","aba08a"]),mat.stonework,-.17*sign);
    }
  }
  w.detail(3375,()=>canalBlossoms(w));
  guideGrove(w,[
    {axis:"z",sign:-1,span:1.23,at:y=>.723*(1.-smooth(1.96,2.78,y))},
    // Bend the trailing twigs and leaves towards the canal as one.
    {axis:"x",origin:2.4,sign:-1,span:1.62,at:(y,x,z)=>1.247*smooth(-1.352,-1.137,z)}
  ],()=>willow(w,1.613,-1.318,2.283));
  w.detail(3165,()=>{
    for(const [x,z] of [[-1.731,-.947],[1.613,-1.318]]){
      for(let k=0;k<7;k++){
        const a=k*2.399+.227*sin(k*1.47+x),d=w.rand(.24,.42);
        const root=[w.at(x+.021*cos(a),z+.024*sin(a),.237+.072*sin(k+z)),w.at(x+.104*cos(a),z+.117*sin(a),.074),
          w.at(x+d*.64*cos(a+.18),z+d*.64*sin(a+.18),.034),w.at(x+d*cos(a),z+d*sin(a),-.044)];
        line(w.green,root,[.076,.069,.043,.011],"664732",mat.trunk,6);
      }
      for(let k=0;k<32;k++){
        const a=w.rand(0,TAU),d=w.rand(.135,.553);
        const p=w.at(x+d*cos(a),z+d*sin(a),-.003);
        if(p[1]<.018 || w.radius(p[0],p[2])>.934 || p[2]>-.664)continue;
        if(k%5===0)rosette(w,p,w.rand(.091,.202),w.pick(["727c38","7d9536","677425"]),9,true);
        else grass(w,p,w.rand(.063,.181),w.pick(["828137","727b2b","647437"]),7,.092);
      }
    }
    for(let k=0;k<65;k++){
      const x=w.rand(-2.37,-1.07),z=w.rand(-1.865,-.727);
      const p=w.at(x,z,.017);
      if(w.radius(x,z)>.946)continue;
      if(k%4===0 && p[1]>.036){
        const r=w.rand(.04,.151);
        w.rock(x,z,[r,r*.59,r*.793],w.pick(silverStone),{rows:6,sides:10});
      }else {
        p[1]=max(.008,p[1]);
        blade(w.green,p,polar(p,w.rand(0,TAU),-.002,w.rand(.031,.079)),.023,
          w.pick(["ed9b9d","f3b8b1","cd7176"]),.009,.023,.029,mat.bloom);
      }
    }
  });
  const boat=skiff(w,[-.458,0,1.405],-.361,1.326,"73543d","covered");
  w.onStir.push(()=>w.ripple(boat.p[0]+.23,boat.p[2]+.13,.47));
  for(let j=0;j<2;j++) {
    const a=flyer(w,"swallow",ORIGIN,.367-.075*j,(t,gust)=>{
      const theta=t*1.462+.46*j;
      return [.123+cos(theta)*.741,2.569+.173*sin(theta*1.53)+.294*j+.33*gust,.79+.74*sin(theta)];
    },j*1.3);
    if(!j)w.follow=a;
  }
  w.focus(.15,2.41,.25,2.63);
  w.stonesAt([[-1.614,1.386,.174],[2.07,1.158,.151],[1.635,1.478,.14],[2.342,.627,.158]],silverStone);
  w.scatter(73,(x,z,y)=>abs(x)>1.021&&z>.963,silverStone,.037,.139);
  meadow(w,180,(x,z,h)=>h>.109&&z>.381,["718035","6a752c","a29145"],.081,.167);
  falling(w,[-1.32,2.63,-.43],21,.061,["e49d9e","f2acc1","d8858a","f4c3b7"],1.031,2.633);
  for(let i=0;i<44;i++){
    const x=w.rand(-1.31,.561),z=w.rand(.79,1.883);
    const p=[x,.014,z];
    if(w.radius(x,z)>.92)continue;
    blade(w.green,p,polar(p,w.rand(0,TAU),-.008,.053),.018,w.pick(["f2a898","da6f6a","f2b3ac"]),.007,0,.074,mat.bloom);
  }
  return w;
};

function roundHouse(w,foot){
  const m=w.solid;
  const front=Math.PI/2;
  const at=(a,h,r)=>polar(foot,a,h,r);
  function arcBand(a,b,profile,c,matId,n=90) {
    lathe(m,foot,profile,c,matId,n,null,a,b-a);
  }
  function ring(profile,c,matId,n=90) {
    arcBand(0,TAU,profile,c,matId,n);
  }
  function panel(a,h,r,width,height,depth,c,kind=mat.wood){
    box(m,at(a,h,r),[width,height,depth],c,kind,front-a);
  }
  const cols=36,half=.119;
  // The archway opens all the way through the earthen wall to the court.
  for(const [r,col] of [[1.776,"b87c45"],[1.511,"835032"]]){
    const wall=[[.002,r],[.147,r],[.241,r-.004],[.477,r-.009],[.655,r-.014],[1.185,r-.038],[1.562,r-.058]];
    arcBand(front+half,front+TAU-half,wall,col,mat.plaster,117);
    arcBand(front-half,front+half,wall.slice(3),col,mat.plaster,8);
  }
  ring([[1.492,1.447],[1.497,1.727]],"69412b",mat.wood);
  for(let j=0;j<3;j++){
    const n=51-j*3;
    for(let i=0;i<n;i++){
      const a=front+.161+i*(TAU-.322)/(n-1);
      panel(a,.051+j*.079,1.759,.21+j*.011,.086,w.rand(.059,.107),w.pick(["765944","867061","966749","6a5851","987857"]),mat.stonework);
    }
  }
  for(let j=0;j<16;j++){
    const a=w.rand(0,TAU),b=a+w.rand(.37,2.429);
    const h=w.rand(.351,1.431);
    if(h<.554 && a<front+.13 && b>front-.13)continue;
    const r=1.775-.034*h;
    const rim=Array.from({length:29},(_,i)=>at(mix(a,b,i/28),h+.011*sin(i*.873),r));
    line(m,rim,.006,"a76a39",mat.plaster,4);
  }
  for(let i=0;i<cols;i++){
    const a=TAU*i/cols;
    if(i%2===1) {
      panel(a,1.156,1.743,.149,.195,.028,"d09c61",mat.plaster);
      if(i%6===3)w.lamps.push([...at(a,1.157,1.784),-.402]);
      panel(a,1.157,1.766,.109,.147,.019,i%6===3?"765029":"402e26",i%6===3?mat.lantern:mat.wood);
      for(const sign of [-1,1])panel(a,1.157+.084*sign,1.769,.162,.022,.031,"c79a67",mat.stonework);
    }
    const inside=at(a,.021,1.252);
    if(abs(i-9)>0)rod(m,inside,at(a,1.617,1.252),.023,"7e3922",mat.wood,7);
    for(let j=0;j<3;j++){
      const h=.054+j*.49;
      if(i===9 && j===0)continue;
      panel(a,h+.209,1.456,.226,.387,.026,"6b3724");
      panel(a,h+.224,1.433,.169,.284,.019,"4c2b21");
      panel(a,h+.264,1.419,.133,.147,.022,(i+j)%5===1?"9b5225":"38251c",(i+j)%5===1?mat.lantern:mat.wood);
      for(const d of [-1,0,1])panel(a+.027*d,h+.271,1.399,.007,.157,.009,"a6704b");
      if(j>0) {
        panel(a,h+.09,1.223,.219,.016,.017,"9b5031");
        panel(a,h+.194,1.224,.219,.019,.023,"b46c41");
        for(let k=0;k<5;k++) {
          rod(m,at(a+.035*k,h,1.224),at(a+.035*k,h+.205,1.224),.006,"955134",mat.wood,4);
        }
      }
    }
  }
  for(const h of [.506,1.003,1.489]){
    ring([[h,1.504],[h,1.196],[h+.044,1.196],[h+.044,1.504]],"99603c",mat.wood,72);
  }
  const shades=["443f42","514744","4c4b51","64544a","54515a","585256"];
  const profile=[[1.543,1.964],[1.599,1.824],[1.718,1.619],[1.788,1.504],[1.691,1.344],[1.554,1.104]];
  ring(profile,"41414a",mat.tile,132);
  for(const r of [1.104,1.964]){
    ring([[1.552,r],[1.492,r],[1.492,r>1.53?1.711:1.444]],"60442f",mat.wood,132);
  }
  ring([[1.774,1.531],[1.815,1.534],[1.821,1.491],[1.789,1.49]],"6a5e54",mat.tile,132);
  for(let i=0;i<207;i++){
    const a=i*TAU/207;
    const ribs=profile.map(([y,r])=>at(a,y+.009,r));
    const c=w.pick(shades);
    line(m,ribs,[.017,.016,.015,.015,.014,.012],c,mat.tile,5);
    rod(m,at(a,1.547,1.973),at(a,1.559,1.936),.021,tone(c,1.13),mat.tile,6);
    if(i%3===1)rod(m,at(a,1.521,1.942),at(a,1.527,1.664),.018,"976344",mat.wood,5);
  }
  for(const d of [-1,1]){
    box(m,shift(foot,d*.21,.265,1.635),[.089,.547,.372],"aa8a64",mat.stonework);
    box(m,shift(foot,d*.203,.24,1.47),[.06,.479,.158],"693319",mat.wood,d*.78);
    lantern(w,shift(foot,d*.289,.533,1.867),.654);
  }
  box(m,shift(foot,0,.529,1.658),[.589,.101,.35],"bf9b6c",mat.stonework);
  box(m,shift(foot,0,.512,1.849),[.319,.087,.054],"83562a",mat.wood);
  for(const d of [-1,0,1])ellipsoid(m,shift(foot,d*.073,.51,1.883),[.016,.016,.009],"d2a34e",mat.wood,0,6,4);
  rod(m,foot,shift(foot,0,.043,0),1.471,"a98968",mat.stonework,56);
  for(let j=0;j<6;j++){
    ring([[.047,.26+j*.141],[.047,.256+j*.141]],"68583c",mat.wood,56);
  }
  broadleaf(w,.319,-.651,.82,["617232","617535","8c8529"],{start:shift(foot,.319,.037,-.327),lean:.009,spread:.351,amount:6});
}

paintings[19]=function courtyardLanterns(){
  const way=z=>.217*sin((z-1.39)*5.8);
  const w=buildView(19,{
    rz:2.553,
    height:(x,z)=>.155+smooth(1.621,2.463,hypot(x,z+.35))*(.109+.065*fnNoise(x*2.09,z*2.574)),
    ground:(x,z)=>tint("706b31","9b7b42",noise2(1.76*x,2.217*z,371)),mud:"946540",
    light:[.716,.761,.782],mist:.316
  });
  const origin=[0,.149,-.336];
  roundHouse(w,origin);
  w.cover(0,-.336,1.843);
  for(let i=0;i<13;i++){
    const z=1.36+i*.074,x=way(z);
    for(let j=-1;j<=1;j++){
      const p=w.at(x+j*.114,z,.021);
      box(w.solid,p,[.118,.061,.086],w.pick(["b19877","a18666","8f7860","bf9c76"]),mat.stonework,.093*sin(i));
    }
  }
  const outer={center:[0,-.336],span:2.346,
    at:y=>1.857+.196*smooth(1.134,1.584,y)-.457*smooth(1.797,2.222,y)};
  guideGrove(w,[outer],()=>{
    for(const [x,z,h] of [[-2.05,1.079,1.217],[2.083,.621,1.148],[-1.527,1.393,.912]]){
      broadleaf(w,x,z,h,["798131","567431","38612d","6d7730"],{fruit:true,spread:.386,lean:-.069,amount:10,leaf:.082});
    }
    for(const [x,z,h] of [[-2.284,-.923,1.836],[-1.86,-1.411,1.669],[-1.037,-1.966,1.99],
      [.984,-1.971,1.653],[1.684,-1.418,1.88],[2.41,-.76,1.34]]){
      broadleaf(w,x,z,h,["416036","4e642b","75712c","758039"],{amount:6,spread:.288,leaf:.103});
    }
  });
  w.stonesAt([[-.604,1.741,.153],[.768,1.741,.159],[1.392,1.561,.179],[-2.116,.658,.142]]);
  w.scatter(103,(x,z)=>z>.517&&abs(x-way(z))>.42,["877258","81664b","746552"],.027,.139);
  meadow(w,567,(x,z)=>abs(x-way(z))>.268,["636b2f","71732e","859039","91a339","aa9044"],.069,.233);
  wildflowers(w,145,(x,z)=>z>1.001 && abs(x-way(z))>.221,["ffe584","e7b440","f2d699"],.57);
  for(let i=0;i<29;i++){
    const x=i===0?.756:w.rand(-1.877,1.867),z=w.rand(1.407,1.88);
    const p=w.at(x,z,w.rand(.22,.689)),f=insect(w,"firefly",p,w.rand(.054,.094),i*2.396,.323);
    if(i===0){
      w.follow=f;w.focus(...p,3.19);
    }
  }
  return w;
};
