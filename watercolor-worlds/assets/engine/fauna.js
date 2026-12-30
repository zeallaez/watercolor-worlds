"use strict";

// Animals carry a local wash throughout a joint's motion. Flexible parts
// use their original section parameters, independent of the posed tube.
// R holds free water, G protects fine marks, B breaks a uniform drying
// front, A records the visible silhouette after depth testing.
const animalPaint=`
layout(location=3) out vec4 outCreature;
uniform sampler2D uWatercolour;
uniform vec4 uAnimal; // amount, signed water load, bending mesh, emission

// Mirror a swatch a little inside its boundary. All four fields are sampled
// in a stable frame, so crossing between two pigments never switches UVs.
vec3 animalTile(vec2 uv,vec2 cell) {
  vec2 pos=abs(fract(uv*.5)*2.-1.);
  vec2 q=cell*.5+.019+.462*pos;
  return textureGrad(uWatercolour,q,clamp(dFdx(uv)*.462,vec2(-.024),vec2(.024)),
       clamp(dFdy(uv)*.462,vec2(-.024),vec2(.024))).rgb;
}
vec3 chargeAnimal(vec3 current,vec3 p,vec3 normal,float key,float sun,vec3 pen) {
  int k=vKind;
  bool swimmer=uMotion.z<.90;
  bool eye=k==36, bill=k==39,plume=k==38,coat=k==42,skin=k==43;
  float amount=uAnimal.x, water=uAnimal.y;
  vec3 original=vCol;
  vec3 luma=vec3(.244,.665,.091);
  float L=dot(original,luma);
  float pale=smoothstep(.507,.926,L);
  float black=1.-smoothstep(.111,.419,L);
  float pressure=pow(max(0.,1.-abs(dot(uView,normal))),2.);

  // Locate an oblique, low-frequency wet shape in the animal's own frame.
  vec3 q=p;
  if(uAnimal.z>.5) {
    float a=vBotanical.x*6.2831853;
    q=vec3(.683*vBotanical.y,.158*cos(a),.144*sin(a));
  } else if(swimmer) q=p/max(uMotion.w,.05);
  else if(k==15)q*=2.14;
  float pitch=coat?.831:skin?1.19:swimmer?1.33:.923;
  vec2 uv=vec2(.967*q.x-.434*q.y+.407*q.z,.947*q.y+.277*q.x+.763*q.z)*pitch+vec2(.51,.431);
  float flood=wash(uv*5.81+.248*wash(uv*9.36));
  float edge=wash(uv*18.13+flood*1.81);
  float grit=wash(uv*81.67+.93*edge);
  float dry=wash(uv*vec2(44.,179.)+.41*edge+q.z*39.);
  float aa=1.-smoothstep(.004,.015,length(fwidth(uv)));
  vec2 brush=uv*1.32+flood*vec2(.068,-.051)+.021*edge;
  vec3 ochre=animalTile(brush,vec2(0.)) - vec3(.944,.655,.291);
  vec3 blue=animalTile(brush+vec2(-.137,.13),vec2(1.,0.))-vec3(.531,.538,.626);
  vec3 olive=animalTile(brush*1.31+vec2(.1,.59),vec2(0.,1.))-vec3(.668,.652,.295);
  vec3 white=animalTile(brush*1.76+vec2(.306,.411),vec2(1.))-vec3(.826,.749,.743);
  float green=clamp(1.19*smoothstep(-.041,.116,original.g-original.r)+
      (skin?.22:swimmer?.56:k==37?.31:0.),0.,1.);
  float warm=smoothstep(.025,.326,original.r-original.b);
  vec3 pool=mix(blue,ochre,warm);
  pool=mix(pool,olive,green);
  pool=mix(pool,white*1.41,.673*pale);
  float deposit=dot(pool,luma);
  // A light underwash. Keep a large family of cool half-shadows and
  // concentrate warm colour into a few joined, dark-edged shapes.
  float stain=.566*flood+.293*edge+.141*grit+deposit*.68;
  float front=stain+.09*key+.046*water;

  float sharp=clamp(max(max(original.r,original.g),original.b)-min(min(original.r,original.g),original.b),0.,1.);
  float red=smoothstep(.18,.57,original.r-max(original.g,original.b));
  float spot=clamp((sharp-.102)*1.831,.0,1.);
  float acid=smoothstep(.228,.637,original.r-original.b)*smoothstep(.04,.411,original.g-original.b);
  float neck=k==35?max(uAnimal.z*.79,uAnimal.w<-.5?1.-smoothstep(-.101,.018,q.x+.143*q.y):0.):0.;
  float toes=skin?smoothstep(.032,.278,original.r-original.g):0.;
  float guard=eye?1.:bill?.786:plume?.328:coat?.127:skin?.187:.083;
  if(k==15 && L<.14)guard=max(guard,.737);
  if(uAnimal.w>.5)guard=.323;
  guard+=.106*red+.651*toes;
  vec3 backing=mix(vec3(1.,.986,.942),vec3(1.,.824,.763),uEvening);
  vec3 tint=mix(vec3(.235,.253,.424),vec3(.336,.191,.369),uEvening);
  float band=key+.141*(edge-.52)+.183*deposit;
  float light=.139+.312*smoothstep(.171,.469,band)+.503*smoothstep(.452,.783,band);
  vec3 under=lit(original,light);
  vec3 shadow=tint*(.269+.98*L);
  vec3 glaze=mix(under,shadow,.038+.236*black+.183*(1.-light)*(1.-.591*spot));
  // Pigments in a wet patch separate into cooler granules and warmer
  // translucent areas. Keep the local red, golden or jet-black markings.
  glaze=mix(glaze,current,bill?.746:plume?.356:swimmer?.631:.228);
  glaze=mix(vec3(dot(glaze,luma)),glaze,1.052+.077*spot);
  vec3 stainColor=mix(pool,blue,.291*black);
  float body=(.327+.258*light+.098*black+.053*warm)*(coat?.839:.962);
  glaze+=stainColor*body+.139*white+.078*pen;

  float duotone=clamp(.296+.674*(1.-light)+.28*(.5-stain),.0,1.);
  glaze+=vec3(.138,.074,.172)*duotone*(.161+.291*pale)*(1.-.54*spot);
  if(black>.0){
    float charge=smoothstep(.306,.706,stain+.19*blue.b);
    vec3 inkstone=mix(vec3(.018,.027,.058),vec3(.201,.239,.348),charge);
    inkstone+=vec3(.391,.453,.522)*blue;
    glaze=mix(glaze,mix(inkstone,under,.331),black*.526);
  }
  if(swimmer)glaze=mix(glaze,vec3(.153,.277,.333)+.494*blue+.117*original,.387);
  // Brush direction runs from the breast towards the tail. Dry strokes
  // taper as the hairs separate near the tip, each patch sharing a base.
  float y=q.y+.61*q.z;
  vec2 path=vec2(q.x+.176*y,y-.236*q.x+.147*q.x*q.x+.004*edge);
  if(k==38)path=vec2(vBotanical.y*.391,vBotanical.x*.073);
  if(coat)path=mat2(.849,-.528,.528,.849)*path;
  if(swimmer)path.y*=1.91;
  vec2 mass=path*vec2(6.,21.);
  vec2 id=floor(mass+.083*grit);
  float h=hash(id+1.65),tilt=hash(id.yx-.79);
  vec2 g=mass-id-.5;
  g.y+=(tilt-.5)*g.x*.63+.061*(dry-.5);
  float span=length(g*vec2(1.942,2.98+2.81*h))+.273*(edge-.5)+.129*(grit-.5);
  float width=min(.34,.036+fwidth(span)*.53);
  float mark=(1.-smoothstep(.681-width,.917+width,span))*aa;
  float pick=smoothstep(.46,.878,h+.231*stain);
  float stroke=mark*pick;
  float hair=wash(path*vec2(23.,227.)+vec2(.3,grit*.18)+h*14.7);
  float drag=stroke*smoothstep(.237,.892,hair+.091*edge+.213*g.x);
  float rim=exp(-17.*abs(span-.737))*aa;
  float lift=smoothstep(.569,.824,front+.149*deposit-.093*spot);
  float broad=smoothstep(.186,.88,flood+.096*edge);
  float depositEdge=exp(-56.*abs(front-.568+.035*grit));
  float liftEdge=exp(-42.*abs(front-.606+.035*grit));
  float reserve=smoothstep(.649,.841,front*.664+.197*grit+.243*dry+.142*deposit);
  float open=.019+.252*lift+.071*stroke+.18*drag+.224*reserve;
  // A watery margin and a few dry paper breaks. They follow the pool,
  // independent of the display resolution or the current eye position.
  float lag=wash(uv*9.47+vec2(2.,1.)+.39*grit);
  float island=.24*lag+.47*edge+.15*grit+.14*dry+.764*deposit;
  float seep=smoothstep(.503,.791,island+.161*pale);
  float gap=smoothstep(.726,.857,island+.133*hair);
  float vein=exp(-36.*abs(island-.473+.167*(lag-.5)));
  float granule=wash(uv*311.+vec2(.78,.37)*grit);
  float pores=smoothstep(.676,.928,granule+.22*deposit+.27*(dry-.4));
  float washLoad=(.249+.438*aa)*(bill?.141:1.)*(1.-.47*neck);
  glaze+=vec3(.062,.037,.018)*(broad-.5);
  glaze*=1.-.154*depositEdge*aa;
  open+=.112*liftEdge*aa;
  open+=(.119*seep+.227*gap+.294*pores*seep)*washLoad;
  glaze+=vec3(.149,.135,.12)*aa*(.381+.491*lag)*(granule-.5);
  glaze*=1.-washLoad*(.19*vein+.105*(1.-seep));
  float darkStroke=mark*(1.-pick)*(.089+.103*(1.-edge));
  float shade=1.-smoothstep(.238,.565,stain+.012*dry);
  glaze*=1.-(.236*shade+.47*darkStroke+.046*rim)*(.541+.39*aa);
  glaze=mix(glaze,backing,clamp(open*(.86-.258*black-.21*spot)*(bill?.318:1.),.0,.615));
  vec3 pigment=mix(vec3(.119,.131,.274),vec3(.406,.079,.036),warm);
  pigment=mix(pigment,vec3(.167,.24,.09),green);
  float ridge=exp(-abs(front-.497)*47.);
  float backrun=exp(-abs(front-.671)*37.);
  float charged=(.163*ridge+.129*backrun+.24*(1.-lift)*pressure+.106*(1.-flood))*(.26+.74*aa);
  glaze=mix(glaze,glaze*(pigment+.17),charged);
  glaze+=vec3(.171,.131,.121)*smoothstep(.726,.902,dry+.19*deposit)*aa*lift;
  glaze+=vec3(.086,.068,.056)*(grit-.5)*aa;
  glaze+=vec3(.017,.013,.018)*spot+.044*acid*vec3(1.,.617,.13);
  glaze=mix(glaze,current,.336*red+.24*toes);
  if(k==35)glaze=mix(glaze,mix(under,glaze,.329),neck*.692);
  if(k==42)glaze=mix(glaze+vec3(.034,.023,.017),current,.206);
  if(swimmer)glaze=mix(glaze,current,.294);
  float wet=clamp(.142+.629*smoothstep(.257,.732,front+.11*(lag-.5))+.258*water+
    .119*pressure-.095*spot+.194*lag,.021,.978);
  wet=mix(wet,.968,.774*neck);
  if(swimmer)wet*=.871;
  float scaleDetail=clamp((.019-length(fwidth(q)))*69.,0.,1.);
  glaze=mix(current,glaze,.673+.327*scaleDetail);
  // The light irises and the tiny dark pupils keep their values. A soft
  // wing or throat can lose its edge against a neighbouring wash.
  if(eye)glaze=mix(current,mix(.12*tint,backing,L),.168);
  if(uAnimal.w>.5)glaze=mix(glaze,current,.821);
  outCreature=vec4(wet,min(guard,1.),clamp(.62*stain+.38*island,.0,1.),1.);
  return mix(current,clamp(glaze,.0,1.),amount);
}
`;

// A colour advection step on the visible animal layer. It happens before
// refraction, so water carries both the fish and its painted edge together.
// A foreground post, leaf or rock blocks a more distant source of pigment.
const animalEdgeFragment=`#version 300 es
precision highp float;
uniform sampler2D uPaper,uLife;
uniform highp sampler2D uDepth;
uniform float uReach,uAmount;
layout(location=0) out vec4 result;
float speck(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1013,.1071,.1099));
  return fract((a.x+a.z)*(a.y+dot(a,a.yxz+33.33)));
}
float fibreAt(vec2 p) {
  vec2 q=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(speck(q),speck(q+vec2(1.,0.)),f.x),
    mix(speck(q+vec2(0.,1.)),speck(q+1.),f.x),f.y);
}
void main(){
  vec2 px=gl_FragCoord.xy,texel=1./vec2(textureSize(uPaper,0));
  vec2 uv=px*texel;
  vec4 here=textureLod(uPaper,uv,0.);
  result=here;
  vec4 wide=textureLod(uLife,uv,3.442);
  if(wide.a<.001)return;
  vec4 mid=textureLod(uLife,uv,0.);
  vec4 pool=textureLod(uLife,uv,1.51);
  float depth=textureLod(uDepth,uv,0.).r;
  float moist=(pool.r+.52*wide.r)/max(.006,pool.a+.52*wide.a);
  float water=mix(moist,mid.r,.701*mid.a);
  float guard=max(mid.g,pool.g*.726);
  float charge=(pool.b+.619*wide.b)/max(.006,pool.a+.619*wide.a);
  float field=fibreAt(px*.126)-.5,rag=fibreAt(px*.318)-.5;
  float slip=.376*field+.271*rag+.393*(charge-.5);
  float wind=smoothstep(.401,.83,water+.95*slip+.26*(field+.15));
  float size=uReach*(.222+.742*water+.526*wind);
  vec2 pull=texel*size*vec2(1.+slip*.542,slip+.286);
  vec2 slide=texel*size*vec2(-.466-.231*field,.897-.426*rag);
  vec3 paint=vec3(0.),other=vec3(0.);
  float footprint=clamp(log2(max(1.,size))*.737-.217,.013,2.45);
  float ink=0.,clean=0.;
  for(int i=0;i<12;i++){
    float a=2.39996323*float(i);
    float r=(.247+.821*float(i)/11.);
    vec2 q=uv+r*(cos(a)*pull+sin(a)*slide);
    vec4 mask=textureLod(uLife,q,footprint);
    vec4 exact=textureLod(uLife,q,0.);
    vec4 c=textureLod(uPaper,q,0.);
    float z=textureLod(uDepth,q,0.).r;
    float safe=smoothstep(-.00062,.00013,depth-z);
    float front=1.-smoothstep(-.00016,.00057,depth-z);
    float marked=(1.-.913*exact.g)*mix(mask.a,exact.a,.932)*c.a;
    float weight=mix(safe,1.,mid.a)*marked;
    float surround=front*(1.-exact.a)*c.a;
    paint+=c.rgb*weight;
    ink+=weight;
    other+=c.rgb*surround;
    clean+=surround;

  }
  paint/=max(.001,ink);other/=max(.001,clean);
  float fine=1.-smoothstep(.049,.591,wide.a);
  float amount=uAmount*(1.-smoothstep(.207,.89,guard))*(1.-.65*fine);
  float mixIn=smoothstep(.05,3.94,ink);
  float border=smoothstep(.1,5.47,clean);
  if(mid.a>.5){
    // Fibre breaks a continuous tide line. Keep the highest-value dry
    // highlights and a handful of sharp edges, especially near the eye.
    float stir=(.081+.397*water+.179*wind)*mixIn;
    // A pressure shift at the wet edge makes a contact between two
    // differently coloured feathers soften into the body underneath.
    vec2 tuft=uv+texel*vec2(.96*field-.72*rag,rag+.41*field-.69*(charge-.501))*size*.762;
    vec4 part=textureLod(uLife,tuft,0.);
    vec3 swipe=textureLod(uPaper,tuft,0.).rgb;
    float bleed=part.a*(1.-part.g)*smoothstep(.191,.747,water)*.57;
    paint=mix(paint,swipe,bleed);
    vec3 color=mix(here.rgb,paint,stir);
    float dry=1.-smoothstep(.231,.974,water+slip*.72);
    float ridge=smoothstep(.023,.326,1.-pool.a)+.426*smoothstep(.134,.481,1.-wide.a);
    float tone=smoothstep(.19,.86,dot(color,vec3(.233,.647,.12)));
    color*=1.-(vec3(.139,.168,.164)+.105*tone)*ridge*dry;
    float soft=smoothstep(.229,.832,water+slip);
    color=mix(color,other,border*(.376*soft+.418*wind));
    color+=.053*exp(-27.*abs(wide.a-.785+slip*.21))*tone;
    result.rgb=mix(here.rgb,color,amount);
  }else if(ink>.01){
    float bloom=smoothstep(.038,5.38,ink)*smoothstep(.061,.771,water+slip);
    float ridge=exp(-abs(ink-1.98+slip*3.4)*1.89)*smoothstep(.193,1.53,ink);
    float a=amount*((.386+.264*wind)*bloom+.091*ridge)*smoothstep(.011,.153,wide.a);
    result.a=here.a+(1.-here.a)*a;
    result.rgb=mix(here.rgb,paint*(1.-.185*ridge),a/max(.001,result.a));
  }
}
`;
