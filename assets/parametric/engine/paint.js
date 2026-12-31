"use strict";

const cameraUniforms=`
uniform vec3 uRight,uUp,uView,uTarget;
uniform vec2 uExtent,uCenter;
uniform vec3 uLight,uAcross,uVertical,uSunCenter;
uniform float uTime,uEvening,uGust,uMist;
uniform vec4 uGarden; // moss, moving pools of sunlight, clarity, settling snow
uniform int uPass;
uniform int uStampCount;
uniform vec4 uStamp[28];
uniform int uStoneCount;
uniform vec4 uPebbles[9];
const float RANGE=44.;
float bare(vec2 p){
  float level=0.;
  for(int i=0;i<uStampCount;i++){
    vec4 mark=uStamp[i];
    float d=length(p-mark.xy);
    level=max(level,(1.-smoothstep(.49,1.,d/mark.z))*mark.w);
  }
  return level;
}
`;
const painterVertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 aP;
layout(location=1) in vec3 aN;
layout(location=2) in vec3 aCol;
layout(location=3) in vec3 aBrush;
layout(location=4) in vec4 aSpray;
flat out vec4 vSpray;
${cameraUniforms}
uniform vec3 uTranslate;
uniform vec4 uQuat;
uniform vec4 uMotion;
uniform vec3 uSize;
out vec3 vP,vLocal,vN,vCol,vPaperNormal;
out float vEdge,vHabit;
out vec2 vBotanical;
flat out int vKind;
vec3 orient(vec3 v) {
  return v+2.*cross(uQuat.xyz,cross(uQuat.xyz,v)+uQuat.w*v);
}
vec2 shadowUV(vec3 s) {
  return vec2(dot(s,uAcross),dot(s,uVertical))/4.85;
}
void main(){
  vKind=int(aBrush.x+.5);vSpray=aSpray;
  vLocal=aP;
  vCol=aCol;
  vN=orient(aN/uSize);
  vPaperNormal=aN;
  vEdge=aBrush.z;
  vBotanical=vec2(mod(aBrush.z,4096.),floor(aBrush.z/4096.))/4095.;
  if(vKind==14 || vKind==31 || vKind==32 || vKind==34 || vKind==41){
    float sampleKey=vKind==14?max(0.,-aBrush.z):aBrush.z;
    float tag=floor(sampleKey/1048576.);
    vEdge=tag>.5?(tag-1.)/14.:.51;
    vBotanical=vec2(mod(sampleKey,1024.),mod(floor(sampleKey/1024.),1024.))/1023.;
  }
  if(vKind==28)vBotanical.x=aBrush.y;
  vHabit=vKind==19?min(0.,aBrush.y):0.;
  vec3 p=aP;
  // Shore stores a fracture coordinate in the wind channel.
  float strength=vKind==28?0.:aBrush.y;
  if(uMotion.z>.5){
    if(vKind==49 || vKind==50){
      // Local y is a distance above the wick or the spout. The lower
      // points stay pinned while a disturbance travels toward the tip.
      float t=clamp(aBrush.z,0.,1.),phase=aCol.b*12.31;
      if(vKind==49){
        float f=uTime*6.863+phase;
        float flick=.55*sin(f-2.56*t)+.27*sin(1.911*f+.61*t)+.18*cos(2.417*f-4.*t);
        p.x+=strength*t*t*(.136*flick+.052*sin(f*.362));
        p.z+=strength*t*t*.076*cos(f*.78-t*3.38);
        p.y+=strength*t*t*(.124*sin(f*.87)+.087*flick);
      }else{
        float f=5.21*t-uTime*1.712+phase;
        float curl=(.119*sin(f)+.064*sin(2.12*f+.7));
        p.x+=strength*t*(curl+.121*t+.051*sin(uTime*.78));
        p.z+=strength*t*(.113*cos(.76*f)-.071*t);
      }
    }else if(vKind==44 || vKind==45){
      float size=abs(strength),side=sign(p.z);
      bool fore=strength>0.;
      vEdge=fore?1.:0.;
      float beat=fore?uMotion.x:uMotion.w;
      float hinge=vKind==44?(fore?.049:-.029):(fore?.034:-.018);
      vec3 root=size*vec3(hinge,.041,side*.037);
      vec3 offset=p-root,normal=aN;
      // Sweep back on alighting. Both wings on one side close together.
      float sweep=vKind==45?side*clamp((uMotion.z-1.)/.29,0.,1.)*(fore?.887:.663):0.;
      mat2 fold=mat2(cos(sweep),sin(sweep),-sin(sweep),cos(sweep));
      offset.xz=fold*offset.xz;
      normal.xz=fold*normal.xz;
      float angle=-side*beat;
      mat2 stroke=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
      offset.yz=stroke*offset.yz;
      normal.yz=stroke*normal.yz;
      p=root+offset;
      vN=orient(normal/uSize);
    }else if(uMotion.z<.9){
      float size=uMotion.w;
      float tail=clamp((.179-p.x/size)/.583,0.,1.);
      p.z+=size*(uMotion.x*tail*tail*.138+strength*.114);
    }else if(abs(strength)>.0001){
      p.y+=uMotion.x*strength;
      p.z*=1.-abs(uMotion.x)*min(.54,abs(strength));
    }
    p*=uMotion.y*uSize;
    p=orient(p)+uTranslate;
  } else if(strength>0.){
    float wind=sin(uTime*1.53+p.x*1.47-p.z*.8)+.41*cos(uTime*2.7+p.y*2.8);
    float push=wind*(.024+.048*uGust)+uGust*.077;
    p.xz+=vec2(push,push*.47)*strength;
  }
  if(vKind==4 || vKind==3 || vKind==14){
    if(aBrush.z>2.){
      // A packed 12 + 12 bit ground coordinate fits exactly in Float32.
      vec2 root=vec2(floor(aBrush.z/4096.),mod(aBrush.z,4096.))/480.-4.;
      vHabit=bare(root);
    }else if(vKind==4)vHabit=bare(p.xz);
    for(int i=0;i<uStoneCount;i++){
      vec4 stone=uPebbles[i];
      vec3 rel=p-stone.xyz;
      float d=length(rel*vec3(.87,1.08,1.0))/stone.w;
      if(d<1.2){
        vHabit=max(vHabit,1.-smoothstep(.83,1.08,d));
        p.xz+=normalize(rel.xz+vec2(.00001))*(1.2-d)*stone.w*.45;
      }
    }
    if(vKind==4)p.y-=strength*vHabit*.245;
  }
  if(vKind==16 && uMotion.z<.5){
    p.z+=sin(p.x*18.+uTime*4.)*(.025+uGust*.10)*strength;
    p.y+=cos(p.x*13.+uTime*3.)*(.018+uGust*.056)*strength;
  }
  vP=p;
  if(uPass==1){
    vec3 sun=p-uSunCenter;
    gl_Position=vec4(shadowUV(sun),-dot(sun,uLight)/10.,1.);
  }else{
    if(uPass==2)p.y=-p.y;
    vec3 s=p-uTarget;
    gl_Position=vec4(vec2(dot(s,uRight),dot(s,uUp))/uExtent+uCenter,-dot(s,uView)/RANGE,1.);
  }
}
`;
const pigmentCommon=`
precision highp float;
precision highp int;
${cameraUniforms}
in vec3 vP,vLocal,vN,vCol,vPaperNormal;
in float vEdge,vHabit;
in vec2 vBotanical;
uniform sampler2D uSilhouette;
flat in int vKind;
uniform highp sampler2DShadow uShadow;
uniform highp sampler2D uCrownFront,uCrownWash;
uniform int uGrove;
uniform sampler2D uPigment,uRelief,uStudy,uProof;
uniform int uHasProof;
uniform mat3 uProofBasis;
uniform highp sampler2DArray uInk;
uniform vec3 uHalfTones[4];
uniform vec4 uStrength,uNibAngles;
uniform float uLeafWater;
uniform vec2 uNibTransform[4];
uniform int uSceneId;
uniform int uContactCount;
uniform vec4 uContact[12];
uniform vec4 uStoneSize;
uniform vec3 uFeature[3];
uniform float uMapScale;
uniform vec4 uQuat;
vec3 paintedDirection(vec3 v){
  return v+2.*cross(uQuat.xyz,cross(uQuat.xyz,v)+uQuat.w*v);
}
vec4 signedInk(vec2 uv,int role){
  // Rotate the sample coordinates back into the brush frame. The lighting
  // tangent below rotates forward by the same offset. World, actor and water
  // coordinates keep their existing anchor when the camera turns.
  vec2 cs=uNibTransform[role];
  uv=mat2(cs.x,-cs.y,cs.y,cs.x)*(uv-.5)+.5;
  vec4 painted=texture(uInk,vec3(uv,float(role)));
  painted.rgb=(painted.rgb-uHalfTones[role])*uStrength[role];
  painted.a=(painted.a-.5)*3.19;
  return painted;
}
vec3 ink(vec2 uv,int role){
  return signedInk(uv,role).rgb;
}
uniform vec4 uMotion;
uniform vec3 uSoil;
uniform int uWaterOn;
uniform vec2 uBounds;
uniform vec2 uResolution;
uniform float uTick;
uniform vec4 uWaves[6];
uniform float uHeights[6];
uniform int uWaveCount;
layout(location=0) out vec4 outColor;

float hash(vec2 p) {
  vec3 q=fract(p.xyx*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float wash(vec2 p) {
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
}
// Optical depth is stored along a light ray, relative to the nearest
// leaf. Four increasingly wide intervals keep detail just under the
// silhouette and spread the penumbra where it meets the ground.
float leafLight(vec2 uv,float z){
  float gap=(z-texture(uCrownFront,uv).r)*20.;
  if(gap<.003)return 1.;
  vec4 density=texture(uCrownWash,uv).rgba;
  vec4 pass=smoothstep(vec4(.003,.044,.17,.53),vec4(.036,.151,.539,1.62),vec4(gap));
  return exp(-5.71*dot(density,pass));
}
float sunThroughCrown(vec2 uv,float z){
  float gap=max(0.,(z-texture(uCrownFront,uv).r)*20.);
  vec2 r=vec2(.00074,.00033)*(1.+min(2.36,gap*1.21))*(1.+uEvening*.24);
  vec2 s=vec2(-r.y,r.x);
  float T=leafLight(uv,z)*.24;
  T+=.126*(leafLight(uv+r,z)+leafLight(uv-r,z)+leafLight(uv+s,z)+leafLight(uv-s,z));
  T+=.064*(leafLight(uv+r+s,z)+leafLight(uv+r-s,z)+leafLight(uv-r+s,z)+leafLight(uv-r-s,z));
  return T;
}
float visibility(vec3 p,vec3 n) {
  vec3 s=p-uSunCenter;
  vec2 uv=vec2(dot(s,uAcross),dot(s,uVertical))*(.5/4.85)+.5;
  if(any(lessThan(uv,vec2(.001))) || any(greaterThan(uv,vec2(.999))))return 1.;
  float z=.5-dot(s,uLight)*.05-.00057-.00083*(1.-max(dot(n,uLight),.0));
  vec2 d=vec2(.00091,.00037)*(1.+uEvening*.49);
  float visible=texture(uShadow,vec3(uv,z))*.32;
  visible+=.17*texture(uShadow,vec3(uv+d,z));
  visible+=.17*texture(uShadow,vec3(uv-d,z));
  visible+=.17*texture(uShadow,vec3(uv+vec2(-d.y,d.x),z));
  visible+=.17*texture(uShadow,vec3(uv+vec2(d.y,-d.x),z));
  if(uGrove==1)visible*=sunThroughCrown(uv,.5-dot(s,uLight)*.05-.00024);
  return visible;
}
float edgeBrush(vec2 p) {
  return (wash(p*vec2(4.9,5.7))-.5)*.086+
    (wash(vec2(p.x*12.+p.y*9.,p.y*38.))-.5)*.078+
    (wash(vec2(p.x*39.,p.y*25.))-.5)*.046;
}
float extentOfBank(vec2 point) {
  vec2 p=point/uBounds;
  float angle=atan(p.y,p.x);
  return length(p)*(1.+.027*sin(5.*angle-.3)+.038*sin(3.*angle-.6)+.013*sin(angle*8.-2.));
}
float perimeter(vec2 p,float limit) {
  return 1.-smoothstep(.90,1.046,limit+edgeBrush(p));
}
float bank(vec2 p) {
  if(vEdge<.78)return 1.;
  float cover=perimeter(p,vEdge);
  for(int i=0;i<uStampCount;i++){
    vec4 m=uStamp[i];
    vec2 q=(p-m.xy)/vec2(1.06,.89);
    float radius=m.z*(.71+2.26*sqrt(m.w));
    if(dot(q,q)>radius*radius*1.67)continue;
    float d=length(q)/radius+edgeBrush(p)*1.58;
    cover=max(cover,m.w*(1.-smoothstep(.64,1.07,d)));
  }
  return cover;
}
vec3 lit(vec3 c,float t){
  vec3 shade=mix(vec3(.53,.60,.72),vec3(.40,.43,.61),uEvening);
  vec3 sun=mix(vec3(1.19,1.135,1.015),vec3(1.39,.96,.672),uEvening);
  return c*mix(shade,sun,t)+mix(vec3(.015,.011,.008),vec3(.044,.022,.054),uEvening);
}
vec3 ripple(vec3 p){
  vec3 effect=vec3(0.);
  for(int i=0;i<uWaveCount;i++){
    vec4 wave=uWaves[i];
    float age=uTick-wave.z;
    float reach=age*.61;
    vec2 pos=p.xz-wave.xy;
    float d=length(pos)-reach;
    if(abs(uHeights[i]-p.y)>.09 || abs(d)>.63)continue;
    float power=exp(-abs(d)*10.)*(1.-smoothstep(.26,2.48,age))*wave.w;
    effect.xy+=normalize(pos+vec2(.00001))*sin(d*52.)*power;
    effect.z+=pow(.5+.5*cos(d*52.),4.)*power;
  }
  return effect;
}
`;
const depthFragment=`#version 300 es
precision highp float;
precision highp int;
flat in int vKind;
in float vHabit;
in float vEdge;
in vec2 vBotanical;
in vec3 vP;
uniform int uPass;
uniform sampler2D uSilhouette;
uniform float uSliceAt;
void main(){
  if(vP.z>uSliceAt)discard;
  if(uPass==2 && vP.y<-.002)discard;
  if(vKind==31 && texture(uSilhouette,vBotanical).a<.187)discard;
  if(vHabit>.58 || vKind==17 || vKind==18 || vKind==21)discard;
  if((vKind==0 || vKind==9 || vKind==10 || vKind==25 || vKind==12) && vEdge>1.)discard;
}
`;

const leafCover=`
uniform highp sampler2D uLeafFront;
bool firstLeaf(){
  float first=texelFetch(uLeafFront,ivec2(gl_FragCoord.xy),0).r;
  return gl_FragCoord.z<=first+.00000014;
}
float leafLoad(int k,vec2 uv,float tint){
  float end=smoothstep(.34,1.,uv.y);
  float margin=smoothstep(.51,1.,abs(2.*uv.x-1.));
  if(k==14)return .506+.234*tint-.096*end-.084*margin;
  if(k==32)return .409+.464*tint-.169*margin-.077*end;
  if(k==41)return .437+.397*tint-.141*end-.077*margin;
  if(k==34)return .476+.387*tint-.138*end;
  if(k==31)return .209+.388*tint;
  return .564;
}
float coverOf(int k,vec2 uv,float tint) {
  float absorption=-log(1.-leafLoad(k,uv,tint))*.079;
  return floor(absorption*255.+.5)/255.;
}
`;
// Accumulate leaf absorption in light space without using depth writes
// or sorting. No floating-point colour attachment or GL extension required.
const leafAbsorption=`#version 300 es
precision highp float;
precision highp int;
flat in int vKind;
in vec2 vBotanical;
in vec3 vCol,vP;
in float vHabit,vEdge;
uniform int uPass;
${leafCover}
uniform highp sampler2D uCrownFront;
uniform sampler2D uSilhouette;
layout(location=0) out vec4 outColor;
uniform float uSliceAt;
void main(){
  if(vP.z>uSliceAt)discard;
  if(vHabit>.58 || (uPass==2 && vP.y<-.002))discard;
  float amount=leafLoad(vKind,vBotanical,vEdge)*(vKind==34?.151:vKind==31?.163:.221);
  if(vKind==31) {
    float a=texture(uSilhouette,vBotanical).a;
    if(a<.187)discard;
    amount*=.51+.49*a;
  }
  if(uPass!=1){
    if(firstLeaf())discard;
    outColor=vec4(vCol,1.)*coverOf(vKind,vBotanical,vEdge);
    return;
  }
  float y=dot(vCol,vec3(.213,.716,.071));
  amount*=1.226-.51*clamp(y,0.,1.);
  float front=texelFetch(uCrownFront,ivec2(gl_FragCoord.xy),0).x;
  float d=max(0.,20.*(gl_FragCoord.z-front));
  vec3 next=smoothstep(vec3(.027,.137,.439),vec3(.089,.271,.801),vec3(d));
  outColor=amount*vec4(1.-next.x,next.x-next.y,next.y-next.z,next.z);
}
`;
const paintFragment=`#version 300 es
${pigmentCommon}
${leafCover}
uniform sampler2D uBelow,uLeafStack;
flat in vec4 vSpray;
${HiddenColor.surface}
uniform vec4 uWalker;
uniform int uLampCount,uInterior,uApertureCount,uFootCount;
uniform vec4 uAperture[12],uFoot[20];
uniform vec4 uHearth[6];
uniform int uLeaves,uBranches;
uniform highp sampler3D uLeafMass;
uniform vec4 uMassGrid;
uniform vec3 uFocal;
layout(location=1) out vec4 outWash;
layout(location=2) out vec4 outDamp;
${animalPaint}
// Varying distances to the two nearest plate centres locate the hairline
// seams. The domain follows each branch and contracts across the grain.
vec2 corkPlate(vec2 p){
  vec2 cell=floor(p),u=fract(p);
  float near1=8.,near2=8.,dye=.0;
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++) {
    vec2 v=vec2(float(x),float(y));
    vec2 c=cell+v;
    float seed=hash(c);
    vec2 gap=v+.15+.7*vec2(seed,hash(c+vec2(12.,49.)))-u;
    float d=dot(gap,gap);
    if(d<near1){near2=near1;near1=d;dye=seed;}
    else near2=min(d,near2);
  }
  return vec2(sqrt(near2)-sqrt(near1),dye);
}
// Nib routing is based on the surface represented, not the drawing order.
int inkRole(int k){
  if(uSceneId==20 && k==28)return 1;
  if(k==0 || k==9 || k==10 || k==25 || k==21 || k==28) return 0;
  if(k==22 && (uSceneId==3 || uSceneId==18))return 0;
  if(k==14 && uSceneId==1 && vP.y<.76)return 0;
  if(k==31 && uSceneId==17 && vP.y<.85)return 0;
  if(k==14 && uSceneId==3)return 3;
  if(k==3 || k==4 || k==14 || k==27 || k==31 || k==32 || k==34 || k==41) return 2;
  if(k>=35 || k==16 || k==12 || k==15 || k==17 || k==18 || k==13 || k==26) return 3;
  if(k==2 || k==24 || k==33) {
    if(uSceneId==4 || uSceneId==10 || uSceneId==17)return 3;
  }
  if(uSceneId==11 && k==7) return 3;
  return 1;
}
vec4 stipple(vec3 p,vec3 weights,int role) {
  vec4 a=signedInk(p.zy+vec2(.09,.16),role);
  vec4 b=signedInk(p.xz+vec2(.24,.53),role);
  vec4 c=signedInk(p.xy,role);
  return a*weights.x+b*weights.y+c*weights.z;
}
// The four original wet-on-dry studies share a sheet. Keep a small unpainted
// margin out of the UVs and mirror at the boundaries to avoid hard joins.
vec3 swatch(vec2 uv,vec2 cell) {
  vec2 m=abs(2.*fract(uv*.5)-1.);
  m.y=1.-m.y;
  return texture(uStudy,cell*.5+.006+.488*m).rgb;
}
vec3 mineral(vec3 p,vec3 weights,int type) {
  vec2 cell=vec2(type&1,type/2);
  vec3 mid=type==0?vec3(.634,.62,.598):type==1?vec3(.831,.62,.38):
    type==2?vec3(.47,.354,.252):vec3(.358,.365,.134);
  return swatch(p.zy,cell)*weights.x+swatch(p.xz,cell)*weights.y+swatch(p.xy,cell)*weights.z-mid;
}
vec4 brush(vec3 p,vec3 n) {
  vec3 w=pow(abs(n)+.001,vec3(4.0));
  w/=w.x+w.y+w.z;
  return texture(uPigment,p.zy*.37+.12)*w.x + texture(uPigment,p.xz*.37+.38)*w.y
       + texture(uPigment,p.xy*.37+.5)*w.z;
}
// The guide and the pigment use the very same local UV projection. A point
// behind the stone is naturally occluded by the depth test, with no overlay.
vec3 stoneSpace(vec3 loc){
  vec3 q=loc/max(uStoneSize.xyz,vec3(.013));
  vec3 r=vec3(q.x,.9*q.y-.436*q.z,.436*q.y+.9*q.z);
  float cs=cos(uStoneSize.w),sn=sin(uStoneSize.w);
  r.xy=mat2(cs,sn,-sn,cs)*r.xy;
  return r*.678;
}
vec2 dab(vec2 p,vec3 a,vec3 b){
  vec2 dir=b.xy-a.xy;
  float t=clamp(dot(p-a.xy,dir)/dot(dir,dir),0.,1.);
  return vec2(length(p-mix(a.xy,b.xy,t)),mix(a.z,b.z,t));
}
vec3 bump(vec3 p,vec3 n) {
  vec3 w=n*n;
  vec2 a=texture(uRelief,p.zy*.8+.12).rg-.5;
  vec2 b=texture(uRelief,p.xz*.8+.38).rg-.5;
  vec2 c=texture(uRelief,p.xy*.8+.5).rg-.5;
  return vec3(0.,a.yx)*w.x+vec3(b.x,0.,b.y)*w.y+vec3(c,0.)*w.z;
}
// Folded sediment beds. The bands are isosurfaces through the whole
// formation, so each eroded gully reveals the same layers at a new angle.
vec3 sediment(vec3 p,float pigment) {
  float erosion=wash(p.xz*vec2(9.,3.1))-.5;
  float bed=.52*p.y+.367*p.x-.086*p.z+.148*sin(p.x*1.91+p.z*.86)+
    .13*sin(p.z*3.4+p.y*.53)+erosion*.029+pigment*.016;
  float t=fract(bed);
  float run=fract(bed*7.74);
  vec3 rock=vec3(.636,.233,.147);
  rock=mix(rock,vec3(.787,.331,.212),smoothstep(.06,.143,t));
  rock=mix(rock,vec3(.912,.575,.235),smoothstep(.22,.278,t));
  rock=mix(rock,vec3(.931,.726,.402),smoothstep(.31,.35,t));
  rock=mix(rock,vec3(.811,.637,.397),smoothstep(.356,.42,t));
  rock=mix(rock,vec3(.473,.467,.346),smoothstep(.439,.496,t));
  rock=mix(rock,vec3(.682,.57,.427),smoothstep(.50,.54,t));
  rock=mix(rock,vec3(.891,.704,.516),smoothstep(.56,.59,t));
  rock=mix(rock,vec3(.681,.303,.201),smoothstep(.605,.66,t));
  rock=mix(rock,vec3(.537,.219,.188),smoothstep(.71,.801,t));
  rock=mix(rock,vec3(.636,.233,.147),smoothstep(.86,.99,t));
  vec3 ochre=vec3(.881,.695,.54);
  float streak=smoothstep(.82,.98,fract(bed*16.51+erosion*.25));
  rock=mix(rock,ochre,.164+.086*streak);
  return rock*(.982+.051*smoothstep(.73,1.,run)+.064*erosion);
}
uniform float uSliceAt;
void main(){
  if(vP.z>uSliceAt)discard;
  if(vHabit>.58 || (uPass==2 && vP.y<-.002))discard;
  // Orthographic sight line cut into foreground geometry only. The upper
  // storey still casts its shadow, and is not removed from the game.
  if(uWalker.w>0.&&uPass==0){
    vec3 span=vP-uWalker.xyz;
    float ahead=dot(span,uView);
    vec2 mask=vec2(dot(span,uRight),dot(span,uUp));
    float r=length(mask*vec2(1.08,.917))/uWalker.w;
    if(ahead>.474*uWalker.w&&r<1.16){
      if(r<.823)discard;
      float fringe=wash(vec2(vP.x+.44*vP.y,vP.z-.17*vP.y)*21.);
      if(r<.819+.278*fringe)discard;
    }
  }
  int k=vKind;
  if(uLeaves>0 && ((uLeaves==1)!=firstLeaf()))discard;
  outWash=vec4(0.);outDamp=vec4(0.);outCreature=vec4(0.);
  vec3 n=normalize(vN+vec3(.00001));
  vec3 p=vLocal;
  vec3 c=vCol;
  if(k==49 || k==50){
    float y=clamp(vEdge,0.,1.),face=abs(dot(n,uView));
    float t=wash(vP.xz*12.6+vec2(4.21,11.)*vP.y+vec2(0.,-uTime*.264))-.5;
    if(k==49){
      // Thin vermilion outer shape, straw glints, a pale heart near the base.
      float body=smoothstep(.12,.96,face-.37*y+.254*t);
      float inner=smoothstep(.31,.79,face-.913*y+.268*t);
      vec3 vermilion=mix(vec3(.883,.214,.054),vec3(.991,.437,.072),vCol.g);
      vec3 fire=mix(vermilion,vec3(1.04,.749,.163),body);
      fire=mix(fire,vec3(1.06,.965,.652),inner);
      float alpha=(.684+.297*face)*(1.-smoothstep(.646,.999,y+.083*t));
      outColor=vec4(fire,alpha);
    }else{
      float travel=.5+.5*sin(9.*y-uTime*2.237+vCol.b*6.29);
      float weight=smoothstep(.0,.118,y)*(1.-smoothstep(.186,.976,y));
      float a=weight*(.096+.083*travel+.059*t)*smoothstep(.067,.975,face);
      outColor=vec4(mix(vec3(.941,.858,.751),vec3(.684,.711,.849),.21+.381*y+.189*t),a);
    }
    return;
  }
  if(k>=46){
    float t=wash(p.xy*vec2(7.,11.))-.5;
    float y=p.y+.019*sin(4.6*p.x)+.023*t;
    if(k==46){
      float strata=.5+.5*sin(39.*y+.71*sin(4.33*p.x));
      c=mix(c,vec3(.374,.226,.158),.241+.32*smoothstep(-.22,.68,-y));
      c*=.883+.132*strata+.166*t;
    }
    if(k==47)c=mix(c,vec3(.224,.403,.429),.52*smoothstep(.04,.46,-y))+.042*t;
    if(k==48){
      float q=p.x+p.y*1.46;
      float pencil=1.-smoothstep(.04,.19,abs(fract(q*7.8+.619*t)-.5));
      c=mix(c,vec3(.911,.774,.647),.42+.035*t)-.116*pencil;
    }
    outColor=vec4(c*mix(vec3(1.),vec3(.919,.8,.811),uEvening),1.);return;
  }
  if(k==44 || k==45){
    // Fine veins resolve only at close range. The wash on a transparent
    // wing changes with the angle of the sky reflected in it.
    bool dragon=k==44;
    vec2 uv=vBotanical;
    float span=uv.y,x=uv.x;
    float width=max(.012,fwidth(x)),edge=abs(x-.5)*2.;
    float margin=smoothstep(.843-min(.251,width),.982,edge);
    float stripes=(x+.083*sin(span*4.64))*(dragon?5.3:3.2);
    float crossrib=span*(dragon?23.:7.)-x*.561+.18*sin(x*17.53+span*7.);
    vec2 lines=vec2(stripes,crossrib);
    vec2 aa=clamp(fwidth(lines),vec2(.01),vec2(1.));
    vec2 vein=(1.-smoothstep(vec2(.019),.067+aa*.469,abs(fract(lines+.5)-.5)))
            *(1.-smoothstep(vec2(.119),vec2(.796),aa));
    float lead=smoothstep(.809-min(.231,width),.971,x);
    float costa=1.-smoothstep(.012,.047+.29*width,abs(x-.716+.144*span));
    float cord=max(.584*margin+.347*lead,.684*vein.x+.344*vein.y+.234*costa);
    float tip=dragon?smoothstep(.741,.789,span)*(1.-smoothstep(.883,.921,span))*smoothstep(.66,.781,x):0.;
    float base=(1.-smoothstep(.042,.334,span))*(1.-.556*vEdge);
    float gloss=pow(abs(dot(n,normalize(uLight+uView))),9.);
    float pearl=.156+.437*abs(dot(n,uView))+.276*gloss;
    float grain=wash(uv*vec2(5.21,13.67))-.5;
    vec3 glint=mix(vec3(.371,.677,.796),vec3(.518,.481,.711),uEvening);
    vec3 film=mix(mix(vCol,vec3(.984,.911,.764),.443*uEvening),glint,.419);
    film+=vec3(.123,.176,.182)*smoothstep(.312,.814,pearl+.127*grain);
    film=mix(film,vec3(.887,.54,.164),base);
    film=mix(film,vec3(.317,.239,.186),min(.91,cord*.847));
    film=mix(film,vec3(.439,.187,.054),.953*tip);
    film*=.908+.191*pearl+.143*grain;
    film+=gloss*vec3(.343,.352,.347);
    float glaze=clamp(.236+.261*pearl+.669*cord+.536*tip+.192*base+.137*gloss+.163*grain,.166,.913);
    if(uAnimal.x>0.){
      vec3 watercolour=animalTile(uv*.827+vec2(.27,.14),vec2(1.,0.))-vec3(.531,.538,.626);
      film+=watercolour*.45*uAnimal.x;
      glaze*=mix(1.,.972+.29*grain+.05*cord,uAnimal.x);
      outCreature=vec4(clamp(.431+.26*grain+.22*uAnimal.y,0.,1.),.347+.361*cord,span,glaze);
    }
    outColor=vec4(film,glaze);
    return;
  }
  if(k==40){
    // Track colour carries pressure and the period of the animal's route.
    // A windward lip catches light and the opposite bank holds dilute umber.
    float age=mod(uTime-vEdge,c.g);
    float weight=(1.-smoothstep(1.39,8.46,age))*c.r;
    if(weight<.007)discard;
    float sun=dot(n,uLight);
    vec3 sand=mix(vec3(.414,.194,.061),vec3(1.,.913,.695),smoothstep(.54,1.,sun));
    sand*=mix(vec3(1.),vec3(.83,.721,.746),uEvening);
    outColor=vec4(sand,weight*(.35+.12*abs(sun)));
    return;
  }
  bool ground=k==0 || k==9 || k==10 || k==25;
  bool rock=k==1 || k==7 || k==8 || k==10 || k==22 || k==25 || k==28;
  bool leaf=k==3 || k==4 || k==14 || k==27 || k==31 || k==32 || k==34 || k==41;
  bool lamina=k==32 || k==34 || k==31 || k==41;
  float emphasis=1.,recede=0.,massLight=.5,highlight=0.,bodyDensity=0.;
  bool treeWood=uBranches==1 && uGrove==1 && (k==2 || k==24 || k==19 || k==33);
  if(uLeaves>0 || treeWood){
    // Estimate a painterly wash from the volume of neighbouring sprays.
    // The colour remains anchored to the tree. Only its hierarchy changes.
    vec3 grid=(vP.xzy*uMassGrid.w+vec3(uMassGrid.xy*.5,3.)+.5)/uMassGrid.xyz;
    vec4 volume=texture(uLeafMass,grid);
    vec3 outwards=normalize(volume.rgb*2.-1.+vec3(0.,.083,.003));
    bodyDensity=volume.a;
    float depth=dot(vP-uTarget,uView);
    float relative=(depth-uFocal.x)/uFocal.y;
    float front=smoothstep(-.739,.233,relative);
    recede=1.-smoothstep(-1.532,.091,relative);
    float turns=smoothstep(-.41,.847,dot(outwards,uView));
    float sun=dot(outwards,uLight);
    vec2 form=vP.xz*vec2(2.63,2.13)+vP.y*vec2(1.736,-1.69);
    float broken=wash(form+.258*wash(form*1.483));
    massLight=smoothstep(-.54,.825,sun+.47*(broken-.49));
    float litSide=.481*massLight+.32*turns+.37*broken;
    float accent=smoothstep(.276,.871,litSide-.119*bodyDensity);
    emphasis=clamp(front*(.348+.758*accent)+.109*uFocal.z-.094*recede,.015,1.);
    if(k==31)emphasis*=.389;
    if(uLeaves==2)emphasis*=.719;
    highlight=smoothstep(.62,.963,litSide)*(.488+.512*front);
  }
  if(k==31) {
    float fibre=texture(uSilhouette,vBotanical).a;
    if(fibre<.187)discard;
    c=mix(c,vec3(.987,.824,.466),.108*(1.-fibre));
    c*=.833+.247*fibre;
  }
  if(!ground && !leaf && dot(n,uPass==2?uView*vec3(1,-1,1):uView)<-.04)n=-n;
  vec3 localN=normalize(vPaperNormal+vec3(.00001));
  vec3 weights=pow(abs(localN),vec3(3.8));
  weights/=max(.0001,dot(weights,vec3(1.)));
  float opacity=1.;
  if(!ground && vP.y<.105 && uMotion.z<.5){
    float radius=extentOfBank(vP.xz);
    opacity=mix(perimeter(vP.xz,radius),1.,smoothstep(.025,.105,vP.y));
    if(opacity<.022)discard;
  }
  if(k==12 && vEdge>.0){
    opacity=1.-smoothstep(.812,.837,vEdge+edgeBrush(p.xz)*.147);
    if(opacity<.029)discard;
  }
  float detail=1.-smoothstep(.011,.05,length(fwidth(p)));
  if(ground){
    opacity=max(bank(p.xz),.96*smoothstep(.073,.419,vP.y)*(1.-smoothstep(.97,1.026,vEdge)));
    if(opacity<=.003)discard;
    float scrape=bare(p.xz);
    c=mix(c,uSoil,scrape*.86);
  }
  // Fade the immersed part against the visible surface, not just the riverbed.
  // This prevents a boulder's underside from showing beyond the deckled edge.
  if(uWaterOn==0 && vP.y<.005 && !ground && uMotion.z<.5)discard;
  if(uWaterOn==1 && vP.y<-.003){
    vec2 top=vP.xz-uView.xz*(vP.y/uView.y);
    opacity*=1.-smoothstep(.83,.966,extentOfBank(top)+.49*edgeBrush(top));
    if(opacity<.019)discard;
  }
  vec2 plane=p.xy+vec2(p.z*.51,p.z*.27);
  float layerNoise=wash(plane*5.65);
  float fine=wash(plane*72.18);
  if(k==10){
    c=mix(c,sediment(p,fine),smoothstep(.081,.327,p.y+layerNoise*.073)*(1.-bare(p.xz)));
    float scree=1.-smoothstep(.17,.563,p.y+.123*layerNoise);
    c+=ink(p.xz*1.64,3)*scree*.612;
  }
  int role=inkRole(k);
  float freq=role==0?.93:role==2?2.74:role==1?1.31:1.71;
  vec3 paperPoint=p*freq+vec3(layerNoise,fine*.19+layerNoise*.58,layerNoise)*.039;
  vec3 groundWash=c;
  vec4 brushField=stipple(paperPoint,weights,role);
  vec3 strokePaint=brushField.rgb;
  // The large transparent wash survives at distance. The bristles and small
  // scumbles are dropped one scale at a time, just as with a depth mask.
  float density=smoothstep(.001,.64,length(strokePaint));
  float drybrush=dot(strokePaint,vec3(.28,.57,.15));
  float body=role==0?.44:role==1?.74:role==2?.53:.46;
  c+=strokePaint*body*(.72+.28*detail);
  if(!leaf && k!=12 && k!=17) {
    c+=stipple(paperPoint*2.41+.578,weights,role).rgb*detail*.242;
  }
  float wet=0.;
  vec3 marker=vec3(0.);
  float glimmer=0.;
  if(rock){
    vec4 stroke=brush(p,localN);
    if(uMotion.z>1.5){
      marker=stoneSpace(p);
      vec4 pigmentPatch=texture(uPigment,marker.xy*uMapScale+.5);
      vec2 s0=dab(marker.xy,uFeature[0],uFeature[1]);
      vec2 s1=dab(marker.xy,uFeature[1],uFeature[2]);
      float edge=max(s0.y-s0.x,s1.y-s1.x);
      float inked=smoothstep(-.019,.026,edge+.018*(fine-.5));
      float side=smoothstep(.121,.353,marker.z);
      stroke=mix(stroke,pigmentPatch,(.43+.53*inked)*side);
      float tintValue=dot(pigmentPatch.rgb-vec3(.641,.644,.592),vec3(.21,.64,.15));
      vec3 accent=mix(c,uHalfTones[1],.215)+vec3(1.04,1.,.85)*tintValue;
      accent=mix(accent,pigmentPatch.rgb,.183);
      c=mix(c,accent,side*inked*(.42+.31*fine));
    }
    vec3 relief=paintedDirection(bump(p,localN));
    int type=(uSceneId==16 || k==7 || k==10 || k==22 && uSceneId==13 || uSceneId==8 && k==28)?1:0;
    vec3 studyUV=p*.66+vec3(.018,.043,.027)*layerNoise;
    if(k==8 || k==25 || uSceneId==4 || uSceneId==6)studyUV.y*=.55;
    vec3 cut=mineral(studyUV,weights,type);
    float quartz=dot(cut,vec3(.32,.56,.12));
    c+=cut*(k==10?.14:uSceneId==20&&uMotion.z<.5?.24:.41);
    c*=1.+quartz*.19;
    vec3 grain=paintedDirection(normalize(vec3(.41,.76,.18)));
    float seams=wash(p.xz*vec2(5.,3.)+p.y*.7);
    float stratum=p.y-.32*p.x+.14*p.z+(layerNoise-.5)*.092+(fine-.5)*.011;
    if(k==8) stratum=.19*p.y+p.x*.5+p.z*.27+seams*.086;
    float slit=abs(fract(stratum*2.68+.115*seams)-.5);
    float chip=(1.-smoothstep(.006,.057,slit))*smoothstep(.28,.72,seams);
    float lift=(1.-smoothstep(.015,.12,abs(slit-.12)))*smoothstep(.38,.77,seams);
    if(k==22 || k==10 || uSceneId==16 || (uSceneId==20&&uMotion.z<.5)){lift*=.33;chip*=.25;}
    vec2 crystals=vec2(.91*p.x+.33*p.z,stratum)*vec2(30.,68.);
    float flake=smoothstep(.67,.92,wash(crystals))*smoothstep(.33,.68,layerNoise);
    c+=(stroke.rgb-vec3(.65,.642,.59))*(k==8?.16:.27);
    c*=1.+(layerNoise-.5)*.18+lift*.104-chip*.23+(fine-.45)*.095*detail;
    c=mix(c,vec3(.97,.885,.712),flake*.23*detail);
    float reliefLoad=(uSceneId==20 && uMotion.z<.5)?.58:1.;
    n=normalize(n+reliefLoad*(-relief*.62+grain*((stroke.a-.5)*.52+.09*lift-.165*chip+quartz*.62)));
    float face=wash(vec2(p.x*15.+p.z*23.,p.y*19.6));
    if(k==1 || k==8){
      float lichen=smoothstep(.66,.81,face*.45+fine*.15+layerNoise*.47)*smoothstep(-.4,.71,uMotion.z>1.5?localN.y:n.y);
      c=mix(c,vec3(.57,.607,.299),lichen*(k==1?.43:.26));
      if((uSceneId==0 || uSceneId==3 || uSceneId==8) && uMotion.z<.5) {
        float mossTop=smoothstep(.32,.84,n.y+.19*(fine-.5))*smoothstep(.29,.71,layerNoise*.58+seams*.42);
        vec3 undergrowth=mineral(p*1.14,weights,3);
        vec3 bed=vec3(.39,.42,.185)+undergrowth*.81;
        if(uSceneId==0)bed+=ink(p.xz*1.53,0)*.94;
        c=mix(c,bed,mossTop*.85);
      }
    }
    if(uSceneId==7 && p.x< -1.3 && p.z>.03){
      float stain=smoothstep(.46,.73,layerNoise*.62+fine*.114+seams*.43)*
        (1.-smoothstep(.47,1.82,p.y))*(1.-smoothstep(-2.11,-1.31,p.x));
      vec3 moss=mineral(p*.81,weights,3);
      c=mix(c,vec3(.31,.392,.117)+moss*.84+ink(p.xy*1.43+p.z*.17,2),stain*.765*clamp(uStrength[2],0.,1.));
    }
    if(uSceneId==16 && k==1 && uMotion.z<.5){
      float dust=(1.-smoothstep(.091,.54,p.y))*smoothstep(.035,.912,n.y);
      c=mix(c,vec3(.812,.657,.444)+ink(p.xz*.96,0),dust*.743*clamp(uStrength.x,0.,1.36));
    }
    if(k==7 || k==8) c*=.88+wash(vec2(p.x*18.+p.z*28.,p.y*1.75))*.23;
    if(k==7)c+=.05*vec3(1.,.78,.43)*smoothstep(.27,.85,n.y);
    if((uSceneId==6 || uSceneId==20) && k==7) {
      c=mix(c,vec3(.52,.55,.535),.42);
      float grooves=wash(vec2(p.x*27.+p.z*19.,p.y*.7));
      c+=(grooves-.53)*vec3(.18,.16,.13);
    }
    wet=uWaterOn==1 ? (1.-smoothstep(.0,.155,vP.y)) : 0.;
    glimmer=flake*.099+wet*.155;
  }else if(ground){
    float washTone=wash(p.xz*2.7)*.73+.27*wash((p.xz+vec2(p.z*.46,0))*vec2(12.,29.));
    vec3 grain=texture(uPigment,p.xz*.254).rgb;
    c+=(grain-vec3(.655,.64,.59))*.13+(washTone-.47)*.056;
    if(uSceneId==0 || uSceneId==3 || uSceneId==19){
      c+=mineral(p*.86,weights,3)*.18*smoothstep(.015,.28,vP.y);
    }
    n=normalize(n-bump(p,n)*.32);
    if(uSceneId==13){
      float turf=smoothstep(.734,.847,vEdge);
      vec3 herbs=mineral(p*1.47,weights,3);
      float contour=wash(vec2(p.x*8.76+p.z*6.1,p.y*38.+1.47*layerNoise));
      c+=turf*(herbs*.37+vec3(.024,.044,-.023)+vec3(contour-.5)*.158);
    }
    if(k==9){
      vec2 sand=p.xz+vec2(.23,.41)*p.y;
      float drift=wash(sand*2.18);
      float phase=sand.y*94.+sand.x*28.+sin(sand.x*6.2-sand.y*3.)*2.7+drift*10.3;
      float ridge=sin(phase)+.31*sin(2.*phase+.21);
      float broken=smoothstep(.19,.69,drift)*detail;
      float dust=wash(sand*vec2(117.,149.));
      c*=1.+ridge*.048*broken+(dust-.58)*.054;
      c+=smoothstep(.884,.946,dust)*vec3(.117,.097,.049)*detail;
      n=normalize(n+vec3(.015,0.,.053)*ridge*broken);
    }
    if(uSceneId==14){
      float massif=smoothstep(.706,1.31,p.y)*smoothstep(.694,1.18,-p.z);
      vec2 face=vec2(p.x+.27*p.y+.13*p.z,p.y-.34*p.x);
      float s=wash(face*vec2(29.,7.)+.096*layerNoise);
      vec3 fleck=mineral(p*1.524,weights,0);
      c+=massif*(vec3(s-.5)*.176+fleck*.36);
      float cornice=smoothstep(.36,.94,s-.13*fine+.07*layerNoise);
      c=mix(c,vec3(.94,.954,.931),massif*cornice*.46);
    }
  }else if(leaf){
    float stroke=wash(p.xz*42.+p.y*vec2(11.,24.));
    float streak=wash(vec2(dot(p,vec3(17.,9.,7.)),p.y*33.+p.x*26.));
    c*=1.+(stroke-.5)*.13+(streak-.5)*.09;
    if(lamina){
      if(k==41){
        vec2 uv=vBotanical;
        // Each successive tier bifurcates at the previous growth front.
        float arch=abs(2.*uv.x-1.);
        float fan=uv.x*7.+.071*(fine-.5)+.074*sin(11.*uv.x+uv.y*3.14);
        float branch=abs(fract(fan)-.5)-.241*smoothstep(.06,.46,uv.y);
        float vein=abs(branch)-.121*smoothstep(.44,.872,uv.y);
        float aa=clamp(fwidth(fan),.001,.77);
        float lines=(1.-smoothstep(.012,.032+min(.09,aa),abs(vein)))*(1.-smoothstep(.09,.52,aa));
        float border=smoothstep(.919,1.,max(uv.y,.993*arch));
        c*=.926+.087*uv.y+.091*lines+.043*streak-.046*border;
        c+=vec3(.089,.093,.04)*lines*(.6+.67*streak);
        opacity*=.977+.016*border+.057*stroke;
      }else if(k==32) {
        vec2 uv=vBotanical;
        float dist=abs(uv.x*2.-1.);
        bool maple=uSceneId==8;
        float vein=uv.y*(maple?5.73:8.45)-dist*(maple?(.403+.696*uv.y):(.80+uv.y*.52))+.064*fine;
        float aa=clamp(fwidth(vein),.012,.97);
        float ribs=(1.-smoothstep(.016,.076+aa,abs(fract(vein)-.5)))*(1.-smoothstep(.15,.62,aa));
        float mainRib=1.-smoothstep(.008,(maple?.062:.047)+min(.14,fwidth(dist)),dist);
        if(maple){
          mainRib*=.731+.433*wash(p.xy*94.1+.07*fine);
          ribs*=1.-smoothstep(.835,1.,uv.y);
        }
        float translucent=smoothstep(.51,1.,dist);
        float rim=smoothstep(.81,1.,dist);
        c=mix(c,c*vec3(1.08,1.04,.86)+vec3(.057,.052,.028),
           min(1.,ribs*.56+mainRib*(1.-uv.y*.69)));
        c*=1.-(.029+stroke*.021)*rim;
        c*=.969+.044*streak+.064*stroke;
        opacity*=.966+.199*mainRib*(1.-.46*uv.y)+.132*ribs-.054*translucent+.072*stroke;
      }else if(k==34){
        float lengthwise=vBotanical.y;
        float needleRidge=1.-smoothstep(.061,.377,abs(vBotanical.x-.5));
        c*=.957+.106*needleRidge+.087*lengthwise;
        opacity*=1.03-.078*lengthwise;
      }
      else if(k==31)opacity*=.416+.647*texture(uSilhouette,vBotanical).a;
      if(dot(n,uView)<0.)n=-n;
    }else n=normalize(vec3(n.x,abs(n.y)+.25,n.z));
    if(k==14)c*=1.075;
  }else if(k==33) {
    // Bark striations run along each limb, not vertically in world space.
    vec2 uv=vBotanical;
    float f=uv.x*23.+.536*sin(6.283185*(uv.x*5.+uv.y*1.19))+.243*sin(uv.y*35.3+6.283185*uv.x*7.)
           +.391*(fine-.5)+1.3*(layerNoise-.5);
    float grain=wash(vec2(f*1.42,uv.y*9.1));
    float cut=abs(fract(f+.37*grain)-.5);
    float sharp=1.-smoothstep(.27,.96,fwidth(f));
    float splits=(1.-smoothstep(.022,.107,cut))*sharp*smoothstep(.13,.66,grain+.19*layerNoise);
    float edge=smoothstep(.073,.116,cut)*(1.-smoothstep(.11,.20,cut))*sharp;
    float plates=wash(vec2(f*.73+.28*sin(f*2.4),uv.y*17.31+grain));
    float fibre=wash(vec2(f*3.9,uv.y*16.+plates));
    float moss=smoothstep(.65,.89,layerNoise*.73+fine*.23+.149*plates)*smoothstep(.14,.94,n.y);
    vec2 domain=vec2(f*.76,uv.y*(uSceneId==4?37.:22.)+grain*.28+plates*.71);
    vec2 flake=corkPlate(domain);
    float heightMap=smoothstep(.005,.137,flake.x);
    float lip=smoothstep(.04,.122,flake.x)*(1.-smoothstep(.122,.294,flake.x));
    float crisp=1.-smoothstep(.23,.85,length(fwidth(domain)));
    float barkScale=crisp*((heightMap-1.)*.36+lip*.137+(flake.y-.5)*.273);
    c*=1.+(grain-.48)*.33+(plates-.5)*.211+(fibre-.48)*.19-.21*splits+.091*edge+barkScale;
    vec3 patina=(uSceneId==10)?vec3(.738,.606,.449):vec3(.579,.613,.453);
    c=mix(c,patina,smoothstep(.70,.86,plates*.38+.35*fine+.45*layerNoise)*.58*smoothstep(-.34,.85,n.y));
    c+=mineral(p*1.43,weights,2)*.24;
    if(uSceneId==10)c=mix(c,patina+ink(p.xy*.74+p.z*.32,3)*.4,moss*.53);
    else c=mix(c,vec3(.427,.491,.193)+ink(p.xz*.87+p.y*.31,2)*.67,moss*(uSceneId==0?.94:.44));
    float roughness=(grain*.134+plates*.093+.061*fibre-splits*.073+barkScale*.267);
    vec3 gx=dFdx(p),gy=dFdy(p);
    vec3 grad=dFdx(roughness)*cross(gy,n)+dFdy(roughness)*cross(n,gx);
    n=normalize(n-.13*bump(p,n)-clamp(grad/max(.000021,length(gx)*length(gy))*.008,vec3(-.33),vec3(.33)));
  }else if(k==2 || k==19 || k==24){
    float grain=wash(vec2(p.x*26.+p.z*18.+sin(p.y*4.),p.y*4.9));
    float bark=(grain-.55)*.27+(fine-.52)*.125;
    if(k==19 && uSceneId==8 && vHabit<0.){
      // Mineral overgrowth catches the light on the broken upper surface.
      // The darker grooves run ALONG each curved axis even when it forks.
      vec2 uv=vBotanical;
      float width=-vHabit, a=uv.x*6.2831853;
      float run=uv.y*3.69;
      float side=sin(a)*.5+cos(a)*.37;
      float ridge=wash(vec2(cos(a)*2.3+run*.71,sin(a)*2.3+run*1.23));
      float scar=wash(vec2(18.*sin(a)+run*3.11,cos(a)*13.9+run*4.63));
      float arc=a+.129*ridge+.04*sin(run*5.2)+.047*scar;
      float grain=.49+.29*sin(arc*7.+1.77*ridge+run*1.51)+.22*sin(arc*13.-.89*ridge);
      float worn=smoothstep(.006,.068,width);
      float detail=1.-smoothstep(.015,.093,fwidth(uv.x));
      float notch=(1.-smoothstep(.066,.272,grain))*smoothstep(.17,.553,ridge+scar*.22)*worn*detail;
      float vein=sin(arc*34.+ridge*3.3+run*3.1)*detail*worn;
      float up=smoothstep(-.59,.79,n.y+.29*(ridge-.5));
      float porous=wash(p.xz*65.3+p.y*vec2(33.,19.)+scar*.81);
      float growth=smoothstep(.431,.71,.57*ridge+.37*scar+.18*porous);
      vec3 shell=mix(vec3(.764,.698,.498),vec3(.959,.918,.755),up);
      vec3 algal=mix(vec3(.323,.293,.162),vec3(.566,.565,.316),up);
      float recess=smoothstep(.031,.19,-vP.y);
      float stain=wash(vec2(12.3*run+ridge*.48+1.2*side,side*2.46+ridge*1.741));
      float decay=smoothstep(.427,.766,stain*.52+porous*.27+grain*.13+.34*recess-.15*up);
      float plate=smoothstep(.206,.472,stain*.52+.41*porous+.26*scar)*worn;
      c=mix(c,shell,.148+.363*growth);
      c=mix(c,vec3(.262,.18,.088),decay*(.72-.37*growth));
      c+=vec3(.069,.058,.036)*plate*up;
      c=mix(c,algal,clamp(.521*(1.-growth)*(.52+.36*recess)+.123*(1.-up),.0,.601));
      c*=.957+.159*(grain-.394)+.049*vein+.131*(porous-.436)-.476*notch;
      c*=.876+.143*up-.22*recess+.197*(stain-.426);
      c+=strokePaint*.223*detail;
      n=normalize(n+vec3(.097*side,.128*(porous-.45),-.143*side)*grain*worn);
      bark=.15*(scar-.42);
    }else if(k==19){
      // Lenticels and paper-thin curling bark wrap around the axis of a
      // living tree and continue crosswise on the fallen bridge over water.
      vec2 uv=vBotanical;
      float band=wash(vec2(uv.x*8.+.23*fine,uv.y*87.5));
      float scars=wash(vec2(uv.x*15.,uv.y*247.7+.43*band+.31*fine));
      float grain=wash(vec2(uv.x*49.+.34*band,uv.y*453.+1.13*scars));
      float crisp=1.-smoothstep(.293,1.44,fwidth(uv.y)*228.);
      float breaks=smoothstep(.776,.936,.868*scars+.27*grain)*crisp;
      float rust=smoothstep(.717,.909,layerNoise*.47+band*.59+.161*scars);
      bark=(band-.49)*.144+(fine-.5)*.103+crisp*(grain-.5)*.106;
      c=mix(c,vec3(.669,.436,.222),.236*rust);
      c*=1.-breaks*.641;
      if(uSceneId==1){
        float foot=1.-smoothstep(.014,.172,uv.y+.077*(band-.5));
        c=mix(c,vec3(.26,.228,.219),foot*smoothstep(.48,.77,grain*.4+band*.7)*.597);
      }
    }
    if(k==24) {
      float moss=smoothstep(.53,.77,layerNoise*.6+grain*.36+fine*.16)*smoothstep(-.33,.81,n.y);
      vec3 coat=vec3(.44,.54,.14);
      if(uSceneId==0)coat+=ink(p.xy*.85+p.z*.383,0)*1.08;
      c=mix(c,coat,moss*.87);
    }
    c*=1.+bark*.76;
    if(k!=19) {
      vec3 treeUV=vec3(p.x,p.y*.64,p.z)*1.38;
      vec3 scratch=mineral(treeUV,weights,2);
      c+=scratch*(k==24?.47:.29);
      if(k==24)c+=mineral(p*1.22,weights,3)*.21*smoothstep(-.05,.62,n.y);
    }
    n=normalize(n-bump(p,n)*.44);
  }else if(k==42){
    // Fine agouti guard hairs lie along the contour. The larger dry sweep
    // remains in place as the head and forepaws move independently.
    vec2 uv=vBotanical;
    vec2 fibre=vec2(uv.x*529.+.81*fine,uv.y*98.+layerNoise);
    float fibril=wash(fibre);
    float tip=wash(vec2(uv.x*191.-1.5*layerNoise,uv.y*38.));
    float dust=wash(vec2(p.x*277.+p.z*217.,p.y*347.-p.z*175.));
    float grain=1.-smoothstep(1.27,3.4,length(fwidth(fibre)));
    c=vCol+.17*strokePaint;
    c*=.974+grain*((fibril-.5)*.223+(tip-.5)*.124)+(fine-.5)*.133+(dust-.5)*.19;
    c+=vec3(.146,.119,.077)*smoothstep(.676,.933,fibril*.59+.53*dust)*grain;
  }else if(k==35 || k==38) {
    // Flow the wash down each feather vane and deposit a narrow rim
    // along the shaft. Microfibres vanish smoothly below pixel size.
    vec2 uv=vBotanical;
    bool plume=k==38;
    float edge=abs(2.*uv.x-1.);
    float grain=wash(vec2(uv.x*136.+4.3*layerNoise,uv.y*22.+fine));
    float strand=uv.y*57.-edge*(plume?3.7:1.4)+1.76*layerNoise+.96*fine+1.23*grain;
    float soft=1.-smoothstep(.13,.55,fwidth(strand));
    float barb=sin(strand*6.2832)*soft;
    float rachis=plume?(1.-smoothstep(.012,.048+min(.072,fwidth(edge)),edge))*(1.-.63*uv.y):0.;
    c=vCol+strokePaint*.227+vec3(.024*(fine-.5)+.013*(layerNoise-.5));
    c*=1.+(grain-.5)*.138+(plume?.043:.021)*barb;
    c+=.064*rachis;
    if(plume)c*=1.-.137*smoothstep(.72,1.,edge);
  }else if(k==43) {
    vec2 cells=vBotanical*vec2(57.,48.);
    float wet=wash(cells+.49*fine);
    float detail=1.-smoothstep(.65,1.69,length(fwidth(cells)));
    c=vCol+strokePaint*.168+.054*(fine-.5)+.069*(layerNoise-.5);
    c+=detail*(.097*(wet-.5)+.087*smoothstep(.834,.982,wet));
  }else if(k==36 || k==39){
    c=vCol*(.994+.046*(fine-.5));
  }else if(k==37){
    vec2 uv=vBotanical;
    vec2 cell=uv*vec2(47.,36.);
    cell.x+=mod(floor(cell.y),2.)*.5;
    float rib=length((fract(cell)-.5)*vec2(1.59,1.97));
    float sharp=1.-smoothstep(.26,1.09,length(fwidth(cell)));
    float scute=(.64-smoothstep(.68,1.,rib))*sharp;
    c=vCol*(.964+.169*scute+.229*(fine-.5))+strokePaint*.31;
  }else if(k==26){
    float patina=min(1.,vEdge);
    vec2 bed=vec2(p.x+.47*p.z,p.y-.049*p.x+.013*layerNoise);
    float vein=wash(bed*vec2(1.72,18.));
    float band=sin(bed.y*83.4+1.6*vein+.78*p.x);
    float grain=wash(vec2(p.x*101.+p.z*73.,p.y*123.));
    float weather=wash(vec2(12.15*p.x+p.z*4.,p.y*8.1)+.161*fine);
    c=mix(c,vCol+.188*strokePaint,patina);
    c+=mineral(p*1.39,weights,1)*mix(.182,.077,patina);
    c*=.986+.039*vein+(.012+.011*patina)*band+.056*(grain-.5)+.083*(weather-.5);
    if(uSceneId==16){
      float stained=wash(vec2(p.x*58.+p.z*16.+2.*weather,p.y*1.593+.297*vein));
      float pits=smoothstep(.858,.99,grain*.821+fine*.298)*detail;
      float lithic=smoothstep(.113,.897,weather*.72+layerNoise*.51-.226);
      float dust=wash(vec2(p.x*361.+p.z*168.,p.y*333.));
      c+=vec3(.076,.081,.088)*(stained-.53)*lithic;
      c=mix(c,vec3(.71,.661,.598)+.107*weather,.181*lithic);
      c+=.059*(dust-.5)*detail-.081*pits;
      c+=.026*(vein-.52);
      // The dark stone shares its normal with the floor of the carved eye.
      // Reserve polished, sharp highlights for the eyes of living animals.
      if(vEdge>1.){
        float pupil=smoothstep(.036,.947,vEdge-1.);
        float sky=smoothstep(1.983,2.369,vEdge);
        vec3 dark=mix(vec3(.178,.169,.153),vec3(.393,.423,.414),sky);
        dark+=.049*(dust-.5)+.042*(weather-.5)+.074*strokePaint;
        c=mix(c,dark,pupil);
      }
    }
    n=normalize(n-bump(p*1.31,localN)*mix(.318,.146,patina));
  }else if(k==12) {
    vec3 rings=ripple(p);
    float shade=wash(p.xz*vec2(1.9,3.3)+uTime*.034);
    float shine=wash(vec2(p.x*5.,p.z*55.+sin(p.x*4.+uTime)));
    vec3 glintColor=uSceneId==8?vec3(.83,.871,.766):vec3(.99,.8,.66);
    c=mix(c,glintColor,smoothstep(.44,.8,shade)*.49);
    c+=.055*(shine-.50)+smoothstep(.76,.9,shine)*.18+rings.z*.42;
    // A different mirror on every rice terrace. Project the bird's crown
    // and flanks onto the water along the reflected line of sight, then
    // split that soft pigment with the current and the duck's bow wave.
    if(uSceneId==13 && uContactCount==8 && abs(p.y-uContact[0].y)<.11){
      vec2 jitter=vec2(.017*(shine-.5)+.011*sin(162.*p.z-uTime*2.),.019*(shade-.5));
      vec2 at=p.xz+jitter+.031*rings.xy;
      float ink=0.,contact=0.,edge=0.;
      for(int i=0;i<8;i++){
        vec4 part=uContact[i];
        vec2 spot=part.xz+uView.xz*max(0.,part.y-p.y)/max(.13,uView.y);
        vec2 d=(at-spot)/part.w;
        ink+=exp(-.805*dot(d,d));
        contact+=exp(-.88*dot(p-part.xyz,p-part.xyz)/(part.w*part.w));
        if(i%4==0) {
          vec2 dir=normalize(uContact[i+1].xz-part.xz);
          vec2 axis=vec2(dot(at-part.xz,dir),dot(at-part.xz,vec2(dir.y,-dir.x)))/part.w;
          float wake=length((axis-vec2(.755,0.))*vec2(.562,1.));
          float ridges=.5+.5*cos(wake*17.-uTime*3.25);
          edge+=pow(ridges,5.)*(1.-smoothstep(1.01,2.95,wake));
        }
      }
      c=mix(c,vec3(.225,.155,.139),min(.75,(1.-exp(-ink))*(.761-.313*shine)));
      c*=1.-(.226*(1.-exp(-contact)));
      c+=.164*edge*(.72+.529*shine);
    }
  }else{
    float tone=texture(uPigment,p.xy*.37+p.z*.23).g-.64;
    c+=tone*.17+(layerNoise-.5)*.059+(fine-.5)*.043;
    if(k==6)c*=.94+.12*wash(vec2(p.x*42.+p.z*18.,p.y*16.));
  }
  float pigment=clamp(uStrength[role],0.,1.);
  if(k!=12 && k!=17)c=mix(groundWash,c,pigment);
  // The optional test mark is projected in the rock's own frame and changes
  // the albedo BEFORE diffuse, shadow, wetness and glint are evaluated.
  if(uHasProof==1 && uMotion.z>1.5 && dot(uStrength,vec4(1.))>.0){
    vec3 q=p/max(uStoneSize.xyz,vec3(.011));
    vec3 facing=q*uProofBasis;
    vec2 uv=facing.xy*vec2(.506,-.506)+.5;
    vec4 mark=texture(uProof,uv);
    float a=clamp(mark.a*1.141,0.,.978)*smoothstep(.078,.381,facing.z);
    vec3 pigmentColor=mark.rgb*(.858+.15*layerNoise+.11*fine);
    c=mix(c,pigmentColor,a);
    n=normalize(n+paintedDirection(vec3(.069,.048,.012))*a*(.29+fine));
  }
  float visibilityAtPoint=visibility(vP,n);
  float diffuse=dot(n,uLight);
  float angle=uNibAngles[role]+brushField.a;
  vec2 dir=vec2(cos(angle),sin(angle));
  vec3 tangent=vec3(0.,dir.yx)*weights.x+vec3(dir.x,0.,dir.y)*weights.y+vec3(dir,0.)*weights.z;
  tangent=normalize(tangent-localN*dot(tangent,localN)+vec3(.001));
  float facing=dot(paintedDirection(tangent),uLight);
  float lifted=sin(brushField.a)*clamp(.11+density*1.38,0.,1.)+.42*drybrush;
  diffuse+=lifted*facing*.39*detail*pigment;
  if (leaf) diffuse=lamina?mix(abs(diffuse)*.79+.066,diffuse,smoothstep(-.06,.73,diffuse)):max(diffuse,.26-.3*diffuse);
  float energy=smoothstep(-.24,.97,diffuse);
  float daylight=mix(.30*energy+.42*smoothstep(.08,.53,energy)+.28*smoothstep(.50,.88,energy),energy,.44);
  float b=.10+.90*daylight*(.28+visibilityAtPoint*.72);
  if(leaf)b=.134+.85*daylight*(.38+visibilityAtPoint*.62);
  if(uSceneId==13 && ground)b=mix(b,.391+.57*b,smoothstep(.774,.944,vEdge));
  if(k==9)b=.226+.73*b;
  if(k==12)b=.57+.24*visibilityAtPoint;
  if(k==15 || k==14)b=.33+b*.71;
  if((k>=35 && k<=39)||k==42||k==43)b=.19+b*.805;
  if(k==21)b=.92;
  // Raised pigment catches the warm edge of the key light. The stroke itself
  // stays in model coordinates when a pebble is picked up and turned over.
  b=clamp(b+(drybrush*.26+density*.12)*visibilityAtPoint,0.,1.);
  if(uLeaves>0) {
    float lightBand=.194+.804*massLight*(.25+.75*visibilityAtPoint);
    float key=mix(lightBand,b,.31+.638*emphasis);
    b=clamp(key+.084*highlight*visibilityAtPoint-.052*bodyDensity*(1.-massLight),0.,1.);
  }
  if(uInterior==1){
    float sky=(.14+.08*max(0.,n.y))*(1.-uEvening*.42);
    b+=sky*(1.-b);
  }
  vec3 color=lit(c,b);
  if(lamina){
    float transmitted=max(0.,dot(-n,uLight));
    float glow=transmitted*(.38+.62*pow(max(0.,dot(-uView,uLight)),1.65));
    float sky=.061+.051*max(n.y,0.);
    vec3 warm=mix(vec3(1.,.863,.455),vec3(1.,.547,.218),uEvening);
    color+=warm*(c+.32)*glow*visibilityAtPoint*.337;
    color+=sky*vec3(.57,.69,.594)*(1.-b);
    color+=vec3(.984,.94,.715)*.097*visibilityAtPoint*pow(max(0.,dot(n,normalize(uLight+uView))),18.);
    opacity*=1.-.097*glow*visibilityAtPoint;
  }
  if(uLeaves>0){
    float charge=leafLoad(k,vBotanical,vEdge);
    float clusterShade=(1.-massLight)*bodyDensity;
    float highlightEdge=smoothstep(.54,.928,b)*highlight*visibilityAtPoint;
    vec3 violet=mix(vec3(.618,.594,.711),vec3(.491,.423,.584),uEvening);
    vec3 shade=vec3(.147,.166,.237)+.257*violet;
    vec3 gold=mix(vec3(1.012,.962,.742),vec3(1.093,.777,.437),uEvening);
    // Join shadow masses in cool pigment. Light grazes a few warm, broken
    // edges. Less developed leaves behind those pick up a pale lilac grey.
    color=mix(color,shade,clusterShade*(.24-.141*emphasis));
    color=mix(color,gold,highlightEdge*(.182+.127*layerNoise));
    vec3 distant=mix(violet,vec3(.855,.796,.889),.173+.144*massLight);
    float coolShade=recede*(.287+.137*(1.-visibilityAtPoint));
    float shadePool=smoothstep(.317,.78,1.-massLight+.29*(layerNoise-.5));
    color=mix(color,distant,coolShade+.139*shadePool*recede);
    if(k==34)color=mix(color,c*vec3(.701,.862,.988)+vec3(.104,.122,.177),.224*recede);
    color+=.041*(1.-emphasis)*(layerNoise-.51);
    // Granulation belongs to the blade. Damp passages span neighbouring
    // leaves in model space, so a pan or a gust cannot slide them around.
    vec2 washAt=p.xy+vec2(.831,-.597)*p.z;
    float moisture=.569*wash(3.72*washAt+vec2(.74,1.33))+.269*wash(10.3*washAt+.266*layerNoise)
       +.162*wash(36.4*washAt+.691*fine);
    float accent=emphasis*highlightEdge;
    // The third native nib controls both the marks in object space and
    // the share of pigment that travels through the wet paper border.
    float water=uLeafWater*clamp(uStrength.z,0.,1.);
    // Light and moisture are independent. A warm highlight can cross
    // a flooded zone; a darker leaf can still have a crisp, reserved tip.
    vec2 track=p.xz*vec2(6.43,5.269)+p.y*vec2(-2.486,4.823);
    float sheet=wash(track+vec2(.49*layerNoise,.317*fine));
    float moistureShift=water*(.149+.068*layerNoise-.027*accent)+.148*(sheet-.49);
    float damp=smoothstep(.253,.723,moisture+.093*clusterShade+.114*recede-.069*accent+moistureShift);
    vec2 blade=vBotanical;
    float rim=max(abs(2.*blade.x-1.),blade.y);
    if(k==14)rim=blade.y+.237*abs(blade.x-.5)*smoothstep(.046,.641,blade.y);
    if(k==32 && uSceneId==8)rim=blade.y;
    if(k==31)rim=1.-texture(uSilhouette,blade).a;
    // Some parts of a blade touch a damp patch of paper while the
    // rest retains its sharp silhouette. The alternating band is in
    // blade coordinates; a turn or a gust never changes which edge it is.
    float boundary=smoothstep(.591,.957,rim);
    float wick=wash(washAt*vec2(14.8,21.03)+.43*layerNoise+.227*vEdge);
    float catchWater=smoothstep(.318,.683,wick*.628+.229*sheet+.143*fine+.146*water-.047*accent);
    float wickRate=(k==34?.279:.883)*catchWater*boundary*(1.-.249*accent);
    damp=mix(damp,1.,wickRate);
    float fibre=.636*wash(76.*washAt)+.364*wash(197.*washAt+.511*layerNoise);
    float feather=rim+.091*(fibre-.5)+.111*(fine-.5);
    float band=.931-.143*damp+.068*(layerNoise-.5)-.044*water-.082*(wick-.5);
    float tide=1.-smoothstep(.011,.066+.048*damp,abs(feather-band));
    float dam=smoothstep(.286,.691,.571*fibre+.429*sheet);
    float washOut=smoothstep(band-.091,1.025,feather);
    float veinMask=(k==34?.243:1.)*detail;
    float stain=tide*(.092+.077*fibre+.127*dam)*(.713+.511*charge)*veinMask*(1.+.29*water);
    color*=1.-stain*(.391+.609*damp);
    color+=washOut*damp*vec3(.093,.091,.079)*veinMask;
    color+=gold*(.136*highlightEdge*veinMask)*smoothstep(.526,.853,fine+.161*layerNoise);
    float pooling=.905+.116*layerNoise+.095*wash(vBotanical*3.1+vEdge*1.86);
    float lift=highlightEdge*.083+recede*.093+.359*damp*washOut*veinMask;
    opacity=clamp(opacity*charge*pooling+.113*clusterShade-lift+.041*emphasis+.341*stain,.087,.953);
    if(uLeaves==1)outDamp=vec4(damp,.443*fibre+.222*layerNoise+.335*charge,0.,1.);
  }
  if(uSceneId==3 && (ground || k==22 || k==2)){
    vec2 skypos=vP.xz-uLight.xz*vP.y*.54;
    float spot=wash(skypos*4.2+vec2(.09*sin(uTime*.52),0.));
    vec3 speck=ink(p.xz+vec2(.36,.12),3);
    vec3 gold=vec3(.17,.125,.063)+speck;
    color+=gold*visibilityAtPoint*smoothstep(.42,.83,spot+speck.r)*uStrength[3]*.59;
  }
  if(k==43) {
    float wet=pow(max(0.,dot(n,normalize(uLight+uView))),34.);
    color+=.149*wet*visibilityAtPoint+.043*pow(1.-abs(dot(n,uView)),3.);
  }
  if(k==36 || k==39){
    float glint=pow(max(0.,dot(n,normalize(uLight+uView))),k==36?94.:32.);
    color+=mix(vec3(.956,.983,1.),vec3(1.,.834,.647),uEvening)*glint*(k==36?.817:.18)*(.29+.71*visibilityAtPoint);
    if(k==36)color+=vec3(.084,.115,.133)*pow(max(0.,n.y),3.);
  }
  if(k==13 || k==18)color=mix(color,c*vec3(1.43,1.21,.84),k==18?.97:uEvening*.94);
  if(k==13 && uSceneId>=18){
    float litWindow=smoothstep(.143,.86,uEvening);
    vec3 glow=vCol.g>.16?vec3(1.08,.724,.284):vec3(1.0,.354,.073);
    color=mix(color,glow,litWindow*.698);
  }
  if(uSceneId==19 && k==13 && uMotion.z>.91 && uMotion.z<1.48 && uMotion.w>.01){
    float glow=smoothstep(.46,1.907,uMotion.w)*smoothstep(.072,.935,uEvening);
    color=mix(color,vec3(1.12,1.14,.541)+.12*ink(p.zy*2.7,3),glow);
  }
  if(uSceneId==19 && (k==20 || k==2 || k==22) && vP.z>1.27){
    vec3 fromDoor=vec3(abs(vP.x)-.289,vP.y-.537,vP.z-1.779);
    float bounce=exp(-11.46*dot(fromDoor,fromDoor))*(.19+.816*uEvening);
    vec3 lampHue=vec3(.289,.105,.024)*uStrength.w+ink(p.xy*.97,3)*.847;
    color+=bounce*lampHue;
  }
  if(uSceneId==20 && k==1 && uMotion.z<.5){
    if(vEdge>.75){
      // Structural grain sits below the bright edge and the broad glaze.
      vec3 m=normalize(vPaperNormal+vec3(.00001));
      float grainRock=wash(vec2(vLocal.x*31.7+vLocal.z*12.83,vLocal.y*29.1+vLocal.z*28.12));
      float faceInk=wash(vec2(vLocal.x*12.61+vLocal.z*14.22,vLocal.y*5.73+.38*layerNoise));
      float fleck=smoothstep(.72,.861,grainRock+.174*(layerNoise-.5));
      float inset=smoothstep(.48,.886,1.-grainRock+.24*(faceInk-.5));
      float striate=1.-smoothstep(.017,.14,abs(fract(vLocal.y*19.21-.816*vLocal.x+faceInk*.396)-.5));
      float fold=vEdge>2.5&&vEdge<3.5?striate:.0;
      vec3 glaze=mix(vec3(.228,.292,.316),vec3(.533,.432,.361),smoothstep(.367,.644,faceInk));
      float d=dot(glaze,vec3(.213,.715,.072));
      color=mix(color,glaze*(dot(color,vec3(.213,.715,.072))/d),.146);
      color*=1.-.12*inset-.14*fold;
      color+=vec3(.104,.094,.067)*fleck*(.31+.69*visibilityAtPoint)*smoothstep(-.443,.719,m.y);
    }
    // Quiet the top light on baked red beds. Reflected skylight enters
    // shaded facets in violet instead of whitening the whole cliff.
    float redRock=smoothstep(.064,.197,vCol.r-vCol.g);
    float fill=(1.-smoothstep(-.62,.66,dot(n,uLight)))*(.16+.08*layerNoise);
    color=mix(color,color*vec3(.929,.883,.903),redRock);
    color=mix(color,vec3(.521,.419,.552),redRock*fill);
  }
  if(uSceneId==20 && k==28){
    float rag=wash(vec2(p.x*13.3,p.y*21.6)+vec2(1.3*p.z,.09));
    float y=p.y-vEdge*p.x+.038*(wash(p.xz*3.57+p.y*.92)-.5)+.037*sin(3.52*p.z);
    float bed=y*1.94+.079*sin(y*3.91)+.11*sin(p.x*1.94);
    float dist=abs(fract(bed+.5)-.5);
    float cut=1.-smoothstep(.006,.072+.059*rag,dist);
    float chip=smoothstep(.23,.75,rag+.22*(layerNoise-.5));
    float joint=abs(p.x-vBotanical.x-.027*(rag-.5)-.017*sin(8.7*p.y));
    float seam=(1.-smoothstep(.003,.017+.029*rag,joint))*smoothstep(.11,.52,abs(vPaperNormal.z));
    color*=vec3(.973,.898,.927);
    float sky=(1.-smoothstep(-.48,.86,dot(n,uLight)))*(.12+.08*layerNoise);
    color=mix(color,vec3(.575,.444,.562),sky);
    color=mix(color,vec3(.322,.182,.168),clamp(.69*seam+.41*chip*cut,0.,.88));
    color+=vec3(.127,.077,.039)*smoothstep(.83,.972,fract(bed))*chip;
  }
  if(k==15 && uMotion.z<.9 && uMotion.z>.5){
    // Slim, dark backs and one moving silver flank under the translucent film.
    float fin=1.-smoothstep(.046,.36,abs(n.y));
    float flash=pow(max(0.,dot(n,normalize(uLight+uView))),16.);
    color=mix(vCol*vec3(.51,.65,.62),vec3(.838,.849,.671),fin*.47+flash*.26);
    if(uGarden.z>0.){
      color=mix(color,mix(vCol*vec3(.253,.305,.343),vec3(.871,.831,.653),fin*.52+flash*.4),uGarden.z);
    }
  }
  if(k==17){
    float foam=wash(p.xy*vec2(65.,7.)+vec2(11.,9.)*p.z+vec2(0.,uTime*3.13));
    float streak=wash(p.xy*vec2(122.,38.)-vec2(0.,uTime*5.6));
    color=mix(color,c,.47);
    color=mix(color,vec3(.955,.97,.90),smoothstep(.58,.89,foam*.63+streak*.37)*.81);
    color+=vec3(.017,.025,.03)*sin(p.y*68.+uTime*7.);
  }
  if(rock){
    color=mix(color,color*vec3(.64,.74,.79),wet*.55);
    float specular=pow(max(dot(n,normalize(uView+uLight)),0.),23.);
    color+=specular*visibilityAtPoint*glimmer;
  }
  if((ground || rock || k==19 || k==2 || k==33) && uMotion.z<.5 && uContactCount>0){
    float contactShade=0.;
    for(int i=0;i<uContactCount;i++){
      vec4 sampleAt=uContact[i];
      vec3 delta=(vP-sampleAt.xyz)/sampleAt.w;
      contactShade+=max(0.,1.-dot(delta,delta));
    }
    color*=mix(vec3(1.),vec3(.639,.596,.575),1.-exp(-.634*contactShade));
  }
  if(ground || rock || k==20){
    float shade=0.;
    for(int i=0;i<uStoneCount;i++){
      vec4 s=uPebbles[i];
      vec3 q=(s.xyz-vP)/s.w;
      shade=max(shade,exp(-dot(q,q)*.72)*smoothstep(-.1,.7,q.y));
    }
    color*=1.-shade*.46;
  }
  if(uWaterOn==1 && vP.y<.022)color*=vec3(.90,.98,.94);
  if(uMotion.w>.0 && uMotion.z>1.5)color=mix(color,vec3(1.,.85,.55),.16+.18*pow(max(0.,1.-abs(dot(uView,n))),2.));
  if(uSceneId==0 && leaf && p.y>1.72 && p.y<2.15){
    float moss=1.-smoothstep(.0,.88,abs(p.x+.38));
    color+=ink(p.xy*.787+p.z*.213,0)*moss*.68;
  }
  if(uGarden.x>0. && rock && uMotion.z<.5){
    // Cliffs keep a dry split. On horizontal facets an irregular cushion
    // of moss meets an ochre fringe. Both are read in the stone's own space.
    vec2 gr=p.xz+vec2(.489,1.02)*p.y;
    float broad=wash(gr*4.73+.51*wash(gr*8.9));
    float fleck=wash(gr*77.17);
    float grain=wash(gr*22.7);
    float tuft=clamp(.61*broad+.28*grain+.11*fleck,0.,1.);
    float cup=clamp(vPaperNormal.y+.37*(grain-.43)+.12*(fleck-.5),0.,1.);
    float edge=smoothstep(.642,.74,.579*tuft+.395*cup+.084*(uGarden.x-.52)+.085*(fleck-.5));
    vec3 moss=mix(vec3(.134,.251,.136),vec3(.539,.647,.242),smoothstep(.249,.91,.53*tuft+.47*grain));
    moss*=vec3(.50,.51,.55)+(.096+.343*visibilityAtPoint)*energy+fleck*.223;
    color=mix(color,moss,edge*smoothstep(.008,.097,vP.y)*.92*uGarden.x);
    vec2 vein=vec2(gr.x,.71*p.z+1.57*p.y+.32*p.x);
    float band=vein.y*4.11+wash(vein*2.47)*.712+(grain-.5)*.171;
    float line=1.-smoothstep(.011,.047+.081*fwidth(band),abs(fract(band)-.5));
    color*=1.-uGarden.x*(.233*line*grain+.137*(1.-cup))*(1.-edge);
    color+=.069*vec3(.861,.833,.63)*smoothstep(.76,.97,grain+.186*(fleck-.281))*uGarden.x;
  }
  if(uGarden.y>0.){
    // Break the light in the light's plane, so a bright patch continues
    // over a stone, the bank and the bed without crawling as the view turns.
    vec2 q=vP.xz-uLight.xz/max(.21,uLight.y)*vP.y;
    vec2 streak=q*vec2(2.45,1.117)+vec2(.041*sin(uTime*.42),.024*cos(uTime*.68));
    float stain=wash(streak+vec2(q.y*.631,0.));
    float pool=smoothstep(.325,.66,.726*stain+.274*wash(3.11*streak));
    float strength=uGarden.y*(1.-uEvening*.35)*(.71+.29*visibilityAtPoint);
    color*=mix(vec3(1.),mix(vec3(.714,.831,.916),vec3(1.275,1.183,1.01),pool),strength);
    if(leaf)color*=mix(vec3(1.),vec3(.987,1.013,.957),strength);
    if(k==32)color=mix(color,vec3(.086,.228,.204),.27*strength);
  }
  if(uSceneId==20&&k==7){
    // Exposed limestone shows through broken vertical runs of vegetation.
    vec3 plane=normalize(vPaperNormal+vec3(.00001));
    vec2 ledge=vec2(vLocal.x*.883+vLocal.z*.652,.414*vLocal.y+.249*vLocal.z);
    float furrow=wash(ledge*11.42+.323*wash(ledge*4.64));
    float seep=wash(ledge*4.72+vec2(.29,.53)*furrow);
    float apron=1.-smoothstep(.24,.68,vLocal.y);
    float cover=smoothstep(.367,.796,.251*seep+.215*furrow+.146*layerNoise+.22*apron+.047*plane.y+.394*vEdge);
    vec3 tintLeaf=mix(vec3(.136,.241,.236),vec3(.351,.427,.276),clamp(.62*b+.38*seep,0.,1.));
    color=mix(color,tintLeaf*(.613+.481*b),.689*cover);
    color+=.087*vec3(.846,.803,.686)*smoothstep(.679,.866,furrow)*(1.-cover);
  }
  if(uGarden.w>.001&&(ground||rock||k==34||k==32||k==33||k==2)){
    vec3 sideN=normalize(vPaperNormal+vec3(.00001));
    vec2 cradle=vec2(.901*vLocal.x+.472*vLocal.z,.836*vLocal.z+.401*vLocal.y);
    float patchy=wash(cradle*3.3+.29*wash(cradle*5.9+.44));
    float ledge=sideN.y+.66*(patchy-.5)+.184*(layerNoise-.5);
    float gather=ground?smoothstep(.082,.631,ledge):smoothstep(.18,.788,ledge);
    if(leaf){
      float snowPlane=.384*abs(sideN.y)+.149*massLight+.36*visibilityAtPoint+.847*(patchy-.51);
      gather=smoothstep(.469,.923,snowPlane)*.867;
      color*=mix(vec3(.83,.869,.8),vec3(1.),smoothstep(.23,.719,massLight));
    }
    float shade=clamp(b*.937+.10+.062*(patchy-.5),0.,1.);
    vec3 cold=mix(vec3(.568,.639,.761),vec3(.989,.974,.928),shade);
    vec3 late=mix(vec3(.432,.447,.638),vec3(.979,.788,.624),shade);
    vec3 powder=mix(cold,late,uEvening)+.043*(fine-.5)+.084*(layerNoise-.5);
    color=mix(color,powder,gather*uGarden.w*smoothstep(.012,.137,vP.y));
  }
  if(uTint.x>.0001){
    if(rock||ground||k==2||k==33){
      color=pigmentShift(color,normalize(vN+vec3(.00001)),b,visibilityAtPoint,layerNoise,rock,ground);
    }else if(leaf&&k!=14){
      color=canopyTemperature(color,k==32,massLight,visibilityAtPoint,bodyDensity,recede);
    }
  }
  if(uInterior==1){
    float sill=0.;
    // Follow the actual wall apertures through space. The broad, soft pool
    // adds warm bounce only where a ray intersects a panel of the opening.
    for(int j=0;j<6;j++){
      if(j>=uApertureCount)break;
      vec4 a=uAperture[2*j],f=uAperture[2*j+1];
      vec3 inward=abs(f.x)<1.6?vec3(f.x,0.,0.):vec3(0.,0.,f.x*.5);
      float along=-dot(uLight,inward),room=dot(vP-a.xyz,inward);
      if(along<.078||room<.01)continue;
      vec3 ray=vP-a.xyz+uLight*(room/along);
      vec2 uv=vec2(dot(ray,vec3(inward.z,0.,-inward.x)),ray.y)/vec2(a.w,f.y);
      vec2 d=abs(uv);
      vec2 grid=abs(fract((uv*.5+.5)*f.zw)-.5)*2.;
      float bar=1.-smoothstep(.782,.99,max(grid.x,grid.y));
      float pool=1.-smoothstep(.814,1.15,max(d.x,d.y));
      sill=max(sill,pool*(.55+.45*bar)*(.075+.925*max(0.,dot(uLight,n))));
    }
    float spark=sill*(.219+.781*visibilityAtPoint)*(.694+.306*layerNoise);
    color+=spark*vec3(.279,.183,.092)*(.943-.263*uEvening);
    float rise=1.-smoothstep(.101,.31,vP.y);
    if(rise>.001){
      float shade=0.;
      for(int i=0;i<20;i++){
        if(i>=uFootCount)break;
        vec4 a=uFoot[i];
        vec2 corner=abs(vP.xz-a.xy)-a.zw*.952;
        float sd=length(max(corner,vec2(0.)))+min(max(corner.x,corner.y),0.);
        shade=max(shade,1.-smoothstep(-.119,.198,sd));
      }
      color*=mix(vec3(1.),vec3(.776,.793,.864),rise*shade);
    }
    if(uTint.x>.0001&&k!=13&&k!=14&&k!=11&&k!=3){
      vec3 cool=vec3(.379,.369,.517),warm=vec3(.657,.358,.196);
      float stripe=wash(vec2(vLocal.x*.81+.522*vLocal.y,vLocal.z-.482*vLocal.y)*2.64);
      float pool=.5*sill+.5*smoothstep(.21,.811,stripe);
      float turn=4.*b*(1.-b);
      float q=.218*(1.-b)*uTint.y+.094*turn*uTint.z;
      color=chargeKeepingValue(color,mix(cool,warm,pool),uTint.x*q*(.38+.62*stripe));
    }
  }
  if(uLampCount>0){
    // Local pools of warm reflected light stay attached to the objects. Use
    // world-space falloff and a cool penumbra instead of a screen-space flare.
    vec3 normal=normalize(vN+vec3(.00001));
    float direct=0.,bounce=0.;
    for(int j=0;j<6;++j){
      if(j>=uLampCount)break;
      vec3 toLamp=uHearth[j].xyz-vP;
      float d=length(toLamp),r=max(.001,uHearth[j].w);
      float f=pow(max(0.,1.-d/r),2.);
      if(uInterior>0){
        float phase=dot(uHearth[j].xyz,vec3(3.653,1.41,2.12));
        f*=1.+.043*sin(uTime*4.863+phase)+.023*sin(uTime*7.138+phase*1.71);
      }
      float face=max(0.,dot(normal,toLamp/max(.001,d)));
      direct+=f*(.35+.65*face);
      bounce+=f*(1.-face);
    }
    color+=min(1.,direct)*vec3(1.,.546,.163)*(.455+.574*uEvening)*(.64+.71*color);
    color+=min(1.,bounce)*vec3(.089,.039,.021);
  }
  if(uMist>0.){
    float dist=dot(uTarget-vP,uView);
    float veil=smoothstep(.12,3.48,dist)*uMist;
    color=mix(color,mix(vec3(.83,.86,.86),vec3(.78,.669,.64),uEvening),veil);
    if(uSceneId==20&&uMist>.48&&vP.y>.026){
      float layers=smoothstep(-.408,1.743,dist);
      float bottom=1.-smoothstep(.12,1.716,vP.y);
      vec2 grainAt=vec2(.607*vLocal.x-.251*vLocal.z,vLocal.y*.882+.16*layerNoise);
      float wisps=wash(grainAt*2.243+wash(grainAt*.79));
      float sea=clamp((uMist-.48)*6.,0.,1.)*smoothstep(.024,.164,vP.y);
      vec3 air=mix(vec3(.721,.793,.837),vec3(.796,.649,.638),uEvening);
      color=mix(color,air,sea*(.37*layers+.432*bottom*layers+.122*wisps));
    }
    if(uSceneId==4 || uSceneId==5) {
      float height=vP.y+wash(vP.xz*1.63)*.23+wash(vP.xz*6.)*.06;
      float feet=1.-smoothstep(.14,.92,height);
      vec3 vapour=vec3(.0);
      if(uSceneId==4){
        // The cloud wash also controls how high the mist climbs the cliff.
        vec2 strata=vec2(.42*vP.x+.167*vP.z,vP.y*1.03+.139*layerNoise);
        vapour=ink(strata,0);
        float edge=height+.072*sin(4.4*vP.x+vP.y*3.14)-vapour.x*1.845;
        float deposit=1.-smoothstep(.124,.992+.152*uStrength.x,edge);
        feet=mix(.23*feet,deposit,clamp(uStrength.x,0.,1.));
      }
      float cloud=uSceneId==4?smoothstep(-1.04,.58,vP.x)*.73+.27:.71;
      float nearRise=smoothstep(.237,1.45,vP.z+.096*layerNoise);
      if(uSceneId==4)nearRise*=1.-smoothstep(-.82,.24,vP.x);
      float touched=bare(vP.xz);
      float ledge=max(.935*nearRise,touched);
      float veilMix=cloud*feet*(1.-ledge)*(1.-min(.7,uMotion.z));
      vec3 haze=mix(vec3(.92,.936,.92),vec3(.92,.79,.70),uEvening);
      if(uSceneId==4)haze+=vapour*.584;
      color=mix(color,haze,veilMix);
      if(uSceneId==4 && (rock || ground) && uMotion.z<.5){
        float rise=smoothstep(-.94,.57,vP.x)*(1.-ledge);
        float valley=1.-smoothstep(.004,.598,vP.y+edgeBrush(p.xz)*.832+.029*layerNoise);
        float attenuate=rise*valley;
        vec3 paper=mix(vec3(.976,.958,.919),vec3(.812,.765,.776),uEvening);
        color=mix(color,paper,attenuate*.711);
        opacity*=1.-attenuate*.713;
      }
      if(uSceneId==5 && ground)opacity*=1.-.47*veilMix;
    }
  }
  if(uMotion.z>2.5 && marker.z>.18) {
    float aa=clamp(length(fwidth(marker.xy))*.68,.004,.051);
    float d=min(length(marker.xy-uFeature[0].xy),
      min(length(marker.xy-uFeature[1].xy),length(marker.xy-uFeature[2].xy)));
    float r=max(.036,aa*2.29);
    color=mix(color,vec3(.998,.977,.848),1.-smoothstep(r-aa*.74,r+aa*.74,d));
    color=mix(color,vec3(.635,.177,.092),1.-smoothstep(r*.51-aa*.38,r*.51+aa*.38,d));
  }
  bool life=uMotion.z>.5 && uMotion.z<1.5 && (k==15 || (k>=35 && k<=39) || k==42 || k==43 || uAnimal.w>.5);
  if(life && uAnimal.x>0.)
    color=chargeAnimal(color,p,n,b,visibilityAtPoint,strokePaint);
  // Low vegetation is opaque geometry. Put only visible grass, blossom
  // and bark in the colour reservoir. Blades keep their contact shadows,
  // while wind and camera motion move a wash with its original surface.
  if(uBranches==1 && leaf && uPass==0){
    float depth=dot(vP-uTarget,uView)/max(.338,uExtent.y);
    float further=1.-smoothstep(-.96,.53,depth);
    vec2 field=p.xz+vec2(.831,-.32)*p.y;
    float pool=wash(field*2.93+.24*layerNoise);
    float water=role==2?uLeafWater*clamp(uStrength.z,0.,1.):0.;
    float damp=smoothstep(.19,.881,.672*pool+.231*layerNoise+.097*fine+.179*water);
    float light=smoothstep(.59,1.,b)*visibilityAtPoint;
    float key=light*(1.-further)*(1.-.45*damp);
    float groupBias=(uSceneId==12&&k==4?.156:k==14?.047:.0);
    float wetness=clamp(.158+.337*damp+.245*further+.135*water-.106*key+groupBias,.067,.918);
    vec3 violet=mix(vec3(.617,.611,.746),vec3(.533,.464,.599),uEvening);
    color=mix(color,violet,further*(.081+.144*damp)*(1.-.72*light));
    float lum=dot(color,vec3(.2126,.7152,.0722));
    color*=1.-smoothstep(.711,1.,lum)*(.063+.098*damp)*(1.-key);
    outWash=vec4(color*wetness,wetness);
  }
  if(treeWood){
    float enclosed=smoothstep(.037,.447,bodyDensity);
    float hair=k==2?.911:(k==19?.161:.347);
    // Preserve a trunk's turning shadow. In the crown, its fine branches
    // pick up the colour of the same cool background wash as the leaves.
    float lost=clamp(recede*(.347+.488*enclosed)+.269*hair*enclosed*(1.-emphasis),0.,1.);
    vec3 grey=mix(vec3(.596,.581,.681),vec3(.437,.382,.511),uEvening);
    grey*=.703+.521*clamp(dot(color,vec3(.299,.587,.114)),.0,1.);
    color=mix(color,grey,lost*(.429+.338*hair));
    float knit=(k==2?.516:.196)*smoothstep(.024,.386,bodyDensity);
    float wetness=clamp((lost*(.569+.482*hair)+.061*enclosed)*mix(.284,1.,enclosed)+knit,0.,.985);
    float moisture=smoothstep(.183,.781,layerNoise+.314*(fine-.5));
    float pale=(.064+.36*moisture+.159*recede)*(.63+.332*hair);
    wetness=mix(wetness,1.,pale*.862);
    outWash=vec4(color*wetness,wetness);
  }
  if(uLeaves>0) {
    ivec2 at=ivec2(gl_FragCoord.xy);
    vec4 below=texelFetch(uBelow,at,0);
    float a=opacity;
    float tail=0.;
    vec3 back=vec3(0.);
    if(uLeaves==2){
      vec4 stack=texelFetch(uLeafStack,at,0);
      float own=coverOf(k,vBotanical,vEdge);
      float layers=max(0.,stack.a-own);
      vec3 pigmentUnder=clamp((stack.rgb-own*vCol)/max(layers,.019),vec3(0.),vec3(1.));
      vec3 violet=mix(vec3(.582,.563,.69),vec3(.427,.362,.505),uEvening);
      back=mix(lit(pigmentUnder,.31+.216*massLight),violet,.063+.173*recede);
      if(uTint.x>.0001&&leaf&&k!=14)back=canopyTemperature(back,k==32,massLight,visibilityAtPoint,bodyDensity,recede);
      tail=(1.-a)*(1.-exp(-11.451*layers));
    }
    float paper=(1.-a-tail)*below.a;
    opacity=a+tail+paper;
    color=(color*a+back*tail+below.rgb*paper)/max(opacity,.001);
    if(uLeaves==1){
      // The existing wash underneath a leaf may be a roof, a twig or
      // another layer of foliage. It must not dissolve to bare paper.
      outDamp.b=below.a;
      float water=uLeafWater*clamp(uStrength.z,0.,1.);
      float wetness=clamp(.109+.707*(1.-emphasis)+.178*recede+.198*outDamp.x+
        water*(.121-.081*recede),.085,.995);
      outWash=vec4(color*wetness,wetness);
    }
  }
  outColor=vec4(color,opacity);
}
`;

const streamFragment=`#version 300 es
${pigmentCommon}
uniform sampler2D uDryColors,uReflected;
uniform highp sampler2D uDryDepth;
uniform vec3 uShallows,uDeep;
uniform vec2 uFlow;
uniform vec4 uWaters;
uniform int uWetAccent,uCoast;
uniform vec2 uWetPhase;
uniform vec3 uGuide[28];
uniform int uStations;
vec3 streamDirection(vec2 p){
  vec2 sum=vec2(0.);
  float weight=0.,crosswise=0.;
  for(int i=1;i<28;i++){
    if(i>=uStations)break;
    vec3 a=uGuide[i-1],b=uGuide[i];
    vec2 d=b.xy-a.xy;
    float t=clamp(dot(p-a.xy,d)/max(.000001,dot(d,d)),0.,1.);
    vec2 v=p-a.xy-t*d;
    vec2 tangent=d/max(.00001,length(d));
    float w=1./pow(.04+dot(v,v),1.73);
    sum+=w*tangent;weight+=w;
    crosswise+=w*dot(v,vec2(tangent.y,-tangent.x))/mix(a.z,b.z,t);
  }
  return vec3(length(sum)>.0001?normalize(sum):vec2(0.,1.),crosswise/max(weight,.00001));
}
float rainMarks(vec2 p,float phase){
  vec2 uv=p*3.63,key=floor(uv);
  vec2 st=fract(uv)-.5-vec2(hash(key)-.5,hash(key+11.7)-.5)*.24;
  float age=fract(phase+hash(key+17.));
  float r=length(st)-age*.39;
  return exp(-abs(r)*43.)*(1.-age)*smoothstep(.0,.12,age);
}
float caustics(vec2 p) {
  vec2 base=floor(p);
  vec2 f=fract(p);
  float first=5.,second=5.;
  for(int x=-1;x<=1;x++){
    for(int y=-1;y<=1;y++) {
      vec2 off=vec2(float(x),float(y));
      vec2 cell=base+off;
      vec2 v=off+vec2(hash(cell),hash(cell+5.51))*.64+.18-f;
      float d=dot(v,v);
      second=min(second,max(d,first));
      first=min(first,d);
    }
  }
  return (1.-smoothstep(.001,.125,second-first));
}
uniform float uSliceAt;
void main() {
  if(vP.z>uSliceAt)discard;
  vec2 uv=gl_FragCoord.xy/uResolution;
  float z=texture(uDryDepth,uv).r;
  if(gl_FragCoord.z>=z)discard;
  if(vKind==29){
    // A hanging sheet has its own gravity coordinate. Sample the dry scene
    // behind each broken thread, preserving the ochre lip through the water.
    if(vP.y<.002)discard;
    float u=vCol.x,t=vCol.y,seed=vCol.z;
    float age=2.93*uTime;
    float wet=wash(vec2(u*9.34+seed,t*1.26-.32*age));
    float strand=wash(vec2(78.5*u+seed+sin(t*3.41+age+u*11.2)*.16,t*3.4-age));
    float vein=wash(vec2(u*177.82,t*13.71-age*1.73));
    float width=smoothstep(.0,.041,min(u,1.-u));
    float gap=smoothstep(.133,.44,wet*.65+strand*.35);
    if(width*gap<.032)discard;
    vec2 offset=vec2(strand-.5,vein-.5)*.007;
    vec4 bed=texture(uDryColors,uv+offset);
    float white=smoothstep(.32,.84,strand*.48+vein*.32+wet*.2);
    float glow=visibility(vP,vec3(.04,.977,.087));
    vec3 body=mix(vec3(.398,.662,.67),vec3(.91,.971,.899),white);
    body+=ink(vP.xy*vec2(1.64,.57)-vec2(0.,age*.011),3)*.32;
    body=mix(body,vec3(.977,.967,.854),.49*smoothstep(.76,1.,t));
    body*=mix(vec3(.78,.82,.88),vec3(1.066),glow);
    body*=mix(vec3(1.),vec3(.993,.819,.774),uEvening);
    float alpha=width*gap*clamp(.15+white*.684+t*.213,0.,.968);
    outColor=vec4(mix(bed.a>.03?bed.rgb:body,body,alpha),max(bed.a,alpha));
    return;
  }
  if(z>.99999 || vEdge>1.10)discard;
  vec2 p=vP.xz;
  float surface=perimeter(p,vEdge);
  if(surface<.001)discard;
  int style=int(uWaters.x+.5);
  bool flowPath=style==5||style==7||style==8||style==11;
  vec3 dir=flowPath?streamDirection(p):vec3(0.,1.,0.);
  vec2 course=vec2(dir.y,-dir.x);
  vec2 stream=vec2(dot(p,course),dot(p,dir.xy));
  float speed=uTime*uFlow.y+uWetPhase.x;
  float height=(z-gl_FragCoord.z)*2.*RANGE;
  float depth=min(1.,height*max(uView.y,.24));
  vec3 rings=ripple(vP);
  float current=p.y*8.1-speed+wash(p*2.3+uWetPhase)*3.1;
  float wave=sin(current+p.x*1.9);
  float swell=sin(current*1.75-p.x*6.1-speed*.24);
  float split=sin(32.*p.y+5.*p.x-speed*1.69+wash(p*3.9)*4.);
  float small=wash(vec2(14.*p.x+p.y*6.,p.y*58.+speed*1.13+swell*.73));
  float rain=0.;
  if(style>0){
    small=wash(vec2(14.*p.x+p.y*6.,p.y*58.+speed*1.13+swell*.73)+uWetPhase);
  }
  if(flowPath){
    float y=stream.y*7.26-speed*1.9;
    float eddy=wash(vec2(4.3*stream.x,stream.y*1.7-.51*speed));
    wave=sin(y+eddy*4.3+2.1*dir.z);
    swell=sin(1.61*y+6.33*stream.x+.54*speed+eddy);
    split=sin(stream.y*33.-6.32*speed+8.7*eddy);
    small=wash(vec2(38.*stream.x,14.*stream.y-speed*2.6+wave*.61));
  }else if(style==3||style==12){
    float longitudinal=p.y*7.3+.772*sin(1.91*p.x+1.3*p.y)-2.*speed;
    longitudinal+=(.33+3.19*uWaters.z)*(wash(vec2(p.x*1.27,p.y*2.7-speed*.355))-.5);
    wave=sin(longitudinal);
    swell=sin(.621*longitudinal+1.98*p.x-.32*speed);
    split=sin(3.41*longitudinal+.619*swell+wash(4.*p)*3.7);
  }else if(style==4||style==10){
    rain=rainMarks(p+uWetPhase,uTime*.863)+.659*rainMarks(p*1.57+4.3+uWetPhase,uTime*1.281);
    if(style==10)rain*=1.-smoothstep(.073,1.22,length(p));
    split+=rain*3.31;
  }
  vec2 slope=vec2(.112*swell+.05*split,.151*wave+.061*split)*uFlow.x+rings.xy*.42+(small-.5)*.027;
  if(flowPath)slope=slope.x*course+slope.y*dir.xy;
  if(style==1)slope*=.281;
  if(style==13)slope*=.392;
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  float fresnel=.075+.86*pow(1.-clamp(dot(uView,n),.13,1.),3.);
  vec2 d=slope*vec2(.022,.040)*min(1.,1.9/uExtent.y);
  vec2 q=uv+d*(.25+.83*depth);
  float dz=texture(uDryDepth,q).r;
  if(dz<gl_FragCoord.z)q=uv;
  vec4 bottom=texture(uDryColors,q);
  vec3 waterHue=mix(uShallows,uDeep,smoothstep(.007,uSceneId==8?.41:.65,depth));
  vec3 trans=exp(-vec3(4.9,3.23,3.56)*min(1.15,height));
  if(uSceneId==8)trans=mix(min(vec3(1.),trans*1.17),trans*.666,smoothstep(.07,.267,depth));
  if(uGarden.z>0.){
    float tinting=smoothstep(.025,.389,depth);
    waterHue=mix(uShallows,uDeep,tinting);
    // Preserve real submerged objects close to the surface, lose the
    // bottom gradually. Do not enlarge the fish to get contrast.
    float nearFilm=1.-smoothstep(.126,.218,depth);
    trans=mix(trans,mix(vec3(.183,.388,.347),vec3(.974,.966,.958),nearFilm),uGarden.z*.832);
  }
  if(style>0){
    trans*=1.-uWaters.w*.939;
    if(style==8||style==9){
      float mixing=wash(vec2(stream.x*2.26,stream.y*.82-speed*.169)+.347*wash(p*2.46));
      if(uWetAccent==10){
        float radius=length(p+vec2(.711,-.139))+.364*(wash(p*1.7)-.5);
        vec2 plait=vec2(p.x*cos(3.*radius)-p.y*sin(3.*radius),p.y*cos(3.*radius)+p.x*sin(3.*radius));
        mixing=wash(plait*vec2(1.3,4.)+vec2(0.,speed*.082));
      }
      float stain=clamp(.623*depth+.483*mixing+.23*dir.z,0.,1.);
      waterHue=mix(uShallows,uDeep,smoothstep(.177,.816,stain));
    }
    if(style==10)waterHue=mix(uShallows,uDeep,smoothstep(.057,.325,depth+.109*(wash(p*3.8)-.47)));
  }
  vec3 c=mix(waterHue,bottom.rgb,trans*bottom.a);
  if(uSceneId==15){
    float rose=wash(p*vec2(1.47,.71)+vec2(.021,0.)*speed);
    float wet=wash(p*vec2(5.1,36.7)+vec2(0.,speed*.39));
    vec3 sky=mix(vec3(.412,.53,.714),vec3(.98,.712,.568),smoothstep(.221,.757,rose*.76+wet*.24));
    c=mix(c,sky,.627);
  }
  float bent=wash(p*4.2+speed*.18);
  float shards=caustics(p*8.7+slope*.79+bent*.78+uGarden.z*vec2(bent,small)*.37);
  shards*=1.-uGarden.z*.765;
  float caustic=(uSceneId==20?.34:1.)*shards*smoothstep(.01,.08,depth)*(1.-smoothstep(.19,.51,depth));
  if(uSceneId==8)caustic*=.31+.259*smoothstep(.34,.862,small*.37+bent*.63);
  c+=vec3(.15,.17,.096)*caustic*smoothstep(.19,.71,bent);
  float lum=visibility(vP,n);
  c*=mix(vec3(.68,.80,.85),vec3(1.),lum);
  vec4 reflected=texture(uReflected,uv+d*(1.36+uFlow.x*.32));
  vec3 sky=mix(vec3(.63,.783,.845),vec3(.945,.578,.337),uEvening);
  c=mix(c,sky,fresnel*.54);
  float mirror=(.26+fresnel*.51)*(1.-min(.39,length(slope)*.72));
  if(uSceneId==8)mirror*=.683+.31*smoothstep(.064,.426,depth);
  if(uSceneId==20)mirror*=.63+.31*smoothstep(.086,.41,depth);
  if(uGarden.z>0.){
    mirror*=1.-uGarden.z*.79*(1.-smoothstep(.068,.227,depth));
    float glade=wash(p*vec2(2.82,1.927)+slope*.141+vec2(p.y*.413,.124));
    float sun=smoothstep(.394,.721,glade*.925+shards*.075);
    c*=mix(vec3(1.),mix(vec3(.784,.904,.937),vec3(1.207,1.124,1.044),sun),uGarden.y);
    c+=vec3(.074,.083,.053)*sun*(.318+.68*shards)*uGarden.z;
    surface*=1.-smoothstep(.776,1.018,vEdge+.132*(wash(p*8.)-.5));
  }
  if(style>0)mirror=mix(mirror,.07+.717*uWaters.y+.163*fresnel,.74)*(1.-.316*uWaters.w);
  c=mix(c,reflected.rgb,reflected.a*mirror);
  float flash=pow(clamp(dot(n,normalize(uLight+uView)),0.,1.),38.);
  float fine=smoothstep(.684,.894,small)*smoothstep(.44,.77,bent);
  float fleck=smoothstep(.71,.956,wave*.53+swell*.33+split*.14);
  float foam=(1.-smoothstep(.008,.085,depth))*smoothstep(.29,.73,small*.4+bent*.6);
  float breaking=smoothstep(.76,1.39,uFlow.x)*smoothstep(.54,1.,wave)*smoothstep(.29,.86,bent)*.62;
  if(uSceneId==9) {
    float surf=caustics(p*3.2+slope*.81+vec2(.13*speed,0.));
    breaking+=surf*smoothstep(.35,.76,small*.32+bent*.68)*(1.-smoothstep(.18,.59,depth))*.64;
  }
  vec4 deposit=signedInk(p*vec2(.545,.932)+vec2(split*.008,-speed*.019+wave*.008),3);
  vec3 flowPigment=deposit.rgb;
  float strokeLuma=dot(flowPigment,vec3(.2,.65,.15));
  c+=flowPigment*(uSceneId==8?.407:uSceneId==20?.209:.34);
  float line=fine*.29+flash*.17+fleck*.14+rings.z*.61+foam*uFlow.x*.51+breaking;
  if(style>0){
    float air=uWaters.z;
    float rise=smoothstep(.57,.99,wave*.62+.38*swell);
    float spark=smoothstep(.39,.822,.56*small+.44*bent);
    float skin=1.-smoothstep(.02,.27,depth);
    if(style==1)line*=.219;
    if(style==3||style==12){
      // White caps start at crests and persist on the trailing face.
      float rag=wash(p*vec2(4.6,25.)+vec2(0.,-3.3*speed)+bent*.592);
      float froth=smoothstep(1.068-air*.607,1.218-air*.517,.47*wave+.34*rag+.29*bent);
      float crest=smoothstep(.94-.492*air,.996,.5+.5*wave)*smoothstep(.22,.76,rag);
      float lateral=wash(vec2(2.81*p.x,5.3*p.y-speed*.517)+vec2(.193*bent,.362*small));
      float bursts=smoothstep(.181,.681,lateral*.698+.302*rag);
      line*=.409+.412*bursts;
      line+=air*(.37*froth+.37*crest+spark*.46)*(.33+bursts);
      if(style==12){
        float rip=uWetAccent==13?smoothstep(.086,.256,abs(p.x-.26+.23*p.y)):1.;
        float shore=smoothstep(.32,.78,.58*skin+.277*wave+.32*rag+.18*bent);
        line+=rip*(.17+.823*air)*(shore*.762+.369*froth);
        line+=.306*(1.-rip)*smoothstep(.492,.727,wash(vec2(p.x*39.,p.y*4.-speed)));
      }
    }else if(style==4||style==10){
      line*=.597;
      line+=rain*(style==4?.302+.693*uFlow.x:.239+.784*air);
      if(style==10){
        float mineral=1.-smoothstep(.036,.131,depth+.054*(bent-.5));
        c=mix(c,uShallows,min(.846,mineral*(.767+.399*small)));
      }
    }else if(style==5||style==7||style==11){
      float streak=wash(vec2(31.*stream.x+1.37*sin(stream.y*5.9+small),4.91*stream.y-3.35*speed));
      float lace=smoothstep(.529,.898,streak*.595+.257*bent+.165*small);
      float shallow=1.-smoothstep(.059,.397,depth);
      line+=air*(.921*lace+shallow*(.239+.56*spark)+(.19+.71*shallow)*rise*(.65+.3*small));
      if(style==11)line+=skin*air*(.4*foam+.16*lace);
      if(uWetAccent==12)line*=mix(.34,1.,smoothstep(.08,.451,length(p)));
    }else if(style==6||style==9){
      line*=.539;
      if(style==9){
        c*=mix(vec3(1.),vec3(.887,.926,.782),skin*(.329+.539*bent));
        c=mix(c,sky,.238*smoothstep(.015,.139,depth));
      }
    }else if(style==13){
      // Ground the ice mask in world coordinates and leave moving water between plates.
      vec2 field=p*vec2(1.46,1.27)+.147*uWetPhase+.137*vec2(wash(p*5.),wash(1.8*p))+.338*vec2(wash(p*1.296),wash(p*1.543+7.));
      float cracks=caustics(field);
      float coverage=.761+.2*wash(p*3.);
      float edge=0.;
      if(uWetAccent==7)coverage*=smoothstep(.081,.167,abs(p.x-.16+.123*p.y-.31*sin(1.8*p.y+.26*bent)));
      if(uWetAccent==8)coverage*=smoothstep(.673,1.076,length(p*vec2(.826,1.164))+.217*(bent-.5));
      if(uWetAccent==6){
        vec2 u=field*2.549+vec2(.049*speed,.016*speed);
        float r0=4.,r1=5.,scale=1.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
          vec2 cell=floor(u)+vec2(i,j);
          vec2 at=cell+.104+.795*vec2(hash(cell),hash(cell+5.567));
          float d=length(at-u);
          if(d<r0){r1=r0;r0=d;scale=.084+.621*hash(cell+29.3);}
          else r1=min(r1,d);
        }
        float rr=max(r0/scale,1.14*r0/max(.001,r1))+.151*(bent-.5);
        coverage=1.-smoothstep(.793,1.04,rr);
        edge=smoothstep(.487,.868,rr)*coverage;
        coverage=max(coverage,.48*smoothstep(.565,.821,bent+.119*small));
        cracks=0.;
      }else if(uWetAccent==9)coverage*=.466*smoothstep(.409,.652,.641*small+.36*bent);
      else if(air<.1){coverage*=.271;cracks*=.369;}
      vec3 ice=mix(vec3(.563,.738,.785),vec3(.949,.961,.926),.35+.53*wash(p*3.6));
      c=mix(c,ice*(.783+.217*lum),coverage*(1.-.59*cracks));
      line=coverage*.49*edge+line*(.561-.29*coverage);
    }
    if(uWetAccent==1){
      vec2 hv=normalize(uView.xz+vec2(.0001,.0002));
      float path=abs(dot(vec2(hv.y,-hv.x),p)+.113+.43*(small-.5));
      float gleam=(1.-smoothstep(.016,.712,path))*smoothstep(.36,.79,small*.71+.29*bent);
      c=mix(c,vec3(1.,.748,.349),.542*gleam);
      line+=.627*gleam;
    }
  }
  if(vKind==30){
    float fringe=wash(vec2(vCol.x*28.+vCol.z,vCol.y*8.9-speed*3.7));
    float lace=caustics(p*17.8+slope*.31+fringe);
    float rag=1.-smoothstep(.15,.89,vCol.y+.48*(.42-fringe));
    float rip=pow(.5+.5*cos(vCol.y*26.61-speed*4.89+fringe*4.02),4.);
    line+=(.487+.34*fringe+.38*lace)*rag+.47*rip*fringe*(1.-vCol.y);
    c*=mix(vec3(1.),vec3(.83,1.06,1.073),rag);
  }
  float reflectionAngle=uNibAngles.w+deposit.a;
  float catchLight=dot(uLight.xz,vec2(cos(reflectionAngle),sin(reflectionAngle)));
  line+=smoothstep(.062,.22,strokeLuma)*(.32+.18*catchLight)*lum;
  c*=mix(vec3(1.),vec3(.84,.79,.84),uEvening);
  c=mix(c,mix(vec3(.99,.97,.865),vec3(1.,.755,.495),uEvening),clamp(line,0.,.79));
  if(uCoast==1){
    float rippleEdge=wash(p*vec2(8.2,16.4)+vec2(.09*p.y,.02*p.x));
    float tide=wash(vec2(p.x*2.41,p.y*4.08)+.433*rippleEdge);
    float depthTint=smoothstep(.139,.581,depth);
    vec3 green=mix(vec3(.314,.754,.688),vec3(.029,.39,.482),depthTint);
    c=mix(c,green*vec3(1.-.24*uEvening,1.-.415*uEvening,1.-.221*uEvening),(.113+.18*tide)*lum);
    float paper=smoothstep(.651,1.041,vEdge+.114*(tide-.5)+.071*(rippleEdge-.5)+.034*(small-.51));
    c=mix(c,mix(vec3(.989,.959,.895),vec3(.892,.836,.831),uEvening),paper*.941);
  }
  outColor=vec4(c,surface*min(1.,texture(uDryColors,uv).a*1.46));
}
`;

const sheetVertex=`#version 300 es
void main(){
  vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
  gl_Position=vec4(p*2.-1.,.999,1.);
}
`;
const sheetFragment=`#version 300 es
precision highp float;
uniform sampler2D uScene,uWashMap,uDampMap;
uniform highp sampler2D uSurfaceDepth;
uniform int uGrove;
uniform float uSpread,uEvening;
uniform vec2 uResolution;
layout(location=0) out vec4 outColor;
// A wet foreground edge can extend over the surface behind it. A
// more distant tree cannot bleed onto a stone or an animal in front.
vec4 crossRim(vec2 p, float here, float depth) {
  float leaf=textureLod(uDampMap,p,0.).a;
  float delta=depth-textureLod(uSurfaceDepth,p,0.).r;
  float touch=leaf*(1.-here)*smoothstep(.00008,.0034,delta)
             +(1.-leaf)*here*smoothstep(.00008,.0034,-delta);
  vec4 ground=textureLod(uScene,p,0.);
  float wt=touch*smoothstep(.45,.99,ground.a);
  return vec4(ground.rgb*wt,wt);
}
float groundRim(vec2 p, float depth){
  float value=textureLod(uWashMap,p,0.).a;
  float delta=depth-textureLod(uSurfaceDepth,p,0.).r;
  return value*smoothstep(.00017,.00185,delta);
}
float paperGrain(vec2 p) {
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float pulp(vec2 p) {
  vec2 ip=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(paperGrain(ip),paperGrain(ip+vec2(1,0)),f.x),
    mix(paperGrain(ip+vec2(0,1)),paperGrain(ip+1.),f.x),f.y);
}
${SkyStudy.shader}
void main(){
  vec2 coord=gl_FragCoord.xy;
  vec2 uv=coord/uResolution;
  vec2 texel=1./vec2(textureSize(uScene,0));
  float fibre=paperGrain(coord)-.5;
  float tooth=pulp(coord*vec2(.32,.41))-.5;
  float mote=pulp(coord*.098)-.5;
  vec3 paper=mix(vec3(.976,.958,.919),vec3(.812,.765,.776),uEvening);
  paper+=(pulp(uv*6.)-.5)*.015-.024*distance(uv,vec2(.49,.53));
  vec2 q=uv+texel*vec2(tooth+.31*fibre,mote+.24*fibre)*.86;
  vec4 mid=texture(uScene,q);
  vec3 outInk=paper;
  // Level zero records visible paint, higher levels integrate a wet brush
  // footprint. A second sheet distinguishes wet and dry parts of the same
  // clump from depth-based recession. Only foliage contributes to it.
  vec4 mask=textureLod(uWashMap,q,0.);
  vec4 wet=vec4(0.),broad=vec4(0.),painted=vec4(0.);
  float load=mask.a,damp=0.,waterline=0.,pigment=0.,tide=0.,bloom=0.;
  float backrun=0.,clearWater=0.,bead=0.,lipLift=0.;
  vec3 bleed=paper;
  vec2 slip=texel*vec2(1.24*mote+.418*tooth,.942*tooth+.183*fibre);
  float footprint=clamp(uSpread*.76-.446,1.368,4.54);
  float wobble=.727*mote+.506*tooth+.198*fibre;
  vec2 offset=q+slip*(.476+.287*exp2(footprint));
  if(uGrove==1) {
    painted=textureLod(uDampMap,q,0.);
    vec4 wash=textureLod(uDampMap,offset,footprint);
    vec4 pool=textureLod(uDampMap,mix(q,offset,.59),footprint-.893);
    vec4 inside=painted*.583+pool*.281+wash*.136;
    vec3 local=inside.rgb/max(.006,inside.a);
    damp=smoothstep(.064,.933,local.r+.179*(local.g-.5));
    pigment=clamp(.5+1.79*(local.g-.5),.02,1.);
    float soak=damp*clamp(.932+.274*(local.g-.5),0.,1.);
    float capillary=.903+.213*wobble+.169*(local.g-.5);
    waterline=clamp((.524*pool.a+.476*wash.a)*capillary,0.,1.);
    float ridge=.349+.063*wobble+.101*(local.g-.5);
    float edge=1.-smoothstep(.014,.119+.037*damp,abs(waterline-ridge));
    tide=soak*edge*(.483+.663*pigment);
    bloom=soak*smoothstep(.014,.41,waterline)*(1.-smoothstep(.468,.951,waterline));
    // Pigment carried across a wet contour gathers at the *outer* drying
    // front. Its path comes from the shared footprint of the brush. Leave
    // interruptions in the line and a paler, pigment-poor inner selvage.
    float edgeMix=smoothstep(.013,.193,waterline)*(1.-smoothstep(.459,.773,waterline));
    float pin=smoothstep(.29,.711,local.g+.191*mote-.074*tooth);
    float lineAt=.171+.089*wobble+.062*(local.g-.5);
    float fluid=(.329+.671*pin)*soak*edgeMix;
    float width=.072+.046*abs(tooth)+.044*(1.-pigment);
    bead=fluid*(1.-smoothstep(.009,width,abs(waterline-lineAt)));
    lipLift=fluid*smoothstep(.026,.132,waterline-lineAt)
                *(1.-smoothstep(.168,.387,waterline-lineAt));
    // A wetter stroke advancing into a wash that has begun to dry
    // pushes pigment ahead of it. Compare two scales of the actual water
    // field. A fine vein or a uniformly wet group cannot seed a backrun.
    vec4 bank=textureLod(uDampMap,q+slip*1.63,min(6.09,footprint+1.48));
    float body=bank.r/max(.017,bank.a);
    float near=(.689*pool.r+.311*wash.r)/max(.017,.689*pool.a+.311*wash.a);
    float inlet=body-near;
    float span=smoothstep(.047,.238,abs(inlet))*(1.-smoothstep(.436,.62,abs(inlet)));
    float connected=smoothstep(.329,.88,bank.a)*smoothstep(.463,.88,waterline);
    float emphasis=1.-smoothstep(.599,.97,load);
    float move=(.111+.634*emphasis)*connected*span*smoothstep(.19,.64,max(body,near));
    float drift=near+.037*tooth+.049*mote+.061*(local.g-.5);
    float track=.413+.211*(body-.5)+.069*wobble;
    float crest=drift-track;
    float seep=1.-smoothstep(.017,.087,abs(crest));
    float lifted=smoothstep(.012,.137,crest)*(1.-smoothstep(.187,.392,crest));
    backrun=move*seep*(.602+.632*pigment);
    clearWater=move*lifted;
  }
  // Both a tall canopy and opaque undergrowth can charge the paper. Avoid
  // pulling the stored RGB of unpainted texels into a bright grass tip.
  float radius=clamp(uSpread*(.352+.381*load)+.217*damp,.697,4.828);
  vec2 s=q+slip*(1.18+3.37*load+.84*damp);
  vec2 reach=texel*exp2(radius)*vec2(.493,.276);
  wet=.52*textureLod(uWashMap,s,radius)+.24*(textureLod(uWashMap,s+reach,radius)+textureLod(uWashMap,s-reach,radius));
  broad=textureLod(uWashMap,q+slip*(1.87+2.196*load),min(uSpread+.263,6.143));
  bleed=(wet.rgb+.317*broad.rgb)/max(.013,wet.a+.317*broad.a);
  float field=1.-smoothstep(.0,.238,waterline+painted.a);
  float edgeWash=field*smoothstep(.012,.246,wet.a+.157*broad.a);
  float fieldLoad=clamp(.593*wet.a+.407*load,.0,1.);
  float softField=edgeWash*smoothstep(.113,.724,fieldLoad);
  float unpainted=1.-smoothstep(.0,.987,mid.a);
  if(mid.a>.001) {
    vec4 a=texture(uScene,q+texel*vec2(.94,.36));
    vec4 b=texture(uScene,q-texel*vec2(.94,.36));
    vec4 c=texture(uScene,q+texel*vec2(.36,-.94));
    vec4 d=texture(uScene,q-texel*vec2(.36,-.94));
    vec3 avg=(a.rgb+b.rgb+c.rgb+d.rgb)*.25;
    float coverage=(a.a+b.a+c.a+d.a)*.25;
    if(waterline+.34*edgeWash>.014 && coverage<.99){
      // A gap between needles is clear paper. Count coverage separately
      // so the unpainted colour buffer never adds a pepper-like black rim.
      vec3 lit=(a.rgb*a.a+b.rgb*b.a+c.rgb*c.a+d.rgb*d.a)/max(.005,coverage*4.);
      avg=mix(avg,lit,smoothstep(.02,.217,coverage));
      mid.a=mix(mid.a,coverage,(.217+.262*damp)*smoothstep(.031,.482,waterline+.36*edgeWash));
    }
    float inner=clamp(length(mid.rgb-avg)*.68,0.,.4);
    float rim=1.-coverage;
    vec3 paint=mix(mid.rgb,avg,.12);
    float soak=smoothstep(.156,1.,load);
    paint*=1.-(inner*.26+rim*.18)*(1.-.917*soak)*(1.-.713*damp*painted.a);
    if(mask.a>.013){
      // Normalised colour keeps dark seams out of dilute paint. In a wet
      // passage, small contrasting marks join into one broken-edged mass.
      vec3 wash=mix(wet.rgb/max(wet.a,.008),broad.rgb/max(broad.a,.009),.154+.178*soak);
      float run=smoothstep(.01,.471,wet.a+.32*broad.a);
      float drag=damp*painted.a;
      float change=length(paint-bleed);
      float stray=smoothstep(.14,.387,waterline)*(1.-smoothstep(.531,.912,waterline));
      float dryJoin=smoothstep(.519,.983,painted.a);
      // Bring dilute silhouette samples back to the local colour instead
      // of pulling the dark RGB of the unpainted buffer into the rim.
      paint=mix(paint,bleed,unpainted*(1.-dryJoin)*(.579+.401*damp)*run);
      // A loaded brush deposits colour where a wash stops. At a wet
      // overlap let neighbouring hues pass across one another, leaving
      // just intermittent dark islands and a lifted inner margin.
      float overlap=smoothstep(.691,.967,waterline)*painted.a;
      float border=smoothstep(.049,.296,change+.052*mote);
      float merge=overlap*border*smoothstep(.229,.812,damp+.137*tooth);
      float soft=soak*(.207+.596*run)+.141*stray*damp;
      soft+=(1.-soft)*drag*(.329+.478*border);
      soft+=(1.-soft)*merge*.472;
      paint=mix(paint,wash,clamp(soft,.0,.937));
      float lip=(fieldLoad-.53*wet.a-.47*broad.a)+.037*tooth;
      float rimCharge=softField*smoothstep(.017,.13,lip);
      paint*=1.-.098*rimCharge;
      paint=mix(paint,paper,.073*softField*smoothstep(.027,.173,-lip));
      float deposit=(.537+.58*pigment)*(.724+.437*mote+.315*tooth);
      float stain=deposit*merge*(1.-smoothstep(.173,.323,change));
      paint*=1.-(.173*tide+.161*bead)*painted.a-.124*stain;
      paint+=vec3(.041,.046,.062)*(bloom*painted.a+.68*merge*border);
      paint=mix(paint,paper,.111*lipLift*painted.a);
      float lose=clamp(soak*(.745+.32*tooth+.35*mote)+drag*.688,.0,.967);
      // Only the receding front deposits a dark, interrupted band.
      // Dilution just behind the band lets warm paper show through.
      paint*=1.-vec3(.129,.154,.118)*backrun;
      paint=mix(paint,paper,clearWater*.148);
      float contour=mix(clamp(.719*wet.a+.281*broad.a,0.,1.),waterline,painted.a);
      float edge=min(1.,.076+contour*1.183);
      float ground=mix(mid.a,painted.b/max(.001,painted.a),smoothstep(.0,.93,painted.a));
      mid.a=mix(mid.a,max(edge,ground),lose*smoothstep(.016,.719,mid.a));
    }
    if(uGrove==1 && waterline>.012 && waterline<.961 && mid.a>.64 && damp>.063){
      // Run a small amount of colour through the contact of two washes.
      // Use the same depth-tested silhouettes as the rendered page.
      float depth=textureLod(uSurfaceDepth,q,0.).r;
      float cap=exp2(clamp(uSpread*.692-.63,1.061,3.81))*(.841+.476*mote);
      vec2 x=texel*cap*vec2(.871+.34*tooth,.389);
      vec2 y=texel*cap*vec2(-.39,.863-.34*tooth);
      vec4 nearPaint=crossRim(q+x,painted.a,depth)+crossRim(q-x,painted.a,depth)
        +crossRim(q+y,painted.a,depth)+crossRim(q-y,painted.a,depth);
      float join=min(.647,nearPaint.a*(.172+.129*damp))*(.687*damp+.313);
      float contact=smoothstep(.012,.283,waterline)*(1.-smoothstep(.741,.961,waterline));
      vec3 seep=nearPaint.rgb/max(.001,nearPaint.a);
      seep=mix(seep,bleed,.421*(1.-painted.a)*smoothstep(.011,.287,wet.a));
      paint=mix(paint,seep,join*contact);
      paint*=1.-join*(.125*tide+.26*bead);
    }
    // A pinhole between damp stems may expose a very dark bit of soil.
    // Carry colour through it only from the nearer plants. Opaque objects
    // such as the dragonfly in front of the grain keep their own contours.
    if(edgeWash>.117 && mid.a>.779 && wet.a>.077 && load<.221){
      float depth=textureLod(uSurfaceDepth,q,0.).r;
      float spread=exp2(clamp(.626*uSpread-.884,.68,3.05));
      vec2 x=texel*spread*vec2(.873+.543*mote,-.517);
      vec2 y=texel*spread*vec2(.533,.912-.313*tooth);
      float nearer=groundRim(q+x,depth)+groundRim(q-x,depth)+groundRim(q+y,depth)+groundRim(q-y,depth);
      float share=smoothstep(.082,.488,wet.a)*smoothstep(.19,1.85,nearer)*(1.-smoothstep(.063,.221,load));
      paint=mix(paint,bleed,.717*share);
    }
    paint=(paint-.43)*1.044+.43;
    paint=mix(paint,paper,.043+tooth*.024);
    outInk=mix(paper,paint,mid.a);
  }
  // Blend continuously across partially covered edge pixels. These are
  // low-alpha at dry tips, but carry pigment onto bare paper in wet areas.
  if(unpainted>.001 && broad.a+wet.a>.009){
    float level=textureLod(uWashMap,q,1.76).a;
    float diffuse=.198*level+.071*broad.a+.14*wet.a;
    float coverage=clamp(diffuse+.431*bloom+.171*tide+.201*edgeWash+.361*bead-.064*lipLift,.0,.79);
    vec3 stain=bleed*(1.-.133*tide-.174*bead)+vec3(.059,.072,.085)*(bloom+.721*lipLift);
    outInk=mix(outInk,stain,coverage*unpainted);
  }
  outInk=cloudPaint(outInk,uv,fibre+.147*tooth);
  outColor=vec4(outInk+(fibre*.022+tooth*.020+mote*.012)*(1.+mid.a*.75),1.);
}
`;

// A small, depth-tested light wash for lantern paper and a firefly's abdomen.
// Render before the paper pass so the glow is broken by the same paper fibre.
const glowVertex=`#version 300 es
precision highp float;
uniform vec3 uRight,uUp,uView,uTarget;
uniform vec2 uExtent,uCenter;
uniform vec4 uEmitters[48];
uniform float uScale,uEvening,uTime,uLampInk;
out vec2 vLight;
void main() {
  vec4 src=uEmitters[gl_VertexID];
  vec3 ray=src.xyz-uTarget;
  bool lamp=src.w<0.;
  float r=abs(src.w);
  float radius=lamp?.412*r:.041+.054*r;
  float strength=lamp?.57*uLampInk*(.98+.02*sin(uTime*3.21+src.z)):.45*r;
  float bias=lamp?.155*r:.021;
  gl_Position=vec4(vec2(dot(ray,uRight),dot(ray,uUp))/uExtent+uCenter,-(dot(ray,uView)+bias)/44.,1.);
  gl_PointSize=clamp(radius*uScale,3.,360.);
  vLight=vec2(strength*smoothstep(.19,.969,uEvening),lamp?1.:0.);
}
`;
const glowFragment=`#version 300 es
precision highp float;
in vec2 vLight;
layout(location=0) out vec4 outColor;
void main(){
  vec2 q=2.*gl_PointCoord-1.;
  float rr=dot(q,q);
  if(rr>1.)discard;
  float jitter=fract(51.33*fract(dot(gl_FragCoord.xy,vec2(.0671,.0058))));
  float wash=exp(-6.87*rr)*(.293+.161*jitter);
  float core=exp(-rr*48.)*.617+exp(-rr*178.)*.849;
  float energy=clamp((wash+core)*vLight.x,0.,.91);
  vec3 pigment=mix(vec3(1.,.918,.26),vec3(1.,.559,.108),vLight.y);
  outColor=vec4(pigment*energy,energy);
}
`;
