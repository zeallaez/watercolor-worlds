"use strict";

// The forms are named after marks one can draw on paper. They are built on
// a local X axis, then rotated ONCE by the angle in the scene's recipe.
// Each name pairs one physical gesture with a material it was designed for.
const gestures=[
  [["cushion","溪岸绒苔"],["slate","溪石湿面"],["fern","枝上蕨丛"],["rill","瀑下回波"]],
  [["litter","林下落叶"],["birch","白桦树皮"],["coin","桦叶秋梢"],["mirror","松影浅水"]],
  [["silt","潮间泥面"],["root","红树支柱根"],["obovate","红树厚叶"],["eddy","根下回水"]],
  [["flags","赤色石径"],["node","青竹竿节"],["bamboo","梢头长叶"],["flecks","林隙日斑"]],
  [["mist","峰脚云雾"],["cut","花岗岩壁"],["pine","枝头松针"],["twist","迎客松干"]],
  [["ridge","山脊明暗"],["cleft","峭壁石阶"],["tuft","石隙短草"],["ribbon","系索红绸"]],
  [["islet","江岸草滩"],["karst","峰林岩面"],["crown","山间林冠"],["raft","竹筏尾波"]],
  [["shade","洞内浅滩"],["calcite","钟乳石幔"],["lichen","洞口石衣"],["droplet","滴水潭面"]],
  [["travertine","钙华岸线"],["snag","水下倒木"],["maple","岸上红枫"],["lake","湖面波光"]],
  [["reef","礁滩碎屑"],["column","玄武岩节理"],["bent","崖顶飞草"],["breaker","礁边碎浪"]],
  [["crescent","新月沙脊"],["grit","风积碎砾"],["poplar","胡杨金叶"],["withered","风蚀树皮"]],
  [["bed","丹霞层带"],["scrape","坡脚砂砾"],["spines","荒坡短草"],["scree","干沟细砂"]],
  [["bund","田埂浮土"],["plank","横桥旧木"],["panicle","稻穗谷粒"],["canal","稻田水渠"]],
  [["contour","梯田田坎"],["straw","屋面茅草"],["thicket","田头树梢"],["sky","水田映天"]],
  [["meadow","缓坡草甸"],["knot","木栅结疤"],["bloom","夏牧花丛"],["wool","毡房外沿"]],
  [["tidal","滩泥水痕"],["pole","滩涂竹竿"],["laver","水面紫菜"],["dusk","海面天光"]],
  [["dust","龛前沙地"],["peel","崖面砂岩"],["daisy","崖边小花"],["fold","石雕衣褶"]],
  [["fallen","阶前落叶"],["tile","瓦面棱线"],["fan","秋树叶丛"],["lacquer","殿前朱柱"]],
  [["joint","石桥基脚"],["lime","水巷粉墙"],["petal","枝头春花"],["canopy","船下清涟"]],
  [["orchard","桔园草地"],["rammed","夯土外墙"],["citrus","檐下橘叶"],["lantern","窗前暖灯"]]
];
for(const [id,family] of brushSets.entries()){
  family.forEach((spec,j)=>{
    const [gesture,subject]=gestures[id][j];
    Object.assign(spec,{gesture,subject});
  });
}

// Offsets, in ink-space units. A stroke has a heel, an off-centre pressure
// peak and a pointed or broken lift. The two edges use independent bristles.
function makeTip(spec,seed,side=512) {
  const mask=document.createElement("canvas");
  mask.width=mask.height=side;
  const c=mask.getContext("2d",{willReadFrequently:true});
  const prng=randomSequence(seed*181+3107);
  const between=(lo,hi)=>mix(lo,hi,prng());
  const sign=()=>prng()<.5?-1:1;
  const {tip,gesture:g}=spec;
  c.translate(side/2,side/2);
  c.rotate(spec.angle);
  c.scale(side*.858,side*.858);
  c.fillStyle="#000";
  c.lineCap="round"; c.lineJoin="round";
  function pool(x,y,rx,ry,a,ink){
    c.beginPath();
    c.ellipse(x,y,rx,ry,a,0,TAU);
    c.globalAlpha=clamp(ink);
    c.fill();
  }
  function pull(x,y,X,Y,r,bend,ink,profile=tip){
    const [h,m,t,u]=pressureProfiles[profile];
    const peak=clamp(u+between(-.055,.055),.09,.9);
    const len=hypot(X-x,Y-y)||.01,dx=(X-x)/len,dy=(Y-y)/len;
    const width=r*between(.91,1.09);
    const steps=clamp(Math.ceil(len*52),7,40);
    c.beginPath();
    for(let edge=0;edge<2;edge++){
      const s=edge===0?1:-1;
      const scallop=between(0,6);
      for(let i=0;i<=steps;i++){
        const d=edge===0?i/steps:1-i/steps;
        let f=d<peak?d/peak:(1-d)/(1-peak);
        f=f*(2.-f);
        const b=width*mix(d<peak?h:t,m,f);
        const curl=bend*d*(1.-d)*4;
        const k=curl+s*b*(1+sin(scallop+d*14.38)*.045+between(-.055,.055));
        const u=mix(x,X,d)-k*dy,v=mix(y,Y,d)+k*dx;
        if(i===0 && edge===0)c.moveTo(u,v);else c.lineTo(u,v);
      }
    }
    c.closePath();c.globalAlpha=clamp(ink);c.fill();
  }
  function lift(render){
    c.globalCompositeOperation="destination-out";render();c.globalCompositeOperation="source-over";
  }
  function scatter(cx,cy,w,h,n,size,form="dab",angle=0){
    for(let j=0;j<n;j++){
      const a=prng()*TAU,d=sqrt(prng());
      const x=cx+cos(a)*d*w,y=cy+sin(a)*d*h;
      const r=size*between(.097,1.);
      const l=r*between(.4,1.62),o=angle+between(-.97,.97);
      pull(x-cos(o)*l,y-sin(o)*l,x+cos(o)*l,y+sin(o)*l,r*.71,r*between(-.4,.4),between(.28,.89),form);
    }
  }
  function hair(count,width,arch,ink=.65,rough=.09){
    for(let i=0;i<count;i++) {
      const v=between(-1,1),offset=v*width;
      const x=between(-.468,.19);
      const X=between(max(.061,x+.025),.487);
      const ray=t=>arch*(1.-4*t*t)+offset*(1.-2.32*t*t);
      pull(x,ray(x)+between(-rough,rough),X,ray(X)+between(-rough,rough),
        between(.0011,.0067),arch*(X-x)**2+between(-.011,.011),ink*between(.38,1),"needle");
    }
  }
  function spear(x,y,X,Y,r,curve,ink=1,veins=true) {
    pull(x,y,X,Y,r,curve,ink,"leaf");
    if(veins)lift(()=>{
      pull(x,y,mix(x,X,.98),mix(y,Y,.98),r*.038,curve,ink*.81,"needle");
      const angle=Math.atan2(Y-y,X-x);
      for(let i=0;i<5;i++){
        const u=.11+i*.14,v=curve*4*u*(1-u);
        const a=mix(x,X,u)-sin(angle)*v,b=mix(y,Y,u)+cos(angle)*v;
        for(const s of [-1,1]){
          const k=angle+s*.612;
          pull(a,b,a+r*1.26*cos(k),b+r*1.26*sin(k),r*.019,-.028*r,ink*.68,"needle");
        }
      }
    });
  }
  function radial(x,y,n,span,r,length,offset,profile) {
    for(let i=0;i<n;i++){
      const a=mix(-span,span,(i+between(.1,.91))/n)+offset;
      const long=length*between(.61,1);
      const b=between(-.029,.029);
      pull(x,y+b,x+cos(a)*long,y+b+sin(a)*long,r*between(.68,1.15),between(-.063,.063),between(.52,1),profile);
    }
  }
  function granulate(n,scale=1){
    scatter(0,0,.423*scale,.32*scale,n,.019,"moss");
  }
  function channels(n,arch,width,soft=0) {
    for(let i=0;i<n;i++){
      const v=i/(n-1);
      const y=(v-.5)*width;
      const l=between(.26,.47)*(1.-abs(v-.5)*.27);
      pull(-l,y,l+between(-.043,.03),y+between(-.052,.052),between(.01,.053)+soft,
        arch*(.71+.42*v),between(.38,.96),tip);
    }
  }
  switch(tip){
  case "moss":{
    const n=g==="crown"?10:g==="orchard"?17:g==="lichen"?33:23;
    if(g==="cushion"||g==="crown")pool(0,0,.31,.169,.03,.26);
    for(let j=0;j<n;j++){
      const a=TAU*prng(),d=pow(prng(),.65);
      const x=cos(a)*d*.296,y=sin(a)*d*.211;
      const r=between(.033,.101)*(g==="crown"?1.27:1);
      if(g==="lichen"){
        pool(x,y,r,r*.69,a,.64);
        lift(()=>pool(x,y,r*.79,r*.53,a,.47));
      }else{
        scatter(x,y,r*1.18,r*.94,g==="orchard"?10:18,r*.71,g==="orchard"?"leaf":"moss",g==="orchard"?a*.153:0);
      }
    }
    granulate(g==="crown"?62:135);
    break;
  }
  case "leaf": {
    if(g==="fern"){
      pull(-.45,.064,.473,.001,.016,-.057,.95,"needle");
      for(let j=0;j<13;j++){
        for(let s of [-1,1]){
          const t=(j+(s+1)*.218)/13;
          const x=mix(-.366,.36,t),y=.051*(1-t)-.215*t*(1-t)-.012;
          const r=(.115+.137*sin(t*3.71))*(1-.44*t);
          spear(x,y,x+r*.64,y+s*r,r*.155,s*.036,between(.62,1),false);
        }
      }
    }else if(g==="maple"){
      pull(-.43,0,-.147,0,.013,0,1,"reed");
      for(const j of [-1,1,-2,2,-3,3,0]){
        const a=j*.636,l=.602-.095*abs(j);
        const x=-.162+cos(a)*l,y=sin(a)*l;
        spear(-.17,0,x,y,l*.165,between(-.026,.028),between(.68,.99));
        for(let k=1;k<6;k++){
          const t=k*.14;
          for(const d of [-1,1]){
            const b=a+.57*d;
            pull(mix(-.162,x,t),y*t,mix(-.162,x,t)+.28*l*cos(b),y*t+.28*l*sin(b),l*.053,.002,.58,"leaf");
          }
        }
      }
    }else if(g==="fan"){
      pull(-.433,0,-.142,0,.009,0,1,"reed");
      for(const s of [-1,1]){
        for(let j=0;j<27;j++) {
          const a=(j/29+.06)*s,r=.481+between(-.015,.024);
          pull(-.152,0,-.152+cos(a)*r,sin(a)*r,.022,a*.063,between(.24,.64),"leaf");
        }
      }
    }else if(g==="thicket"){
      radial(-.24,0,6,1.19,.052,.616,-.13,"leaf");
      spear(-.39,0,.158,.078,.124,.056);
    }else if(g==="citrus"){
      spear(-.39,.07,.404,-.063,.142,-.048);
      spear(-.28,.061,-.041,.278,.076,0,.87);
      pull(-.45,.088,-.255,.033,.012,0,.87,"reed");
    }else if(g==="poplar"){
      pull(-.444,0,-.207,-.007,.011,.036,.83,"reed");
      spear(-.272,.0,.383,.007,.245,.018);
      lift(()=>pool(-.268,0,.081,.074,0,.98));
    }else{
      const stout=g==="obovate";
      spear(-.426,0,.408,0,stout?.208:.134,stout?-.052:.012,.93);
      if(stout)pool(.232,0,.182,.157,.08,.28);
    }
    break;
  }
  case "needle": {
    if(g==="wool"){
      for(let i=0;i<103;i++){
        const x=between(-.403,.14),y=between(-.16,.17);
        pull(x,y,x+between(.107,.29),y+between(-.067,.071),between(.003,.014),between(-.062,.067),between(.25,.82));
      }
    }else if(g==="bent"){
      for(let i=0;i<21;i++){
        const v=between(-1.,1.);
        pull(-.37,between(-.192,.031),.428-.145*v*v,.207*v,.018,-.067-.08*prng(),between(.6,1));
      }
    }else{
      const n=g==="pine"?29:g==="tuft"?13:9;
      radial(-.356,.01,n,g==="spines"?.72:.54,g==="pine"?.009:.019,.807,.01,"needle");
      if(g==="pine"){
        pull(-.443,0,-.206,.01,.024,-.024,1,"bark");
        radial(-.178,0,9,.29,.012,.507,.324,"needle");
      }
      if(g==="spines")scatter(-.241,0,.091,.072,26,.039);
    }
    break;
  }
  case "wake": {
    const arc={rill:-.037,mirror:.013,eddy:-.119,raft:.046,droplet:.188,lake:.024,breaker:.082,canal:-.017,dusk:.008,canopy:-.06}[g];
    const n=g==="breaker"?27:g==="canal"?9:13;
    for(let i=0;i<n;i++){
      const y=between(-.103,.106);
      const l=between(.149,.464);
      const x0=g==="raft"?-.412:-l;
      const x1=g==="raft"?l:y*.81+l;
      const start=(g==="raft"?y*.287:y);
      const v=g==="raft"?y*2.43:y+(g==="eddy"?.077:0);
      const w=between(.004,.03)*(g==="dusk"?1.72:1);
      pull(x0,start,x1,v,w,arc*l*2,between(.33,.86));
    }
    if(g==="breaker"||g==="rill"){
      scatter(0,-.018,.399,.181,g==="breaker"?161:48,.027,"dab");
      lift(()=>scatter(0,.015,.345,.093,54,.023));
    }
    if(g==="droplet"||g==="eddy"){
      pull(-.392,0,.388,0,.012,-arc*.74,.87);
      pull(-.325,-.014,.317,-.014,.023,-arc*.52,.59);
    }
    if(g==="canopy")pull(-.21,.079,.405,-.034,.037,-.032,.85);
    if(g==="lake"||g==="mirror")lift(()=>hair(14, .13,arc,.9,.04));
    break;
  }
  case "chisel": case "flint": {
    const flat=g==="joint"||g==="flags"||g==="column"||g==="bund";
    const crack=g==="cleft"||g==="fold";
    const grain=g==="reef"||g==="ridge";
    const arch=g==="fold"?.143:g==="slate"?-.062:g==="cut"?.06:between(-.033,.044);
    if(flat){
      for(let i=0;i<3;i++){
        const y=(i-1)*.131,k=between(-.045,.045);
        pull(-.403+k,y,.397+k,y+between(-.055,.035),.057,arch,between(.53,.87));
      }
      if(g!=="column")lift(()=>{
        for(let j=0;j<3;j++){
          const x=between(-.231,.25),y=(j-1)*.131;
          pull(x,y-.077,x+.018,y+.08,.011,.008,.84);
        }
      });
    }else{
      const dir=g==="peel"?.083:g==="scrape"?.042:0;
      const count=grain?17:crack?7:10;
      for(let i=0;i<count;i++){
        const r=between(.023,.081);
        const y=between(-.132,.148);
        pull(between(-.426,-.14),y,between(.08,.441),y+dir+between(-.069,.052),r,arch,between(.36,.88));
      }
      if(grain)scatter(.022,-.074,.389,.176,86,.049,"flint");
    }
    hair(crack?49:33,.186,arch,.75,.062);
    lift(()=>{
      hair(g==="scrape"?76:37,.169,arch,.87,.027);
      if(crack||g==="cut"){
        pull(-.423,.035,-.038,-.027,.019,-.023,.981,"chisel");
        pull(-.053,-.029,.441,.054,.012,-.018,.951,"needle");
      }
      if(g==="peel"||g==="slate")scatter(-.045,.025,.356,.128,41,.045,"flint");
    });
    break;
  }
  case "bark":{
    const arc={birch:.017,root:-.152,twist:.148,karst:.027,snag:.085,withered:.077,
      plank:.014,knot:.063,laver:.081,lacquer:.008}[g];
    if(g==="birch"){
      for(let i=0;i<12;i++){
        const x=between(-.292,.143),y=between(-.211,.196);
        pull(x,y,x+between(.073,.268),y-.011,between(.005,.037),-.015,between(.5,1),"chisel");
      }
      pull(-.423,.04,.441,.024,.039,-.035,.84);
      scatter(0,0,.346,.172,47,.014,"flint");
    }else if(g==="knot"){
      for(let i=0;i<6;i++){
        const t=.036*i+.053;
        pool(.036,-.006,t,t*.577,-.151,.874);
        lift(()=>pool(.033,.003,t-.016,(t-.014)*.557,-.151,.86));
      }
      for(const s of [1,-1])for(let i=0;i<8;i++){
        const y=s*i*.014;
        pull(-.436,y,.441,y,.009,.137*s,.808,"bark");
      }
    }else{
      const root=g==="root"||g==="withered"||g==="twist";
      for(let i=0;i<22;i++){
        const offset=between(-.162,.15);
        const width=g==="lacquer"?.045:g==="laver"?.037:between(.006,.032);
        const x0=between(-.441,-.063),y0=root?offset*.342:offset;
        pull(x0,y0,between(.166,.46),offset+between(-.039,.043),width,arc*(root?between(-1,1):between(.56,1.09)),between(.46,.91));
      }
      if(g==="snag")pull(-.085,.018,.19,.278,.019,-.014,.86,"reed");
      if(g==="laver")scatter(.213,.024,.198,.17,41,.039,"leaf");
      if(g==="karst")scatter(.228,.009,.222,.15,42,.028,"moss");
    }
    hair(g==="birch"?14:46,.138,arc,.671,.06);
    lift(()=>hair(g==="lacquer"?18:39,.136,arc,.78,.04));
    break;
  }
  case "reed":{
    if(g==="bamboo"){
      spear(-.421,.034,.39,-.171,.054,-.054,1,false);
      spear(-.39,.025,.447,.113,.053,.05,.93,false);
      spear(-.334,.004,.091,.263,.043,.059,.83,false);
      pull(-.373,.019,.434,.017,.022,-.049,.84);
    }else if(g==="calcite"){
      for(let j=0;j<8;j++){
        const y=(j-3.5)*.051;
        pull(-.363,y,between(-.073,.439),y+between(-.035,.06),between(.025,.062),.018,between(.55,1));
      }
      lift(()=>hair(22,.178,.011,.83,.029));
    }else if(g==="ribbon"){
      pull(-.436,-.055,.452,-.049,.069,.136,.89,"dune");
      pull(-.345,-.033,.361,.166,.05,-.077,.922,"reed");
      lift(()=>hair(19,.103,.098,.86,.006));
    }else if(g==="straw"){
      for(let i=0;i<22;i++){
        const v=between(-1,1);
        pull(between(-.426,-.081),v*.118,between(.247,.471),v*.215,between(.005,.026),between(-.044,.061),between(.397,.996));
      }
    }else if(g==="tile"){
      channels(4,-.041,.31);
      for(let j=0;j<4;j++){
        const y=(j-1.5)*.099;
        pull(.303,y,.367,y+.049,.009,.025,.92,"chisel");
      }
    }else{
      const joint=g==="node"?-.095:.201,r=g==="node"?.107:.059;
      for(let i=0;i<11;i++){
        const y=between(-r,r);
        pull(-.438,y,.435,y,between(.018,.042),.015,between(.35,.715),"chisel");
      }
      lift(()=>pull(joint,-r*1.17,joint,r*1.17,.028,-.017,1,"chisel"));
      for(const s of [-1,1])pull(joint+s*.024,-r*1.49,joint+s*.023,r*1.51,.011,-.017,.86,"chisel");
      if(g==="node")pull(joint,.071,joint+.157,.227,.03,.051,.891);
      lift(()=>hair(11,r,.015,.66,.008));
    }
    break;
  }
  case "grain":{
    pull(-.473,-.05,.41,.082,.011,-.096,1,"needle");
    for(let i=0;i<7;i++){
      const t=i/7,x=-.366+.722*t,y=-.041+.12*t-.369*t*(1-t);
      for(const s of [-1,1]){
        const d=between(.093,.172)*s;
        pull(x,y,x+.184,y+d,.043,s*.012,.93);
        pull(x+.184,y+d,x+.251,y+d*1.25,.003,-.004,.78,"needle");
      }
    }
    break;
  }
  case "dune": case "stratum":{
    const arc={crescent:-.193,dust:.109,bed:-.084,contour:.125,rammed:.012}[g];
    channels(g==="rammed"?11:g==="bed"?7:6,arc,g==="dust"?.29:.217,tip==="dune"?.023:.006);
    hair(41,.181,arc,.66,.045);
    if(g==="dust"||g==="rammed")scatter(-.033,.04,.411,.269,147,.022,"flint");
    if(g==="crescent") {
      pull(-.459,.098,.432,.158,.094,arc*.89,.69);
      lift(()=>pull(-.457,.145,.466,.221,.087,arc*.95,.88));
    }
    if(g==="bed" || g==="contour")lift(()=>hair(29,.162,arc,.82,.02));
    break;
  }
  case "cloud":{
    // Overlapping transparent blooms, concentrated at one edge. Rag the
    // perimeter with clear-water lifting instead of drawing a circular rim.
    const w=g==="shade"?.258:g==="lime"?.284:.336;
    const h=g==="silt"||g==="tidal"?.112:.212;
    const bleed=g==="mist"?.217:g==="shade"?.61:.41;
    for(let i=0;i<24;i++){
      const a=prng()*TAU,d=sqrt(prng());
      const x=cos(a)*w*.825*d,y=sin(a)*h*d;
      const r=between(.067,.181);
      if(g==="lime")pull(x-r,y,x+r,y-.019,r*.65,.019,bleed*.94,"chisel");
      else pool(x,y,r,r*between(.36,.852),between(-.52,.47),bleed*between(.53,1));
    }
    if(g==="silt"||g==="tidal")channels(9,g==="silt"?.033:-.059,.364);
    if(g==="islet"||g==="meadow")scatter(.07,-.113,.369,.192,103,.036,"leaf");
    if(g==="lime")hair(39,.183,.022,.33,.023);
    if(g==="sky"||g==="mist")lift(()=>channels(5,.041,.264,.021));
    lift(()=>{
      scatter(.036,.012,.356,.229,183,.026,"moss");
      for(let i=0;i<6;i++){
        const a=prng()*TAU;
        pool(cos(a)*.213,sin(a)*.158,between(.053,.147),between(.031,.096),a,.249);
      }
    });
    break;
  }
  case "dab":{
    if(g==="daisy"||g==="petal"||g==="bloom"){
      const flowers=g==="bloom"?3:1;
      for(let i=0;i<flowers;i++){
        const X=flowers===3?.207*cos(TAU*i/3):0,Y=flowers===3?.173*sin(TAU*i/3):0;
        const petals=g==="daisy"?12:g==="bloom"?6:5;
        for(let j=0;j<petals;j++){
          const a=j*TAU/petals+between(-.145,.145)+i;
          const l=between(.267,.394)*(flowers===1?1:.51);
          const x=X+cos(a)*l,y=Y+sin(a)*l;
          const r=l*(g==="daisy"?.15:.33);
          pull(X,Y,x,y,r,.016,between(.573,.942),"leaf");
          if(g==="petal")pool(mix(X,x,.748),mix(Y,y,.748),r*.99,r*.83,a,.41);
        }
        scatter(X,Y,.067,.071,24,.028,"grain");
      }
      if(g==="petal")scatter(.03,.032,.409,.366,34,.016,"moss");
    }else if(g==="coin"||g==="litter"||g==="fallen"){
      const n=g==="coin"?19:g==="litter"?28:12;
      for(let i=0;i<n;i++){
        const a=TAU*prng(),r=.345*sqrt(prng());
        const x=r*cos(a),y=r*sin(a)*.68;
        const b=g==="litter"?a:between(-.751,.473);
        const long=between(.054,.128);
        spear(x-long*cos(b),y-long*sin(b),x+long*cos(b),y+long*sin(b),long*between(.49,.83),.018,between(.48,.92),false);
      }
      if(g==="fallen")scatter(0,.024,.387,.172,57,.025,"leaf");
    }else if(g==="lantern"){
      for(let i=0;i<28;i++){
        const a=i*TAU/28,d=between(.109,.373);
        pool(d*cos(a),d*sin(a)*.74,d*.196,d*.142,a,.39);
      }
      for(let i=0;i<11;i++)pool(0,0,.304-i*.022,.239-i*.018,.075,.172);
      scatter(.008,.032,.37,.293,63,.019,"moss");
    }else{
      const h=g==="travertine"?.126:g==="scree"?.171:.289;
      const r=g==="grit"?.024:g==="flecks"?.062:.047;
      const n=g==="scree"?224:g==="flecks"?43:97;
      scatter(0,.014,.406,h,n,r,g==="flecks"?"dab":"flint");
      scatter(-.07,-.023,.265,h*.56,n*.53,r*1.37,g==="grit"?"flint":"dab");
      if(g==="travertine")channels(7,.124,.123);
    }
    break;
  }
  }
  c.resetTransform();
  // Slight capillary displacement and drier interstices. Wet piles have a
  // pigment tide along the inward edge, dry bristles retain many clear pores.
  const rgba=c.getImageData(0,0,side,side);
  soakTip(rgba,side,seed,spec);
  c.putImageData(rgba,0,0);
  return mask;
}

function soakTip(image,side,seed,spec) {
  const dst=image.data,src=dst.slice();
  const random=randomSequence(seed*311+877);
  const liquid=spec.tip==="cloud"||spec.tip==="dune";
  const dry=nibs[spec.tip][4];
  const spans=liquid?[.019,.38]:[.007,.188];
  const r=side*spans[0];
  const field=Float32Array.from({length:128*128},()=>random()-.5);
  // Bilinear value noise sampled at nested sizes in the same patch of paper.
  function fibre(u,v) {
    const a=u|0,b=v|0,x=u-a,y=v-b;
    const i=(a&127)+(b&127)*128;
    const j=((a+1)&127)+(b&127)*128;
    return mix(mix(field[i],field[j],x),mix(field[(i+128)&16383],field[(j+128)&16383],x),y);
  }
  const scale=512/side;
  const step=4*max(1,Math.round(side*.0057)),line=side*step;
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const ix=(y*side+x)*4+3;
    const margin=min(x,y,side-1-x,side-1-y)/side;
    if(margin<.012){dst[ix]=0;continue;}
    if(!src[ix] && !src[ix+line] && !src[ix-line] && !src[ix+step] && !src[ix-step] && !liquid)continue;
    const u=x*.121*scale,v=y*.121*scale;
    const s=fibre(u,v),t=fibre(u+53.16,v+19.29);
    const grain=random()-.5;
    const X=clamp(Math.round(x+r*(s+.64*grain+.385*fibre(u*3,v*3))),2,side-3);
    const Y=clamp(Math.round(y+r*(t+.53*(random()-.5))),2,side-3);
    const i=(Y*side+X)*4+3;
    const a=src[i];
    const near=(src[i+step]+src[i-step]+(src[i+line]||0)+(src[i-line]||0))*.25;
    const pigment=(a*.76+src[ix]*.24);
    const bloom=clamp(pigment-near,-61,92);
    const paper=(fibre(.275*u,.275*v)*.27+s*.173+grain*.246);
    const pore=smooth(.919-.151*dry,1.,random());
    let ink=clamp(pigment*(.851+paper)+bloom*spans[1],0,255);
    ink=mix(ink,near,liquid?.244:.091);
    dst[ix]=ink*(1.-pore*(dry+.197))*smooth(.012,.036,margin);
  }
}
