"use strict";

// The seated image in Cave 20. Horizontal distances and heights for the face
// use a local study grid, 421 units from the underside of the jaw to the crown.
// No photograph is projected or stored. The cut planes are part of the stone.
function stoneSection(rows,y) {
  let i=0;
  while(i<rows.length-2 && rows[i+1][0]<y)i++;
  const a=rows[max(0,i-1)],b=rows[i],c=rows[i+1],d=rows[min(rows.length-1,i+2)];
  const span=c[0]-b[0],t=clamp((y-b[0])/span);
  const result=[];
  for(let k=1;k<b.length;k++){
    const ta=(c[k]-a[k])*span/(c[0]-a[0]),tb=(d[k]-b[k])*span/(d[0]-b[0]);
    result.push(mix(b[k],c[k],t*t*(3-2*t))+t*(1-t)*((1-t)*ta-t*tb));
  }
  return result;
}
const jawSections=[
  // Height above the chin, half breadth, front, back, fullness.
  [0,2,63,62,1],[3,43,94,3,1],[11,73,121,-43,.973],
  [24,92,133,-67,.897],[39,109,141,-86,.856],[61,122,143,-107,.811],
  [85,128,142,-117,.81],[109,131,141,-126,.797],[145,134,139,-132,.743],
  [186,135,138,-135,.773],[221,134,137,-137,.787],[246,134,137,-137,.784],
  [287,131,132,-137,.836],[310,127,130,-136,.883],[321,124,128,-135,.92],
  [340,112,116,-126,.94],[353,96,101,-112,.978],[363,78,76,-93,1],
  [367,56,56,-67,1],[370,2,-4,-7,1]
];
const bridgePlanes=[
  // The flat break below the tip has a short, nearly horizontal underside.
  [126,0,17,.62],[135,1,25,.53],[138,3,31,.543],[140,13,34,.42],
  [146,48,34.87,.401],[150,52,34.94,.41],[159,49,33,.48],[171,45,29,.55],
  [196,39,24,.53],[219,31,21,.53],[238,20,17,.62],[247,12,16,.80],
  [261,4,18,.81],[282,0,24,.79]
];
const recess=(x,width)=>exp(-((x/width)**2));
function studyRelief(x,y){
  const u=abs(x),side=x<0?-1:1;
  const asymmetry=side*min(1,u/34);
  let z=0,dye=1;
  // Full cheeks, small flat temples and a broad, firm chin.
  z+=11*gauss(u,y,79,153,48,47)-3.6*gauss(u,y,116,230,34,28);
  z+=12.4*gauss(x,y,0,56,48,30)+5.33*gauss(u,y,63,67,56,25);
  z+=6.3*gauss(x,y,0,111,55,41);
  const groove=gauss(u+.568*(y-120.6),y,51.7,118.9,10.81,22.7);
  z-=3.4*groove;dye-=.063*groove;
  const chin=27+16.4*(u/58)**2;
  const cleft=recess(y-chin,1.37)*(1.-smooth(39,61,u));
  z-=cleft*1.31;dye-=.123*cleft;

  // The outer ends of the brows thin out into the temples. The socket drops
  // sharply at the escarpment, then returns to the plane of the cheek.
  const b=clamp((u-14)/113);
  const brow=240.6+17.62*pow(max(0,sin(b*3.14159)),.929)-5.512*b+asymmetry*1.4;
  const eyeMask=smooth(12,23,u)*(1-smooth(103,132,u));
  const below=brow-y;
  const shadow=eyeMask*smooth(-1.4,4.1,below)*(1.-smooth(31,65,below));
  z+=2.12*recess(below+4.8,13.8)*eyeMask;
  z-=17.8*shadow*(1.218-.946*b);
  const ridge=recess(below,.94)*eyeMask;
  z-=ridge*.782;
  dye-=.193*shadow*(1.14-.781*b)+.115*ridge;
  // A long shallow eye, carved into the same continuous sandstone as the
  // cheeks. The seat is drilled along the local plane of the eye, not the
  // global Z axis. Its bottom cannot project beyond the surrounding stone.
  const a=clamp((u-29.4)/86.4);
  const arc=pow(max(0,sin(pow(a,.703)*Math.PI)),.789);
  const cant=asymmetry*(.84+.79*a);
  const seam=194.07+6.01*a+cant;
  const upper=seam+17.623*arc,lower=seam-1.06*arc;
  const mask=smooth(26.3,30.6,u)*(1-smooth(111.5,118.75,u));
  const dome=gauss(u,y,62,209+cant,44.7,27.3);
  const lid=mask*smooth(-2.18,3.26,upper-y)*smooth(-2.35,1.68,y-lower);
  const high=mask*recess(y-upper,1.36),low=mask*recess(y-lower,1.33);
  z+=14.16*dome+lid*(1.04+1.28*arc)-high*1.72-low*1.84;
  dye-=high*.306+low*.328+.019*lid;
  z+=4.02*mask*recess(y-lower+2.74,3.68)*arc;
  dye+=.077*recess(y-lower+1.82,2.54)*mask;
  // Turn the stone back under the brow. The thin roof extends over
  // the socket and the lower lid keeps a narrow shelf under it.
  const mound=mask*arc;
  const dy=y-(203.94+cant);
  z+=mound*(.559*dy*recess(dy,15.82)+5.401*recess(y-upper-3.97,7.52)
    +2.97*recess(y-upper-1.832,3.78)+.853*recess(y-lower+1.44,2.78));
  dye-=.09*mound*recess(y-upper+1.321,2.124);
  // A worn, darker socket and its core are values on this very mesh.
  // Only remove material. The lid keeps its edge as the cut approaches it.
  let inlay=0;
  if(u>46&&u<86&&y>183&&y<224){
    const c=u-64.67,h=y-(203.94+cant);
    const grain=fnNoise(c*.384,h*.31,332+side);
    const chip=fnNoise(c*.79,h*.86,235);
    const dist=hypot(c*1.039,h*1.021),d=dist+.48*grain+.28*chip;
    const trim=mask*smooth(.128,2.21,upper-y)*smooth(.103,2.49,y-lower);
    const wear=(1-smooth(6.112,10.13,d))*trim;
    const edge=recess(d-6.023,1.043)*trim;
    const seat=1-smooth(4.683,8.547,dist+.273*grain+.082*chip);
    const darkStone=1-smooth(2.044,5.467,dist);
    z-=(1.62+.448*grain+.161*chip)*wear+(4.44*seat-.43*darkStone)*trim+.316*edge;
    dye*=1.-(.207+.241*grain+.126*chip+.128*smooth(-4,6,h))*wear-.236*edge;
    inlay=(1-smooth(5.092,5.964,dist+.112*grain))*trim;
    const sky=gauss(c,h,-1.694,1.388,3.588,1.578);
    inlay*=1.+(.242+.047*grain+.084*chip)*sky+.11*gauss(c,h,1.62,-2.09,3.874,1.732);
  }
  // A steep nasal bridge connects to the inner ends of both eyebrows.
  const wings=7.4*gauss(u,y,24.1,151,12.52,11.16);
  if(y>124 && y<284 && u<49) {
    const h=y-3.23*recess(x,16.57)-.84*sin(x*.157)*recess(y-143,8);
    const [height,r,softness]=stoneSection(bridgePlanes,h);
    const f=u/r;
    const bevel=pow(max(0,1.-pow(f,2.33+softness)),.438);
    const plane=1.-.284*f-.093*f*f;
    const nose=height*mix(bevel,max(0,plane)*(1-smooth(.83,1.047,f)),.489);
    const notch=.337*recess(h-141.79,5.01)*(1.-smooth(.9,1.,f));
    const nostril=gauss(u,h,19,145.19,6.24,2.28);
    z+=nose+wings-4.613*nostril;
    dye-=notch+.218*nostril;
  }
  z-=3.2*gauss(x,y,0,131,7.1,11);
  z+=2.31*gauss(u,y,11,134,5,9);
  // Angular planes on the lips. The mouth turns up only at the corners.
  // A diagonal weather break across the underside of the nose, and
  // two shallow beads of residual stone above the fractured edge.
  const breakLine=142.37+2.08*asymmetry+3.69*recess(x+4.3,10.48)+.79*sin(x*.67);
  const fault=recess(y-breakLine,3.84)*smooth(27.6,6.,u);
  z-=2.873*fault+2.149*gauss(x,y,-19.4,151,7.1,5.3);
  dye-=.162*fault;
  const f=min(1,u/53.7);
  const smile=102.24+7.035*f*f+1.211*asymmetry;
  const cupid=115.78+5.97*recess(u-19.38,12.11)-7.37*pow(f,2.172)+1.31*asymmetry;
  const base=91.446+17.14*pow(f,1.768)+asymmetry;
  const outer=1.-smooth(47,55.4,u);
  const p=clamp((y-smile)/max(.43,cupid-smile)),v=clamp((smile-y)/max(.43,smile-base));
  const lipTop=smooth(-.72,1.01,y-smile)*smooth(-1.9,1.94,cupid-y);
  const lipBase=smooth(-.83,1.74,smile-y)*smooth(-1.107,2.98,y-base);
  const lip=outer*(1.-.369*f);
  const line=outer*recess(y-smile,1.27);
  z+=lip*(lipTop*(17.85-7.711*p+1.51*recess(x,3.568))+lipBase*(17.932-10.728*v));
  z+=4.826*gauss(u,y,24,110,29,11.155)-4.3*line;
  const chinBreak=recess(y-base+2.9,5.153)*outer;
  z-=4.021*chinBreak;
  const dimples=gauss(u,y,52.817,110+asymmetry,5.972,6.832);
  z-=9.175*dimples;
  dye-=.317*lipTop*outer+.307*line+.145*chinBreak+.249*dimples;
  dye-=.069*lipTop*outer*smooth(-1,2,x);
  dye+=.051*lipBase*outer;
  // Shallow circular urna. Its upper edge survives better than the lower one.
  const mark=hypot(x+1.3,y-259.67);
  const cut=(1-smooth(4.37,7.21,mark));
  z-=cut*3.98;
  dye-=.264*cut*smooth(256.4,262.6,y);
  const pock=gauss(x,y,-80.,255.4,1.72,4.2)+.64*gauss(x,y,-77.,264.,1.18,2.07)
    +.51*gauss(x,y,-72.,252.,1.4,2.2)+.42*gauss(x,y,101.,231.,3.1,4.72);
  z-=pock*1.34;dye-=.291*pock;
  return [z,dye,inlay];
}

function hairMargin(u,c,front){
  return 314.52-5.08*u*u-6.42*pow(u,4)-81.57*pow(u,16)-(front?0:61*c);
}
function stoneVisage(x,y,front=true) {
  const [breadth,nose,nape,fullness]=stoneSection(jawSections,y);
  const flank=clamp(x/breadth,-1,1),u=abs(flank);
  const center=(nose+nape)*.5,span=nose-center;
  const c=sqrt(max(0,1.-flank*flank));
  let z=center+(front?span*pow(c,fullness):-span*c);
  const weight=front?1.-smooth(.855,.9999,u):0;
  const [shape,tone,inlay]=weight?studyRelief(x,y):[0,1,0];
  z+=weight*shape;
  // Rounding at the temples takes the hair band behind the ears.
  const hairline=hairMargin(u,c,front);
  const edge=y-hairline;
  const cap=smooth(-1.1,2.14,edge),rim=recess(edge+.93,1.11);
  const over=(7.677*cap-1.71*rim)*(1.-smooth(319,367,y));
  const dye=(1.+weight*(tone-1.))*(1.-.056*cap-.232*rim);
  const flake=.68*fnNoise(x*.041,y*.039,321)+.32*fnNoise(x*.151,y*.164,69);
  const wear=flake*(.42+.86*smooth(269,337,y)+1.27*pow(u,8));
  return [x+flank*(over+wear),y,z+(front?1:-1)*c*(over+wear),dye*(1.+flake*.049),inlay];
}
// Each ring owns its vertices. Increase the horizontal resolution only
// between the brow and the cheek. Joining the two ordered rings, one edge
// at a time, keeps them watertight even where their resolutions differ.
function portraitRows(m,columns,heights,sample){
  const face=[];
  const at=(i,j)=>sample(i/columns,j/(heights.length-1),i,j);
  for(const [j,y] of heights.entries()){
    const row=[],step=y>=187&&y<=221?1:y>=181&&y<=228?.5:0;
    for(let i=0;i<=columns;i++){
      const u=abs(1-2*(i+.5)/columns);
      const x=134*sin(pow(u,1.313)*Math.PI*.5);
      const detail=x>51&&x<78?6:x>24&&x<51?4:x>=78&&x<114?2:1;
      const n=1+Math.round((detail-1)*step);
      for(let k=0;k<n;k++){
        const s=i+k/n;
        row.push({s,...at(s,j)});
      }
    }
    face.push(row);
  }
  const emit=v=>m.vertex(v.p,v.n,v.c,mat.carving,0,v.aux);
  for(let j=0;j<face.length;j++){
    const row=face[j],below=face[j-1],above=face[j+1];
    const position=(ring,i,h)=>{
      const s=row[i].s;
      return !ring?row[i].p:ring[i]?.s===s?ring[i].p:at(s,h).p;
    };
    for(let i=0;i<row.length;i++){
      const across=subtract(row[min(row.length-1,i+1)].p,row[max(0,i-1)].p);
      const up=subtract(position(above,i,j+1),position(below,i,j-1));
      row[i].n=normalize(cross(up,across));
    }
    if(!below)continue;
    let a=0,b=0;
    while(a+1<below.length||b+1<row.length){
      emit(below[a]);emit(row[b]);
      if((row[b+1]?.s??Infinity)<=(below[a+1]?.s??Infinity))emit(row[++b]);
      else emit(below[++a]);
    }
  }
}

function yungangHead(w,foot,s) {
  const m=w.solid,unit=.00259*s;
  const axis=shift(foot,0,1.844*s,.039*s);
  const place=(x,y,z)=>shift(axis,unit*x,unit*y,unit*z);
  const warm="ceaf8e";
  const source=m.count;
  // Dense sampling is reserved for the eyes, mouth, brow and hairline.
  const heights=[];
  function upTo(top,rows){
    if(m.smallShrine)rows=max(4,Math.round(rows*(top>188&&top<225?.54:.318)));
    const y=heights.at(-1)??0;
    if(!heights.length)heights.push(0);
    for(let j=1;j<=rows;j++)heights.push(mix(y,top,j/rows));
  }
  upTo(40,23);upTo(78,14);upTo(126,47);upTo(138,8);upTo(158,32);
  upTo(189,20);upTo(194,7);upTo(215,44);upTo(228,14);upTo(270,33);upTo(300,13);upTo(326,26);upTo(370,18);
  function face(segments,front){
    const sample=(u,t,i,j)=>{
      const a=front?1-2*u:2*u-1;
      const theta=sgnPow(a,1.313)*Math.PI*.5;
      // Put rings on both sides of the carved hair band at every azimuth.
      const dy=hairMargin(abs(sin(theta)),cos(theta),front)-314.52;
      const h=heights[j],level=h+dy*min(clamp((h-146)/168.52),clamp((370-h)/55.48));
      const x=stoneSection(jawSections,level)[0]*sin(theta);
      const [xx,y,z,dye,inlay]=stoneVisage(x,level,front);
      return {p:place(xx,y,z),c:tone(warm,dye*(.97+.057*smooth(0,196,y))),aux:1+inlay};
    };
    if(front)portraitRows(m,segments,heights,sample);
    else surface(m,segments,heights.length-1,sample,mat.carving);
  }
  face(m.smallShrine?78:210,true);face(m.smallShrine?25:32,false);
  const cap=[
    [337,52,48,-82],[345,72,62,-90],[359,78,65,-91],[378,76,64,-89],
    [394,67,56,-81],[408,51,40,-67],[418,28,16,-42],[421,.1,-13,-13]
  ];
  surface(m,m.smallShrine?41:86,m.smallShrine?18:38,(u,t)=>{
    const y=337+t*84,a=TAU*(1-u);
    const [r,f,b]=stoneSection(cap,y);
    const n=fnNoise(r*sin(a)*.13+cos(a),y*.119+cos(a)*7,247);
    const z=mix(b,f,.5+.5*cos(a));
    return {p:place((r+n*.814)*sin(a),y+n*.39,z+n*.546),c:tone("b8a289",1.+.11*n),aux:1};
  },mat.carving,true);
  for(const d of [-1,1]){
    carvedEar(m,place,d);
  }
  w.portrait=[...place(0,181,104),4.019,-.059,-.063];
  w.visage={first:source,end:m.count,unit,axis};
  w.eyesView={center:place(14,203,134),zoom:12.172,pitch:-.124,yaw:.838};
  // Revisit the same three sight lines after orbiting or changing the light.
  w.visage.views={
    front:{center:place(0,194,118),zoom:6.15,pitch:0,yaw:0},
    eyes:w.eyesView,
    profile:{center:place(72,190,142),zoom:12.35,pitch:.052,yaw:1.48}
  };
}
function portraitView(w,key,vertical) {
  const source=w.visage?.views[key];
  if(!source)return null;
  return {...source,center:[...source.center],zoom:vertical?({eyes:8.94,profile:9.81,front:4.61})[key]:source.zoom};
}

function carvedEar(m,place,d){
  // Section through the pendant lobe, concha, helix and weathered outer edge.
  const stock=[
    [-29,153,155,4,2],[-26,145,163,18,-13],[-18,141,166,28,-19],
    [9,137,167,34,-24],[48,133,169,38,-33],[81,131,169,42,-43],
    [119,126,170,49,-51],[146,125,173,53,-57],[175,126,174,47,-61],
    [201,128,171,39,-59],[221,131,166,31,-51],[230,135,157,22,-37],[234,145,148,-1,-4]
  ];
  surface(m,m.smallShrine?27:76,m.smallShrine?39:93,(u,t)=>{
    const y=mix(-29,234,t),a=TAU*u*d;
    const [inner,outer,front,back]=stoneSection(stock,y);
    const z0=.5*(front+back),rz=.5*(front-back);
    const v=.5+.5*sgnPow(sin(a),.69);
    const z=z0+(2*v-1)*rz;
    const rx=(outer-inner)*.5;
    let x=(inner+outer)*.5+sgnPow(cos(a),.751)*rx;
    const sx=cos(a),sy=(v-.494)/.461;
    const cave=gauss(v,y,.526,131,.295,45.7)+.413*gauss(v,y,.551,159,.331,50);
    const hollow=gauss(v,y,.674,91,.129,22.6);
    const ridge=recess(hypot(sy+.086,(y-135)/74.5)-.653,.145)*smooth(99,145,y+sy*22);
    const hook=gauss(v,y,.843,121,.138,22.9);
    const sulcus=gauss(v,y,.74,117,.113,32.8);
    const helix=recess(hypot((v-.541)*2.59,(y-146)/79)-.849,.114)*smooth(89,151,y+18*sy);
    const crus=gauss(v+.000047*(y-153)**2,y,.61,155,.127,46);
    const canal=gauss(v,y,.707,102,.072,23.73);
    const undercut=gauss(v,y,.292,150,.085,36.14);
    const relief=-11.71*cave-14.83*hollow+6.922*ridge+8.14*hook-7.02*sulcus
      +9.647*helix+8.021*crus-8.249*canal-5.654*undercut;
    const face=smooth(-.53,.341,sx);
    x+=relief*face-(z-z0)*(.128+.129*smooth(39,149,y))-3.61;
    const weather=fnNoise(v*5.4+5.86*sx,y*.093,137);
    const color=tone("c3a57e",.96+face*(.08-.312*cave-.294*hollow+.126*ridge-.189*sulcus
      +.221*helix+.114*crus-.146*canal-.138*undercut)+.063*weather);
    return {p:place((x+.581*weather)*d,y+.327*weather,z+3.36*sin(y*.036)),c:color,aux:1};
  },mat.carving,true);
}

// A broad chest, bare right shoulder (viewer left), and one carved robe.
// The ridge, seam and hem are offsets of the shoulder skin, so the pleats
// do not open up or slide off when the sculpture is seen in profile.
function sanctuaryChest(w,pt){
  const m=w.solid;
  const sections=[
    [.059,.54,.362,-.503],[.244,.62,.461,-.547],[.619,.61,.463,-.578],
    [.944,.608,.494,-.608],[1.174,.667,.519,-.618],[1.32,.784,.532,-.586],
    [1.427,.962,.467,-.535],[1.504,.962,.394,-.493],[1.573,.846,.344,-.466],
    [1.652,.632,.293,-.408],[1.719,.443,.267,-.352],[1.78,.319,.258,-.302],
    [1.892,.286,.261,-.267],[2.025,.288,.232,-.262],[2.135,.159,.112,-.182]
  ];
  const mantle=(x,y)=>{
    const sash=x-.525*(y-1.131)+.074*(y-1.161)**2;
    const band=smooth(-.195,.104,sash);
    const fold=smooth(-.18,-.131,sash);
    const cloth=smooth(.134,.387,y)*(1-smooth(1.707,1.811,y));
    const hem=x+.362+1.098*(1.746-y)-.101*(y-1.41)**2;
    const crossing=pow(clamp((x+.60)/1.129),2.016);
    const lift=clamp((y-.13)/1.6);
    let relief=0,stain=0;
    // Folds over the ribs continue under a band of decorated fabric.
    const drape=clamp((x+.561)*1.246);
    const ribs=.933+crossing*(.736+.081*lift)+.168*(1.-drape)**3;
    const rib=(ribs-y)*12.81;
    const flow=sin(TAU*rib+.327*sin(rib*2.52));
    const cover=smooth(-.121,-.03,rib)*(1-smooth(-.123,.029,sash));
    const edge=pow(.5+.5*flow,4);
    relief+=cover*(.018+.0063*flow+.004*edge);
    stain+=cover*edge*.081;
    // The narrow diagonal braid and a broader, turned-over border to its right.
    for(const k of [-.158,-.127,-.087,-.016,.039,.142,.204,.253,.314,.377,.436,.50]){
      const pos=sash-.017*sin(5.61*y+5*k)-k;
      const size=k<-.06?.009:.018;
      const curve=recess(pos,size);
      const edge=recess(pos+.014,size*.71);
      relief+=curve*(k<0?.011:.019)-.007*edge;
      stain+=edge*.093;
    }
    const seam=sash-.035*sin(y*5.17);
    const notch=smooth(.407,.298,seam)*smooth(-.062,.044,seam);
    const cross=y-.613*seam+1.433*seam*seam;
    for(const h of [.383,.751,1.118,1.508]){
      const d=cross-h;
      relief+=notch*(.044*recess(d,.033)+.029*recess(d+.069,.023));
      stain+=notch*.29*recess(d+.041,.017);
    }
    const flare=pow(.5+.5*cos(34.*(x-y*.35)+1.638*y*y),2.74);
    relief+=band*(.041+.017*flare)+.017*fold;
    relief+=.024*recess(hem,.028)+.016*smooth(.031,-.023,hem);
    stain+=.193*recess(hem+.019,.011);
    // Irregular pale veins and the darker, exposed middle sandstone bed.
    const fault=y-1.118+.031*sin(x*2.38)+.015*sin(x*8.34);
    stain+=.111*recess(fault,.124)+.063*recess(fault,.019);
    relief-=.009*recess(fault,.018);
    return [relief*cloth,stain*cloth];
  };
  surface(m,m.smallShrine?88:218,m.smallShrine?71:177,(u,t)=>{
    const a=Math.PI*sgnPow(1-2*u,1.446),y=.059+t*2.076;
    const [r,f,b]=stoneSection(sections,y);
    const c=cos(a),x=r*sin(a);
    const z=mix(b,f,.5+.5*sgnPow(c,.811));
    const [ridge,dim]=c>0?mantle(x,y):[0,0];
    const neck=smooth(1.697,1.819,y);
    const ring=recess(y-1.778-.042*(1.-c),.0065)+.46*recess(y-1.81-.031*(1.-c),.00547);
    const shade=1.-.195*ring-.119*neck-.127*gauss(x,y,0,1.852,.27,.079);
    const bend=c>0?smooth(0,.411,c):0;
    const hollow=.006*ring;
    const grain=fnNoise(x*21.3,y*27.43,189);
    const surface=pt(x-hollow*sin(a),y,z-hollow*c+ridge*bend+.0026*grain);
    return {p:surface,c:tone("d2b28d",(shade-bend*dim)*(1.+.033*grain)),aux:.62};
  },mat.carving,true);
}

function carvedArm(w,pt,d) {
  const m=w.solid;
  const covered=d===1;
  const knots=[
    // Control points from the clavicle to the broken hand at the lap.
    [.324,1.525,-.082,.177,.239],[.597,1.413,-.054,.244,.365],
    [.837,1.319,-.027,.261,.382],[.975,1.172,.014,.274,.373],
    [1.046,.97,.063,.265,.349],[1.106,.734,.114,.248,.348],
    [1.122,.544,.215,.244,.322],[1.068,.413,.408,.228,.28],
    [.931,.342,.563,.209,.243],[.771,.321,.673,.182,.217],
    [.583,.297,.736,.156,.184],[.443,.278,.779,.135,.164],
    [.346,.273,.809,.116,.149],[.237,.246,.812,.034,.055]
  ];
  // Each oval reorients as it advances from an upright into a horizontal
  // section. Parallel transport keeps the same seam at the inner elbow.
  const steps=m.smallShrine?54:116;
  const points=Array.from({length:steps+1},(_,j)=>{
    const [x,y,z,r,rz]=fair(knots,j/steps);
    return {p:[d*x,y,z],r,rz};
  });
  let last=[0,0,1];
  for(let j=0;j<=steps;j++){
    const t=normalize(subtract(points[min(j+1,steps)].p,points[max(0,j-1)].p));
    const across=normalize(cross(last,t));
    points[j].a=across;
    last=points[j].b=normalize(cross(t,across));
  }
  surface(m,m.smallShrine?32:66,steps,(s,u,i,j)=>{
    const {p,r,rz,a,b}=points[j],t=TAU*s;
    const folds=.63+u*15.479-.58*cos(t+.339)+.112*sin(u*32.81+cos(t));
    const draped=covered?1.:smooth(.331,.202,u)+smooth(.507,.609,u);
    const pleat=pow(.5+.5*cos(TAU*folds),3)*draped;
    const fold=pow(.5+.5*cos(TAU*folds+.943),2)*draped;
    const gouge=fnNoise(u*54,cos(t)*11+sin(t)*8.2,207);
    const erosion=smooth(.702,.94,u)*(covered?.64:.811);
    const cut=.016*pleat-.013*fold+.004*gouge+.031*gouge*erosion;
    const axis=add(scale(a,(r+cut)*cos(t)),scale(b,(rz+cut)*sin(t)));
    const [x,y,z]=add(p,axis);
    const fault=y-.858+.054*sin(3.1*x+.543*z);
    const bed=smooth(.129,.036,abs(fault));
    let hue=tint("d3b493","b38b69",.411*bed+.298*erosion+.113*gouge);
    hue=tone(hue,1.-.155*fold+.028*pleat-.078*recess(fault,.013)+.057*gouge);
    return {p:pt(x,y,z),c:hue,aux:.51};
  },mat.carving,true);
}

function carvedFigure(w,foot,s){
  const pt=(x,y,z)=>shift(foot,s*x,s*y,s*z);
  const knees=[
    [-.009,1.21, .726,-.577],[.044,1.278,.898,-.596],[.143,1.323,.921,-.587],
    [.282,1.312,.887,-.534],[.407,1.179,.732,-.51],[.522,.93,.572,-.463],
    [.56,.67,.456,-.399],[.561,.051,.043,-.04]
  ];
  surface(w.solid,w.solid.smallShrine?65:142,w.solid.smallShrine?21:37,(u,v)=>{
    const a=(.5-u)*TAU,y=v*.57-.009;
    const [r,front,back]=stoneSection(knees,y);
    const x=sgnPow(sin(a),.897)*r,z=mix(back,front,.5+.5*sgnPow(cos(a),.789));
    const weather=fnNoise(x*12.3+z*7.89,y*17.3,37)+.417*fnNoise(x*36.7,y*43.7,31);
    const lip=smooth(.38,.93,cos(a));
    const height=y+lip*(.112*abs(x)-.147)*smooth(.098,.347,y);
    const flute=pow(.5+.5*cos(y*57.-6.31*x*x+.41*weather),4);
    const pigment=tone("be9872",.98+weather*.088-.099*flute);
    return {p:pt(x+.014*weather,height,z+lip*(.019*weather-.021*flute)),c:pigment,aux:.382};
  },mat.carving,true);
  sanctuaryChest(w,pt);
  carvedWrap(w,pt);
  carvedArm(w,pt,-1);
  carvedArm(w,pt,1);
  yungangHead(w,foot,s);
}

// The heavy wrap bridges the clothed elbow and the torso. In the original
// the two hands and the front lip are weathered almost down to the core.
function carvedWrap(w,pt) {
  const m=w.solid;
  const run=[
    [.19,.996,.223,-.23],[.257,1.224,.313,-.232],[.379,1.421,.354,-.27],
    [.619,1.386,.371,-.341],[.971,1.271,.367,-.339],[1.314,1.12,.396,-.292],
    [1.448,.919,.369,-.171],[1.532,.741,.327,-.119],[1.601,.625,.277,-.038]
  ];
  surface(m,m.smallShrine?48:104,m.smallShrine?42:96,(s,t)=>{
    const slant=.117*s+.151*(1.-t);
    const a=TAU*(.5-s),y=.19+t*1.411,[width,f,b]=stoneSection(run,y);
    const x=mix(.306,width,.5+.5*sgnPow(sin(a),.892));
    const fold=x*46.18-y*6.08-2.23*(1.-t)*sin(x*9.63)-4.326*recess(y-.894,.68)+slant;
    const edge=pow(.5+.5*cos(fold),3.81);
    const cut=pow(.5+.5*cos(fold-.971),3.046);
    const z=mix(b,f,.5+.5*sgnPow(cos(a),.547))+.026*edge-.018*cut;
    const wet=recess(y-.962+.076*sin(x*4.03),.149);
    return {p:pt(x,y,z),c:tone("c4a481",1.+.091*edge-.214*cut-.149*wet),aux:.356};
  },mat.carving,true);
  const scar=[
    [.124,.402,.764,.363],[.176,.527,.917,.478],[.231,.499,.956,.542],
    [.291,.452,.906,.584],[.317,.298,.877,.649],[.32,.127,.802,.709]
  ];
  surface(m,m.smallShrine?34:62,m.smallShrine?14:24,(s,t)=>{
    const a=TAU*(.5-s),y=mix(.124,.32,t);
    const [r,f,b]=stoneSection(scar,y);
    const x=r*sgnPow(sin(a),.664);
    const z=mix(b,f,.5+.5*sgnPow(cos(a),.684));
    const grain=fnNoise(x*18.937+z*13.71,y*39.841,67);
    const dye=tint("b08a68","d0b79b",.57+.21*grain+.17*recess(y-.237,.011));
    return {p:pt(x,y+.016*grain+.026*x,z+.022*grain),c:dye,aux:.237};
  },mat.carving,true);
}

// Shallow alternating ranks of lotus petals, seated figures and flame
// scrolls. They share the carved recess and become eroded at the open rim.
function aureole(w,wall,cx) {
  const cy=2.887,m=w.solid;
  const motifs=[
    [.318,.449,15,1],[.45,.674,14,2],[.675,.864,17,3],[.865,1.073,21,2],[1.074,1.309,21,3]
  ];
  for(const [r0,r1,count,style] of motifs){
    const rows=style===2?38:21,columns=count*(style===2?33:23);
    surface(m,columns,rows,(u,t)=>{
      const angle=(u-.5)*Math.PI*1.523,r=mix(r0,r1,t);
      const x=cx+r*sin(angle),y=cy+r*cos(angle)*1.073;
      const base=wall(x,y),fade=(1.-smooth(.775,.936,base.bowl))*smooth(2.002,2.191,y);
      const cell=(u*count)%1;
      const lateral=cell*2.-1.;
      const root=min(t,1-t);
      const frame=recess(root-.049,.037);
      const loss=fnNoise(x*11.7,y*11.2,752);
      const chip=fnNoise(x*64.19,y*57.26,214);
      let height=0,cut=0;
      if(style===1){
        // Overlapping lotus petals wrapping the crown.
        const radius=hypot(lateral*.93,(t-.411)*1.65);
        height=.63*recess(radius-.642,.164)+.39*gauss(lateral,t,0,.463,.46,.34);
        cut=.68*recess(radius-.86,.123);
      }else if(style===2){
        // Niches fan around the head. Keep each small sculpture upright
        // like the pairs beside the ears in the frontal study.
        const aim=angle+(0.5-cell)*Math.PI*1.523/count,mid=(r0+r1)/2;
        const h=min((r1-r0)*.976,Math.PI*1.52*mid/count*.965);
        const dx=(x-cx-mid*sin(aim))/h,dy=(y-cy-mid*cos(aim)*1.073)/h;
        const s=abs(dx),v=dy+.502;
        const nimbus=recess(hypot(s,(v-.705)*.853)-.197,.021);
        const head=gauss(s,v,0,.731,.091,.091)+.653*gauss(s,v,0,.817,.048,.039);
        const shoulders=gauss(s,v,.124,.528,.086,.135);
        const body=gauss(s,v,0,.501,.169,.169);
        const hem=recess(v-.355-1.41*s*s,.023)*smooth(.23,.115,s);
        const knee=gauss(s,v,.187,.317,.106,.058);
        const lap=gauss(s,v,.069,.294,.128,.062);
        const seat=smooth(.278,.241,s)*smooth(.097,.136,v)*(1.-smooth(.171,.218,v));
        const mantle=gauss(s,v,.19,.464,.046,.121);
        const part=gauss(s,v,0,.241,.224,.012);
        height=head*1.229+.241*nimbus+.614*body+.488*shoulders+.261*mantle+.948*knee+.893*lap+.509*seat;
        cut=.504*hem+.849*part+.424*gauss(s,v,0,.626,.091,.027)
          +.65*recess(hypot(s,v-.744)-.099,.013)+.189*nimbus+.506*gauss(s,v,.233,.429,.018,.108);
      }else{
        const a=TAU*cell;
        const curls=t*4.62+.37*sin(a+1.96*t)+.127*cos(2*a-.7*t)+.22*sin(t*6+a*.73);
        const wave=cos(TAU*curls);
        height=.56*wave+.14*wave*wave;
        cut=.34*recess(wave+.893,.329);
      }
      const border=smooth(0,.12,root);
      const worn=clamp(.791+.26*loss+.051*chip);
      height=(height*border-cut*.44+.58*frame)*worn;
      const raised=(style===2?.025:.018)+(style===2?.059:.043)*height+.0037*chip;
      const z=base.z+mix(-.042,raised,fade);
      const shade=.836+(style===2?.342:.108)*height-(style===2?.394:.258)*cut+.097*loss+.042*chip+.067*frame;
      return {p:[x,y,z],c:tone("b69370",shade),aux:.46};
    },mat.carving);
  }
}

// Smaller figures look inward. Their heads reuse the same carved planes at
// a coarser pitch, while the standing posture and mantle remain distinct.
function attendant(w,door) {
  const [x,y,r,h]=door,high=h>1,unit=min(1,h/(r*4.1));
  const s=h*.934,m=w.solid,angle=x>0?-.184:.124;
  const p=[x,y+.016,-.064],width=r*.88;
  const pt=(u,t,z)=>add(p,spinY([u*width,t*s,z*width],angle));
  const stone=high?"ba956d":"ae855d";
  const robes=[
    [0,.458,.149],[.051,.571,.312],[.173,.603,.347],[.327,.597,.389],
    [.494,.631,.445],[.676,.73,.431],[.713,.709,.395],[.764,.313,.302],[.842,.326,.197]
  ];
  surface(m,high?46:23,high?56:22,(u,t)=>{
    const a=TAU*(.5-u),v=t*.842;
    const [breadth,depth]=stoneSection(robes,v);
    const x=breadth*sin(a),front=max(0,cos(a));
    const up=12.31*v-3.18*x*x-.71*x;
    const flutes=sin(21.16*a+6.081*t)*smooth(.36,.11,v);
    const hem=pow(.5+.5*cos(TAU*up),4.7);
    const bump=front*(.053*hem+.041*flutes);
    const wash=tone(stone,.96+.118*hem+.076*flutes);
    return {p:pt(x,v,depth*cos(a)+bump),c:wash,aux:.407};
  },mat.carving,true);
  for(const d of [-1,1]){
    const at=(dx,t,depth)=>pt(dx*d,t,depth);
    const arm=d===1?[at(.529,.68,.01),at(.763,.471,.063),at(.724,.414,.251),at(.41,.426,.424)]:
      [at(.473,.68,.002),at(.687,.525,.052),at(.692,.49,.33),at(.518,.531,.661),at(.519,.611,.731)];
    const a=Array.from({length:18},(_,j)=>fair(arm,j/17));
    line(m,a,a.map((_,k)=>width*(.223-.091*k/18+.014*sin(k*3.871))),stone,mat.carving,high?13:7);
    ellipsoid(m,a.at(-1),[width*.145,s*.036,width*.135],"c39971",mat.carving,angle,10,8);
    ellipsoid(m,at(.411,.858,0),[width*.071,s*.058,width*.136],stone,mat.carving,angle,9,7);
    ellipsoid(m,at(.31,.03,.293),[width*.226,s*.042,width*.348],stone,mat.carving,angle,11,6);
    if(high)for(let k=0;k<4;k++){
      const q=a.at(-1);
      rod(m,shift(q,.018*k-.029,.004,.011),shift(q,(.018*k-.026)*.914,s*.056,.018),.0095,stone,mat.carving,5,.0074);
    }
  }
  const faceAt=(x,y,z)=>pt(x*.00309,.782+.000468*y,z*.00309+.125);
  surface(m,high?84:32,high?73:24,(u,t)=>{
    const theta=TAU*(.5-u);
    const y=t*370,r=stoneSection(jawSections,y)[0];
    const [x,v,z,dye]=stoneVisage(r*sin(theta),y,cos(theta)>0);
    return {p:faceAt(x,v,z),c:tone("c5a17d",dye),aux:.724};
  },mat.carving,true);
  ellipsoid(m,faceAt(0,355,-12),[width*.269,s*.049,width*.218],"97785f",mat.carving,angle,19,13);
  const base=pt(0,.006,-.09);
  box(m,base,[width*1.747,.071*unit,width*1.53],"906946",mat.carving);
  box(m,shift(base,0,-.045,0),[width*1.938,.041,width*1.672],"b38960",mat.carving);
}
