"use strict";

const greens=["556a37","7d8933","A4AA51","617334","8d933c"];
const autumn=["ca5528","b94024","ea8b31","e5b545","bf6423"];
const silverStone=["858783","a8a293","b4aa8a","7c8381","c7b99e"];
function grass(w,p,h,c,count=10,width=.085) {
  const grounded=abs(p[1]-w.y(p[0],p[2]))<.036;
  for(let i=0;i<count;i++){
    const angle=w.rand(0,TAU);
    const len=h*w.rand(.54,1.36);
    const span=len*w.rand(.12,.82);
    const t=polar(p,angle,-.014,h*w.rand(0,.26));
    if(grounded)t[1]=w.y(t[0],t[2])-.009;
    const start=w.green.count;
    const tip=polar(t,angle,len-span*.40,span);
    const shade=tone(c,w.rand(.77,1.23));
    blade(w.green,t,tip,len*width*w.rand(.48,1.1),shade,len*.23,w.rand(-1,1),len*2.3,mat.grass);
    if(grounded)w.root(start,t,"blade");
  }
}

function meadow(w,count,accept,palette=greens,lo=.06,hi=.24) {
  let found=0;
  for(let i=0;i<count*18 && found<count;i++){
    const x=w.rand(-w.rx,w.rx),z=w.rand(-w.rz,w.rz);
    if(w.radius(x,z)>.937 || !w.clear(x,z,.026))continue;
    const p=w.at(x,z);
    if(!accept(x,z,p[1]))continue;
    const c=w.pick(palette);
    const h=w.rand(lo,hi)*(.77+.41*noise2(x*3,z*3,83));
    grass(w,p,h,c,6);
    found++;
  }
}
function fern(w,p,size,n=8,palette=greens,rooted=true) {
  const begin=w.green.count;
  for(let j=0;j<n;j++){
    const a=TAU*j/n+w.rand(-.5,.5),h=w.rand(.6,1.25)*size;
    const spread=w.rand(.6,1.12)*h, col=w.pick(palette);
    let prev=p;
    for(let k=1;k<=8;k++) {
      const u=k/8;
      const q=polar(p,a,h*(1.62*u-u*u),spread*pow(u,1.48));
      rod(w.green,prev,q,size*.008,col,mat.leaf,3);
      const f=pow(sin(u*Math.PI*.96),.65);
      for(const sign of [-1,1]) {
        const tip=polar(q,a+sign*(.96-u*.37),size*.085*f,size*(.038+.21*f));
        blade(w.green,q,tip,size*(.016+.026*f),tone(col,.83+.32*u),size*.02,sign*.26,.19);
      }
      prev=q;
    }
  }
  if(rooted)w.root(begin,p,"shelf");
}
function rosette(w,p,size,c="637d38",n=12,rooted=false) {
  const begin=w.green.count;
  for(let j=0;j<n;j++){
    const a=j*2.4,l=size*w.rand(.45,1.04);
    const tip=polar(p,a,l*w.rand(-.14,.67),l*.89);
    const width=l*w.rand(.132,.219),hue=tone(c,w.rand(.77,1.25)),twist=w.rand(-.78,.78);
    if((w.id===0||w.id===5)&&!rooted){
      const start=polar(p,a,.006*cos(3.619*j),.055*size);
      const first=w.canopy.count;
      liveLeaf(w,start,tip,width,hue,l*.194,twist*1.48,l*.873,"oval");
      w.canopy.blades.push(first,w.canopy.count);
    }else blade(w.green,p,tip,width,hue,l*.24,twist,l*1.12);
  }
  if(rooted)w.root(begin,p,"shelf");
}

function flower(w,p,r,c,raised=false,m=w.green,wind=.067) {
  const phase=w.rand(0,TAU);
  const cupped=r>.045||w.id===0;
  const dip=raised?.771+.153*sin(phase*3):.118;
  const dir=sqrt(max(.001,1-dip*dip));
  const normal=[0,dir,dip];
  for(let i=0;i<5;i++){
    const angle=i*TAU/5+phase+.031*cos(4.41*i);
    const ax=cos(angle),ay=sin(angle);
    const a=[ax,-ay*dip,ay*dir],b=[-ay,-ax*dip,ax*dir];
    const ink=tone(c,w.rand(.85,1.19));
    const color=tint(ink,"ffead4",.092);
    const rim=tint(color,"fff2dd",.32);
    const root=tone(ink,.75);
    const len=r*(.97+.08*cos(6.176*phase+i));
    const width=r*(cupped?.408:.347);
    const part=(u,v,z)=>add(p,add(scale(a,len*u),add(scale(b,width*v),scale(normal,z*r))));
    const inner=part(.091,0,.012),ridge=part(.645,0,.126);
    const l=part(.59,-1.,.24),h=part(.57,1,.197);
    const tip=part(.968,0,.309);
    const n=normalize(add(normal,scale(a,-.298)));
    const pigment=.478+.209*cos(i*2.68+phase);
    const vtx=(pt,col)=>{
      const d=subtract(pt,p);
      // Positive tags on ground flowers encode their root for stone contact.
      const uv=m===w.canopy?-leafUV(.5+.5*dot(d,b)/width,dot(d,a)/len,pigment):0;
      m.vertex(pt,n,col,mat.bloom,wind,uv);
    };
    if(cupped){
      for(const side of [-1,1]){
        const shoulder=side<0?l:h;
        const corner=part(.862,side*.738,.278),end=part(1.03,side*.342,.354);
        vtx(inner,root);vtx(shoulder,color);vtx(ridge,ink);
        vtx(shoulder,color);vtx(corner,rim);vtx(ridge,ink);
        vtx(corner,rim);vtx(end,rim);vtx(ridge,color);
        vtx(end,rim);vtx(tip,rim);vtx(ridge,color);
      }
    }else{
      const left=part(.856,-.726,.279),right=part(.888,.702,.261);
      vtx(inner,root);vtx(l,ink);vtx(h,color);
      vtx(l,color);vtx(left,rim);vtx(h,ink);
      vtx(left,rim);vtx(right,rim);vtx(h,color);
      vtx(left,rim);vtx(tip,rim);vtx(right,rim);
    }
  }
  const eye=add(p,scale(normal,r*.249));
  if(cupped){
    ellipsoid(m,eye,[r*.165,r*.137,r*.119],"eab343",mat.bloom,0,5,3,wind);
    for(let k=0;k<4;k++){
      const pt=polar(eye,k*2.4,r*.108,.209*r);
      m.tri(p,shift(pt,-r*.072,0,0),shift(pt,r*.072,0,r*.069),"ffd469",mat.bloom,wind,normal);
    }
  }else{
    const center=shift(eye,0,r*.104*dir,r*.104*dip);
    const dot=(a)=>shift(center,.269*r*cos(a),-.258*r*sin(a)*dip,.258*r*sin(a)*dir);
    for(let j=0;j<6;j++){
      m.tri(center,dot(j*TAU/6),dot((j+1)*TAU/6),j%3?"e8a328":"cc7721",mat.bloom,wind,normal);
    }
  }
}
function wildflowers(w,n,accept,colors,scale=1) {
  for(let i=0,drawn=0;i<n*25 && drawn<n;i++){
    const x=w.rand(-w.rx,w.rx),z=w.rand(-w.rz,w.rz);
    if(w.radius(x,z)>.94||!w.clear(x,z,.02))continue;
    const p=w.at(x,z);
    if(!accept(x,z,p[1]))continue;
    const begin=w.green.count;
    const height=scale*w.rand(.065,.22);
    const tip=shift(p,.2*height,height,0);
    rod(w.green,p,tip,.004*scale,"78813b",mat.grass,3);
    flower(w,tip,.031*scale*w.rand(.72,1.4),w.pick(colors),true);
    w.root(begin,p);
    drawn++;
  }
}
function blossom(w,p,r,c,amount=10,base=null) {
  const from=base&&(base.p?base:{p:base,dir:UP});
  const wind=(from?.wind||0)+.063;
  const stem=base?shoot(w.green,from,shift(p,0,r*.327,0),r*.048,
    "786433",{bend:-.224,curl:.118,tip:.391,wind}):null;
  for(let i=0;i<amount;i++){
    const a=stem?i*2.391+w.rand(-.287,.176):w.rand(0,TAU);
    const end=polar(p,a,r*w.rand(-.4,.54),r*sqrt(w.seed()));
    const radius=r*w.rand(.28,.57),hue=tone(c,w.rand(.8,1.27));
    if(stem){
      const origin=bud(stem,.318+.682*(i+.324)/amount);
      const pedicel=shoot(w.green,origin,end,r*.017,"74682b",{bend:-.157,curl:.123,tip:.38,wind:wind+.018});
      const first=w.canopy.count;
      flower(w,bud(pedicel,1).p,radius,hue,true,w.canopy,wind+.018);
      w.canopy.blades.push(first,w.canopy.count);
    }else flower(w,end,radius,hue,true);
  }
}

// One terminal carries an extension, alternating laterals and smaller
// shoots. Only buds on the outer portions carry open leaves. A crown is a
// consequence of the branches, not a set of targets on a sphere.
function crown(w,p,radii,c,n=75,opts={}){
  const [rx,ry,rz]=radii;
  const {open=false,leaf=.19,wide=.30,sway=.31}=opts;
  const tiny=rx<.113||w.id===6,flowering=opts.petals;
  const fan=opts.kind==="ginkgo",birch=opts.kind==="birch",mangrove=opts.kind==="mangrove";
  const shrub=!opts.base;
  const source=opts.base||{p,dir:UP,r:rx*.049,wind:0};
  const shape=fan?"fan":birch?"heart":"oval";
  const seed=randomSequence(twigSeed(p,n)),rand=(a,b)=>mix(a,b,seed());
  const az=opts.az??(shrub?rand(0,TAU):azimuth(source.dir));
  const wood=birch?"73432b":flowering?"753b30":mangrove?"745335":"674d31";
  const trunk=tint(wood,c,.086);
  const nodes=[],radius=min(rx,rz*1.14);
  const size=min(leaf*1.19,rx*.74);
  const length=radius*(shrub?.681:birch?.954:.894);
  const amount=tiny?4:Math.round(clamp(3+n/15,5,9));
  const rise=(shrub?.836:birch?rand(-.097,.379):fan?.511:.446)*ry/length;
  const stem=spurSet(w.green,source,az,length,rx*(shrub?.042:.028),trunk,{
    amount,paired:mangrove,breadth:shrub?1.31:1.106,rise:rise+rand(-.117,.139),
    twist:rand(-.447,.412),wind:sway*.26,random:seed,sag:birch?rand(.091,.319):rand(-.254,.193),base:.059
  });
  function bladeAt(root,angle,t,hue,angleOffset=0,longShoot=false){
    const b=angle+angleOffset+rand(-.274,.248);
    const len=size*rand(.634,1.165)*(fan?.932:1);
    const tilt=(birch?-.313:fan?-.242:-.072)+rand(-.392,.456)+root.dir[1]*.394;
    const q=polar(root.p,b,len*tilt,len*(.977-.223*abs(tilt)));
    const highlight=(q[1]-p[1])/ry;
    const color=tone(tint(hue,highlight>0?"ecd06b":"34492c",rand(.019,flowering?.058:.121)),
      (.875+.176*t+.076*clamp(highlight,-1,1))*rand(.914,1.104));
    const twist=rand(-1.133,1.136)+.183*angleOffset;
    const first=w.canopy.count;
    if(tiny&&!opts.ledge)liveLeaf(w,root.p,q,len*wide,color,len*.144,twist,root.wind+.43*sway,shape,root.wind);
    else liveLeaf(w,root.p,q,len*(fan?.429:wide*rand(.796,1.074)),color,
      len*(birch?.133:.166),twist,root.wind+sway*rand(.272,.506),fan&&longShoot?"longFan":shape,root.wind);
    w.canopy.blades.push(first,w.canopy.count);
    nodes.push({p:root.p,q,wind:root.wind,dir:root.dir});
  }
  // Rhizophora stylosa. Opposite blades share a node, then each successive
  // pair turns round the growing tip. Stiff young leaves are held higher.
  function mangrovePair(root,turn,t,hue,stage){
    const a=turn+stage*1.519+rand(-.163,.163);
    const bud=normalize(add(root.dir,scale(UP,1.34+.49*t)));
    const shoulder=[cos(a),0,sin(a)];
    const spread=normalize(subtract(shoulder,scale(bud,dot(shoulder,bud))));
    const lift=.139+.903*t*t+.147*rand(-1,1);
    const tintPair=tint(hue,stage===2?"b3c84e":"1e5c44",stage===2?.168:.274);
    for(const sign of [-1,1]){
      const ray=normalize(add(scale(bud,lift+rand(.097,.38)),scale(spread,sign)));
      const l=size*rand(.681,.959)*(stage===2?.815:1);
      const q=add(root.p,scale(ray,l));
      const first=w.canopy.count;
      liveLeaf(w,root.p,q,l*rand(.194,.238),tone(tintPair,rand(.893,1.173)),
        l*rand(.023,.104),rand(-.736,.695),root.wind+sway*.258,"rhizophora",root.wind);
      w.canopy.blades.push(first,w.canopy.count);
      nodes.push({p:root.p,q,wind:root.wind,dir:root.dir});
    }
  }
  for(const [i,first] of stem.entries()){
    const dir=azimuth(first.at(-1).dir),flip=i%2?1:-1;
    const height=(first.at(-1).p[1]-p[1])/ry;
    const hue=tone(c,(.947+.124*clamp(height,-1,1))*rand(.862,1.111));
    const count=tiny?1:open?2:n<46?2:3;
    if(fan){
      // Internodes are long on extension shoots. Short shoots are small
      // knobby spurs along the older wood and carry several folded fans.
      const spurs=open?3:5;
      for(let j=0;j<spurs;j++){
        const u=.082+.744*(j+rand(.208,.753))/spurs;
        const origin=bud(first,u);
        const a=dir+(j%2?1:-1)*rand(.981,1.579);
        const l=radius*rand(.066,.172);
        const to=polar(origin.p,a,l*rand(.273,1.029),l);
        const twig=shoot(w.green,origin,to,rx*.0136,trunk,{bend:-.253,wind:sway*.343,tip:.526});
        const blades=3+floor(seed()*3);
        for(let k=0;k<blades;k++)bladeAt(bud(twig,.47+.532*(k+.266)/blades),a,
          k/blades,hue,(k/(blades-1)-.5)*1.881);
      }
      for(let j=0;j<4;j++)bladeAt(bud(first,.796+.066*j),dir,.81,hue,(j%2?1:-1)*.79,true);
      continue;
    }
    const terminals=[first];
    for(let j=0;j<count;j++){
      const u=tiny?.372:.136+.714*(j+rand(.26,.763))/count;
      const origin=bud(first,u);
      const angle=azimuth(origin.dir)+flip*(j%2?-1:1)*rand(.607,1.338);
      const span=radius*rand(.352,.68)*(1-.24*u)*(i===0?1:.852);
      const droop=birch?rand(-.674,.164):shrub?rand(-.18,.928):rand(-.263,.656);
      const q=polar(origin.p,angle,span*droop,span);
      const chroma=tint(wood,hue,birch?.131:.291);
      const twig=shoot(w.green,origin,q,rx*(tiny?.009:.0127),chroma,
        {bend:birch?.411:rand(-.278,.247),curl:rand(-.174,.196),wind:sway*.397,tip:.158,seek:size*.573});
      terminals.push(twig);
    }
    for(const [idx,twig] of terminals.entries()){
      const leaves=tiny?3:open?4:n<47?5:birch?6:5;
      const b=azimuth(twig.at(-1).dir);
      const wash=tone(hue,rand(.892,1.095));
      if(mangrove){
        const start=b+rand(.37,1.2);
        for(let j=0;j<3;j++){
          const u=[.368,.681,.926][j]+rand(-.045,.048);
          mangrovePair(bud(twig,u),start,u,wash,j);
        }
      }else for(let j=0;j<leaves;j++){
        const v=(j+rand(.397,.966))/leaves;
        const u=mix(idx===0?.384:.169,1,v);
        const root=bud(twig,u);
        const turn=rand(.756,1.255)*(1-.447*v);
        const angle=b+.273*sin(j*2.29+i);
        bladeAt(root,angle,v,wash,turn*flip*(j%2===0?-1:1));
      }
      if(!open&&!tiny&&idx===1){
        // An interior brush load rides the branch, below the crisp contour.
        const first=w.canopy.count,center=bud(twig,.453);
        inkLeaf(w.canopy,center.p,min(radius*.231,size*.69),tone(hue,.764),b,
          rand(-.567,.53),center.wind,2);
        w.canopy.blades.push(first,w.canopy.count);
      }
    }
  }
  return nodes;
}
function bush(w,x,z,r,c="77803a",rise=0) {
  const mark=beginSpray(w);
  const base=w.at(x,z,rise-.016);
  const center=shift(base,0,r*.765,0);
  const knee=shift(base,r*.109,r*.395,-r*.093);
  timber(w.green,[base,knee,center],[r*.091,r*.065,r*.039],"664930",{sides:8});
  const stemEnd=w.green.count;
  crown(w,center,[r,r*.574,r*.93],c,48,{leaf:r*.38,sway:.21});
  w.cover(x,z,r*.52);
  const group=mark(base,r,"bush");
  group.stemEnd=stemEnd;
  return group;
}

function broadleaf(w,...args){return HiddenColor.crown(w,"broadleaf",()=>broadleafShape(w,...args))}
function broadleafShape(w,x,z,h,c,opts={}) {
  const {start=w.at(x,z,-.045),spread=.32,trunk="62503a",lean=.12,leaf=h*.057,
    amount=8,bark=mat.trunk,petals=false,fruit=false}=opts;
  const m=w.green;
  const angle=w.rand(0,TAU);
  const ginkgo=w.id===17||opts.ginkgo===true;
  const growth=angle+4.273*x+2.66*z;
  // Heavy fruit and flowering crowns open earlier than an upright ginkgo.
  // Successive flushes retain a bias towards the free side of the hillside.
  const bias=ginkgo?.017:petals?.114:fruit?.092:.069;
  const spreadAge=ginkgo?.995:fruit?.851:petals?.79:.929;
  const height=h*spreadAge*(ginkgo?1.:1.+.067*cos(4.41*growth));
  const points=[start];
  for(const t of [.121,.304,.468,.641,.811,1]){
    const stroll=sin(1.31*t);
    const dx=bias*t*cos(growth)+.047*stroll*sin(5.291*t+angle)+.016*sin(8.31*t+growth);
    const dz=bias*t*sin(growth)-.024*stroll*cos(5.579*t+growth)+.015*sin(9.317*t+angle);
    points.push(shift(start,t*lean+dx*h,height*t,dz*h));
  }
  const radii=[.066,.049,.037,.03,.022,.013,.0045].map(v=>v*h*(ginkgo?1.136:1));
  const bole=timber(m,points,radii,trunk,{grooves:1,old:h>1.3,material:bark===mat.trunk?mat.bark:bark});
  w.cover(x,z,h*.101);
  if(!opts.start)for(let i=0;i<6;i++){
    // Do not bridge a hollow with a long straight root. Follow the actual
    // triangular hillside and dive into it before a steep drop.
    const a=i*2.399+angle,reach=h*w.rand(.096,.192);
    const path=[bud(bole,.149+.049*sin(1.201+2.399*i)).p],widths=[.039*h];
    const footHeight=w.soilAt(x,z);
    let last=footHeight;
    for(let j=1;j<=7;j++){
      const u=j/7,arc=a+.171*sin(4.*u+i)+.061*(1-u);
      const next=polar(start,arc,0,reach*u);
      const soil=w.soilAt(next[0],next[2]);
      if(abs(soil-footHeight)>.074*h||abs(soil-last)>.048*h)break;
      next[1]=soil+(.052*pow(1-u,2)-.027*smooth(.475,1,u))*h;
      path.push(next);
      widths.push((.031*pow(1-u,.886)+.001)*h);
      last=soil;
    }
    if(path.length<3)continue;
    const q=path.at(-1);
    q[1]=w.soilAt(q[0],q[2])-.035*h;
    widths[widths.length-1]=h*.002;
    timber(m,path,widths,trunk,{parent:bole,sides:10,steps:2,grooves:1.21});
  }
  // On a terrace an uphill branch needs room for its future tips.
  // Probe the next fan of buds too, so the extension can lift gradually
  // instead of kinking at the bank or clipping off a whole spray.
  function bankClearance(end,az,reach){
    if(w.id!==13&&w.id!==20)return;
    let level=w.soilAt(end[0],end[2]);
    for(const offset of [-.77,0,.77]){
      const p=polar(end,az+offset,0,reach);
      level=max(level,w.soilAt(p[0],p[2]));
    }
    const room=end[1]-level;
    end[1]+=h*Math.log1p(exp((.112-room/h)*21.7))/21.7;
  }
  const kind=opts.kind||(ginkgo?"ginkgo":fruit?"fruit":petals?"peach":"broadleaf");
  for(let j=0;j<amount;j++){
    const t=j/amount;
    const a=angle+j*2.399+w.rand(-.32,.31);
    const width=h*spread*(1-.57*t)*w.rand(.613,1.059);
    const reach=(fruit?.243:petals?.279:.328)+t*(fruit?.679:.599)+w.rand(-.192,.183)/amount;
    const node=bud(bole,reach),begin=node.p;
    const phase=growth+j*2.17;
    const lift=h*((ginkgo?.235:fruit?.147:petals?.162:.189)-.084*t+w.rand(-.039,.044));
    const end=polar(begin,a,lift,width);
    if(w.id===17&&end[1]<2.836)end[0]=max(end[0],2.538);
    bankClearance(end,a,h*spread*.598);
    const radius=min(node.r*(fruit?.661:.614),h*(.022-.013*t));
    const weight=(fruit?.624:petals?.332:.216)*(.956-.681*t+.226*cos(phase));
    const limb=grownLimb(m,bole,node,end,radius,radius*.266,trunk,{
      material:bark===mat.trunk?mat.bark:bark,phase,load:weight,
      spring:(fruit?.213:ginkgo?.52:.461)+.172*cos(phase*3.44),
      curl:.269*sin(phase*2.76),carry:.421+.168*cos(phase)
    });
    const hue=Array.isArray(c)?w.pick(c):tone(c,w.rand(.85,1.14));
    const leafMass=h*spread*w.rand(.419,.654)*(1-.17*t);
    const shoots=crown(w,end,[leafMass,leafMass*w.rand(.61,.924),leafMass*.886],hue,h>.7?58:36,
      {leaf:leaf*(ginkgo?1.17:1.22),wide:petals?.34:fruit?.246:.306,sway:.19,petals,base:bud(limb,1),kind});
    if(h>.72 && (j%2===0||ginkgo)){
      const node=bud(limb,.477+.143*sin(1.83*j+growth));
      const second=polar(node.p,a+(j%3?.893:-1.103),h*(.089+.049*sin(j*.649+growth)),leafMass*.943);
      if(w.id===17 && second[1]<2.68)second[0]=max(second[0],2.519);
      bankClearance(second,azimuth(subtract(second,node.p)),.823*leafMass);
      const lateral=shoot(m,node,second,h*.0081,trunk,{bend:(fruit?.076:-.238)+.093*cos(phase),curl:.218*sin(angle+j),wind:.029,tip:.338,seek:leafMass*.29});
      crown(w,second,[leafMass*.827,leafMass*.591,leafMass*.71],tone(hue,.923),32,
        {leaf:leaf*1.03,open:true,sway:.168,petals,base:bud(lateral,1),kind});
    }
    // Select separate sites for blossom spurs and hanging fruit.
    if(petals||fruit)shoots.sort((a,b)=>a.p[1]-b.p[1]);
    const pluck=()=>shoots.splice(floor(w.seed()*shoots.length),1)[0];
    if(petals){
      for(let k=0;k<12;k++){
        const joint=pluck();
        const node=blend3(joint.p,joint.q,.514);
        blossom(w,node,leafMass*w.rand(.099,.211),w.pick(["f8d4c1","de6465","e7907c","f1bfbe"]),5,joint);
      }
    }
    if(fruit) {
      for(let k=0;k<5;k++) {
        const {p,wind}=pluck(),orange=shift(p,.004,-.06,.012);
        line(m,quadraticBezier(p,shift(p,.01,-.014,.009),orange,9),.0029,"846835",mat.wood,4,wind,wind);
        ellipsoid(m,orange,[.039,.042,.038],w.pick(["df7f22","e89a3e","df7a22"]),mat.bloom,0,12,8,wind);
        line(m,[shift(orange,0,.039,0),shift(orange,0,.041,0)],[.012,.007],"53572d",mat.wood,6,wind,wind);
      }
    }
  }
  const apex=bud(bole,1),r=h*spread*.491;
  crown(w,apex.p,[r,r*.919,r*.863],Array.isArray(c)?c.at(-1):c,46,
    {leaf:leaf*1.08,kind,base:apex,petals,sway:.167});
  return points;
}

// Short, tapered strokes sharing a central twig. The vanes are true geometry
// so the outline and underside also hold up when viewed from the rear.
function sprayTip(mesh,p,q,r,c,wind,base=wind*.35){
  const axis=normalize(subtract(q,p)),side=normalize(cross(axis,[.27,.86,.34]));
  const n=normalize(add([0,.93,0],scale(axis,.39)));
  const shoulder=blend3(p,q,.31);
  const root=tone(c,.742);
  mesh.vertex(add(shoulder,scale(side,r)),n,c,mat.needle,mix(base,wind,.31));
  mesh.vertex(subtract(p,scale(side,r*.66)),n,root,mat.needle,base);
  mesh.vertex(q,n,tint(c,"ebdf91",.142),mat.needle,wind);
}
// A spruce carries drooping side shoots below its main leaders. Larch
// spur shoots turn up in small golden fans instead. The joints use the
// same flex weights as the supporting twig so no needles drift in a gust.
function evergreenSpray(w,node,a,len,fall,hue,twist,rootFlex,sparse,random){
  const mesh=w.canopy;
  const lateral=[-sin(a),0,cos(a)];
  const axis=[cos(a),0,sin(a)];
  const down=sparse?.17+.21*random():.51+.57*random();
  const lean=sparse?.876:.69;
  const wind=rootFlex+(sparse?.119:.086);
  const n=normalize(add(add(scale(axis,down),UP),scale(lateral,twist)));
  const rise=fall+(sparse?.237:.122);
  const at=t=>shift(node,cos(a)*len*(1.-(1.-lean)*t)*t,len*t*(rise-down*t),sin(a)*len*(1.-(1.-lean)*t)*t);
  const roots=[node,at(.43),at(.758),at(1)];
  if(len>.079){
    const samples=sparse?7:12;
    const t=Array.from({length:samples+1},(_,j)=>j/samples);
    line(w.green,t.map(at),t.map(u=>len*mix(.0101,.0017,u)),tint("75502d",hue,.397),mat.wood,3,wind,rootFlex);
  }
  const width=sparse?.059:.146;
  const leaf=(i,j)=>{
    const t=[0,.43,.758,1][i];
    const p=add(roots[i],scale(lateral,[.122,1,.69,0][i]*len*width*j));
    const c=tone(hue,(.642+.478*t)*(1+.103*j));
    return [p,n,c,mat.needle,mix(rootFlex,wind,t)];
  };
  // A narrow inner wash carries the colour between individual needles.
  for(let i=1;i<4;i++){
    const left=leaf(i-1,-1),right=leaf(i-1,1),end=leaf(i,1),next=leaf(i,-1);
    for(const v of [left,right,end])mesh.vertex(...v);
    if(i<3)for(const v of [left,end,next])mesh.vertex(...v);
  }
  const count=4;
  for(let k=0;k<count;k++){
    const t=(k+.25+random()*.62)/count;
    const root=at(t);
    const size=len*(.426+random()*.249-.173*t);
    const rootWind=mix(rootFlex,wind,t);
    if(sparse){
      for(let j=0;j<4;j++){
        const tip=polar(root,j*1.54+t*6.11,size*(.227+.353*random()),size*(.21+.413*random()));
        sprayTip(mesh,root,tip,size*.024,tone(hue,.989+.294*random()),rootWind+.027,rootWind);
      }
    }
    const angle=a+random()*.42-.21;
    for(const sign of [-1,1]){
      const b=angle+sign*(.523+random()*.881);
      const drop=sparse?.036+random()*.517:(-.289-random()*.992)*(.627+.493*t);
      const tip=polar(root,b,drop*size,size*(.633+random()*.452));
      const tintBase=tone(hue,.643+.424*t+.338*random());
      pineNeedle(mesh,root,tip,len*(sparse?.021:.039),tintBase,wind+.013*k,rootWind);
      if(k%2===0){
        const spike=polar(root,b+sign*.47,drop*size*1.085+size*(sparse?.373:-.321),size*.71);
        pineNeedle(mesh,root,spike,len*(sparse?.013:.025),tone(tintBase,1.169),wind+.025,rootWind);
      }
    }
  }
}
function conifer(w,...args){return HiddenColor.crown(w,"conifer",()=>coniferShape(w,...args))}
function coniferShape(w,x,z,h,c="365646",opts={}) {
  const {start=w.at(x,z,-.065),width=.22,whorls=10,sparse=false}=opts;
  const m=w.green;
  const detail=randomSequence(floor(17331*(x+3)+26719*(z+3))+(opts.salt||0));
  const f0=opts.figure,col=f0?.type==="column",tier=f0?.type==="tiers";
  const baseY=f0?f0.clear*.01:(sparse?.168:.154);
  const tian=w.id===14;
  const lean=(detail()-.5)*.079+(opts.incline||0);
  const top=shift(start,h*lean,h,h*(detail()-.5)*.044);
  const trunk=Array.from({length:10},(_,i)=>blend3(start,top,i/9));
  const bark=sparse?"775138":"5d4a36";
  const bole=timber(m,trunk,[.041,.028,.022,.019,.017,.014,.011,.009,.005,.0016].map(t=>t*h),bark,{grooves:.846,steps:h>1.49?3:2});
  w.cover(x,z,h*.056);
  const broken=detail()*TAU;
  const spread=(tian?.782:sparse?1.071:.943)*(.934+.153*detail());
  const rand=(a,b)=>mix(a,b,detail());
  // Unequal pseudo-whorls. A smaller interwhorl branch can occupy a gap.
  // Keep the leader exposed and let the outer ends recover from the sag.
  const step=(f0?.978-baseY:sparse?.816:.837)/whorls;
  for(let i=0;i<whorls;i++) {
    const t=i/whorls;
    const u=baseY+step*(i+rand(-.12,.12));
    const topWidth=col?.619+.317*sin(3.183*t)-.288*pow(t,5):pow(1.-t,tian?.863:tier?.693:.847);
    const r=h*width*(.054+.911*topWidth)*rand(.896,1.113)*spread;
    const n=(sparse?4:5)+floor(detail()*2.78)-(i===whorls-1?1:0);
    const a0=rand(0,TAU),gap=detail()<.72;
    for(let j=0;j<n+(gap?1:0);j++) {
      const extra=j===n;
      const angle=TAU*(extra?.432:j)/n+a0+rand(-.264,.264);
      const t0=clamp(u+step*(extra?.512:((j*3%n+.52)/n-.5)*.413+rand(-.045,.045)));
      const base=bud(bole,t0),begin=base.p;
      const side=cos(angle-broken);
      const len=r*rand(.753,1.193)*(1+.112*side)*(extra?.47:detail()<.087?.731:1);
      const lift=col?min((1.07-t0)*h*.568,h*(.138+.078*detail())):
        ((f0?-.0017*f0.droop:sparse?-.138:-.278)+.794*t+rand(-.183,.201))*len;
      const end=polar(begin,angle,lift,len);
      const spring=.041+.028*t;
      const hue=tone(c,rand(.82,1.187)*(.837+.368*t+.081*side));
      const mark=beginSpray(w);
      const branch=shoot(m,base,end,h*.0066*(1-.544*t)*(extra?.67:1),bark,{
        bend:col?-.093:rand(-.613,-.313)+.126*t,curl:rand(-.207,.207),
        carry:.126,wind:spring,tip:.119,sides:6,steps:9});
      const at=v=>bud(branch,v).p;
      const sprays=extra?5:sparse?10:col?13:9;
      if(!sparse) {
        const core=w.canopy.count;
        // A central wash follows the arc and dies away before the collar.
        const elbow=at(.528);
        blade(w.canopy,at(.082),elbow,len*.117,tone(hue,.716),-.018*len,rand(-.229,.231),spring*.528,mat.needle);
        blade(w.canopy,elbow,end,len*.096,tone(hue,.868),-.019*len,rand(-.23,.23),spring,mat.needle);
        w.canopy.blades.push(core,w.canopy.count);
      }
      for(let k=0;k<sprays;k++) {
        const v=.081+.917*(k+rand(.121,.941))/sprays;
        const root=bud(branch,v);
        const a=azimuth(root.dir)+rand(-.316,.316)+(k%2?1:-1)*rand(.847,1.317)*(1-.697*v);
        const falling=col?.48+rand(-.09,.52):rand(-.207,.159)+.114*t-(f0?.0031*f0.droop:0.);
        const tuft=len*rand(sparse?.237:.354,sparse?.519:.696)*(1.221-.49*v)+h*(col?.049-.019*t:.021-.011*t);
        const green=tone(hue,rand(.819,1.153)*(.879+.256*v)),arch=rand(-.61,.53);
        const offset=w.canopy.count;
        evergreenSpray(w,root.p,a,tuft,falling,green,arch,root.wind,sparse,detail);
        w.canopy.blades.push(offset,w.canopy.count);
      }
      if(!sparse&&!extra&&t>.33&&t<.8&&detail()<.09) {
        const p=at(.712),size=.021*h;
        const tip=shift(p,.005,-1.158*size,0);
        ellipsoid(m,tip,[.409*size,1.296*size,.367*size],"805634",mat.wood,0,7,6,spring*.712);
      }
      if(t0<.652)mark(begin,len,"bough");
    }
  }
  for(let i=0;i<24;i++){
    const q=blend3(top,start,detail()*.066);
    const tip=polar(q,i*2.399,h*(.011+detail()*.027),h*detail()*.036);
    sprayTip(w.canopy,q,tip,h*.005,tone(c,.75+.591*detail()),.153);
  }
}
// White bark rolls across the trunk, never along it. Keep the small
// pecking patch cylindrical so the bill, feet and stiff tail all meet it.
function birch(w,p,q,r,old=false,paint=null) {
  const delta=subtract(q,p),length=hypot(...delta);
  const dir=normalize(delta);
  const side=normalize(cross(dir,abs(dir[1])<.9?UP:[0,0,1]));
  const depth=cross(dir,side);
  const bark=old?"b3a68a":"e3dac5",m=w.green;
  const taper=old?.29:.865;
  const profile=u=>r*(1.-taper*pow(u,2.74));
  const seed=p[0]*371.+p[2]*565.;
  const detail=randomSequence(floor(975342+seed*31));
  const variation=t=>old?.673:abs(p[0]+.81)<.01?smooth(.151,.211,abs(t-.318)):1.;
  const topAz=seed*1.117;
  const center=t=>{
    const base=add(blend3(p,q,t),scale(depth,sin(8.81*t+seed)*r*.113*variation(t)*sin(t*Math.PI)));
    if(old)return base;
    const tilt=smooth(.538,1.,t);
    return polar(base,topAz+.281*sin(13*t+seed),0,r*tilt*(.523+.378*cos(seed+t*9.)));
  };
  const root=t=>old?0.:1.-smooth(.0,.113,t);
  function outside(t,a,lift=0) {
    const flute=.027*sin(a*4.+t*9.+seed)+.023*cos(a*7.-t*4.)+.008*sin(a*13.+t*37.);
    const basal=root(t)*(.295+.18*sin(6*a+seed)+.113*cos(4*a-t*3.));
    const rad=profile(t)*(1+basal+flute*variation(t))+lift;
    const radial=add(scale(side,cos(a)),scale(depth,sin(a)));
    return add(center(t),scale(radial,rad));
  }
  const rings=Math.ceil(length*29);
  const support=Array.from({length:rings+1},(_,i)=>({p:center(i/rings),r:profile(i/rings)}));
  surface(m,old?42:36,rings,(u,t)=>{
    const a=TAU*u;
    const streak=.049*cos(5*a+t*13.+seed)+.037*cos(9*a-t*21.+seed);
    const basal=root(t)*(.724+.21*cos(6*a-1.41));
    const white=tint(tone(bark,.997+streak),old?"5f4e3d":"6c5949",basal);
    const change=old?0:smooth(.641,1.012,t+.041*cos(a*3.3+11*t+seed)+.034*streak);
    return {p:outside(t,a),c:tint(white,"885936",change),aux:washUV(u,t)};
  },mat.birch,true);
  if(!old){
    const anchor=center(1),tangent=normalize(subtract(anchor,center(.979)));
    const asp=paint?clamp(length/2.51,.26,1.131):1;
    const end=polar(anchor,topAz,(.214+.071*cos(seed))*asp,(.067+.053*sin(seed))*asp);
    const top=shoot(m,{p:anchor,r:profile(1),dir:tangent,u:1},end,r*.137,"845c3d",
      {material:mat.birch,curl:.18,bend:.147,sides:12,tip:.341,steps:9,wind:.018});
    crown(w,end,scale([.324,.211,.286],asp),paint||"db9b2d",49,{leaf:.109*asp,wide:.32,base:bud(top,1),kind:"birch",open:true});
    for(const [j,sign] of [[.071,1],[.487,-1]]){
      const origin=bud(top,j),a=topAz+sign*1.86;
      const tip=polar(origin.p,a,(.087+.061*sin(seed))*asp,(.136+.048*cos(seed*1.17))*asp);
      const sub=shoot(m,origin,tip,origin.r*.492,"855637",{bend:.241,wind:.089});
      crown(w,tip,scale([.178,.137,.195],asp),paint||"dc9629",27,{leaf:.096*asp,wide:.32,base:bud(sub,1),kind:"birch",open:true});
    }
    for(let i=0;i<6;i++){
      const a=i*2.39996+.3*seed;
      const foot=polar(p,a,0,r*(1.53+.984*detail()));
      foot[1]=w.y(foot[0],foot[2])-.026;
      const knee=blend3(center(.051),foot,.55);
      knee[1]=max(knee[1],.016+foot[1]);
      timber(m,[center(.054+.028*(.5+.5*sin(a*3.1))),knee,foot],[r*.611,r*.45,.007],"746454",{parent:support,grooves:.69,sides:12});
    }
  }else{
    for(let i=0;i<4;i++){
      const inset=profile(1)*(.931-.213*i);
      rod(m,add(q,scale(dir,.001+i*.002)),add(q,scale(dir,.003+i*.002)),
        inset,["6f4832","c69356","a67a45","c99253"][i],mat.wood,33);
    }
  }
  for(let i=0;i<length*24;i++) {
    const t=w.rand(.03,.93);
    const angle=w.rand(0,TAU),span=w.rand(.184,1.44);
    const width=w.rand(.023,.184)*r;
    const ink=w.pick(["534438","675344","887a65","403a33"]);
    const curl=detail()>.67&&t<.831&&variation(t)>.574;
    const band=(k,row)=>{
      const s=k/9,a=angle+span*s;
      const h=width*pow(sin(Math.PI*s),.54)*(.856+.231*sin(22.21*s+i));
      const line=t+width*(.18*sin(3*s+i)+.077*cos(13.73*s+i)+.16*s)/length;
      const u=line+h*row/length;
      const lift=.0006+(curl?max(0.,row-.28)*h*.391:0.);
      return outside(u,a,lift);
    };
    for(let k=0;k<9;k++){
      m.quad(band(k,-.453),band(k+1,-.453),band(k+1,.438),band(k,.438),tone(ink,.85+detail()*.38),mat.wood);
      if(curl) {
        m.quad(band(k,.426),band(k+1,.426),band(k+1,1.27),band(k,1.27),"bf9e72",mat.birch);
        m.quad(band(k,1.27),band(k+1,1.27),band(k+1,1.73),band(k,1.73),"f4e6bf",mat.birch);
      }
    }
  }
  return {center,support};
}
function bamboo(w,...args){return HiddenColor.crown(w,"bamboo",()=>bambooShape(w,...args))}
function bambooShape(w,x,z,h,lean,c="667d36",droop=.14) {
  const segments=10;
  const radius=h*.0132;
  const start=w.at(x,z,-.052);
  const path=t=>shift(start,lean*pow(t,1.5),h*(t-droop*t*t*t),.09*sin(t*2));
  for(let i=0;i<segments;i++){
    const u=i/segments,base=path(u),tip=path(u+.1);
    const r=radius*(1-.54*u);
    const dir=normalize(subtract(tip,base));
    const cap=add(tip,scale(dir,.008));
    line(w.green,[base,blend3(base,tip,.19),blend3(base,tip,.73),tip],[r,r*.967,r*.935,r*.992],c,mat.wood,17);
    line(w.green,[subtract(tip,scale(dir,.015)),tip,cap],[r,r*1.113,r*1.084],"a0a158",mat.wood,16);
    rod(w.green,cap,add(cap,scale(dir,.007)),r*1.087,"496027",mat.wood,16,r*.95);
    if(i<2 || (i<5 && w.seed()<.62))continue;
    const a=(i%2?0:Math.PI)+w.rand(-.85,.85);
    const mark=beginSpray(w);
    // A bamboo node carries two unequal branches in a shallow fan.
    // They open to the same side, the next pair to the opposite side.
    const reach=h*w.rand(.10,.21),side=i%2?1:-1;
    const hue=tone(c,w.rand(.87,1.31));
    for(let j=0;j<2;j++){
      const angle=a+(j?.659:-.197)*side;
      const span=reach*(j?.619+.096*sin(i*1.59+x):1);
      const base=polar(tip,angle,.003*j,.338*r);
      const end=polar(base,angle,h*(j?.069:.101),span);
      const twig=shoot(w.green,{p:base,dir,r},end,h*(j?.00196:.00312),tone(c,j?.984:.823),
        {bend:.559,curl:side*(j?-.136:.117),steps:10,tip:.23,wind:j?.118:.137});
      const count=j?5:8;
      for(let k=0;k<count;k++){
        const v=(k+w.rand(.191,.84))/count,t=.177+.823*v;
        const joint=bud(twig,t);
        const s=side*(k%2===0?1:-1);
        const a0=angle+s*w.rand(.447,1.417)*(1.-.683*v);
        const slope=h*w.rand(-.111,.028);
        const size=h*w.rand(.074,.163)*(j?.863:1.);
        const tipLeaf=polar(joint.p,a0,slope-.193*v*size,size);
        const shade=tone(hue,w.rand(.811,1.149)*(.868+.183*v));
        const twist=w.rand(-1,1);
        const addLeaf=(root,pt,width,hue,turn)=>{
          const first=w.canopy.count;
          liveLeaf(w,root.p,pt,h*width,hue,h*.021,turn,root.wind+.268,"lance",root.wind);
          w.canopy.blades.push(first,w.canopy.count);
        };
        addLeaf(joint,tipLeaf,j?.0074:.0086,shade,twist);
        if(k%2===0){
          const sub=bud(twig,t-.043);
          const q=polar(sub.p,angle-s*(.883-.42*v),-.017*h+.32*slope,size*.891);
          addLeaf(sub,q,.0078,tone(shade,.895),-twist*.827);
        }
      }
    }
    if(i<6)mark(tip,h*.24,"bough");
  }
  w.cover(x,z,radius*1.7);
}
