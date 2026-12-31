"use strict";
// Object-space pigment transport and colour temperature. The study photo
// is never available here. No random numbers are consumed from the scene.
const HiddenColor=(()=>{
  // Ground coverage, exposed water and the static relief share metric coordinates
  // with the movement solver. Movable pebbles read this atlas, they never bake into it.
  function prepare(w,tex){
    const N=208,span=7.6,data=new Uint8Array(N*N*4);
    const foliage=new Float32Array(N*N),mesh=w.green;
    for(let i=0;i<mesh.count*STRIDE;i+=STRIDE*3){
      const k=mesh.data[i+9];
      if(k!==mat.leaf&&k!==mat.grass&&k!==mat.frond&&k!==mat.wood)continue;
      const ix=floor((.5+mesh.data[i]/span)*N),iz=floor((.5+mesh.data[i+2]/span)*N);
      if(ix<0||ix>=N||iz<0||iz>=N)continue;
      foliage[ix+iz*N]+=k===mat.wood?.027:.069;
    }
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){
      const i=x+y*N,X=((x+.5)/N-.5)*span,Z=((y+.5)/N-.5)*span;
      const soil=w.soilAt(X,Z),top=w.collision.sample(X,Z),height=max(soil,top);
      const island=1-smooth(.84,1.01,w.radius(X,Z));
      const pool=w.waterTint?(1-smooth(-.063,.006,height))*island:0;
      const [r,g,b]=w.color(X,Z,soil);
      const veg=1-exp(-foliage[i]),stone=smooth(.02,.085,top-soil);
      const dry=(1-pool)*island;
      const warm=clamp(.39+1.36*(r-b)+.43*(r-g));
      const row=[pool, dry*warm*(1-.58*stone)*(1-.53*veg),dry*clamp(.21+1.54*(g-r)+veg*.77)*(1-.79*stone),(.25+max(height,0))/2.8];
      for(let c=0;c<4;c++)data[i*4+c]=Math.round(255*clamp(row[c]));
    }
    gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.generateMipmap(gl.TEXTURE_2D);gl.bindTexture(gl.TEXTURE_2D,null);gl.activeTexture(gl.TEXTURE0);
  }
  // Keep the branch generator unaltered, including its return value and
  // seed. Recording the envelope after placement keeps wind and clipping in sync.
  function crown(w,name,construct){
    const m=w.canopy,first=m.count;
    const made=construct(),end=m.count;
    if(end>first)(m.envelopes??=[]).push({first,end,name});
    return made;
  }
  function mark(w){
    const m=w.canopy,a=m.data;
    const stats=w.families={};
    if(!(m.envelopes||m.branches||w.shrubWashes?.length))return;
    const notes=m.sprays=new Float32Array(4*m.count);
    for(const {first,end,name} of m.envelopes||[]){
      let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
      for(let j=first*STRIDE;j<end*STRIDE;j+=STRIDE){
        x0=min(x0,a[j]);x1=max(x1,a[j]);
        y0=min(y0,a[j+1]);y1=max(y1,a[j+1]);
        z0=min(z0,a[j+2]);z1=max(z1,a[j+2]);
      }
      const mid=[(x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,3+max(.03,(y1-y0)*.5)];
      for(let i=first;i<end;i++)notes.set(mid,i*4);
      stats[name]=(stats[name]||0)+1;
    }
    // A narrower group takes priority over a large envelope.
    for(const {first,end,inkFamily} of [...(m.branches||[]),...(w.shrubWashes||[])]){
      for(let i=first;i<end;i++)notes.set(inkFamily,i*4);
    }
    w.sprayCount=m.branches?.length||0;
    if(m.branches)m.branches.length=0;
    if(m.envelopes)m.envelopes.length=0;
  }
  const surface=`
// x is overall strength, y varies the shadow, z the transition, w the leaf hue span in degrees.
uniform vec4 uTint;
uniform highp sampler2D uNearColor;
const vec3 photopic=vec3(.2126,.7152,.0722);
vec3 inkLinear(vec3 a){
  return mix(a/12.92,pow((a+.055)/1.055,vec3(2.4)),step(vec3(.04045),a));
}
vec3 inkDisplay(vec3 a){
  return mix(a*12.92,1.055*pow(max(a,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),a));
}
// Match Y of the two colours before changing the hue. Limit the length of
// the chromatic step to the sRGB boundary, then restore out-of-range glints.
vec3 chargeKeepingValue(vec3 paint,vec3 destination,float amount){
  if(amount<.0003)return paint;
  vec3 bounded=clamp(paint,0.,1.);
  vec3 initial=inkLinear(bounded),target=inkLinear(clamp(destination,.003,1.));
  float y=dot(initial,photopic);
  float range=smoothstep(.005,.046,y)*(1.-smoothstep(.51,.89,y));
  vec3 stepC=target*(y/max(.0001,dot(target,photopic)))-initial;
  vec3 room=(1.-initial)/max(stepC,vec3(.00001));
  float scaleC=min(clamp(amount*range,0.,.975),min(room.x,min(room.y,room.z)));
  return paint-bounded+inkDisplay(max(vec3(0.),initial+stepC*scaleC));
}
vec3 pigmentShift(vec3 paint,vec3 shapeNormal,float value,float litFraction,float washShape,bool stone,bool soil){
  float uncovered=smoothstep(-.052,.071,vP.y);
  if(uncovered<.001)return paint;
  // Use the broad shape normal, before bump mapping. The two sampling
  // distances approximate a visible patch of bank in front of that surface.
  vec2 reach=shapeNormal.xz;
  float sideways=length(reach);
  vec2 axis=reach/max(.18,sideways);
  vec2 uv=.5+vP.xz/7.6;
  vec4 nearBy=textureLod(uNearColor,uv+axis*(.184/7.6),1.59);
  vec4 beyond=textureLod(uNearColor,uv+axis*(.482/7.6),2.61);
  float wall=nearBy.a*2.8-.25-vP.y;
  float access=1.-smoothstep(.031,.289,wall);
  vec3 gift=mix(nearBy.rgb,beyond.rgb,.57*access);
  float skyRoom=1.-.57*smoothstep(-.01,.27,wall);
  float h=max(0.,vP.y);
  float down=1.-smoothstep(.03,.88,shapeNormal.y);
  float openSide=smoothstep(.18,.78,sideways);
  float water=smoothstep(.016,.64,gift.r)*exp(-1.78*h)*down*(.53+.75*openSide)*access;
  float bank=smoothstep(.065,.77,gift.g)*(.27+.82*down)*skyRoom;
  float herbs=smoothstep(.16,.76,gift.b);
  // A broad, object-space wash bends round planes. It never follows the
  // camera and cannot create noise when the camera or the sun stops.
  vec2 q=vec2(vLocal.x*.89+vLocal.z*.616,vLocal.y-.29*vLocal.x+.176*vLocal.z);
  vec2 r=vec2(vLocal.z-.38*vLocal.x,vLocal.x+vLocal.y*.74);
  float under=wash(q*2.457+vec2(.21,.47)*wash(r*3.2));
  float warmIsland=smoothstep(.23,.78,.77*under+.23*wash(r*3.71+.41));
  float push=clamp(.74*warmIsland+.26*washShape,0.,1.);
  float face=dot(shapeNormal,uLight);
  // The turning form and a cast penumbra are separate sources of transition.
  float form=smoothstep(-.225,.32,face)*(1.-smoothstep(.32,.835,face))*(.21+.79*litFraction);
  float partial=4.*litFraction*(1.-litFraction)*smoothstep(-.08,.63,face);
  float bridges=max(form,partial*.73);
  float dark=1.-smoothstep(.215,.642,value);
  float cavity=mix(.63,1.,skyRoom)*smoothstep(.068,.244,dot(paint,photopic));
  float edge=smoothstep(.078,.615,shapeNormal.y);
  float amount=stone?.491:soil?.431:.285;
  amount*=mix(.73,1.07,smoothstep(.32,.71,.46*washShape+.54*under));
  // Indigo sky, low jade bounce, soft raw sienna, and the warm paper
  // showing between the two washes. Reduce skylight as the sun sets.
  vec3 sky=mix(vec3(.388,.399,.516),vec3(.446,.405,.528),uEvening);
  vec3 reflected=mix(vec3(.246,.431,.408),vec3(.27,.389,.406),uEvening);
  vec3 earth=mix(vec3(.579,.416,.308),vec3(.62,.359,.262),uEvening);
  vec3 green=mix(vec3(.391,.461,.293),vec3(.474,.412,.265),uEvening);
  vec3 air=mix(sky,vec3(.532,.431,.427),(.556*push+.21*edge)*mix(1.,.61,uEvening));
  vec3 dry=mix(earth,green,herbs*.63);
  vec3 pool=mix(air,dry,clamp(bank*(.481+.701*push),0.,.95));
  float offset = wash(3.34*r + vec2(1.63,.52)*under);
  float lobes = smoothstep(.14,.82,.55*offset+.32*push+.13*washShape);
  float side=clamp(water*(.51+.714*lobes)+water*.12,0.,.913);
  // An intervening ledge screens the blue-green reflection. A low source
  // only carries through a few planes with the right open angle.
  side*=mix(.81,1.,access)*mix(.71,1.,lobes);
  pool=mix(pool,reflected,side);
  if(soil)pool=mix(air,green,clamp(.154+.57*push+.21*herbs,0.,1.));
  // Keep contact shadows and material details. Only chroma is placed
  // in broad groups, so veins, stone marks and scratches stay visible.
  vec3 result=chargeKeepingValue(paint,pool,amount*dark*cavity*uncovered*uTint.x*uTint.y);
  vec3 warm=mix(vec3(.66,.508,.355),vec3(.685,.411,.318),uEvening);
  vec3 turn=mix(mix(sky,reflected,side*.83),warm,smoothstep(.216,.69,push+.132*edge));
  float thin=(.41+.59*abs(push-.5)*2.)*bridges;
  return chargeKeepingValue(result,turn,(stone?.327:.405)*thin*uncovered*uTint.x*uTint.z);
}
vec3 hueWash(float degrees,float saturation){
  vec3 hue=abs(mod(vec3(0.,4.,2.)+degrees/60.,6.)-3.)-1.;
  return mix(vec3(1.),clamp(hue,0.,1.),saturation)*.68;
}
// The pigment family comes from the authored colour. Warm moves toward
// yellow-orange and cool toward blue. Near greys respond only weakly.
vec2 hueSat(vec3 ink){
  float top=max(ink.r,max(ink.g,ink.b)),delta=max(.00001,top-min(ink.r,min(ink.g,ink.b)));
  float angle=top==ink.r?(ink.g-ink.b)/delta:top==ink.g?2.+(ink.b-ink.r)/delta:4.+(ink.r-ink.g)/delta;
  return vec2(mod(60.*angle+360.,360.),delta/max(.001,top));
}
vec3 crownFamily(vec3 paint,float radius,float mass,float vis,float depth,float recede){
  bool tagged=radius>.0;
  vec3 d=tagged?(vLocal-vSpray.xyz)/radius:vLocal;
  float farWash=max(recede,1.-smoothstep(.046,.194,max(radius,.033)/uExtent.y));
  vec2 q=tagged?vSpray.xz*.697+.397*d.xz+d.y*vec2(.236,-.297)
    :vec2(.93*vLocal.x+.43*vLocal.z,.29*vLocal.x-.38*vLocal.z+vLocal.y)*1.31;
  float lobe=wash(q+.214*wash(1.91*q.yx+.43));
  float elevation=tagged?d.y:.26*(smoothstep(.04,1.15,vLocal.y)-.54);
  float face=tagged?clamp(dot(d.xz,uLight.xz),-1.3,1.3):0.;
  float exposed=(mass-.512)*.611+(vis-.54)*.34-.27*depth;
  float body=.926*elevation+.322*face+1.46*(lobe-.5)+exposed*mix(.84,.332,farWash);
  float swing=2.*smoothstep(-.972,.904,body)-1.;
  // One patch of canopy changes as a group. Fine variation dissolves with distance.
  swing=clamp(swing+(wash(q*4.217)-.5)*.116*(1.-farWash),-1.,1.);
  vec2 hs=hueSat(clamp(vCol,vec3(.001),vec3(1.)));
  float follows=smoothstep(.033,.199,hs.y);
  float signWarm=clamp(sin(radians(47.-hs.x))*2.25,-1.,1.);
  float hue=hs.x+signWarm*(swing*.5*uTint.w+4.*uEvening);
  float sat=clamp(hs.y*.903,.132,.679)*(1.-.269*farWash);
  float weight=(tagged?.704:.226)*(.635+.365*abs(swing))*follows*smoothstep(0.,12.,uTint.w);
  return chargeKeepingValue(paint,hueWash(hue,sat),weight*uTint.x);
}
vec3 canopyTemperature(vec3 paint,bool bamboo,float mass,float vis,float depth,float recede){
  if(uTint.w<.01)return paint;
  float onset=smoothstep(0.,14.,uTint.w);
  if(vSpray.w>3.)return crownFamily(paint,vSpray.w-3.,mass,vis,depth,recede);
  if(bamboo&&vSpray.w< -2.){
    if(vCol.g<vCol.r*.98||vCol.b>vCol.g)
      return crownFamily(paint,-vSpray.w-2.,mass,vis,depth,recede);
    // A distant shrub is one wash with a few interlocking colour shapes.
    // Work in the plant's own envelope. A low shrub on a hill still has
    // a warm crown and a cooler underside, even when the camera rotates.
    float halfRise=-vSpray.w-2.;
    vec3 d=(vLocal-vSpray.xyz)/halfRise;
    float distanceWash=max(recede,1.-smoothstep(.066,.193,halfRise/uExtent.y));
    vec2 puddle=d.xz*vec2(.367,.412)+d.y*vec2(.229,-.286)+vSpray.xz;
    float islands=wash(puddle+.243*wash(puddle.yx*1.83+vSpray.zy));
    float side=dot(d.xz,uLight.xz);
    float form=d.y*1.067+side*.351+.977*(islands-.5);
    float within=mix(.25,.058,distanceWash)*((mass-.5)+.37*(vis-.5));
    float turn=smoothstep(-.797,.806,form+within);
    float angle=130.-uTint.w*(turn-.5)-4.*uEvening;
    float sat=mix(.417,.294,distanceWash)-.027*uEvening;
    vec3 pool=hueWash(angle,sat);
    float weight=mix(.691,.787,distanceWash)*mix(.791,1.,abs(turn*2.-1.));
    return chargeKeepingValue(paint,pool,weight*uTint.x*onset);
  }
  bool recorded=bamboo&&dot(vSpray.xz,vSpray.xz)>.45;
  if(!recorded)return crownFamily(paint,0.,mass,vis,depth,recede);
  // The sign of the shift belongs to the side shoot, not each vertex or
  // individual leaf. Blade variation is restricted to a small wet-on-wet drift.
  float high=vSpray.y;
  vec2 q=vec2(.93*vLocal.x+.43*vLocal.z,.29*vLocal.x-.38*vLocal.z+vLocal.y);
  float pool=wash(q*1.31+.203*wash(q.yx*1.92));
  float sprayTint=vSpray.w;
  float face=dot(vSpray.xz,uLight.xz);
  float band=(high-.553)*1.963+face*.456+sprayTint*.297+(pool-.5)*.684;
  // Shade can cool the interior, and sunlight can warm the exposed ends.
  float facing=(mass-.512)*.554+(vis-.54)*.28-.25*depth;
  float reach=clamp(1.132*band+facing,-1.,1.);
  float remote=max(recede,smoothstep(1.46,3.12,uExtent.y));
  float fine=(wash(q*6.1)-.5)*(1.-remote)*.084;
  float variation=clamp(reach+fine,-1.,1.);
  float familyBase=mix(135.,105.,smoothstep(.03,.91,high));
  float greenHue=familyBase-variation*uTint.w*.5-uEvening*5.;
  float saturation=(.30+.134*abs(reach)+.031*high)*(1.-.168*recede);
  vec3 destination=hueWash(greenHue,saturation);
  float intent=.763;
  float strength=intent*mix(mix(.48,.702,remote),1.,abs(reach))*(1.-.097*recede)*uTint.x*onset;
  return chargeKeepingValue(paint,destination,strength);
}
`;
  return {prepare,surface,crown,mark};
})();

const defaultChroma=Object.freeze({enabled:true,strength:1,shadow:true,transition:true,foliage:true,span:38});
const InkProof={
  ...defaultChroma,mode:"paint",divider:.5,gray:false,
  configure(recipe={}){
    this.mode="paint";this.divider=.5;this.gray=false;
    return this.set({...defaultChroma,...recipe});
  },
  set(values={}){
    if(typeof values.enabled==="boolean")this.mode=values.enabled?"paint":"base";
    if(["split","paint","base"].includes(values.mode))this.mode=values.mode;
    this.enabled=this.mode!=="base";
    for(const key of ["shadow","transition","foliage","gray"])if(typeof values[key]==="boolean")this[key]=values[key];
    if(Number.isFinite(values.divider))this.divider=clamp(values.divider,.05,.95);
    if(Number.isFinite(values.strength))this.strength=clamp(values.strength,0,1.6);
    if(Number.isFinite(values.span))this.span=Math.round(clamp(values.span,0,60));
    return this.state();
  },
  recipe(){return Object.fromEntries(Object.keys(defaultChroma).map(k=>[k,this[k]]));},
  state(){return {...this.recipe(),mode:this.mode,divider:this.divider,gray:this.gray};},
  tone(){return [this.strength,+this.shadow,+this.transition,this.foliage?this.span:0];},
  sheet:`#version 300 es
precision highp float;
uniform highp sampler2D uLeft,uRight;
uniform vec2 uPanel;
layout(location=0) out vec4 fragment;
void main(){
  ivec2 px=ivec2(gl_FragCoord.xy);
  vec3 c=gl_FragCoord.x<uPanel.x?texelFetch(uLeft,px,0).rgb:texelFetch(uRight,px,0).rgb;
  if(uPanel.y>.5){
    vec3 lin=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(vec3(.04045),c));
    float y=dot(lin,vec3(.2126,.7152,.0722));
    c=vec3(y<.0031308?y*12.92:1.055*pow(y,1./2.4)-.055);
  }
  fragment=vec4(c,1.);
}`
};
