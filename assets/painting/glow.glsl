// Small local lights: limited radius and a diffuse lobe on each receiving
// surface. The vertical glints are carried by the same normals as the stream.
uniform int uHaloCount;
uniform vec4 uHaloAt[8],uHaloDye[8];
vec3 lampWash(vec3 v,vec3 n,vec3 p,float line){
  for(int i=0;i<8;i++){
    if(i>=uHaloCount)break;
    vec3 delta=uHaloAt[i].xyz-p;
    float r=uHaloAt[i].w;
    float d=length(delta);
    vec3 aim=delta/max(d,.001);
    float facing=max(0.,dot(n,aim));
    float lobe=1.-smoothstep(.08,r,d);
    float intensity=(.24+.76*facing)*lobe*lobe;
    if(line>=0.){
      vec3 halfVec=normalize(aim+uView);
      float spec=pow(max(.0,dot(halfVec,n)),26.);
      intensity+=spec*(.21+2.47*line)*(1.-smoothstep(.2,1.85*r,d));
    }
    v+=uHaloDye[i].rgb*uHaloDye[i].a*intensity*(1.-clamp(v*.81,.0,.9));
  }
  return v;
}
