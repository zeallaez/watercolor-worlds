  // Materials 50..60 are portable extensions to the original drawing pass.
  // All capillary fronts are evaluated on the surface before view projection.
  if(k>=50 && k<=60){
    if(k==57){
      float h=vEdge;
      float curl=.5+.5*sin(14.*h-uTime*1.38+uMotion.x);
      float vapor=wash(vec2(5.*p.x+2.78*p.z,6.5*h-.73*uTime)+uMotion.x*.14);
      float amount=sin(3.14159265*h)*(.046+.046*curl+.065*vapor)*pow(abs(dot(n,uView)),.59);
      vec3 steam=mix(vec3(.99,.964,.921),c,.747*smoothstep(.17,.76,h));
      outColor=vec4(steam,clamp(amount,0.,.16));return;
    }
    float sun=castLight(vP,n);
    vec3 paper=vec3(.986,.964,.916);
    vec3 cool=vec3(.467,.454,.548);
    vec3 amber=vec3(.965,.72,.441);
    float wide=wash(vec2(p.x*1.61+p.y*.697,p.y*1.883+p.z*1.47));
    float mid=wash(vec2(p.x*5.71-p.z*3.29,p.y*6.6+p.z*3.81)+.418*wide);
    float tooth=wash(p.xy*77.+p.z*vec2(32.,51.));
    if(k==55 || k==56){
      if(vEdge>1.12)discard;
      vec2 uv=p.xz*vec2(.56,4.81);
      float strip=wash(uv+vec2(.0,.108*mid));
      float under=wash(uv*vec2(3.,5.1)+vec2(.0,.148*mid));
      float deposit=wash(uv*vec2(1.7,18.)+.137*mid);
      float pith=vEdge+.13*(wide-.5)+.14*(strip-.5)+.076*(mid-.5)+.037*(tooth-.5);
      float opacity=(1.-smoothstep(.56,1.015,pith));
      vec3 spread=vec3(.058*(mid-.5)+.019*(deposit-.5),0.,.073*(strip-.5)+.024*(under-.5));
      float shadow=.30*(1.-sun);
      for(int j=0;j<5;++j){
        float a=float(j)*1.256637;
        vec3 q=vP+spread+vec3(cos(a),0.,sin(a))*(.045+.053*under);
        shadow+=.14*(1.-visibility(q,n));
      }
      shadow*=.78+.16*mid+.12*under;
      vec3 table=mix(vec3(.872,.616,.373),paper,.48+.28*strip+.15*under);
      table+=ink(uv*.24,0)*.14+(deposit-.5)*.069;
      float dry=smoothstep(.55,.81,under)*smoothstep(.58,.79,pith);
      vec3 base=k==56?paper:table;
      base=mix(base,cool,.563*shadow);
      base=mix(base,vec3(.91,.815,.768)*base,.43*uEvening);
      base=wetShadow(base,k==56?paper:table,n,vP,1.-shadow,1.-shadow,1.);
      float show=k==56?.018+.98*shadow:.71+.21*shadow-.39*dry;
      outColor=vec4(base,opacity*show);return;
    }
    vec3 weights=abs(normalize(vPaperNormal+.00001));weights*=weights;
    vec4 br=stipple(p*.66+vec3(.033*wide),weights,k==52?3:1);
    float tintField=.63*wide+.31*mid+.06*tooth;
    float edge=tintField+.27*(br.g-.03)+.058*tooth;
    float bloom=1.-smoothstep(.004,.037,abs(edge-.561));
    float exposed=dot(n,uLight);
    float light=mix(smoothstep(-.32,.46,exposed),smoothstep(.25,.93,exposed),.33)*(.263+.737*sun);
    float dry=smoothstep(.56,.863,mid+.069*tooth)*smoothstep(.147,.63,exposed);
    float rim=pow(1.-clamp(abs(dot(n,uView)),0.,1.),2.8);
    float blur=.46*wide+.54*mid;
    float skip=smoothstep(.27,.52,blur);
    float damp=.35+.61*skip;
    vec3 halfTone=mix(c,cool,.213*(1.-light))*(.961+.097*tintField)+.12*br.rgb;
    vec3 shadow=halfTone*vec3(.747,.784,.878);
    vec3 bright=mix(halfTone,paper,.061+.176*dry);
    vec3 col=mix(shadow,bright,light);
    vec3 reflected=reflect(-uView,n);
    float highlight=pow(max(0.,dot(reflected,uLight)),23.);
    if(k==50){
      // A glaze is a pale transparent wash, with broken hard edges only in light.
      col=mix(col,paper,.156+.091*light);
      col=mix(col,vec3(.514,.61,.471),.22*smoothstep(.44,.6,edge)*(.79-.592*light));
      col=mix(col,paper,(.67*highlight+.118*dry+.284*rim*light)*(.54+.45*skip));
      col+=vec3(.081,.034,-.012)*light;
    }
    if(k==51){
      float reflectedPaper=smoothstep(.31,.67,.37+.19*reflected.y+.327*sin(5.8*reflected.x+1.7*reflected.z+1.)+.36*(wide-.5));
      vec3 steel=mix(vec3(.275,.24,.28),vec3(.985,.88,.704),reflectedPaper);
      steel=mix(steel,vec3(.454,.478,.634),.389*mid);
      col=mix(col,steel,.716+.182*light);
      col=mix(col,paper,.83*smoothstep(.953,.991,dot(reflected,normalize(vec3(-.7,.61,-.313)))));
      col=mix(col,paper,min(.947,highlight*.98+rim*.431*skip+light*.099));
    }
    if(k==52){
      float arc=wash(p.xz*vec2(2.9,1.45)+.02*vec2(sin(uTime*.79),cos(uTime)));
      col=mix(c*vec3(.484,.427,.475),c*vec3(1.08,.964,.812),.152+.486*arc+.281*light);
      col=mix(col,vec3(.22,.123,.131),.26*(1.-mid));
      col=mix(col,amber,.075*light*skip);
      col=mix(col,paper,.291*highlight+.057*dry);
    }
    if(k==54)col=mix(col,paper,.433);
    if(k==58){
      // The lime holds a transparent first wash. As it dries, a few
      // connected trails of exposed masonry remain near the lower lip.
      float frost=wash(vec2(p.x*6.+p.z*5.7,p.y*4.36)+.316*wide);
      float fleck=wash(p.xy*18.4+p.z*15.7+vec2(frost*.369,.15*mid));
      float run=wash(vec2(p.x*31.+p.z*28.6,p.y*4.4)+frost*.288);
      float bleedField=.293*wide+.29*frost+.194*fleck+.14*run+.083*tooth;
      float salt=smoothstep(.589,.757,bleedField);
      float tidemark=1.-smoothstep(.008,.041,abs(bleedField-.641));
      vec3 wash0=mix(c*vec3(.594,.659,.803),c*vec3(1.126,1.064,.957),light);
      wash0=mix(wash0,vec3(.596,.378,.239),.432*salt);
      col=mix(wash0,col,.26)+(run-.5)*.056-.064*tidemark;
      col=mix(col,vec3(.824,.656,.433),.116*light*smoothstep(.376,.668,run));
    }
    if(k==59||k==60){
      vec3 sky=mix(vec3(.546,.712,.798),vec3(.808,.592,.482),uEvening);
      float window=smoothstep(.197,.693,.47+.45*reflected.y+.121*sin(7.94*reflected.x+.361*mid));
      vec3 polished=mix(c*.42,sky,.211+.64*window);
      polished+=.141*highlight+.107*dry;
      col=mix(col,polished,.731);
      if(k==60){
        float spark=.5+.5*cos(uTime*.374+1.71*reflected.x);
        float t=clamp(.21+.12*spark+.882*uEvening,0.,1.);
        col=mix(col,mix(vec3(1.,.678,.269),vec3(1.123,1.027,.743),.68*window+.16*spark),t);
      }
    }
    if(k==53)col=mix(lit(c,light),col,.41+.32*skip);
    col+=.053*(tooth-.5)+.046*(mid-.5)+.024*(wide-.5);
    col-=vec3(.076,.085,.079)*bloom*damp*(1.-.78*dry);
    col-=vec3(.089,.109,.145)*rim*(.209+.791*skip);
    col=mix(col,col*vec3(.874,.748,.756)+vec3(.157,.068,.024)*light,uEvening);
    if(k!=60)col=wetShadow(col,c,n,vP,light,sun,k==51?.36:k==52?.46:1.);
    else col+=uEvening*vec3(.188,.143,.059);
    outColor=vec4(lampWash(col,n,vP,-1.),1.);return;
  }
