"use strict";

// Cubic chords with limited end tangents. Bark, tendrils and articulated
// animal contours all use the same interpolation at the hand-placed knots.
function fair(points,u) {
  const last=points.length-1,t=clamp(u)*last,i=min(last-1,floor(t)),f=t-i;
  const a=points[max(0,i-1)],b=points[i],c=points[i+1],d=points[min(last,i+2)];
  const h=f*(1-f)*.5;
  return b.map((v,k)=>mix(v,c[k],f*f*(3-2*f))+h*((1-f)*(c[k]-a[k])-f*(d[k]-v)));
}
function washUV(s,t){
  return Math.round(4095*clamp(s))+4096*Math.round(4095*clamp(t));
}
// Use 10 bits per UV channel and 4 for the pigment load. Related leaves
// share the colour of a wash, with just a few strokes laid on more dryly.
function leafUV(u,v,load=.5){
  return Math.round(clamp(u)*1023)+1024*Math.round(clamp(v)*1023)+1048576*(1+Math.round(14*clamp(load)));
}
function leafPhase(p,q){
  return 37.11*hash2(floor(q[0]*1537+p[2]*227),floor(q[2]*1563+p[1]*231),floor(q[1]*1112));
}
function leafTint(p,seed){
  const t=noise2(3.48*p[0]+.87*p[1],3.16*p[2]-2.32*p[1],77);
  return clamp(.091+.858*t+.233*sin(seed));
}
// Find the nearest point on the support axis. A branch collar is wider
// below the crotch and its normal turns into that of the older stem.
function barkUnion(parent,p) {
  let shortest=Infinity,edge,along,offset;
  for(let i=1;i<parent.length;i++){
    const a=parent[i-1].p,b=parent[i].p;
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const x=p[0]-a[0],y=p[1]-a[1],z=p[2]-a[2];
    const t=clamp((x*dx+y*dy+z*dz)/max(1e-11,dx*dx+dy*dy+dz*dz));
    const u=x-t*dx,v=y-t*dy,w=z-t*dz;
    const distance=u*u+v*v+w*w;
    if(distance<shortest){shortest=distance;edge=i;along=t;offset=[u,v,w];}
  }
  const radius=mix(parent[edge-1].r,parent[edge].r,along);
  return {n:normalize(offset),d:sqrt(shortest)-radius,r:radius};
}

// Transport a transverse frame along the living centreline, including
// horizontal boughs and sharp bends. Each knot is a real ring in the mesh.
function timber(m,path,radii,c,options={}){
  const {sides=9,flex=0,grooves=1,material=mat.bark,old=false}=options;
  const parent=options.parent;
  // An extending leader shares its predecessor's last ring, even when a
  // different number of sides would have been enough for the thinner tip.
  // Only genuine lateral junctions need a buried collar.
  const tip=parent?.at(-1);
  const radius=typeof radii==="number"?path.map(()=>radii):[...radii];
  const continuation=tip?.rim && hypot(...subtract(tip.p,path[0]))<1e-6 &&
    radius[0]>.631*tip.r && dot(normalize(subtract(path[1],path[0])),tip.dir)>.679;
  const socket=parent&&!continuation?barkUnion(parent,path[0]):null;
  if(continuation)radius[0]=tip.r;
  const wide=max(...radius),stem=wide>.064;
  const count=options.steps??(wide>.125?5:stem?4:wide>.029?3:2);
  const around=continuation?tip.rim.length:max(sides,wide>.246?64:wide>.16?50:wide>.095?32:wide>.055?24:wide>.029?18:10);
  const phase=path[0][0]*7.3-path[0][2]*5.17+path[1][1]*9.33;
  const knots=woodPath(path,radius,count,continuation?tip.dir:null);
  const slices=knots.length-1;
  const centers=knots.map(v=>v.p);
  let side=continuation?tip.side:null,distance=0;
  const frames=centers.map((p,i)=>{
    const dir=i===0&&continuation?tip.dir:normalize(subtract(centers[min(slices,i+1)],centers[max(0,i-1)]));
    if(!side)side=cross(dir,abs(dir[1])>.87?[0,0,1]:UP);
    const binormal=normalize(cross(dir,side));
    side=normalize(cross(binormal,dir));
    if(i)distance+=hypot(...subtract(p,centers[i-1]));
    return {p,side,binormal,dir,distance,r:knots[i].r,u:knots[i].u,wind:flex*i/slices};
  });
  // Incised bark follows the growth direction. The outer contour is wavy,
  // and flutes drift a little with the twist of the stem.
  function sample(u,i) {
    if(continuation&&i===0){
      const v=tip.rim[Math.round(u*around)%around];
      return {...v,aux:washUV(u,0)};
    }
    const f=frames[i], t=i/slices, a=TAU*u;
    const b=phase+f.distance*2.33;
    const ridge=.046*sin(5*a+b)+.031*cos(8*a-.67*b)+.016*sin(13*a+3.1*b);
    const groove=pow(.5+.5*cos(9*a+b+.51*sin(4*a+b)),6);
    // The first ring belongs *inside* the parent. An exposed end cap
    // would look like a cylindrical cuff on a slender horizontal branch.
    const collar=socket && socket.d<0?min(f.r,-.587*socket.d):f.r;
    const neck=socket?mix(collar,f.r,smooth(.013,.94,f.distance/(.001+socket.r))):f.r;
    const r=neck*(1+grooves*(ridge-.045*groove+.067*cos(3*a-.36*b)));
    const n=add(scale(f.side,cos(a)),scale(f.binormal,sin(a)));
    let p=add(f.p,scale(n,r)),joint,contact=1;
    if(socket && f.distance<3.6*(wide+socket.r)) {
      const mount=barkUnion(parent,p);
      const h=mount.d/max(.003,min(mount.r,r));
      const scaleOut=(1.-smooth(.014,1.41,h))*(.164-.092*n[1])*(1+.13*cos(3*a+phase));
      p=add(p,scale(n,r*scaleOut));
      const join=(1.-smooth(.0,1.23,h))*.574;
      if(join>0 && dot(n,mount.n)>-.788)joint=scale(mount.n,join);
      contact=1.-.166*exp(-4.*h*h)+.061*exp(-10.*(h-.427)**2);
    }
    const hue=tone(c,(.987+ridge*1.45-.113*groove)*(.853+.147*smooth(0,.18,t))*contact);
    return {p,c:hue,n,joint,flex:flex*t,aux:washUV(u,f.distance/max(.001,distance))};
  }
  const rings=frames.map((f,i)=>Array.from({length:around+1},(_,j)=>sample(j/around,i)));
  // Normals are radial with a partial contribution from actual grooves.
  // Full faceting on a tight inner bend would invert some normals.
  for(let i=0;i<=slices;i++)for(let k=0;k<=around;k++){
    const v=rings[i][k],f=frames[i];
    if(i===0&&continuation)continue;
    const across=subtract(rings[i][(k+1)%around].p,rings[i][(k+around-1)%around].p);
    const up=subtract(rings[min(i+1,slices)][k].p,rings[max(i-1,0)][k].p);
    let normal=normalize(cross(across,up));
    if(dot(normal,v.n)<0)normal=v.n;
    v.n=normalize(blend3(v.n,normal,.74));
    if(v.joint)v.n=normalize(add(v.n,v.joint));
    if((i===0||i===slices)&&k>0)m.tri(f.p,rings[i][k-1].p,v.p,c,mat.wood,v.flex,i?f.dir:scale(f.dir,-1));
  }
  surface(m,around,slices,(u,t,i,j)=>rings[j][i],material,true);
  // Broken feathered scales hug the outside of mature pine and willow bark.
  if(stem && old){
    const rng=randomSequence(floor(156147+932*phase));
    const n=min(180,floor(distance*86));
    for(let k=0;k<n;k++){
      const i=1+floor(rng()*(slices-2)),j=floor(rng()*around);
      if(frames[i].r<.036)continue;
      const len=1+floor(rng()*2),width=.38+rng()*.56;
      const mid=rings[i][j],radius=frames[i].r;
      const bay=tone(c,.87+rng()*.36);
      const at=(z,r,q)=>{
        const v=rings[z][j],b=rings[z][(j+1)%around];
        return add(blend3(v.p,b.p,r),scale(v.n,q*radius));
      };
      const a=at(i-1,.29,-.013),b=at(i,0,.018),d=at(i,width,.022);
      const e=at(min(slices,i+len),width*.82,-.012);
      const lip=at(i,width*.57,.045);
      m.tri(a,b,lip,bay,mat.wood,0,mid.n);
      m.tri(a,lip,d,tone(bay,1.19),mat.wood,0,mid.n);
      m.tri(b,lip,e,tone(bay,.77),mat.wood,0,mid.n);
      m.tri(d,lip,e,bay,mat.wood,0,mid.n);
    }
  }
  if(options.scars || (old && wide>.105 && slices>23)){
    // Dry cambium breaks into tapered plates on the surface of a bend.
    // Sample the same adjacent vertices as the bole, including its flutes.
    const rng=randomSequence(floor(97425+phase*107));
    const n=options.scars?71:floor(22*distance);
    function barkAt(i,a,lift) {
      const j=(floor(a)%around+around)%around,t=a-floor(a);
      const u=rings[i][j],v=rings[i][j+1];
      const normal=normalize(blend3(u.n,v.n,t));
      const p=add(blend3(u.p,v.p,t),scale(normal,frames[i].r*lift));
      return {p,normal};
    }
    for(let j=0;j<n;j++){
      const row=1+floor(rng()*(slices-4));
      if(frames[row].r<.055)continue;
      const length=min(slices-row-1,4+floor(5.*rng()+4.*rng()));
      const start=rng()*around,curve=.71*(rng()-.5);
      const width=.39+1.071*rng();
      const bright=tint(c,"d7995a",.114+.334*rng());
      const dark=tint(c,"261e1b",.431+.387*rng());
      let prior;
      for(let i=0;i<=length;i++){
        const t=i/length;
        const taper=sin(Math.PI*t);
        const radius=width*(.019+taper*(.711+.389*rng()));
        const a=start+sin(t*3.+phase)*.591+curve*i+.227*rng();
        const s=taper*.032-.005;
        const rowVerts=[[-.361,s*.64,dark],[0,s+.007,dark],[.176,s+.016,bright],[.81,s-.026,c]].map(([off,lift,hue])=>{
          const {p,normal}=barkAt(i+row,a+off*radius,lift);
          return [p,normal,tone(hue,.889+.194*rng()),mat.wood,flex*(row+i)/slices];
        });
        if(i>0)for(let k=1;k<rowVerts.length;k++){
          const u=prior[k-1],v=prior[k],b=rowVerts[k-1],d=rowVerts[k];
          for(const q of [u,b,d,u,d,v])m.vertex(...q);
        }
        prior=rowVerts;
      }
    }
  }
  if(wide>.014)roomFor(m).reserve(frames,.009);
  frames.at(-1).rim=rings.at(-1).slice(0,around);
  return frames;
}

// Leaves come off a short spur in fans. The petiole, bifid notch and pleats
// stay visible from below. The packing is radial for the dichotomous veins.
function maidenhairLeaf(w,p,q,r,c,bend,twist,flex,base,longShoot) {
  const m=w.canopy,dir=subtract(q,p),len=hypot(...dir),axis=scale(dir,1/len);
  const lateral=normalize(cross(axis,abs(axis[1])>.998?[1,0,0]:UP));
  const b=add(scale(lateral,cos(twist)),scale(cross(lateral,axis),sin(twist)));
  const n=normalize(cross(b,axis));
  const phase=p[0]*441+p[2]*116.2+p[1]*223+twist;
  const load=leafTint(p,phase);
  const notch=(longShoot?.237:.047)+.171*pow(.5+.5*cos(phase),2);
  const stem=.357+.059*sin(phase*.431);
  const opening=(longShoot?1.015:1.155)+.112*cos(phase*.354);
  const stalk=shift(blend3(p,q,stem),0,bend*.625,0);
  const shoot=tone(c,.773);
  for(const k of [-1,1]){
    const edge=add(stalk,scale(b,len*.011*k));
    const root=add(p,scale(b,len*.009*k));
    for(const pt of [root,edge,p,p,edge,stalk])m.vertex(pt,n,shoot,mat.fan,pt===root||pt===p?base:mix(base,flex,stem),leafUV(.5,0,load));
  }
  const rays=[-1,-.94,-.812,-.69,-.593,-.422,-.291,-.16,-.042,0,.051,.159,.276,.384,.527,.67,.793,.916,1];
  const last=rays.length-1;
  surface(m,last,3,(_,t,i)=>{
    const a=rays[i],f=abs(a);
    const crease=cos(a*14.67+phase+.57*t);
    // Rays share one arcing margin. Long-shoot leaves have a deeper split.
    const ray=a*(opening+.043*sin(phase));
    const scallop=.036*sin(phase+a*23.797)+.023*crease+.021*sin(phase*.815+a*34.8);
    const lip=cos(ray)*(1.+scallop-notch*exp(-a*a*438));
    const span=r*sin(ray)*t*(1.343+.061*sin(phase)+.643*scallop);
    let v=blend3(stalk,q,t*lip);
    v=add(v,scale(b,.016*r*a+span));
    const cup=(.116+.098*cos(phase))*(1-2*f)+.097*a*t*sin(phase*.821);
    v=add(v,scale(n,t*(cup*len*.737+r*.107*crease*t)+1.683*bend*t*(1-t)));
    v=add(v,scale(axis,-.026*len*f*f*t*t));
    const normal=normalize(add(n,add(scale(b,.473*a+.413*t*sin(a*14.67+phase+.57*t)-.144*t*sin(phase*.821)),scale(axis,(t-.27)*.519))));
    const hue=tone(c,.751+.292*t+.056*crease*t+.031*a);
    return {p:v,c:t===1?tint(hue,"ffe38a",.161):hue,n:normal,flex:mix(base,flex,stem+(1-stem)*t),aux:leafUV(.5+a*.5,t,load)};
  },mat.fan);
}

// A rib is its own curve, not the diagonal of a card. Its two unequal
// sides curl and turn at different rates, with a short petiole left bare.
// Broad leaves use a shoulder and a lip on each side of the main rib.
function liveLeaf(w,p,q,width,col,bend,twist,flex=.25,shape="oval",base=0) {
  const m=w.canopy,dir=subtract(q,p),len=hypot(...dir);
  if(len<.001 || width<=0)return;
  if(shape==="fan"||shape==="longFan")return maidenhairLeaf(w,p,q,width,col,bend,twist,flex,base,shape==="longFan");
  const axis=scale(dir,1/len),across=normalize(cross(axis,abs(axis[1])>.9999?[1,0,0]:UP));
  const face=normalize(cross(across,axis));
  const b=add(scale(across,cos(twist)),scale(face,sin(twist)));
  const phase=leafPhase(p,q),load=leafTint(p,phase);
  const slim=shape==="lance",heart=shape==="heart",poplar=shape==="poplar";
  const climbing=shape==="climber",lobed=shape==="lobed",waxy=shape==="rhizophora";
  const folded=width>.021 && !climbing && (!slim||width>.026);
  const offsets=folded?[-1,-.544,0,.544,1]:[-1,0,1];
  const sections=waxy?9:climbing?5:lobed?10:poplar?12:heart?10:slim?(len>.166?7:5):len>.12?7:len>.052?5:3;
  const c=rgb(col),widths=offsets.length;
  const roll=waxy?.15*twist+.195*sin(phase):climbing?.277*sin(phase):.28*twist+.776*sin(phase*1.183);
  const cant=(waxy?.057:.174)*cos(phase*2.41),flop=waxy?.043:.07+.254*pow(.5+.5*cos(.71*phase),2);
  const curve=clamp(bend,-.316*len,.325*len)*(.926+.28*sin(phase));
  const spring=(waxy?.026:.087)*len*sin(phase*2.061);
  const tilt=waxy?.046:slim?.293:.162;
  function spine(t){
    const s=4*t*(1-t);
    const tip=smooth(.61,1,t);
    const rise=s*curve+spring*s*(t-.47)-flop*len*tip*.623;
    return add(shift(blend3(p,q,t),0,rise,0),scale(across,len*s*(.051*sin(phase)+.053*(.34-t)*cos(2*phase))));
  }
  const root=waxy?.135:slim?.041:climbing?.132:heart?.146:.094;
  const rows=[];
  for(let i=0;i<=sections;i++){
    // A short stiff distal point on the otherwise rounded leathery blade.
    const t=waxy&&i<sections?i*.121:i/sections,s=4*t*(1-t),v=root+t*(1-root);
    const rib=spine(v),forward=normalize(subtract(spine(v+.004),spine(v-.004)));
    const side=normalize(cross(forward,cross(b,forward)));
    const turn=roll*(t-.233)+.19*sin(4*t+phase);
    const lateral=add(scale(side,cos(turn)),scale(cross(side,forward),sin(turn)));
    const normal=normalize(cross(lateral,forward));
    const teeth=poplar&&i>5&&i%2===0?.802:heart&&i>1&&i%2===0?.92:1;
    const u=waxy?pow(s,.482)*(.838+.312*t)*(i===8?.209:1):
      lobed?pow(s,.636)*(.771+.48*t)*(i===8?.647:i===6?.957:1.):
      climbing?pow(s,.488)*(1.27-.531*t):poplar?pow(s,.55)*(.647+.69*t)*teeth:slim?pow(s,.875)*(1.28-.597*t):
      heart?pow(s,.479)*(1.37-.98*t)*teeth:pow(s,.646)*(1.13-.314*t);
    const hue=tone(c,.794+.217*t+.121*s);
    const row=[];
    for(const k of offsets){
      const edge=abs(k),sign=Math.sign(k);
      const sweep=.966+cant*k+.047*sin(i*2.358+phase+sign);
      const curl=waxy?.167+.056*cos(6.548*t+phase+sign):.252*cos(6.37*t+phase+sign*.73)+.176*sin(phase*.579+sign);
      const fold=tilt+.162+.145*cos(2.37*t+phase+sign*.65);
      const size=width*u;
      const foldHeight=size*(curl*edge*edge*edge-fold*edge+.081*k*s);
      let pt=add(rib,add(scale(lateral,size*k*sweep),scale(normal,foldHeight)));
      const saw=lobed?(i===7?.117:i===8?-.077:-.068*(1.-t)):climbing?(-.159+.086*sign*sin(phase))*(1.-t):poplar&&teeth===1&&i>4?.082:heart?-.123+.193*t:-.033*cos(3.758*t+phase);
      pt=add(pt,scale(forward,len*u*(saw*edge+.027*k)));
      const slope=sign*(fold-3*curl*edge*edge)-.081*s;
      row.push({p:pt,n:normalize(add(normal,scale(lateral,slope))),c:k?tone(hue,1+.054*k):tint(hue,"fff1b3",.079),
        flex:mix(base,flex,v),aux:leafUV(k*.5+.5,t,load)});
    }
    rows.push(row);
  }
  const emit=v=>m.vertex(v.p,v.n,v.c,mat.foliage,v.flex,v.aux);
  const stalk=rows[0][(widths-1)/2],tip=add(p,scale(across,width*.068));
  for(const v of [p,tip,stalk.p])m.vertex(v,stalk.n,tone(c,.744),mat.foliage,v===stalk.p?stalk.flex:base,leafUV(.5,0,load));
  for(let i=1;i<rows.length;i++)for(let k=0;k<widths-1;k++){
    const a=rows[i-1],d=rows[i];
    if(i>1){emit(a[k]);emit(d[k]);emit(a[k+1]);}
    if(i<sections){emit(a[k+1]);emit(d[k]);emit(d[k+1]);}
  }
}

// Salix. Load-bearing limbs curve up and away from the bank. The long shoots
// only turn down after the last fork, where gravity overcomes their stiffness.
// Integrate a succession of short growth directions. Heavy, persistent
// shoots begin close to the parent tangent. Lateral shoots curve under
// their leaf load at different ages, then lean with the rest of the spray.
// Normalising vertical drop keeps a tip above the bank without a bent end.
function willowShoot(joint,heading,reach,drop,tipWind,load,phase,alley){
  const parent=joint.dir,base=joint.p;
  const initial=Math.asin(clamp(parent[1],-1,1));
  const elevation=clamp(.657*initial+.189+.231*sin(phase*3.18),-.917,.817);
  const leader=normalize(add([cos(heading),0,sin(heading)],[.37*parent[0],0,.37*parent[2]]));
  const direction=azimuth(leader);
  const shoulder=clamp((.059+.97*reach/(.073+drop))*(1.29-.671*load),.117,.628);
  const hanging=-1.577+.137*(1.-load)+.125*cos(phase*1.26);
  const sideways=.177*cos(phase*2.13);
  const n=16+Math.ceil(abs(elevation-hanging)*3.89),m=8+Math.ceil(drop*8.);
  const path=[{p:ORIGIN,u:0}];
  let prev=0;
  for(let i=1;i<=m+n;i++){
    const t=i<=n?shoulder*i/n:shoulder+(1.-shoulder)*(i-n)/m;
    const mid=.5*(prev+t),q=clamp(mid/shoulder);
    const bend=.32*smooth(0,1,q)+.68*q*(1.623-.623*q);
    const young=.259*(1.-mid)+.081*cos(phase+mid*6.1);
    const tilt=mix(elevation,hanging+young,bend);
    const a=direction+sideways*(1.-cos(mid*3.81));
    const dx=cos(tilt)*cos(a),dz=cos(tilt)*sin(a);
    const d=[dx-.083*mid*mid+.061*sin(phase+mid*5.71),sin(tilt),dz+.057*sin(phase+mid*3.93)];
    path.push({p:add(path.at(-1).p,scale(normalize(d),t-prev)),u:t});
    prev=t;
  }
  let length=drop/max(.26,-path.at(-1).p[1]);
  // Reserve one continuous bend beside the eaves. Folding individual
  // vertices back at the wall gives a kink, particularly under a gust.
  if(alley)for(const {p} of path){
    if(base[2]+length*p[2]<-1.516)continue;
    if(p[0]>.0001)length=min(length,max(.041,1.023-base[0])/p[0]);
  }
  for(const f of path){
    f.p=add(base,scale(f.p,length));
    f.wind=mix(joint.wind,tipWind,f.u);
  }
  for(let i=0;i<path.length;i++){
    path[i].dir=normalize(subtract(path[min(path.length-1,i+1)].p,path[max(0,i-1)].p));
  }
  return path;
}

function willow(w,...args){return HiddenColor.crown(w,"willow",()=>willowShape(w,...args))}
function willowShape(w,x,z,h) {
  const m=w.green,alley=w.id===18,root=w.at(x,z,-.055);
  const site=new Relief(w);
  const node=(dx,dy,dz)=>shift(root,h*dx,h*dy,h*dz);
  const path=[[0,0,0],[.009,.088,-.003],[-.019,.193,.003],[-.059,.298,-.009],
    [-.079,.403,.004],[-.107,.511,.014],[-.159,.65,.016],[-.177,.782,-.014],[-.157,.87,.002]].map(q=>node(...q));
  const sizes=[.089,.073,.063,.054,.049,.039,.03,.019,.005].map(t=>t*h);
  const wood=timber(m,path,sizes,"65492f",{old:true,grooves:1.26});
  w.cover(x,z,.145*h);
  const strands=w.willowTips=[];
  const branches=[
    [3,[-.193,.416,.078],[-.364,.472,.125],[-.475,.602,.116],.358],
    [4,[.067,.523,-.014],[.171,.592,-.067],[.226,.745,-.078],.537],
    [5,[-.146,.614,-.143],[-.306,.643,-.229],[-.384,.757,-.264],.348],
    [5,[-.033,.584,.132],[.049,.684,.232],[.111,.772,.241],.524],
    [6,[-.261,.694,.034],[-.333,.821,.083],[-.416,.861,.052],.596],
    [6,[-.249,.753,.125],[-.27,.786,.233],[-.259,.837,.324],.496],
    [6,[-.03,.773,-.108],[.015,.854,-.207],[.048,.89,-.246],.52],
    [7,[-.207,.847,-.068],[-.272,.917,-.131],[-.302,.962,-.152],.402],
    [7,[-.114,.866,.026],[-.096,.93,.113],[-.021,.935,.126],.532],
    [8,[-.161,.91,.04],[-.165,.951,.034],[-.167,1.006,.021],.34]
  ];
  // Keep the neighbouring eaves clear, including the sway envelope.
  function pastRoof(p){
    if(alley && p[2]>-1.51){
      // Reserve space for leaf width and the positive extreme of a gust.
      const fence=1.11;
      if(p[0]>fence-.118)p[0]=fence-.118*exp(-(p[0]-fence+.118)/.118);
    }
    return p;
  }
  w.detail(1613,()=>{
    if(!alley)for(let j=0;j<9;j++){
      const a=j*2.398,d=h*w.rand(.119,.242);
      const v=polar(root,a,0,d),q=w.at(v[0],v[2],-.041);
      const turn=polar(root,a+.31,.062*h,d*.43),knee=polar(root,a+.074,.022*h,d*.76);
      knee[1]=w.y(knee[0],knee[2])+.023;
      if(w.id===20){
        turn[1]=w.soilAt(turn[0],turn[2])+.029;
        knee[1]=w.soilAt(knee[0],knee[2])-.002;
      }
      const collar=bud(wood,.083+.0097*j);
      timber(m,[collar.p,turn,knee,q],[.093,.076,.032,.006],"60422c",{parent:wood,steps:6});
    }
    for(const [j,[index,elbow,bow,head,drop]] of branches.entries()){
      const source=bud(wood,[.337,.456,.541,.61,.671,.728,.798,.862,.929,1][j]);
      const limb=[source.p,...[elbow,bow,head].map(v=>pastRoof(node(...v)))];
      const r=source.r*(j===9?.966:.573);
      if(j===9)limb[1]=add(source.p,scale(source.dir,.076*h));
      const arm=timber(m,limb,[r,r*.781,r*.459,r*.211],"62472c",
        {old:index<6,parent:wood,steps:6});
      const dir=Math.atan2(head[2]-elbow[2],head[0]-elbow[0]);
      const tintBase=w.pick(["718741","7b934b","597440","8e9b3d","6c8037"]);
      for(let k=0;k<5;k++){
        const joint=bud(arm,[.348,.529,.67,.844,1][k]);
        const angle=dir+[-1.161,1.197,-.817,.723,.017][k]+w.rand(-.216,.211);
        const strong=k===4||(k===3 && j%3===1);
        const a=joint.p,length=h*w.rand(.081,.193);
        const start=pastRoof(polar(a,angle,length*w.rand(strong?.513:.009,strong?1.128:.654),length));
        const finger=shoot(m,joint,start,.0147,"766236",{bend:strong?.267:.591,curl:.191*cos(k+j),
          wind:.012,steps:10,tip:.271});
        const color=tone(tintBase,(.93+.14*head[1])*w.rand(.89,1.08));
        // Shorter leaves at the crown hide the joins. Longer grouped strands
        // hang at different depths, leaving open windows between the sprays.
        const count=4+(j+3*k)%4;
        const lengthFactor=.891+.241*sin(1.37*j+.613*k);
        // A short, spreading flush around the new growth on each spur.
        for(let n=0;n<6;n++){
          const key=1.78*n-.97*k+3.341*j;
          const theta=angle+(n-2.5)*.424+.217*sin(key);
          const collar=bud(finger,.239+.73*(n+.136)/6);
          const base=collar.p;
          // Cap shoots respond to their exposure. A high spur reaches
          // outward. Sheltered ones arc down alongside the old growth.
          const fall=(.5+.5*cos(key*1.349))*(strong&&n>3?.17:1.);
          const a=pastRoof(polar(base,theta-.233*cos(key),h*w.rand(.023,.089)*(1.-.512*fall),h*.054));
          const end=pastRoof(polar(a,theta+.24*sin(key),h*((strong&&n>3?.099:.002)-w.rand(.009,.052)-fall*.081),h*w.rand(.031,.126)));
          if(site.deck(end[0],end[2])>end[1]-.22)continue;
          if(hypot(...subtract(end,base))<.042)continue;
          const cap=shoot(m,collar,end,.0033,"747032",
            {bend:.637+.213*fall,carry:.216,steps:12,sides:4,wind:.19,curl:.114*sin(key)});
          for(let i=1;i<=8;i++){
            const pos=bud(cap,i/8),p=pos.p,side=i%2?1:-1;
            const jointWind=pos.wind;
            const spread=(.956+.194*cos(.67*i+key))*(1.-.267*fall);
            const leaf=pastRoof(polar(p,theta+side*w.rand(.31,1.19),h*(.011-.0056*i-.031*fall),
              h*w.rand(.036,.072)*spread));
            liveLeaf(w,p,leaf,h*w.rand(.0042,.0078),tone(color,w.rand(.895,1.2)*(1.-.09*fall)),
              h*(.007+.007*spread),side*w.rand(.157,1.36),jointWind+.08,"lance",jointWind);
          }
        }
        let support;
        const load=.534+.354*sin(1.63*j+2.19*k);
        for(let l=0;l<count;l++){
          const phase=.394*j+3.176*k+1.936*l;
          const theta=angle+(l-count*.5)*.19+.41*sin(phase)+w.rand(-.157,.12);
          const lateral=support && (l+2*k+j)%4===1;
          const attachment=lateral?bud(support,.186+.213*(.5+.5*sin(phase))):
            bud(finger,.169+.824*(l+.34+.155*sin(phase*1.42))/count);
          const base=attachment.p;
          const hue=tone(color,w.rand(.878,1.159));
          const reach=h*w.rand(.036,.109)*(lateral?.71:1.);
          const tip=pastRoof(polar(base,theta,0,reach));
          tip[0]-=alley?.074:.031;
          let floorY=.22;
          for(let i=0;i<=9;i++){
            const p=i?polar(tip,i*2.4,0,.18):tip;
            floorY=max(floorY,.159+site.deck(p[0],p[2])+(alley?.218:.301));
          }
          const mature=.787+.283*attachment.u;
          const wanted=drop*h*w.rand(.57,1.206)*lengthFactor*mature*(lateral?.526:1);
          const distance=min(base[1]-floorY-.043,wanted);
          if(distance<.097||hypot(tip[0]-x+.088*h,tip[2]-z)<.132*h)continue;
          const wind=w.rand(.453,.747);
          const axis=willowShoot(attachment,theta,reach,distance,wind,load+.107*sin(phase),phase,alley);
          const tipAt=axis.at(-1).p;
          const clearance=site.deck(tipAt[0],tipAt[2]);
          if(tipAt[1]-clearance<.303 || tipAt[1]>base[1]-.072)continue;
          const r0=(lateral?.00068:.00113)*h*(.83+.27*load);
          for(const f of axis)f.r=mix(r0,h*.000201,f.u);
          line(m,axis.map(f=>f.p),axis.map(f=>f.r),tint(hue,"805829",.557),
            mat.wood,4,wind,attachment.wind,axis.map(f=>f.wind));
          if(!lateral)support=axis;
          strands.push(tipAt);
          const levels=max(6,Math.round((base[1]-tipAt[1])/(h*.022)));
          for(let n=0;n<=levels;n++){
            const t=(n+.378+.137*sin(1.571*n+phase))/(levels+.653);
            const node=bud(axis,t),p=node.p,stemWind=node.wind;
            const a=theta+(n%2?.89:-.928)+.184*sin(5.*t+phase)+w.rand(-.716,.662);
            const len=h*w.rand(.052,.084)*(1-.279*t);
            const slope=clamp(.1+node.dir[1]*.879-.268*t+w.rand(-.221,.172),-1.214,.759);
            const end=polar(p,a,len*slope,len*(.87-.49*t)*w.rand(.33,1.04));
            liveLeaf(w,p,pastRoof(end),len*w.rand(.082,.118),tone(hue,w.rand(.857,1.135)*(1-.102*t)),
              len*.093,w.rand(-1.03,1.17),stemWind+.086,"lance",stemWind);
          }
        }
      }
    }
    // Narrow seams along the older portion of the trunk.
    for(let j=0;j<13;j++){
      const pts=[],rad=[];
      for(let i=0;i<23;i++){
        const a=j*TAU/13+.21*sin(i*.18+j)+.06*sin(i*.71+j);
        const f=wood[i],d=add(scale(f.side,cos(a)),scale(f.binormal,sin(a)));
        pts.push(add(f.p,scale(d,f.r*.976)));
        rad.push(f.r*(.029+.073*pow(sin(Math.PI*i/23),.5)));
      }
      line(m,pts,rad,j%3?"513b2c":"886644",mat.wood,5);
    }
  });
}

// A pair of needles grows out of one sheath. Each tip has its own taper,
// curvature and colour. A broader interior wash only fills the deep shade.
function pineNeedle(m,p,q,width,hue,wind=.13,root=.087) {
  const axis=subtract(q,p);
  const side=normalize(cross(axis,abs(axis[1])>.78*hypot(...axis)?[0,0,1]:UP));
  const normal=normalize(add(normalize(cross(side,axis)),scale(UP,.64)));
  const mid=shift(blend3(p,q,.414),0,hypot(...axis)*.058,0);
  const left=add(mid,scale(side,width)),right=subtract(mid,scale(side,width));
  const a=tone(hue,.59),tip=tint(hue,"d9d474",.331);
  const n1=normalize(add(normal,scale(side,.351))),n2=normalize(add(normal,scale(side,-.351)));
  const h=mix(root,wind,.404),load=leafTint(p,leafPhase(p,q));
  const emitLeft=()=>m.vertex(left,n1,hue,mat.needle,h,leafUV(0,.404,load));
  const emitRight=()=>m.vertex(right,n2,hue,mat.needle,h,leafUV(1,.404,load));
  m.vertex(p,normal,a,mat.needle,root,leafUV(.5,0,load));emitLeft();emitRight();
  emitLeft();m.vertex(q,normal,tip,mat.needle,wind,leafUV(.5,1,load));emitRight();
}
function pineCone(w,p,r) {
  const m=w.green;
  const base=shift(p,.019,-.031,0);
  rod(m,p,base,r*.16,"68452f",mat.wood);
  const center=shift(base,r*.12,-r*.93,0);
  ellipsoid(m,center,[r*.59,r*1.09,r*.54],"563722",mat.wood,0,10,9);
  for(let i=0;i<45;i++){
    const u=(i+.5)/45,a=i*2.39996;
    const width=r*(.27+.51*sin(Math.PI*pow(u,.86)));
    const origin=polar(base,a,-r*1.84*u,width*.49);
    const edge=polar(origin,a,-r*.37,width*.65);
    const ridge=shift(edge,0,r*.128,0);
    const left=polar(edge,a-1.57,0,r*.222),right=polar(edge,a+1.57,0,r*.222);
    const c=tone("905938",1+.213*sin(a*1.4));
    m.tri(origin,left,ridge,tone(c,.87),mat.wood);
    m.tri(origin,ridge,right,c,mat.wood);
    m.tri(left,shift(edge,0,-r*.104,0),right,tone(c,1.38),mat.wood);
  }
}
function pinePad(w,...args){return HiddenColor.crown(w,"pinePad",()=>pinePadShape(w,...args))}
function pinePadShape(w,joint,r,c,secondary=false){
  const p=joint.p;
  const rng=randomSequence(twigSeed(p,463)),rand=(a,b)=>mix(a,b,rng());
  const m=w.green,needles=w.canopy;
  const hero=w.id===4;
  const count=secondary?6:hero?10:8;
  const whorl=secondary?6:hero?8:7;
  const groups=secondary?10:hero?15:11;
  const reach=azimuth(joint.dir)+rand(-.187,.189);
  // A flat old pine crown reads as nested horizontal fans from above.
  // The long shoulder bears several unequal side shoots, each carrying a
  // short ascending candle. No spoke wheel at the end of the bough.
  const brown=tint("493125","775333",rng());
  const pads=spurSet(m,joint,reach,r*.944,r*.042,brown,{random:rng,amount:count,
    rise:rand(-.047,.127),breadth:1.186,sag:rand(-.232,.017),twist:rand(-.161,.163),
    wind:.049,base:.018,tip:.18,paired:true});
  for(const [i,span] of pads.entries()){
    const lift=span.at(-1).p[1]-p[1];
    const hue=tone(c,rand(.921,1.22)+lift*.61+.052);
    if(r>.33&&i===4&&rng()>.729)pineCone(w,bud(span,.648).p,r*rand(.099,.151));
    for(let j=0;j<whorl;j++){
      const side=j%2?1:-1;
      const t=.137+.852*(j+rand(.373,.906))/whorl;
      const root=bud(span,t);
      const b=azimuth(root.dir)+side*rand(.763,1.429)*(1.-.36*t);
      const l=r*rand(.134,.288);
      const q=polar(root.p,b,l*rand(.352,.823),l*.839);
      const candle=shoot(m,root,q,r*.014,brown,
        {bend:rand(-.407,-.19),curl:.113*side,wind:.098,tip:.245,sides:4});
      const startOfTuft=needles.count;
      const sprig=bud(candle,.643);
      if(j%2===0)inkLeaf(needles,sprig.p,l*.715,tone(hue,.656),b,rand(-.352,.396),sprig.wind,2);
      for(let k=0;k<groups;k++){
        const u=(k+.36)/groups;
        const sheath=bud(candle,.197+.801*u);
        const start=sheath.p;
        const angle=k*2.39996+b;
        const size=rand(.156,.253)*r;
        const rise=size*(.081+u*.493+rand(-.29,.191));
        const reach=size*(1.07-.207*u);
        const bias=add(start,scale(sheath.dir,size*(.306+.193*u)));
        const tintBase=tone(hue,rand(.657,1.151)*(.748+.41*u));
        const radius=size*rand(.016,.029);
        const width=rand(.066,.156);
        for(const sign of [-1,1]){
          const tip=polar(bias,angle+sign*width,rise+size*rand(-.094,.117),reach*rand(.89,1.03));
          pineNeedle(needles,start,tip,radius,sign>0?tintBase:tone(tintBase,.91),sheath.wind+.077,sheath.wind);
        }
      }
      // Register the full shoot, including its interior wash. A tuft
      // beside the cliff is either free to move or never develops.
      needles.blades.push(startOfTuft,needles.count);
      if(hero&&j===whorl-1&&i%3===1){
        const budTip=bud(candle,1);
        const tip=shift(budTip.p,.008,r*.109,.004);
        shoot(m,budTip,tip,r*.0043,"aa8e4f",{wind:.121,tip:.384,sides:5});
      }
    }
  }
}

// Integrate projected leaf area up to the sky. Each step widens the cone
// by one cell, so a low thicket shades its own twigs but a distant crown
// casts a soft wash. The moving directional light still has its own depth map.
function canopyExposure(w) {
  const leaves=w.canopy.data;
  if(!leaves.length)return;
  const units=10,nx=80,nz=68,ny=48,layer=nx*nz;
  const cover=new Float32Array(layer*ny),shade=new Float32Array(cover.length);
  const step=STRIDE*3;
  for(let i=0;i<leaves.length;i+=step){
    const j=i+STRIDE,k=j+STRIDE;
    const ax=leaves[i],ay=leaves[i+1],az=leaves[i+2];
    const bx=leaves[j]-ax,by=leaves[j+1]-ay,bz=leaves[j+2]-az;
    const cx=leaves[k]-ax,cy=leaves[k+1]-ay,cz=leaves[k+2]-az;
    const dx=by*cz-bz*cy,dy=bz*cx-bx*cz,dz=bx*cy-by*cx;
    const projected=.62*abs(dy)+.38*sqrt(dx*dx+dy*dy+dz*dz);
    const x=Math.round(nx*.5+(ax+(bx+cx)/3)*units);
    const z=Math.round(nz*.5+(az+(bz+cz)/3)*units);
    const y=Math.round(3+(ay+(by+cy)/3)*units);
    if(x<1||x>=nx-1||z<1||z>=nz-1||y<1||y>=ny-1)continue;
    const factor=leaves[i+9]===mat.botanical?.28:.5;
    cover[x+z*nx+y*layer]+=projected*units*units*factor;
  }
  makeLeafMass(w,cover,nx,nz,ny,units);
  for(let y=ny-2;y>0;y--)for(let z=1;z<nz-1;z++){
    for(let x=1;x<nx-1;x++){
      const i=x+nx*z+layer*y,k=i+layer;
      const sky=.312*shade[k]+.118*(shade[k-1]+shade[k+1]+shade[k-nx]+shade[k+nx])
        +.054*(shade[k-nx-1]+shade[k-nx+1]+shade[k+nx-1]+shade[k+nx+1]);
      const block=.204*cover[k]+.071*cover[i]+.056*(cover[k-1]+cover[k+1]+cover[k+nx]+cover[k-nx]);
      shade[i]=1-(1-sky*.941)/(1+block);
    }
  }
  for(const m of [w.land,w.green,w.canopy]){
    const b=m.data,blade=m===w.canopy;
    const weight=m===w.land?.49:blade?1:.788;
    for(let i=0;i<b.length;i+=STRIDE){
      const x=nx*.5+b[i]*units,z=nz*.5+b[i+2]*units,y=3+b[i+1]*units;
      if(x<1||x>=nx-2||z<1||z>=nz-2||y<1||y>=ny-2)continue;
      const a=floor(x),c=floor(z),h=floor(y),u=x-a,v=z-c,t=y-h;
      const k=a+nx*c+layer*h,j=k+layer;
      const lo=(1-v)*((1-u)*shade[k]+u*shade[k+1])+v*((1-u)*shade[k+nx]+u*shade[k+nx+1]);
      const hi=(1-v)*((1-u)*shade[j]+u*shade[j+1])+v*((1-u)*shade[j+nx]+u*shade[j+nx+1]);
      const ao=weight*(lo+(hi-lo)*t);
      const skylight=blade?.064*max(0,1-ao*2.04):0;
      b[i+6]*=1.+skylight-.374*ao;
      b[i+7]*=1.+.76*skylight-.303*ao;
      b[i+8]=b[i+8]*(1.-.137*ao)+.028*ao;
    }
  }
}

// Bend entire sprays away from a wall, including the branch, fruit and
// petiole. A smooth margin preserves curved joints and includes gust travel.
// Planes use a signed X or Z coordinate. Round walls expand about their axis.
function guideGrove(w,guards,plant) {
  const first=[w.green.count,w.canopy.count];
  plant();
  for(const [j,m] of [w.green,w.canopy].entries()){
    const a=m.data;
    for(let offset=first[j]*STRIDE;offset<m.count*STRIDE;offset+=STRIDE){
      let x=a[offset],y=a[offset+1],z=a[offset+2];
      for(const guard of guards){
        const {axis,sign=1,center,span,origin=0}=guard;
        const dx=center?x-center[0]:0,dz=center?z-center[1]:0;
        const dist=center?sqrt(dx*dx+dz*dz):sign*((axis==="x"?x:z)-origin);
        if(dist>span)continue;
        const clearance=guard.at(y,x,z);
        if(clearance<=0)continue;
        const padding=min(.12,.204*a[offset+10]);
        const gap=dist-clearance-padding;
        if(gap>.159)continue;
        const width=a[offset+9]===mat.bark?.072:.042;
        const bend=(gap<0?width/(1.-gap/(width*2.))-gap:width*exp(-gap/(2.*width)))
                  *(1.-smooth(.057,.159,gap));
        if(center){
          const f=bend/max(.0001,dist);
          x+=dx*f;z+=dz*f;
        }else if(axis==="x")x+=sign*bend;
        else z+=sign*bend;
      }
      a[offset]=x;a[offset+2]=z;
    }
  }
}

// Register whole woody assemblies. Grass footprints are seated separately
// because they can be flattened by a loose stone, unlike a woody branch.
function beginSpray(w) {
  const wood=w.green.count,leaves=w.canopy.count;
  return (p,r,kind)=>{
    const group={wood,leaves,p,r,kind,woodEnd:w.green.count,leafEnd:w.canopy.count};
    w.lowSprays.push(group);
    return group;
  };
}
function settleSprays(w) {
  const groups=w.lowSprays;
  if(!groups.length)return;
  const wood=w.green.data,leaves=w.canopy.data;
  const temple=w.id===17;
  const soil=w.soilAt;
  const relief=w.collision;
  const offsets=[-.036,0,.049,.092,.138,.18];
  const at=(x,z)=>{
    const h=soil(x,z);
    if(temple)return h; // Shrubs grow under an overhanging eave.
    const rock=relief.sample(x,z);
    return max(h,rock);
  };
  let reseated=0,flexed=0;
  function settleBush(group) {
    // Search a small disc of alternative crevices. Rank positions by
    // displacement, spread and the fraction of the stem left exposed.
    const {wood:first,stemEnd,woodEnd,leaves:begin,leafEnd,p,r}=group;
    const [x,y,z]=p;
    const samples=new Map();
    for(let i=begin*STRIDE;i<leafEnd*STRIDE;i+=STRIDE){
      const u=leaves[i]-x,h=leaves[i+1]-y,v=leaves[i+2]-z;
      const key=floor(6*u/r)+64*floor(6*v/r);
      if(!samples.has(key)||h<samples.get(key)[1])samples.set(key,[u,h,v,leaves[i+10]]);
    }
    let best=null;
    function trial(u,v,spread,full=false){
      if(w.radius(u,v)>1.01||w.id===5&&abs(u+.09)<.48+.63*r*spread)return;
      const deck=at(u,v);
      const base=deck-.012;
      if(w.id===13&&deck-soil(u,v)>.378)return; // thatch
      if(temple&&v> -1.746)return;
      if(w.tideLevel && w.tideLevel(u,v)!==null)return;
      let lift=0;
      const cost=.327*hypot(u-x,v-z)+.224*abs(y-base)+.597*r*(1-spread);
      const limit=best&&!full?best.cost-cost:Infinity;
      if(limit<0)return;
      const gap=(dx,h,dz,flex)=>{
        const a=u+dx*spread,b=v+dz*spread;
        let height=at(a,b);
        if(full){
          for(const d of offsets)height=max(height,at(a+d*flex,b+.47*d*flex));
        }
        return height+.011-base-h;
      };
      if(full){
        for(let i=begin*STRIDE;i<leafEnd*STRIDE;i+=STRIDE){
          lift=max(lift,gap(leaves[i]-x,leaves[i+1]-y,leaves[i+2]-z,leaves[i+10]*spread));
        }
      }else{
        for(const [a,h,b,f] of samples.values()){
          lift=max(lift,gap(a,h,b,f));
          if(lift>limit)return;
        }
      }
      const price=lift+cost;
      if(!best||price<best.cost)best={u,v,spread,lift,base,cost:price};
    }
    for(const spread of [1,.827,.643]){
      trial(x,z,spread);
      if(best&&best.cost<.133*r)break;
      for(let s=1;s<=21;s++){
        const a=2.39996*s+x+z,d=(s<=7?.429:s<=14?.834:1.186)*r;
        trial(x+d*cos(a),z+d*sin(a),spread);
      }
    }
    const choices=best;
    best=null;
    if(!choices)return;
    for(const m of [1,.887,.781]){
      trial(choices.u,choices.v,m*choices.spread,true);
      if(best.lift<.34*r)break;
    }
    const {u,v,spread,lift,base}=best;
    function move(a,lo,hi,stem){
      for(let i=lo*STRIDE;i<hi*STRIDE;i+=STRIDE){
        a[i]=u+spread*(a[i]-x);
        a[i+2]=v+spread*(a[i+2]-z);
        if(temple&&a[i+2]>-1.805){
          a[i+2]=-1.805+.126*(1-exp(-(a[i+2]+1.805)/.126));
        }
        a[i+1]+=base-y+lift*(stem?smooth(.01,.734,(a[i+1]-y)/r):1);
        a[i+10]*=spread;
      }
    }
    move(wood,first,stemEnd,true);
    move(wood,stemEnd,woodEnd,false);
    move(leaves,begin,leafEnd,false);
    if(abs(x-u)+abs(v-z)>.01||lift>.01)reseated++;
  }
  for(const group of groups){
    if(group.kind==="bush"){
      settleBush(group);
      continue;
    }
    const {wood:first,woodEnd,leaves:begin,leafEnd,p,r}=group;
    const [x,y,z]=p;
    // Rotate the base of the spray upwards, then shift along the bole
    // only if the low whorl would lie inside a shelf of rock.
    const factor=(u,v)=>smooth(.004,r*.601,hypot(u-x,v-z));
    let lift=0,slide=0;
    for(let i=begin*STRIDE;i<leafEnd*STRIDE;i+=STRIDE){
      const u=leaves[i],h=leaves[i+1],v=leaves[i+2],s=leaves[i+10];
      let floorY=-9;
      for(const d of offsets)floorY=max(floorY,at(u+s*d,v+.47*s*d));
      const gap=floorY+.014-h;
      if(gap<=0)continue;
      const power=factor(u,v);
      lift=max(lift,min(.46*r,gap/max(.01,power)));
      slide=max(slide,gap-.46*r*power);
    }
    if(lift+slide<.0001)continue;
    const move=(a,lo,hi)=>{
      for(let i=lo*STRIDE;i<hi*STRIDE;i+=STRIDE){
        a[i+1]+=slide+lift*factor(a[i],a[i+2]);
      }
    };
    move(wood,first,woodEnd);move(leaves,begin,leafEnd);
    flexed++;
  }
  w.clearance={reseated,flexed};
  // Keep each shrub's own envelope after its roots have found clear ground.
  // The sign tag is safely outside a cane's [-1,1] family bias.
  w.shrubWashes=[];
  for(const {leaves:first,leafEnd:end,kind} of groups){
    if(kind!=="bush"||end<=first)continue;
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let i=first*STRIDE;i<end*STRIDE;i+=STRIDE){
      for(let j=0;j<3;j++){lo[j]=min(lo[j],leaves[i+j]);hi[j]=max(hi[j],leaves[i+j])}
    }
    const center=lo.map((v,i)=>(v+hi[i])*.5),half=max(.024,(hi[1]-lo[1])*.5);
    w.shrubWashes.push({center,half,first,end,inkFamily:[...center,-2-half]});
  }
  groups.length=0;
}

// The vertex shader displaces each corner along [1, 0, .47]. The
// swept triangle is contained in a triangular prism even when its three
// wind weights and phases differ. Compare that prism with the finite
// rock face. A leaf wholly beside a face may safely cross its plane.
function sweptLeafHits(a,i,face){
  const stride=STRIDE,rock=face.source,at=face.offset;
  const x=rock[at],y=rock[at+1],z=rock[at+2];
  let low=Infinity,high=-Infinity;
  for(let j=i;j<i+3*stride;j+=stride){
    const d=face.nx*(a[j]-x)+face.ny*(a[j+1]-y)+face.nz*(a[j+2]-z);
    const wind=(face.nx+.47*face.nz)*a[j+10];
    const first=d-.036*wind,second=d+.18*wind;
    low=min(low,first,second);
    high=max(high,first,second);
  }
  if(low>0||high<0)return false;
  const ref=j=>[rock[j]-x,rock[j+1]-y,rock[j+2]-z];
  const b=ref(at+stride),c=ref(at+stride*2);
  const edge=subtract(c,b),move=[1,0,.47];
  const corners=[];
  for(const extremes of [-.036,.18]){
    for(let j=i;j<i+3*stride;j+=stride){
      const d=extremes*a[j+10];
      corners.push([a[j]-x+d,a[j+1]-y,a[j+2]-z+.47*d]);
    }
  }
  function separated(axis){
    const [u,v,w]=axis;
    const d=u*b[0]+v*b[1]+w*b[2],e=u*c[0]+v*c[1]+w*c[2];
    const lo=min(0,d,e)-1e-12,hi=max(0,d,e)+1e-12;
    let above=true,below=true;
    for(const p of corners){
      const t=p[0]*u+p[1]*v+p[2]*w;
      if(t<=hi)above=false;
      if(t>=lo)below=false;
      if(!below&&!above)return false;
    }
    return true;
  }
  const edgePair=e=>separated(cross(e,b))||separated(cross(e,c))||separated(cross(e,edge));
  if(edgePair(move))return false;
  for(const j of [0,3]){
    const e=subtract(corners[j+1],corners[j]),f=subtract(corners[j+2],corners[j]),g=subtract(f,e);
    if(separated(cross(e,f)))return false;
    if(!j&&(separated(cross(e,move))||separated(cross(f,move))||separated(cross(g,move))))return false;
    if(edgePair(e)||edgePair(f)||edgePair(g))return false;
  }
  return true;
}

// Reserve growing room for the entire wind sweep of each blade. A rock
// overhang has two sides, so this last pass uses triangles, not a top-down
// height map. If a blade cannot open, omit the whole blade once at growth
// time. No changing silhouettes or half-cut leaves during a gust.
function vegetationClearance(w){
  const bins=new Map();
  let serial=0;
  const cell=v=>floor(v*8);
  const key=(x,y,z)=>x+128*(y+z*128);
  function insert(m) {
    const a=m.data;
    for(let i=0;i<m.count*STRIDE;i+=3*STRIDE) {
      const k=a[i+9];
      if(k===mat.pool||k===mat.glint||k===mat.foam||k===mat.mist||k===mat.rapid||k===mat.cascade)continue;
      const j=i+STRIDE,n=j+STRIDE;
      const x=a[i],y=a[i+1],z=a[i+2];
      if(abs(x)>4.2||abs(z)>3.47)continue;
      const l=min(x,a[j],a[n]),r=max(x,a[j],a[n]);
      const b=min(y,a[j+1],a[n+1]),t=max(y,a[j+1],a[n+1]);
      const u=min(z,a[j+2],a[n+2]),v=max(z,a[j+2],a[n+2]);
      const dx=a[j]-x,dy=a[j+1]-y,dz=a[j+2]-z;
      const ex=a[n]-x,ey=a[n+1]-y,ez=a[n+2]-z;
      const nx=dy*ez-dz*ey,ny=dz*ex-dx*ez,nz=dx*ey-dy*ex;
      if(abs(nx)+abs(ny)+abs(nz)<1.e-10)continue;
      const plane={l,r,b,t,u,v,nx,ny,nz,c:nx*x+ny*y+nz*z,source:a,offset:i,check:-1};
      for(let X=cell(l);X<=cell(r);X++)for(let Y=cell(b);Y<=cell(t);Y++)
        for(let Z=cell(u);Z<=cell(v);Z++){
          const q=key(X,Y,Z);
          if(!bins.has(q))bins.set(q,[]);
          bins.get(q).push(plane);
        }
    }
  }
  insert(w.solid);
  // Huashan, the Li River cliff and the terrace banks have steep, irregular ground.
  if(w.id===5||w.id===6||w.id===13)insert(w.land);
  return function crosses(data,first,last) {
    const ticket=++serial;
    let l=10,r=-10,b=10,t=-10,u=10,v=-10;
    for(let j=first;j<last;j+=STRIDE){
      const x=data[j],y=data[j+1],z=data[j+2],flex=data[j+10];
      l=min(l,x-.036*flex);r=max(r,x+.18*flex);
      b=min(b,y);t=max(t,y);u=min(u,z-.017*flex);v=max(v,z+.085*flex);
    }
    for(let Y=cell(b);Y<=cell(t);Y++)for(let X=cell(l);X<=cell(r);X++)
      for(let Z=cell(u);Z<=cell(v);Z++){
        const planes=bins.get(key(X,Y,Z));
        if(!planes)continue;
        for(const p of planes){
          if(p.check===ticket||b>p.t||t<p.b||l>p.r||r<p.l||u>p.v||v<p.u)continue;
          p.check=ticket;
          const along=p.nx+.47*p.nz;
          let left=false,right=false;
          for(let j=first;j<last;j+=STRIDE){
            const d=p.nx*data[j]+p.ny*data[j+1]+p.nz*data[j+2]-p.c;
            const travel=data[j+10]*along;
            const a=d-.036*travel,b=d+.18*travel;
            if(a<=0||b<=0)left=true;
            if(a>=0||b>=0)right=true;
            if(left&&right){
              for(let k=first;k<last;k+=3*STRIDE)if(sweptLeafHits(data,k,p))return true;
              break;
            }
          }
        }
      }
    return false;
  };
}
function checkLeafRoom(w){
  const canopy=w.canopy,blades=canopy.blades;
  HiddenColor.mark(w);
  if(!blades.length)return;
  const data=canopy.data,crosses=vegetationClearance(w);
  let read=0,write=0,clipped=0;
  function keep(to){
    if(canopy.sprays&&write!==read&&to>read)canopy.sprays.copyWithin(write/STRIDE*4,read/STRIDE*4,to/STRIDE*4);
    if(write!==read&&to>read)data.copyWithin(write,read,to);
    write+=to-read;
    read=to;
  }
  w.leafSamples={bamboo:0,bush:0,crown:0,other:0};
  for(let j=0;j<blades.length;j+=2){
    const first=blades[j]*STRIDE,end=blades[j+1]*STRIDE;
    if(crosses(data,first,end)){
      keep(first);
      read=end;
      clipped++;
    }else{
      const k=blades[j]*4,s=canopy.sprays;
      if(s&&s[k+3]< -2)w.leafSamples.bush++;
      else if(s&&s[k+3]>3)w.leafSamples.crown++;
      else if(s&&hypot(s[k],s[k+2])>.5)w.leafSamples.bamboo++;
      else w.leafSamples.other++;
    }
  }
  keep(canopy.count*STRIDE);
  canopy.count=write/STRIDE;
  w.branchStats={tested:blades.length/2,clipped};
  blades.length=0;
}

// The mass of a crown survives a change of view. Filter projected leaf
// area in plant space, favouring the vertical axis in willow sprays and
// the horizontal axes in a pine pad. Its gradient gives each group a form
// normal shared by dozens of individual leaves.
function makeLeafMass(w,cover,nx,nz,ny,units){
  const layer=nx*nz,points=[];
  const broad=w.id===4||w.id===14,falling=w.id===12||w.id===18;
  const volume=new Uint8Array(4*cover.length),temp=new Float32Array(cover.length);
  let field=new Float32Array(cover.length);
  for(let i=0;i<field.length;i++){
    if(cover[i]<.001)continue;
    const x=(i%nx-nx*.5)/units,z=(floor(i/nx)%nz-nz*.5)/units,y=(floor(i/layer)-3)/units;
    points.push(x,y,z,min(1.91,sqrt(cover[i])));
    field[i]=Math.log1p(cover[i]*1.86);
  }
  const blur=(src,dst,step)=>{
    for(let i=step;i<src.length-step;i++)dst[i]=.266*(src[i-step]+src[i+step])+.468*src[i];
  };
  for(let axis of [1,nx,layer]){
    const count=axis===layer?(falling?4:broad?1:2):(broad?3:2);
    for(let turn=0;turn<count;turn++){
      blur(field,temp,axis);field.set(temp);
    }
  }
  for(let i=layer;i<field.length-layer;i++){
    const x=field[i-1]-field[i+1],z=field[i-nx]-field[i+nx],y=field[i-layer]-field[i+layer];
    const inv=127.45/sqrt(.00056+x*x+y*y+z*z);
    volume[i*4]=128+x*inv;volume[i*4+1]=128+y*inv;volume[i*4+2]=128+z*inv;
    volume[i*4+3]=255*(1.-exp(-field[i]*2.38));
  }
  w.leafMass={nx,nz,ny,units,volume,points:new Float32Array(points)};
}

// Use smooth depth statistics rather than picking a single nearest leaf.
// Moving the camera through a gap therefore never switches focus in one frame.
function foliageFocus(w,eye){
  if(!w.leafMass)return [0,1,1];
  const {points}=w.leafMass;
  const [a,b,c]=eye.target,[vx,vy,vz]=eye.view,[ux,uy,uz]=eye.up,[rx,ry,rz]=eye.right;
  const sx=1/(.087+.405*eye.extent[0]),sy=1/(.081+.429*eye.extent[1]);
  // When moving through a gap keep distant foliage on a different hill
  // from dragging the whole focus interval away from the selected shoot.
  // The quartic falloff is flat at the pivot. A full view uses all stands.
  const close=smooth(3.21,.644,eye.extent[1]);
  let mass=.000001,sum=0,sq=0;
  for(let i=0;i<points.length;i+=4){
    const x=points[i]-a,y=points[i+1]-b,z=points[i+2]-c;
    const u=(rx*x+ry*y+rz*z)*sx,v=(ux*x+uy*y+uz*z)*sy;
    const d=vx*x+vy*y+vz*z;
    const far=d*d*.169;
    const r=1+u*u+v*v+far*far*close;
    const k=points[i+3]/(r*r);
    mass+=k;sum+=k*d;sq+=k*d*d;
  }
  const mean=sum/mass;
  const deviation=sqrt(max(.017,sq/mass-mean*mean));
  return [mean+.538*deviation,clamp(deviation*1.47,.334,1.286),close];
}
