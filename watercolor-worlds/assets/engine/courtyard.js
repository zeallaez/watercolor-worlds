"use strict";

// Shallow walking routes leave enough room to turn without stepping over
// the lip of the sandstone or onto the first stair of the temple.
function courtyardBird(w,p,magpie=false){
  const s=magpie?.449:.504;
  const species=magpie?"magpie":"pigeon";
  const body=w.actor(p),head=w.actor(p);
  const breast=magpie?"e7ddc8":"9397a4",cap=magpie?"1d2530":"61697c";
  const span=contour(body.mesh,[
    [-.365,.032,-.008,.016],[-.261,.077,-.077,.081],[-.16,.126,-.139,.136],
    [-.042,.154,-.164,.159],[.077,.143,-.179,.164],[.167,.131,-.15,.147],
    [.222,.116,-.11,.118],[.261,.088,-.061,.073],[.281,.052,-.015,.036],[.285,.021,.013,.003]
  ],(x,y,z,h)=>{
    const high=smooth(.137,.711,h-.651*x);
    if(magpie){
      const bib=smooth(.122,.152,x+.272*y+.019*sin(58*z));
      return tint(breast,tint("191f2a","1e3241",high),max(bib,high));
    }
    const chest=tint(breast,"777182",smooth(-.029,.165,x));
    return tint(chest,"767e90",high);
  },mat.feather,44,42);
  foldedWings(body.mesh,span,{type:species,front:.121,length:magpie?.534:.557,height:.195,mid:.082,
    lift:-.054,bulge:.148,coat:magpie?"233345":"8d97a6",tip:magpie?"163344":"41465a",edge:magpie?"357b87":"aab4c6"});
  const tail=magpie?fanTail(w,p,.793,.107,"1e404d","457d7b",{fork:-.369,curve:-.018,count:14,breadth:.456})
    :fanTail(w,p,.351,.118,"677287","9099a6",{band:"292d39",count:12});
  const headWidth=contour(head.mesh,[
    [-.118,.032,-.006,.013],[-.098,.068,-.066,.054],[-.055,.101,-.094,.087],
    [.008,.107,-.097,.097],[.062,.091,-.079,.086],[.1,.066,-.044,.062],
    [.117,.036,-.029,.041],[.124,.01,-.012,.012]
  ],(x,y,z,h)=>{
    const shade=tint(cap,magpie?"10151b":"4b5265",smooth(.025,.108,x)*smooth(.097,.009,y));
    return tint(shade,magpie?"2e3d45":"838e9a",smooth(.17,.991,h)*.761);
  },mat.feather,43,47);
  const eyes=flightEyes(w,head,[.037,.023,headWidth(.037,.023)],magpie?.0231:.0214,
    magpie?"34363c":"d5b4a0",magpie?"463525":"ce6a24","1f212a");
  const tip=magpie?[.265,-.039,0]:[.214,-.04,0];
  const bill=sculptBill(w,head,magpie?
    [[.076,-.021,.013,.035],[.119,-.013,.052,.046],[.176,-.017,.041,.029],
      [.224,-.024,.028,.015],[.253,-.033,.016,.009],[tip[0],tip[1],.003,.0016]]:
    [[.092,-.016,.011,.025],[.126,-.014,.034,.036],[.166,-.021,.027,.022],
      [.191,-.023,.024,.019],[.207,-.029,.017,.009],[tip[0],tip[1],.002,.001]],
    magpie?"1e2027":"403d47",magpie?"292830":"645661","1a1619",magpie?.659:.547);
  if(!magpie)for(const sign of [-1,1]){
    ellipsoid(head.mesh,[.131,.014,sign*.017],[.033,.019,.019],"dfddd3",mat.horn,-.38,18,11);
    ellipsoid(head.mesh,[.142,.013,sign*.034],[.01,.0045,.002],"877b7a",mat.horn,-.32,11,6);
  }
  const neck=flexTube(w,24,47,mat.feather,(t,f,[a,b])=>{
    if(magpie)return tint("151a21","28333f",.47+.41*a+.09*sin(f*24));
    const green=smooth(.06,.562,t+.068*cos(f*11.3));
    const mantle=tint("695475","356b65",green);
    const hue=tint(mantle,"708b86",.3*abs(b)+.071*sin(f*57+t*4));
    return tint(tint("77798c",hue,smooth(.096,.341,t)),cap,smooth(.582,.823,t));
  });
  const legs=pairOfLegs(w,false,magpie?
    {shade:"363239",toe:"403d40",claw:"17181c",mantle:"21232a"}:
    {shade:"b15057",toe:"c46168",claw:"443237",mantle:"777890"});
  const [x0,,z0]=p;
  // Both feet return to the same place and heading at the cycle boundary.
  const route=(magpie?[
    [0,0,0,-.225],[1.825,.074,.012,-.12,.158],[2.084,.151,.022,-.19,.174],
    [2.327,.152,.021,-.607,.147],[4.38,.143,.023,-1.359,.181],[4.615,.14,.061,-2.24,.187],
    [4.873,.124,.087,-2.75,.188],[5.073,.123,.085,-3.34,.179],[7.137,.051,.063,-3.52,.199],
    [7.384,-.024,.038,-3.571,.151],[7.595,-.061,.012,-4.08,.163],[7.816,-.071,.001,-4.641,.166],
    [8.064,-.061,-.009,-5.32,.193],[8.36,-.028,-.003,-6.159,.211],
    [8.615,0,0,-TAU-.225,.187],[8.908,0,0,-TAU-.225,.165],[11.87,0,0,-TAU-.225]
  ]:[
    [0,0,0,-.36],[1.6,.049,.014,-.224,.221],[1.903,.107,.023,-.26,.221],[2.216,.116,.029,-.423,.197],
    [4.351,.108,.031,-1.278,.222],[4.678,.104,.036,-2.193,.257],[5.01,.095,.04,-3.27,.233],
    [5.283,.096,.039,-3.376,.218],[7.145,.042,.021,-3.433,.218],[7.414,-.021,.007,-3.53,.209],
    [7.724,-.037,.002,-4.011,.24],[8.039,-.041,-.012,-4.831,.226],
    [8.36,-.025,-.012,-5.906,.247],[8.702,0,0,-TAU-.36,.232],[9.014,0,0,-TAU-.36,.241],
    [11.87,0,0,-TAU-.36]
  ]).map(([t,x,z,yaw,d])=>[t,x0+x,z0+z,yaw,d]);
  let walk,floorAt;
  const rig=w.animal={species,body,head,tail,legs};
  body.animate=(_,time,age)=>{
    if(!walk){
      floorAt=walkingSurface(w,x0-.47,z0-.39,x0+.57,z0+.36);
      walk=gaitPlan(route,(magpie?.063:.076)*s,floorAt,s*.063);
    }
    const step=walk(time),{t,yaw,x,z,height,weight,lift}=step;
    const alert=easeCycle(age,.024,.132,.41,.793);
    const look=timedCurve(t,[[0,0],[.327,-.515],[.654,-.493],[.823,.049],[1.415,.026],[1.713,-.293],[2.283,-.077],
      [2.526,.245],[3.015,.306],[3.252,-.11],[4.287,-.438],[4.983,0],[5.43,-.156],
      [5.6,.512],[6.37,.481],[6.616,.032],[7.073,-.149],[8.037,-.216],[8.822,.091],
      [9.314,-.014],[10.124,0],[10.397,-.784],[11.289,-.711],[11.501,0],[11.87,0]]);
    const dip=max(easeCycle(t,.927,.168,.082,.261),easeCycle(t,3.459,.186,.078,.251),
      easeCycle(t,6.773,.169,.081,.17),easeCycle(t,9.47,.181,.099,.224))*(1-alert);
    const call=magpie?max(easeCycle(t,2.486,.086,.054,.124),easeCycle(t,2.841,.049,.108,.119),
      easeCycle(t,10.931,.093,.107,.16)):easeCycle(t,5.421,.167,.577,.357);
    const tilt=(magpie?.104:.264)-.47*dip+.008*sin(4.443*time)-.063*lift;
    setPart(body,[x,height+s*((magpie?.371:.318)+.021*alert+.014*lift-.064*dip),z],
      heading(yaw,tilt,.041*weight),s,[1,1+.009*sin(3.986*time),1]);
    const headRot=heading(yaw+(look-.292*alert)*(1-dip),mix(.043+.132*alert+.11*call+.028*sin(4.71*time),-1.108,dip),.137*look);
    const bob=magpie?.028*lift:.066*sin(Math.PI*lift);
    const position=add(body.p,spinY(scale([(magpie?.216:.173)+bob+.173*dip,
      (magpie?.212:.317)+.017*sin(3.02*time)+.043*alert+.025*call-.043*lift,.018*weight-.033*look],s),yaw));
    const beak=scale(rotateVector(tip,headRot),s);
    position[1]=mix(position[1],floorAt(position[0]+beak[0],position[2]+beak[2])-beak[1]+.0015,dip);
    setPart(head,position,headRot,s);
    eyes(eyelid(time,.219));bill(call*(magpie?.24:.054));
    const base=localPoint(body,[.119,.018,0]),middle=blend3(base,position,.511);
    const r=(magpie?.097:.119)*s;
    neck.bend([[...base,r*.86,r*.84],[...blend3(base,middle,.647),r*1.118,r*1.072],
      [...add(middle,spinY([-.019*s*dip,-.007*s,0],yaw)),r*(1+.086*call),r],
      [...localPoint(head,[-.027,-.037,0]),r*.917,r*.894],[...position,r*.546,r*.402]],spinY(nearSide,yaw));
    const flick=max(easeCycle(t,.331,.083,.103,.261),easeCycle(t,3.201,.112,.066,.35),easeCycle(t,6.11,.081,.041,.296));
    setPart(tail,localPoint(body,[-.233,.008,0]),
      heading(yaw+.079*look-.083*weight,tilt+(magpie?.016:.027)-.201*flick+.074*lift,.087*weight),s);
    placeLegs(legs,step,body,s,floorAt);
    rig.step=step;rig.surface=floorAt;rig.beak=localPoint(head,tip);rig.contact=dip;
  };
  w.focus(...shift(p,magpie?.031:.047,magpie?.166:.147,.025),magpie?5.14:5.947);
  w.focusPoint.angles=[magpie?-.106:.024,magpie?.194:.154];
}

// A narrow oval follows the curving waterline of one terrace. Its tangent
// turns each duck gradually as the pace slows at the ends of the paddy.
function paddyDuck(w,lane,level,j){
  const young=j===1,s=young?.263:.343,mid=-.489-j*.387,track=1.563-j*.142;
  const body=w.actor([mid,level,lane(mid,track)]),head=w.actor(ORIGIN);
  const coat=young?"947046":"664a37",edge=young?"edcf87":"bf975e";
  const shape=contour(body.mesh,[
    [-.427,.184,.173,.008],[-.374,.197,.11,.079],[-.308,.194,.036,.121],[-.234,.205,-.048,.16],
    [-.103,.229,-.099,.189],[.031,.246,-.11,.201],[.163,.229,-.094,.178],[.253,.202,-.072,.126],
    [.307,.162,-.031,.089],[.333,.112,.021,.051],[.339,.065,.056,.006]
  ],(x,y,z,h,t,u)=>{
    const mark=.549+.263*sin(49*t+6*sin(11.71*u))+.179*cos(74*u+38*t);
    const feather=tint(coat,edge,mark);
    return tint(young?"ddbb73":"b29771",feather,smooth(-.432,.27,h));
  },mat.feather,44,47);
  foldedWings(body.mesh,shape,{type:"duck",front:.147,length:.514,height:.164,mid:.144,lift:.013,
    bulge:.163,coat,tip:young?"70583d":"3b3530",edge});
  const h=young?1.108:1;
  const hw=contour(head.mesh,[
    [-.137,.016,-.005,.011],[-.112,.073,-.067,.066],[-.054,.113,-.092,.099],[.028,.119,-.101,.107],
    [.087,.085,-.088,.081],[.123,.031,-.067,.058],[.144,-.002,-.044,.033],[.148,-.021,-.025,.003]
  ],(x,y,z,k,t,u)=>{
    const cap=smooth(.054,.093,y+.019*x-.008*cos(19*u));
    const stripe=smooth(.021,.009,abs(y-.013-.076*x+.012*cos(13*x+2.93)))*smooth(.122,.061,x);
    let pigment=tint(young?"e7c475":"b4986f",young?"67452d":"513822",max(cap,stripe));
    pigment=tint(pigment,young?"fae6a4":"dcc696",smooth(.016,.003,abs(y-.052-.038*x+.006*sin(x*36)))*smooth(.122,.063,x));
    return tint(pigment,young?"fae5a7":"dbc8a0",smooth(-.026,-.083,y));
  },mat.feather,42,52);
  const eyes=flightEyes(w,head,[.045,.027,hw(.045,.027)],young?.024:.021,
    young?"bda36d":"826140","39241a","38281b");
  const tip=[.316,-.064,0];
  const bill=sculptBill(w,head,[[.091,-.044,.018,.059],[.151,-.048,.049,.052],[.208,-.053,.027,.054],
    [.27,-.059,.024,.06],[.298,-.061,.019,.048],[.311,-.063,.015,.028],[tip[0],tip[1],.009,.006]],
    young?"886044":"c48337",young?"ad784a":"da9042","4b2b1d",.546);
  ellipsoid(head.mesh,[.303,-.051,0],[.016,.009,.023],"533b30",mat.horn,-.113,14,9);
  const neck=flexTube(w,16,28,mat.feather,(t,f,[k])=>{
    const shadow=smooth(-.37,.451,k+.127*sin(59*f+4*t));
    return tint(young?"ebcf8e":"c2a581",coat,shadow);
  });
  body.head=head;body.sizeFactor=s;
  const path=u=>{
    const x=mid+.474*sin(u);
    return [x,lane(x,track+.09*cos(u)-.107*pow(max(0,-sin(u)),6))];
  };
  body.animate=(_,time,age,gust)=>{
    const u=.443*time+.289*j;
    const [x,z]=path(u),[x0,z0]=path(u-.136),[x1,z1]=path(u+.136);
    const yaw=Math.atan2(z0-z1,x1-x0);
    const t=(time+3.88*j)%9.88;
    const alert=easeCycle(age,.078+j*.052,.156,.583,.826);
    const sip=max(easeCycle(t,1.376,.317,.142,.43),easeCycle(t,2.47,.258,.161,.47),easeCycle(t,7.13,.344,.315,.566))*(1-alert);
    const survey=timedCurve(t,[[0,0],[.678,.465],[1.036,0],[3.116,.02],[3.41,-.664],[4.076,-.593],[4.632,.012],
      [5.166,.01],[5.816,.46],[6.516,.418],[6.941,.0],[8.541,.0],[9.027,-.37],[9.667,0]]);
    const pace=sin(time*6.173+j);
    setPart(body,[x,level+.0021*sin(4.371*time+j),z],
      heading(yaw+.018*pace,.013*pace-.116*sip,.037*cos(5.668*time+j)+.036*gust),s);
    const rotation=heading(yaw+survey-.354*alert,.016+.04*sin(time*3.41+j)+.14*alert-.833*sip,.11*survey);
    const loc=add(body.p,spinY(scale([.211+.027*pace+.149*sip,
      (young?.291:.369)+.045*alert+.007*sin(4.8*time+j),-.057*survey],s),yaw));
    loc[1]=mix(loc[1],level-s*h*rotateVector(tip,rotation)[1]-.012,sip);
    setPart(head,loc,rotation,s*h);eyes(eyelid(time,j*2.82));bill(.068*sip);
    const root=localPoint(body,[.152,.139,0]),nape=localPoint(head,[-.057,-.043,0]);
    const joint=blend3(root,nape,.608),r=s*(young?.085:.092);
    neck.bend([[...root,r,r],[...blend3(root,joint,.471),1.302*r,1.23*r],
      [...joint,r,r],[...nape,.89*r,r*.862],[...loc,.57*r,r*.64]],spinY(nearSide,yaw));
    const beak=localPoint(head,tip);
    if(beak[1]<=level && !body.dipping)w.ripple(beak[0],beak[2],.253,level);
    body.dipping=beak[1]<=level;
    if(time-(body.ringAt||0)>1.31) {
      const stern=localPoint(body,[-.27,0,0]);
      w.ripple(stern[0],stern[2],.344,level);
      body.ringAt=time;
    }
    body.beak=beak;
  };
  return body;
}
