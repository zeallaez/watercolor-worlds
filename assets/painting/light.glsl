// Coloured shadow glazing. All colour differences are relative to the same
// value group. A dark in open air and a dark under a canopy will not match.
uniform highp sampler3D uRoom;
uniform highp sampler2D uBlockers;
uniform vec3 uCell,uZenith,uTwilight;
uniform float uTint;
const vec3 eyeY=vec3(.223,.701,.076);
vec3 dye(vec3 c){return c-dot(c,eyeY);}
float castLight(vec3 p,vec3 n){
  float direct=visibility(p,n);
  if(uTint<.001)return direct;
  vec3 q=p-uSunCenter;
  vec2 uv=vec2(dot(q,uAcross),dot(q,uVertical))*(.5/4.85)+.5;
  if(any(lessThan(uv,vec2(.012)))||any(greaterThan(uv,vec2(.988))))return direct;
  float z=.5-dot(q,uLight)*.05-.00057-.00083*(1.-max(dot(n,uLight),.0));
  // Near occluders leave a contact edge. Look for a distant blocker on both
  // sides, including from the light side of the edge, to soften only that edge.
  vec2 off=vec2(.00312,.00142);
  vec2 other=vec2(-off.y,off.x);
  float nearZ=texture(uBlockers,uv).r;
  float z1=min(texture(uBlockers,uv+off).r,texture(uBlockers,uv-off).r);
  float z2=min(texture(uBlockers,uv+other).r,texture(uBlockers,uv-other).r);
  float gap=max(0.,(z-min(nearZ,min(z1,z2)))*20.);
  if(gap<.085||dot(n,uLight)<.012)return direct;
  float t=smoothstep(.085,1.86,gap);
  float bleed=wash(vec2(.82*p.x+1.43*p.z,1.85*p.y-.98*p.z));
  vec2 a=off*(.37+1.23*t)*(.72+.61*bleed)*(.88+.32*uEvening);
  vec2 b=vec2(-a.y,a.x);
  float center=texture(uShadow,vec3(uv,z));
  float wide=.18*center;
  float biasA=dot(n,uAcross)*9.70*.05/max(.36,dot(n,uLight));
  float biasB=dot(n,uVertical)*9.70*.05/max(.36,dot(n,uLight));
  vec3 delta=vec3(a,dot(vec2(biasA,biasB),a));
  vec3 ortho=vec3(b,dot(vec2(biasA,biasB),b));
  vec3 c=vec3(uv,z);
  wide+=.129*(texture(uShadow,c+delta)+texture(uShadow,c-delta)+texture(uShadow,c+ortho)+texture(uShadow,c-ortho));
  wide+=.076*(texture(uShadow,c+.78*(delta+ortho))+texture(uShadow,c+.78*(delta-ortho))
             +texture(uShadow,c-.78*(delta+ortho))+texture(uShadow,c-.78*(delta-ortho)));
  if(uGrove==1)wide*=sunThroughCrown(uv,.5-dot(q,uLight)*.05-.00024);
  return mix(direct,wide,(.08+.76*sqrt(t))*min(1.,uTint));
}
vec3 wetShadow(vec3 old,vec3 support,vec3 n,vec3 p,float light,float sun,float amount){
  float dark=1.-smoothstep(.16,.894,light);
  float blocked=1.-sun;
  float cover=clamp(max(dark,.84*blocked)*amount,0.,1.);
  if(cover<.002||uTint<=.0)return old;
  // The broad pass on wet paper is sampled at the same place even if the camera rotates.
  vec3 origin=vec3(.5,.5,8./56.);
  vec3 dir=normalize(n+.00001);
  vec3 place=origin+(p+.145*dir).xzy*uCell;
  vec4 nearPaint=textureLod(uRoom,place,.54);
  vec4 room=textureLod(uRoom,origin+(p+.286*dir).xzy*uCell,1.795);
  float current=wash(vec2(p.x*.94-p.z*.78,p.y*1.357+.871*p.z));
  float pool=wash(vec2(2.61*p.z+2.81*p.x,2.82*p.y-.93*p.x)+.57*current);
  vec4 bed=mix(nearPaint,room,.213+.42*current);
  float sky=clamp(bed.a*(.594+.409*dir.y)+.083,0.,1.);
  float contact=smoothstep(.14,.823,room.a-nearPaint.a);
  float reflected=clamp(bed.g*1.82,0.,1.)*(.794-.39*dir.y);
  float warm=clamp(.886-sky+.13*pool,0.,1.);
  vec2 rb=(bed.rb-vec2(.502))*.843;
  rb/=1.+3.91*length(rb);
  vec3 echo=vec3(rb.x,-(.223*rb.x+.076*rb.y)/.701,rb.y);
  vec3 skylight=mix(uZenith,uTwilight,uEvening);
  vec3 violet=dye(mix(vec3(.445,.362,.695),vec3(.373,.256,.598),uEvening));
  vec3 amber=dye(mix(vec3(.857,.604,.397),vec3(1.,.511,.292),uEvening));
  vec3 water=dye(mix(vec3(.179,.663,.72),vec3(.214,.54,.694),uEvening));
  float y=dot(eyeY,old);
  // Transparent base wash, then two connected charges of pigment. Preserve
  // local material differences when the very same shadow crosses two surfaces.
  vec3 same=mix(old,vec3(y)+dye(support)*.79,.172);
  vec3 veil=mix(violet,dye(skylight),smoothstep(.19,.94,sky));
  float stagger=.37+.38*current+.25*pool;
  vec3 hue=veil*(.344+.116*sky+.166*stagger)
         +echo*(.601+.272*warm)*(.65+.497*stagger)
         +amber*warm*(.124+.094*uEvening)*(.95-.68*reflected)
         +water*reflected*(.348+.187*pool);
  float grade=.914+.101*sky+.072*reflected-.152*contact-.136*pow(1.-bed.a,2.);
  float bloom=.6+.4*smoothstep(.135,.732,stagger);
  vec3 outWash=same*grade+hue*bloom*(.158+.828*y);
  outWash+=vec3(.033,.038,.045)*reflected*(.51+.49*pool);
  // A very small, broken line of pigment settles just inside the terminator.
  float seam=(1.-smoothstep(.096,.329,abs(sun-.254)))*smoothstep(.413,.78,pool);
  outWash-=seam*vec3(.029,.031,.017);
  return mix(old,clamp(outWash,.0,1.1),clamp(uTint*cover,0.,1.));
}
