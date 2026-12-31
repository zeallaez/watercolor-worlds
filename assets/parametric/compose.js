"use strict";
// Separate recipes from the 20 observational studies. A recipe has no scene
// selector, no user code and no network resources. Positions use Y-up metres
// in a small stage with +Z toward the initial camera. Angles are degrees.
const PaperLandscape=(()=>{
  const degree=Math.PI/180, custom=20;
  function river(points){
    // Corner cutting leaves room for asymmetric widths. The nearest
    // segment supplies a signed bank distance without a camera dependency.
    for(let it=0;it<2;it++){
      let next=[points[0]];
      for(let i=1;i<points.length;i++){
        next.push(blend3(points[i-1],points[i],.25),blend3(points[i-1],points[i],.75));
      }
      points=next.concat([points.at(-1)]);
    }
    const pieces=points.slice(1).map(([a,b,c],i)=>{
      const [x,z,r]=points[i],u=a-x,v=b-z;
      return [x,z,r,u,v,1/max(.000001,u*u+v*v),c-r];
    });
    return (x,z)=>{
      let dist=99;
      for(const [ox,oz,r,u,v,k,d] of pieces){
        const px=x-ox,pz=z-oz,t=clamp((px*u+pz*v)*k);
        dist=min(dist,sqrt((px-t*u)**2+(pz-t*v)**2)-r-d*t);
      }
      return dist;
    };
  }
  function terrain(recipe,layout){
    const {terrain:g,water:q,seed,camera,light}=recipe;
    const streams=q?[layout?.waterEdge||river(q.path),...(q.inlets||[]).map(river)]:[];
    const edge=streams.length<2?streams[0]:(x,z)=>{
      let wet=streams[0](x,z);
      for(let j=1;j<streams.length;j++)wet=min(wet,streams[j](x,z));
      return wet;
    };
    const [low,mid,high]=g.colors;
    const relief=Geomorph.create(recipe);
    const bars=(q?.bars||[]).map(({at:[x0,z0],radii:[rx,rz],angle})=>{
      const c=cos(angle*degree),s=sin(angle*degree);
      return (x,z)=>{
        const dx=x-x0,dz=z-z0;
        return (1-hypot((c*dx+s*dz)/rx,(c*dz-s*dx)/rz))*min(rx,rz);
      };
    });
    const shore=bars.length?(x,z)=>{
      let d=edge(x,z);
      for(const f of bars)d=max(d,f(x,z));
      return d;
    }:edge;
    const bank=(x,z)=>shore(x,z)+.045*fnNoise(2.7*x,2.7*z,seed+19)+.026*fnNoise(x*6,z*6,seed);
    const baseHeight=(x,z)=>{
      let m=g.base;
      const a=x*g.frequency,b=z*g.frequency;
      m+=g.roughness*(fnNoise(a,b,seed)+.39*fnNoise(2.7*a,2.7*b,seed+14)+.17*fnNoise(7*a,7*b,343));
      for(const [cx,cz,sx,sz,h] of g.hills)m+=h*gauss(x,z,cx,cz,sx,sz);
      if(relief?.valley)return relief.bank(x,z,bank(x,z),m,q.depth);
      if(relief)m+=relief.height(x,z);
      if(!q)return max(.019,m);
      const d=bank(x,z);
      const bed=-q.depth*(.78+.153*fnNoise(a*1.4,b*.78,seed+6)+.057*fnNoise(a*5,b*5,seed+2));
      // The sign boundary is exactly the waterline. No rising bank
      // follows a lifted pebble. Baked and interactive contacts use soilAt.
      if(d<0)return bed*smooth(0,q.bank+.23,-d)**.68;
      return max(.021,m)*smooth(0,q.bank,d)**.68;
    };
    const plan=GardenPlan.plan(recipe,baseHeight);
    const height=plan.bridges.length?(x,z)=>plan.elevation(x,z,baseHeight(x,z)):baseHeight;
    const ground=(x,z,h)=>{
      const field=fnNoise(x*.96+.4,z*.83,seed+63);
      const wash=tint(mid,high,clamp(.21+.434*field+.57*smooth(.08,.39,h)));
      const c=tint(wash,low,clamp((1-smooth(-.22,.13,h))*.87+.122*fnNoise(2*x,2*z,seed+89)));
      return relief?relief.pigment(x,z,h,c):c;
    };
    const w=new Habitat(custom,{offshore:["port","keep"].includes(recipe.architecture?.kind),height,ground,groundMat:mat[g.surface],resolution:layout?.resolution||152,
      ...(g.mount?{rx:g.mount[0],rz:g.mount[1]}:{}),
      ...(relief?{falloff:relief.falloff}:{}),
      ...(layout?.bounds||{}),
      eye:{yaw:camera.yaw*degree,pitch:camera.pitch*degree,span:camera.span,center:camera.target.slice()},
      light:normalize(light.day),sunset:normalize(light.dusk),waterTint:q?.colors,
      chop:q?.chop??.32,drift:q?.drift??.35,mud:low});
    w.relief=relief;w.waterLook=q?.look||null;w.flowGuide=q?.look?q.path:null;
    w.cloud=recipe.cloud||null;w.natureSeed=seed;
    w.plan=plan;plan.setup(w);
    if(recipe.garden)WatercolorGarden.prepare(w,recipe.garden);
    w.zoom=camera.zoom;w.evening=light.start;
    w.seed=randomSequence(seed);return w;
  }
  function rock(w,r,seed){
    if(r.kind==="cave")return Dripstone.chamber(w,r,seed);
    if(StoneForms.sculpt(w,r,seed))return;
    if(r.kind==="arch"||r.kind==="karst")return Landforms[r.kind](w,r,seed);
    const [x,z]=r.at,[a,h,b]=r.size,angle=(r.rotation??0)*degree;
    const surface=Weathering.prepare(r,seed);
    const bottom=min(w.y(x,z),w.y(x+a*.49,z),w.y(x-a*.49,z),w.y(x,z+b*.49),w.y(x,z-b*.49));
    const base=min(bottom-.12*h-.048,w.waterTint&&r.kind==="danxia"?-.27:bottom);
    const top=w.y(x,z)+h;
    const kind=r.kind,red=kind==="danxia",column=kind==="pillar";
    const tall=column||red,tilt=Math.tan((r.tilt||0)*degree),salt=seed%173;
    const rough=r.roughness??(red?.093:column?.108:.125);
    const exponent=kind==="round"?.84:kind==="slab"?.41:column?.81:.423;
    const split=w.garden && kind==="slab";
    const profile=t=>pow(max(0,1-pow(abs(t*2-1),red?4.9:column?3.1:split?2.34:2.9)),red?.26:column?.39:split?.263:.36)*(column?1.242-.49*t:red?1.158-.32*t:1);
    w.rock(x,z,[a,(top-base)*.5,b],r.color,{m:red?mat.shore:mat.rock,y:(top+base)*.5,angle,exponent,rough,
      leanX:(r.lean??0)*.5,flutes:column?.085:.014,profile,waterworn:kind==="round",sides:surface?.rich?102:red?93:tall?48:split?64:kind==="round"?44:32,rows:surface?.rich?61:red?66:tall?37:split?39:kind==="round"?27:23,
      baseTint:red?"524147":"525962",topTint:"f9ddb4",
      finish(v,{t,dx,dz,k,fold}){
        const [X,Y,Z]=v.p;
        const u=dx*k;
        if(red){
          // Beds run across the entire outcrop. A few seams erode inward,
          // with the same oblique strike and a darker, nearly vertical joint.
          const side=.27*smooth(-.38,1.,dx)*smooth(.41,.98,t)*k;
          v.p[1]-=h*side;
          const slope=v.p[1]-X*tilt+.028*fnNoise(X*1.94,Z*1.75,97)+.024*sin(Z*3.7);
          const f=slope*2.06+.112*sin(slope*2.89)+.095*sin(X*2.2);
          const part=f-floor(f),width=min(part,1-part);
          const ledge=(1-smooth(.013,.079,width))*(.56+.36*sin(slope*7+X*2.12));
          const line=-.224+.047*sin(Y*3.1+salt)+.016*fnNoise(Z*7.1,Y*6.1,salt);
          const joint=(1-smooth(.011,.083,abs(u-line)))*smooth(.25,.8,abs(dz))*smooth(.04,.2,t);
          const bite=(joint*.143+ledge*.039+.006*sin(Y*33+dx))*k;
          v.p[0]-=dx*a*bite;v.p[2]-=dz*b*bite;
          // Local colour variation and the joint are evaluated again at
          // painting resolution, not just at the grid's relatively sparse rings.
          const pathX=x+line*a+.032*sin(Y*3.1);
          v.aux=tilt;v.flex=pathX;
          const band=.48+.24*sin(slope*5)+.13*sin(slope*11.419)+.12*fold;
          v.c=tint(v.c,tint("754451","de9566",clamp(band)),.34);
          v.c=tint(v.c,"412939",clamp(.84*joint+.61*ledge+.34*(1.-smooth(.018,.221,Y))));
          v.c=tint(v.c,"d8ad7c",.21*smooth(.76,.93,t));
        }else{
          if(surface){
            const side=surface.stone(dx*k,t*2-1,dz*k);
            v.c=surface.paint(v.c,side);
            v.p[0]=x+(v.p[0]-x)*side[0];v.p[2]=z+(v.p[2]-z)*side[0];
            v.p[1]+=h*(t-.5)*(side[0]-1);
          }
          if(split)WatercolorGarden.ledge(v,x,z,a,b,h,t,salt,r.tilt??-14,fold);
          v.c=tint(v.c,"504b4f",.27*(1.-smooth(.009,.126,Y)));
        }
      }});
  }
  function pine(w,p,h,lean,hue,bed,habit){
    const m=w.green;
    const cascade=habit==="cascade",flat=habit==="wide";
    const at=(x,y,z)=>shift(p,h*x+lean*y*y+(cascade?h*.157*sin(Math.PI*y):0),h*(y-(cascade?.261:flat?.193:0)*smooth(.31,1,y)),h*z);
    const trunk=timber(m,[at(0,-.067,0),at(-.061,.107,.021),at(-.043,.248,.083),
      at(.044,.404,.055),at(.063,.605,.012),at(-.03,.746,-.026),at(.003,.854,.027),at(.016,.918,.044)],
      [.065,.082,.072,.061,.053,.034,.02,.008].map(x=>h*x),"614333",{old:true,steps:8,sides:28,grooves:1.12,scars:true});
    for(let i=0;i<5;i++){
      const a=i*2.39996,root=bud(trunk,.153);
      const path=[root.p];
      for(let k=1;k<=5;k++){
        const v=k/5,q=polar(p,a+.199*sin(k*.72),0,h*v*(.211+.128*(i%2)));
        q[1]=min(path.at(-1)[1]+.04,bed(q[0],q[2])+h*(.035-.063*v));
        path.push(q);
      }
      timber(m,path,[.048,.041,.033,.021,.014,.002].map(v=>h*v),"644532",{parent:trunk,steps:4,sides:9});
    }
    // Stagger lateral buds. Each bough bears a shoulder and a younger
    // ascending tip. Gaps at the low crown let the paper show through.
    const hand=lean<0?-1:1;
    const laterals=[[.384,habit?.714:1.013,.115,.12,habit?.331:.43],[.526,-.578,.208,.112,.38],[.609,.623,.226,-.406,.37],
      [.736,-.525,.217,-.281,.378],[.792,.43,.193,.128,.342],[.891,-.38,.153,.112,.282],[.979,.046,.104,-.082,.329]];
    for(const [i,[s,x,y,z,r]] of laterals.entries()){
      const joint=bud(trunk,s);
      const end=shift(joint.p,h*x*hand*(flat?1.13:1),h*(y-(cascade&&i<3?.28:flat?.051:0)),h*z);
      if(habit)end[1]=max(end[1],bed(end[0],end[2])+.075*h);
      const r0=min(joint.r*.729,h*r*.077);
      const limb=grownLimb(m,trunk,joint,end,r0,r0*.27,"65482e",{curl:.179,phase:i,load:.27,spring:.31});
      for(let j=0;j<3;j++){
        const n=bud(limb,[.486,.776,1][j]);
        const tx=x>0?1:-1;
        const sprout=shift(n.p,h*r*.42*tx*hand,h*r*(.27+j*.037),h*r*(j===0?-.47:j===1?.45:.087));
        const twig=shoot(m,n,sprout,h*r*.034,"664832",{bend:-.15,curl:.16,wind:.008,tip:.32});
        pinePad(w,bud(twig,1),h*r*(j===2?1.07:.782),tone(hue,w.rand(.84,1.14)),j===0);
      }
    }
  }
  function summit(w,r,bed,greens){
    const [x,z]=r.at,[a,h,b]=r.size;
    const clusters=h>.7?5:2;
    for(let i=0;i<clusters;i++){
      const u=(i+w.rand(.33,.84))/clusters*1.44-.72;
      const v=w.rand(-.418,.084);
      const px=x+a*u,pz=z+b*v,y=bed(px,pz);
      if(y<.061||y<w.y(px,pz)+.13)continue;
      const r0=w.rand(.09,.177)*min(1.5,.61+a*.77);
      const p=[px,y,pz],node=shift(p,.018,r0*.45,.014);
      timber(w.green,[shift(p,.014,-.092,.022),p,node],[r0*.074,r0*.05,.0024],"664a32",{sides:7,steps:3});
      crown(w,node,[r0*1.33,r0*.66,r0*.87],w.pick(greens),39,{leaf:r0*.436,sway:.094,ledge:true});
    }
  }
  function tree(w,t,bed){
    const [x,z]=t.at,h=t.height,c=t.color,lean=t.lean??0,ground=w.y(x,z);
    const p=[x,t.seat??bed(x,z),z];const target=max(p[1],ground);
    p[1]=target;
    if(target<-.01)throw Error("树根在水下，请调整位置 "+t.at);
    const opts={start:shift(p,0,-min(.047,.057*h),0),lean:lean/h};
    if(t.figure)Herbarium.tree(w,t,p,bed);
    else if(Nursery.grow(w,p,t,bed)){/* growth envelope recorded by the species */ }
    else if(t.kind==="cypress")Landforms.cypress(w,p,h,lean,c,bed);
    else if(t.kind==="pine")pine(w,p,h,lean,c,bed,t.habit);
    else if(t.kind==="broadleaf")broadleaf(w,x,z,h,c,{...opts,amount:8,spread:t.habit==="slender"?.19:t.habit==="wide"?.419:.31});
    else {
      if(target-ground>.102)throw Error("柳、竹、枫需要裸土，请移开遮住树根的岩石 "+t.at);
      if(t.kind==="willow")willow(w,x,z,h);
      if(t.kind==="maple")rougeMaple(w,x,z,h);
      if(t.kind==="bamboo"){
        if(w.garden?.bamboo==="grove")WatercolorGarden.bamboo(w,x,z,h,lean,c);
        else bamboo(w,x,z,h,lean,c,.093);
      }
    }
    w.cover(x,z,max(.063,h*.064));
    w.treeStudy??=[x+lean*.53,p[1]+h*.642,z,clamp(4.63/h,1.51,4.7),.34,.292];
  }
  function raft(w,v,bed){
    const [x,z]=v.at,angle=v.angle*degree,s=v.scale;
    for(const a of [-.5,0,.5])for(const b of [-.142,.142]){
      const r=spinY([a*s,0,b*s],angle);
      if(bed(x+r[0],z+r[2])>-.056)throw Error("竹筏一角触岸，请加宽水道或移动竹筏 "+v.at);
    }
    const a=w.actor([x,.015,z],(a,t,age,gust)=>{
      const u=t*1.21;
      a.p=[x+.016*sin(.55*u),.011*s+.004*sin(2*u),z+.014*sin(.54*u+.81)];
      a.yaw=angle+.022*sin(.51*u);
      a.tilt=.006*sin(u)+.005*gust*sin(13*u);
      a.roll=(.012+.023*gust)*sin(1.5*u);
    });
    const m=a.mesh,local=(x,y,z)=>[x*s,y*s,z*s];
    for(let i=-3;i<=3;i++){
      const lane=i*.044,tip=.493+.019*sin(i*6.233+5.7*i);
      const hue=tint("aa7131","efd797",.531+.28*sin(i*3.333));
      const bamboo=t=>local(t,.005+.21*max(0,abs(t)-.35)**1.3,lane);
      const path=Array.from({length:11},(_,j)=>bamboo(mix(-tip,tip,j/10)));
      line(m,path,.022*s,hue,mat.wood,13);
      for(let j=0;j<4;j++){
        const c=(j-1.5)*.237+.032*sin(i*76+1.23);
        rod(m,bamboo(c-.0044),bamboo(c+.0044),.0231*s,tone(hue,.79),mat.wood,12);
      }
      for(const end of [-1,1]){
        ellipsoid(m,bamboo(end*tip),scale([.0023,.021,.021],s),"d9ac6a",mat.wood,0,13,7);
        ellipsoid(m,bamboo(end*(tip+.0026)),scale([.0021,.015,.015],s),"774e31",mat.wood,0,13,7);
      }
    }
    for(const x of [-.331,.312]){
      rod(m,local(x,.039,-.173),local(x,.039,.173),.014*s,"d5ac60",mat.wood,10);
      for(let k=-3;k<=3;k++){
        const z=k*.044;
        const cord=Array.from({length:15},(_,j)=>{
          const t=j*TAU/14;
          return local(x+.024*sin(t),.017+.043*cos(t),z+.007*cos(t));
        });
        line(m,cord,.0037*s,"684932",mat.wood,6);
      }
    }
    w.propActors.push(a);
  }
  function visitor(w,v,bed){
    const [x,z]=v.at,[rx,rz]=v.range;
    const phase=v.phase??0,kind=v.kind,s=v.scale;
    const y=bed(x,z);
    let a;
    if(kind==="minnow"){
      if(y>-.088)throw Error("溪鱼的庇护点需要更深的水，请调整水道或鱼的位置 "+v.at);
      a=minnow(w,[x,max(-.099,y+.045),z],s,rx,rz,phase);
    }else if(["swift","gull","bat"].includes(kind)){
      const high=max(0,y)+(v.height??1.5);
      a=flyer(w,kind,[x,high,z],s,(t,gust)=>{
        const u=.78*t,px=x+rx*cos(u),pz=z+rz*sin(u)*(.73+.17*sin(u));
        return [px,max(bed(px,pz)+s*.62,high+.173*sin(2.17*u)+.18*gust),pz];
      },phase);
    }else{
      const where=[x,max(0,y)+(v.height??.16),z];
      a=insect(w,kind,where,s,phase,rx);
      const drift=a.animate;
      a.animate=(self,...args)=>{
        drift(self,...args);
        self.p[2]=z+(self.p[2]-z)*(rz/rx);
        self.p[1]=max(self.p[1],bed(self.p[0],self.p[2])+s*.48);
      };
    }
    a.nature=kind;w.residents.push(a);
  }
  function grow(w,v,seed){
    const valid=(x,z,h)=>h>.066&&fnNoise(x*1.91,z*1.71,seed+3)>.058;
    for(let i=0,n=0;i<v.bushes*42&&n<v.bushes;i++){
      const x=w.rand(-2.84,2.84),z=w.rand(-2,2);
      if(w.radius(x,z)>.84||w.y(x,z)<.15||!w.clear(x,z,.112))continue;
      const r=w.rand(.123,.326);
      bush(w,x,z,r,w.pick(v.greens));w.cover(x,z,r*.56);n++;
    }
    for(let i=0,n=0;i<v.ferns*26&&n<v.ferns;i++){
      const x=w.rand(-2.9,2.9),z=w.rand(-2.1,2.1),p=w.at(x,z);
      if(w.radius(x,z)>.927||p[1]<.071||!w.clear(x,z,.051))continue;
      fern(w,p,w.rand(.127,.291),7,v.greens);n++;
    }
    meadow(w,v.grass,valid,v.greens,.059,.192);
    wildflowers(w,v.flowers,valid,v.blooms,.68);
  }
  function waterCurtain(w,a,b,width,bed){
    const x=b[0]-a[0],z=b[2]-a[2],l=hypot(x,z),fx=x/l,fz=z/l,phase=w.rand(0,TAU);
    const across=(u,t,lip=false)=>{
      const s=(u-.5)*width*(.974+.107*t+.097*sin(t*3.17+u*17+phase));
      const d=lip?l+t*.352-.074:l*(t+.087*sin(2.9*t))+t*.025*sin(14.2*u+phase);
      const source=bed(a[0]+s*fz,a[2]-s*fx);
      const y=lip?.003:mix(max(source-.031,.34*a[1])+.067,-.019,t*t)+.012*sin(11*u+4.67*t)*sin(3.14*t);
      return [a[0]+fx*d+fz*s,y,a[2]+fz*d-fx*s];
    };
    surface(w.water,54,16,(u,v)=>({p:across(u,v),c:[u,v,phase]}),mat.cascade);
    surface(w.water,36,7,(u,v)=>({p:across(u,v,true),c:[u,max(v,1.-smooth(0,.222,min(u,1-u))),phase]}),mat.rapid);
    for(let i=0;i<7;i++){
      const pos=across((i+.7)/8,.214,true);
      splashFilaments(w,pos,.021+.034*w.rand(0,1),4);
    }
  }
  function customBrushes(brushes){
    const master=brushSets.slice(0,custom).flat();
    brushSets[custom]=brushes.map(b=>{
      const base=master[b.id-1];
      return {...base,name:b.name||base.name,inks:b.colors?b.colors.map(rgb):base.inks,
        angle:b.angle===undefined?base.angle:b.angle*degree};
    });
  }
  function make(spec,layout=null){
    if(spec.album){
      const w=paintings[spec.album-1]().finish();
      w.zoom=1;w.evening=spec.light?.start??0;return w;
    }
    const w=terrain(spec,layout);
    w.customInk=true;w.residents=[];w.propActors=[];
    w.rockSections=[];
    if(spec.architecture)w.detail(spec.architecture.seed??spec.seed,()=>Workshop.build(w,spec.architecture));
    spec.rocks.forEach((r,i)=>{
      let start=w.solid.count;
      const place=w.plan.clearRock(w,r,i);
      if(r.seed!==undefined)w.detail(r.seed,()=>rock(w,place,r.seed));
      else rock(w,place,spec.seed+43*i);
      w.rockSections.push({start,end:w.solid.count,color:rgb(r.color)});
    });
    for(const v of spec.props)if(v.kind==="bridge"||v.kind==="moonGate"){
      const start=w.solid.count;
      if(v.kind==="moonGate")CourtyardWalls.moonGate(w,v);else Landforms.bridge(w,v);
      w.rockSections.push({start,end:w.solid.count,color:rgb("a59381")});
    }
    w.plan.lay(w);
    if(w.karstPockets?.length)plantLedges(w,w.karstPockets);
    // Measure support on the generated triangles, not on an unmodified
    // height function. A ledge pine can grow above the river bed.
    const bed=walkingSurface(w,-3.7,-2.95,3.7,2.95);
    for(const {lip:[x,z],foot:[u,v],width} of spec.water?.falls||[]){
      const h=bed(x,z);
      if(h<.067||bed(u,v)>-.019||hypot(x-u,z-v)<.038)
        throw Error("水帘需要有支撑的顶缘和入水的落点 "+[x,z,u,v]);
      w.detail(spec.seed+713,()=>waterCurtain(w,[x,h,z],[u,0,v],width,bed));
    }
    spec.trees.forEach((t,i)=>w.detail(t.seed??(spec.seed+421*i),()=>tree(w,w.plan.site(w,t,i,bed),bed)));
    spec.rocks.forEach((r,i)=>{if(r.kind==="danxia"&&r.ledge&&spec.plants.bushes)w.detail(spec.seed+893*i+72,()=>summit(w,r,bed,spec.plants.greens));});
    spec.props.forEach(v=>{if(v.kind==="raft")raft(w,v,bed);});
    w.stonesAt(w.plan.loose(w,spec.stones));
    w.scatter(spec.plants.gravel,(x,z,h)=>h>-.08&&h<.35&&fnNoise(1.6*x,1.6*z,spec.seed)<.21,
      ["8c796b","b39c83","9d9181","97846b","b9a68d"],.023,.103);
    Herbarium.border(w,spec,bed);
    grow(w,spec.plants,spec.seed);
    if(w.garden)WatercolorGarden.shores(w,spec,bed);
    if(spec.garden?.lotus){
      for(const [type,x,z,r,a] of spec.garden.lotus){
        if(!w.waterTint||bed(x,z)>-.075)throw Error("荷叶或荷花需要有水的落点 "+[x,z]);
        if(type==="bloom")LotusPond.flower(w,x,z,r,a);
        else LotusPond.pad(w,x,z,r,a,type==="young"?"789d48":"426c3b",type==="young"?.088:.026);
      }
    }
    spec.life.forEach(v=>visitor(w,v,bed));
    const hero=w.residents[0]||w.propActors[0];
    if(w.archFocus)w.focus(...w.archFocus);
    else if(hero){
      w.follow=hero;w.focus(...hero.p,hero.swimSize?4.32:hero.nature?3.88:2.7);
    }else if(w.treeStudy){
      const [x,y,z,zoom]=w.treeStudy;w.focus(x,y,z,zoom);
    }else if(w.stones.length)w.focus(...w.stones[0].position,3.6);
    else w.focus(0,.49,0,1.6);
    for(const [k,b] of spec.brushes.entries()){
      w.brushTurn[k]=b.turn??0;w.brushSize[k]=b.size??100;w.brushFlow[k]=b.water??0;w.pigment[k]=b.strength??1;
    }
    if(layout?.decorate)layout.decorate(w);
    w.finish();
    w.layout=w.plan.survey(w);
    if(w.garden)WatercolorGarden.findFish(w,spec);
    customBrushes(spec.brushes);
    return w;
  }
  return {make,river,customBrushes};
})();
