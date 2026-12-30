"use strict";

// Callosciurus erythraeus. The guard hairs on the tail point out from
// the spine then bend towards the tip. The dry broken edge is geometry
// on both sides, including at grazing angles, with a narrower core.
function brushTail(mesh) {
  const knots=[[0,0,.017],[-.118,.014,.051],[-.203,.096,.087],[-.226,.261,.104],
    [-.279,.422,.111],[-.391,.534,.103],[-.527,.571,.079],[-.655,.568,.048],[-.762,.516,.002]];
  function point(t,a,r) {
    const [x,y,width]=fair(knots,t),b=fair(knots,t-.003),e=fair(knots,t+.003);
    const n=normalize([e[1]-b[1],b[0]-e[0],0]);
    const radial=add(scale(n,cos(a)),[0,0,sin(a)*.849]);
    const p=add([x,y,.045*sin(Math.PI*t)],scale(radial,max(.0002,width)*r));
    return {p,n:normalize(radial)};
  }
  function shade(t,a){
    const dark=tint("69504a","776553",smooth(.15,.39,t));
    const c=tint(dark,"aa9e86",smooth(.691,1,t));
    return tone(c,.933+.091*cos(15.*a-.71*t)+.061*cos(t*31.+a*3.));
  }
  surface(mesh,31,40,(u,t)=>{
    const a=u*TAU;
    return {...point(t,a,.862),c:shade(t,a),aux:washUV(u,t),flex:.21*t*t};
  },mat.fur,true);
  const random=randomSequence(93875);
  for(let i=0;i<897;i++){
    const t=random()*.913+.025,a=TAU*random();
    const width=.013+random()*.077;
    const end=min(.911+.084*random(),t+.051+random()*.093);
    const bend=(random()-.5)*.35,offset=.997+random()*.406;
    const c=tint(shade(t,a),random()>.557?"eed5a7":"322e2a",.121+random()*.48);
    const block=(u,h,size,brightness)=>{
      const f=mix(t,end,u),streak=a+u*bend+h*width;
      const {p,n}=point(f,streak,size);
      return [p,n,tone(c,brightness),mat.fur,.21*f*f,washUV(.5+.47*h,u)];
    };
    const root=block(0.,0,.7,.65),l=block(.42,-1,offset,.951),r=block(.42,1,offset,.924);
    const tip=block(1.,0,offset*(1.07+.197*random()),1.171);
    for(const v of [root,l,r,l,tip,r])mesh.vertex(...v);
  }
}

function redBelliedSquirrel(w,knot,wood,s){
  const [x,,z]=knot.p;
  const bark=walkingSurface(w,x-.234,z-.11,x+.234,z+.11,[wood]);
  const seat=[x,bark(x,z),z],axis=heading(-Math.atan2(knot.dir[2],knot.dir[0]));
  const base=setPart(w.actor(seat),seat,axis,s);
  const body=w.actor(seat),head=w.actor(seat),tail=w.actor(seat),seed=w.actor(seat);
  const fur="746553",muzzle="a3927a";
  contour(body.mesh,[
    [-.239,.143,.142,.002],[-.216,.244,.077,.085],[-.171,.33,.036,.126],[-.095,.397,.002,.151],
    [-.01,.444,.054,.149],[.093,.453,.129,.143],[.167,.391,.191,.119],[.19,.284,.266,.019]],
    (x,y,z,h,t,u)=>{
      const warm=smooth(-.11,-.54,h+.074*sin(39.*x+u*33.)+.31*smooth(.01,-.138,x));
      const c=tint(tint("6e6053","615b51",smooth(-.22,.01,x)),"bb5125",warm);
      return tone(c,1.+.108*h+.067*cos(t*17.+u*12.));
    },mat.fur);
  const mask=contour(head.mesh,[
    [-.126,.008,.007,.002],[-.106,.075,-.061,.081],[-.071,.116,-.086,.11],
    [-.014,.136,-.113,.125],[.054,.121,-.128,.114],[.109,.083,-.121,.096],
    [.152,.026,-.098,.068],[.19,-.029,-.086,.042],[.207,-.056,-.062,.015]],
    (x,y,z,h)=>{
      const cheek=tint(fur,"8b7863",smooth(.001,.146,x));
      const pale=smooth(.057,.164,x)*smooth(.28,-.708,h);
      return tone(tint(cheek,muzzle,pale),1+.087*sin(y*25.+x*4.));
    },mat.fur,38,46);
  const eyes=flightEyes(w,head,[.084,.044,mask(.084,.044)],.0239,"baa78b","2c241e","38251f");
  const hm=head.mesh;
  ellipsoid(hm,[.197,-.052,0],[.022,.018,.028],"493438",mat.horn,0,20,12);
  for(const sign of [-1,1]){
    const ear=[-.047,.087,sign*.082];
    // The ears on this species have a low rounded rim and a dark concha.
    surface(hm,26,10,(u,t)=>{
      const a=TAU*u,lip=sin(t*Math.PI);
      const p=shift(ear,t*(.032*cos(a)-.011)+lip*.013,.055*t*sin(a)+.012,
        sign*(.014+.026*t+.015*lip-.015*t*cos(a)));
      const c=tint("4e3831","b2987b",smooth(.37,.907,t));
      return {p,c,aux:washUV(u,t)};
    },mat.fur,true);
    ellipsoid(hm,shift(ear,-.009,.008,.016*sign),[.037,.053,.019],"73604b",mat.fur,.3*sign,18,13);
    ellipsoid(hm,[.212,-.051,.012*sign],[.005,.005,.006],"20191a",mat.horn,0,10,7);
    const lip=[[.112,-.098,.054*sign],[.149,-.095,.044*sign],[.178,-.088,.029*sign],[.196,-.077,.002*sign]];
    line(hm,lip,[.001,.003,.004,.001],"49312a",mat.horn,5);
    for(let j=0;j<7;j++){
      const p=[.15+.006*sin(j),-.046-.006*j,sign*.064];
      const q=shift(p,.092-.031*j,.052-.012*j,.17*sign);
      const b=shift(blend3(p,q,.49),.034,.009,.019*sign);
      line(hm,quadraticBezier(p,b,q,6),[.00142,.00132,.00129,.00118,.00102,.00071,.00034],
        j%3===1?"d1c2a6":"533e30",mat.horn,4);
    }
  }
  brushTail(tail.mesh);
  const feet=[],fore=[];
  for(const sign of [-1,1]){
    const far=sign*.061;
    // Measure the contact surface on the actual ridged branch, including
    // its changing slope and taper, before bending the toes around it.
    const pad=(u,h,d)=>{
      // The tips approach the outside edge but must never sample the
      // ground far below a tapering branch.
      for(let i=0;i<7;i++){
        const p=localPoint(base,[u,0,d]);
        const y=bark(p[0],p[2]);
        if(y>knot.p[1]-.026)return [u,(y-seat[1])/s+h,d];
        d*=.866;
      }
      throw Error("No bark below rear paw");
    };
    const heel=pad(-.091,.022,far),toe=pad(.042,.015,sign*.046);
    feet.push(localPoint(base,heel),localPoint(base,toe));
    line(base.mesh,[heel,pad(-.039,.048,far),toe],[.024,.031,.022],"685442",mat.fur,14);
    for(let j=0;j<5;j++){
      const d=sign*(.028+j*.0086);
      const end=.151+.032*cos(1.68-j*.923);
      const digits=[toe,pad(.061,.014,d),pad(end-.012,.012,d),pad(end,.006,d),pad(end+.007,-.001,d)];
      line(base.mesh,digits,[.008,.008,.006,.003,.00079],"3c332c",mat.horn,6);
    }
    const haunch=[[-.199,.164,.163,.003],[-.174,.24,.085,.051],[-.102,.298,.063,.085],
      [-.014,.262,.051,.09],[.014,.191,.076,.066],[.026,.141,.093,.036],[.031,.119,.118,.001]];
    surface(base.mesh,29,24,(u,t)=>{
      const [x,top,bottom,r]=fair(haunch,t),a=TAU*u;
      const y=mix(bottom,top,.5+.5*cos(a));
      const z=sign*(.1-.018*cos(a)-.024*t-.024*t*t-r*sin(a));
      const c=tint("413c36","61574d",smooth(.029,.193,y));
      return {p:[x,y,z],c,aux:washUV(u,t)};
    },mat.fur,true);
    line(base.mesh,[pad(-.065,.078,sign*.079),pad(-.033,.052,sign*.078),toe],
      [.04,.023,.009],"5a5246",mat.fur,12);
    const upper=movingLimb(w,[.023,.046,.059,.058,.042,.027],"63564a",mat.fur);
    const arm=movingLimb(w,[.028,.044,.038,.031,.022,.014],"705e49",mat.fur);
    const palm=shift(ORIGIN,-.007,-.002,.046*sign);
    ellipsoid(seed.mesh,palm,[.036,.025,.019],"635449",mat.fur,0,15,10);
    for(let j=0;j<4;j++){
      const h=(j-1.53)*.011;
      line(seed.mesh,[shift(palm,0,h,0),[.021,h,.044*sign],[.042,h+.006,.033*sign],[.049,h+.013,.014*sign]],
        [.009,.007,.0051,.0016],"4e4138",mat.horn,7);
    }
    fore.push({upper,arm,palm,sign});
  }
  pineCone({green:seed.mesh},[-.021,.081,0],.068);
  const rig=w.animal={species:"squirrel",body,head,feet,tail,seed};
  base.animate=(a,t,age)=>{
    const v=t%9.66;
    const alert=max(easeCycle(age,0,.19,.383,1.03),easeCycle(v,2.31,.228,1.02,.541),easeCycle(v,7.241,.41,.467,.349));
    const feed=easeCycle(v,.133,.381,1.22,.372)+easeCycle(v,4.09,.251,2.034,.517)+easeCycle(v,8.612,.28,.354,.403);
    const nibble=feed*(.55*sin(27.31*t)+.45*cos(36.4*t));
    const look=timedCurve(v,[[0,-.11],[2.31,-.08],[2.61,-.821],[3.17,-.812],[3.36,-.337],[3.91,-.113],[7.21,-.098],[7.57,.36],[8.15,.31],[8.51,-.08],[9.66,-.11]]);
    const curl=sin(2.731*t)*.031+.133*alert;
    const turn=look-.237*easeCycle(age,.045,.17,.376,.659);
    const lift=.166*alert-.085*feed+.013*sin(t*4.223);
    followPart(body,base,[0,.019,0],heading(.067*turn,lift),[1,1+.013*cos(t*4.52),1]);
    const skull=[.171+.025*feed-.042*alert,.402+.066*alert-.035*feed+.009*nibble,-.043*turn];
    const bow=-.189-.163*feed+.184*alert+.042*nibble+.019*sin(t*3.493);
    followPart(head,base,skull,heading(turn,bow,.076*turn));
    eyes(eyelid(t,.136));
    const mouth=localPoint(head,[.181,-.101,0]);
    const present=localPoint(base,[.281,.238-.017*alert,.009-.012*turn]);
    const contact=shift(mouth,-.012*s,-.058*s,0);
    setPart(seed,blend3(present,contact,feed*(1.-alert)),compose(axis,heading(-.19,-.281+.073*nibble)),s);
    for(const {upper,arm,palm,sign} of fore){
      const shoulder=localPoint(body,[.081,.308,.105*sign]);
      const wrist=localPoint(seed,palm);
      const elbow=jointBetween(shoulder,wrist,s*.149,s*.147,rotateVector([-.319,-.894,.55*sign],axis));
      spanPart(upper,shoulder,elbow,s);
      spanPart(arm,elbow,wrist,s);
    }
    const swish=easeCycle(v,2.604,.14,.051,.32)+easeCycle(v,7.697,.117,.035,.437)+easeCycle(age,.176,.146,.143,.34);
    followPart(tail,base,[-.169,.134,-.036],heading(.082+.085*sin(1.731*t)+.192*swish,-.058-curl-.026*swish,.067*sin(t*.867)));
    tail.beat=.107*sin(2.173*t)+.337*swish;
    rig.alert=alert;
  };
  w.focus(...localPoint(base,[-.228,.386,0]),5.872);
  w.focusPoint.angles=[.088,.116];
}
