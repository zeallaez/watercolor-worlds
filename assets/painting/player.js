"use strict";
(()=>{
  const $=id=>document.getElementById(id);
  const {scene:recipe,plate:attached}=JSON.parse($("spec").textContent);
  const proof=recipe.artwork.parametric?InkProof:null;
  if(proof)proof.configure(recipe.chroma);
  const plate=attached||(recipe.artwork.sketch?.length?
    PaperInk.sheet(recipe.artwork.sketch,recipe.seed).toDataURL("image/png"):null);
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const copy=v=>JSON.parse(JSON.stringify(v));
  const touches=new Map();
  let play,w,studio,cam,goal,hand,hover,pair,previous,request,evening,light,mode="";
  let paused=reduced.matches,busy=true,manual=false,lost=false;
  const camera=()=>({...w.eye,center:[...w.eye.center],zoom:w.zoom||1,clearPage:true});
  let outline=[],fitted=null;
  function sampleBounds(){
    // Parameter scenes have authored framing. Movable cutaway walls and
    // roofs live outside the static bounds used by classic plans.
    if(proof){outline=[];fitted=null;return;}
    // Keep extreme points per ground cell. Empty paper and loose effects
    // must not defeat the composition when viewed from the opposite shore.
    const grid=new Map();
    for(const mesh of [w.solid,w.green,w.canopy,w.land]){
      const data=mesh.data;
      for(let i=0;i<mesh.count;i+=mesh===w.land?3:9){
        const off=i*STRIDE;
        if(mesh===w.land&&(data[off+11]>1.041||recipe.artwork.stage!=="land"))continue;
        const x=data[off],y=data[off+1],z=data[off+2],bin=Math.round(x*4)*1000+Math.round(z*4);
        const o=grid.get(bin);
        if(o){if(y<o[0][1])o[0]=[x,y,z];if(y>o[1][1])o[1]=[x,y,z];}
        else grid.set(bin,[[x,y,z],[x,y,z]]);
      }
    }
    outline=[...grid.values()].flat();fitted=null;
  }
  function framed(){
    const width=canvas.clientWidth,height=canvas.clientHeight;
    const offset=hypot(...subtract(cam.center,w.eye.center));
    if(!outline.length||offset>.87)return cam;
    const key=[width,height,cam.yaw,cam.pitch,cam.zoom,...cam.center].join("/");
    if(fitted?.key===key)return fitted.cam;
    const f=cameraAxes({...cam,zoom:1},width,height);
    // Find the largest paper-safe framing as one interval of vertical
    // translations per zoom. A pine high at the left need not shrink an
    // entire scene when there is unused paper below the near bank.
    let right=.001,low=5,top=-5,left=-5;
    if(recipe.artwork.stage==="land"){
      // Include the broken fringe of the paper. Samples near the extreme
      // of a rounded margin can have identical heights in the same cell.
      for(let i=0;i<60;i++){
        const a=TAU*i/60,q=subtract([w.rx*1.055*cos(a),.021,w.rz*1.055*sin(a)],w.eye.center);
        const v=dot(q,f.up)/f.halfHeight;
        low=min(low,v);top=max(top,v);
        right=max(right,abs(dot(q,f.right)/f.halfWidth));
      }
    }
    for(const p of outline){
      const q=subtract(p,w.eye.center),h=dot(q,f.up)/f.halfHeight,x=dot(q,f.right)/f.halfWidth;
      right=max(right,abs(x));low=min(low,h);top=max(top,h);
      left=max(left,h-.256*smooth(-.66,-.186,x));
    }
    const upper=height>520?.894:.826,bottom=height>520?.803:.789;
    const ceiling=height>520&&width>700?.678:upper;
    const zoom=min(w.zoom||1,.936/right,(bottom+upper)/max(.009,top-low),(bottom+ceiling)/max(.009,left-low));
    const lo=max(top-upper/zoom,left-ceiling/zoom),hi=low+bottom/zoom;
    const change=clamp((top+low-(upper-bottom)/zoom)*.347,lo,hi);
    const fit=1.-smooth(.016,.865,offset);
    const visible={...cam,center:add(cam.center,scale(f.up,change*fit*f.halfHeight)),
      zoom:cam.zoom*mix(1,zoom/(w.zoom||1),fit)};
    fitted={key,cam:visible};return visible;
  }
  const axes=()=>cameraAxes(framed(),canvas.clientWidth,canvas.clientHeight);
  const draw=()=>studio.frame(framed(),evening,hover);
  const press=(id,on)=>$(id).setAttribute("aria-pressed",String(on));
  function fail(e){
    console.error(e);busy=true;
    $("error").hidden=false;$("load").hidden=true;
    $("error").textContent=e.message||String(e);
    document.body.dataset.state="error";
  }
  function setLight(value){
    if(!Number.isFinite(value))throw TypeError("light expects 0..1");
    light=clamp(value);$("light").textContent=value>.5?"白天":"黄昏";
    press("light",value>.5);frame();
  }
  function setPause(yes){
    paused=yes;$("pause").textContent=yes?"继续":"暂停";press("pause",yes);
    previous=0;frame();
  }
  function onMode(name){
    mode=name;
    for(const key of ["detail","turn","inside","life","rocks","home"])$(key).setAttribute("aria-current",String(key===name));
  }
  function poseOf(name){
    const c=camera();
    if(name==="inside"&&recipe.artwork.game?.inside||name==="turn"&&recipe.artwork.garden.turn){
      const t=name==="inside"?recipe.artwork.game.inside:recipe.artwork.garden.turn;
      c.center=t.at.slice();c.yaw=t.yaw*Math.PI/180;c.pitch=t.pitch*Math.PI/180;c.zoom=t.zoom;
    }else if(name==="life"){
      const f=w.focusPoint;
      if(f){c.center=f.p.slice();c.zoom=f.zoom;
        if(f.angles)[c.yaw,c.pitch]=f.angles;else c.pitch=w.follow?.swimSize?.83:.31;}
    }else if(name==="detail"){
      const p=recipe.artwork.detail||w.treeStudy||brushViews[w.id]?.[1];
      if(p){c.center=p.slice(0,3);c.zoom=p[3];c.yaw=p[4]??c.yaw;c.pitch=p[5]??c.pitch;}
    }else if(/^brush[1-4]$/.test(name)&&brushViews[w.id]){
      const p=brushViews[w.id][Number(name.at(-1))-1];
      c.center=p.slice(0,3);c.zoom=p[3];c.yaw=p[4]??c.yaw;c.pitch=p[5]??c.pitch;
    }else if(name==="rocks"&&w.stones.length){
      c.center=w.stones[0].position.slice();c.zoom=3.07;c.pitch=.72;
    }else if(name==="back")c.yaw+=Math.PI;
    else if(name==="top")c.pitch=1.525;
    else if(name==="side")c.yaw+=Math.PI*.5;
    else if(name==="left")c.yaw-=.5323;
    else if(name==="right")c.yaw+=.5323;
    return c;
  }
  function visit(name){
    if(!w)return;goal=poseOf(name);onMode(name);play?.emit("view",name);frame();
  }
  function update(dt){
    const a=reduced.matches?1:1-exp(-dt*8);
    evening=mix(evening,light,reduced.matches?1:1-exp(-dt*4));
    if(abs(light-evening)<.001)evening=light;
    w.evening=evening;w.update(dt,paused?0:1);updateStones(w,dt,hand);
    if(!paused)play?.emit("frame",{dt,time:w.time});
    if(!goal)return;
    const follow=mode==="life"?w.follow:null,t=follow?.p||goal.center;
    cam.center=blend3(cam.center,t,a);
    cam.yaw+=Math.atan2(sin(goal.yaw-cam.yaw),cos(goal.yaw-cam.yaw))*a;
    cam.pitch=mix(cam.pitch,goal.pitch,a);cam.zoom=mix(cam.zoom,goal.zoom,a);
    if((!follow||paused)&&hypot(...subtract(cam.center,t))<.003&&abs(cam.zoom-goal.zoom)<.003&&
       abs(cam.pitch-goal.pitch)<.002&&abs(sin(.5*(cam.yaw-goal.yaw)))<.002){
      cam={...goal,center:[...t]};goal=null;
    }
  }
  function frame(){
    if(!w||busy||manual||lost||request||document.hidden||$("plate").open)return;
    request=requestAnimationFrame(t=>{
      request=0;
      if(manual||lost||busy||document.hidden||$("plate").open){previous=0;return;}
      try{
        const dt=previous?clamp((t-previous)/1000,.0001,.09):.016;
        previous=t;update(dt);draw();
        if(!paused||play?.active()||goal||light!==evening||hand?.stone||w.stones.some(s=>s.active)||
            w.stamps.some(s=>s.amount<.999)||w.rings.some(r=>w.now-r.at<2.59)||w.now-w.stirTime<3.6)frame();
        else previous=0;
      }catch(e){fail(e);}
    });
  }
  function manualCamera(){goal=null;onMode("");frame();}
  const local=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];};
  const ray=p=>axes().ray(...p);
  function slide(x,y){
    const f=axes();
    cam.center=add(cam.center,add(scale(f.right,x*2*f.halfWidth/canvas.clientWidth),scale(f.up,-y*2*f.halfHeight/canvas.clientHeight)))
      .map((v,i)=>clamp(v,i===1?-2.3:-7,i===1?5.4:7));
  }
  function zoom(ratio,p=null){
    manualCamera();const z=cam.zoom;cam.zoom=clamp(cam.zoom*ratio,.64,12);
    if(p){
      const [dx,dy]=subtract(p,axes().project(cam.center));
      slide(dx*(cam.zoom/z-1),dy*(cam.zoom/z-1));
    }
  }
  function turn(dx,dy){manualCamera();cam.yaw+=dx;cam.pitch=clamp(cam.pitch+dy,.04,Math.PI/2);}
  function stopHand(){
    if(hand?.stone)Object.assign(hand.stone,hand.before);
    hand=hover=pair=null;touches.clear();canvas.classList.remove("near");frame();
  }
  function pinch(){
    const [a,b]=[...touches.values()];return {p:blend3(a,b,.5),size:hypot(...subtract(a,b))};
  }
  function begin(e){
    if(!w||busy||e.button>1)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    const p=local(e);
    if(e.pointerType==="touch"){
      touches.set(e.pointerId,p);
      if(touches.size>1){
        const keep=[...touches.entries()];stopHand();for(const [i,v] of keep)touches.set(i,v);
        pair=pinch();return;
      }
    }
    if(hand)return;
    const pan=e.shiftKey||e.button===1,margin=e.pointerType==="touch"?39*axes().halfWidth/canvas.clientWidth:0;
    const stone=pan||w.hideRock?null:pickPebble(w,ray(p),margin);
    hand={p,start:p,id:e.pointerId,stone,pan,moved:false};
    if(stone){
      play?.emit("pick",{kind:"stone",index:w.stones.indexOf(stone),at:stone.position.slice()});
      goal=null;hand.before=pickupStone(stone);hand.goal=[stone.position[0],stone.position[2]];
      hand.off=subtract(axes().project(stone.position),p);
    }
    frame();
  }
  function move(e){
    if(!w||busy)return;
    const p=local(e);
    if(touches.has(e.pointerId)){
      touches.set(e.pointerId,p);
      if(touches.size>1){
        const after=pinch();
        if(pair&&min(pair.size,after.size)>3){
          zoom(after.size/pair.size,after.p);slide(...subtract(pair.p,after.p));
        }
        pair=after;return;
      }
    }
    if(!hand){
      if(e.pointerType==="touch")return;
      const hit=w.hideRock?null:pickPebble(w,ray(p));
      const active=play?.near(...p);
      canvas.style.cursor=active?"pointer":"";
      if(hit!==hover){hover=hit;canvas.classList.toggle("near",!!hit);frame();}
      return;
    }
    if(hand.id!==e.pointerId)return;
    const [dx,dy]=subtract(p,hand.p);
    hand.moved||=hypot(...subtract(p,hand.start))>3;hand.p=p;
    if(!hand.moved)return;
    if(hand.stone)hand.goal=placement(w,ray(add(p,hand.off)),hand.stone);
    else if(hand.pan){manualCamera();slide(-dx,-dy);}
    else turn(-dx*.0086,dy*.0069);
    frame();
  }
  function end(e){
    if(touches.delete(e.pointerId))pair=null;
    if(hand?.id!==e.pointerId)return;
    if(e.type!=="pointerup"){stopHand();return;}
    if(hand.stone){
      move(e);dropStone(w,hand.stone,hand.goal);
      play?.emit("drop",{index:w.stones.indexOf(hand.stone),goal:hand.goal.slice()});
    }
    else if(!hand.moved&&!hand.pan){
      const hit=play.api.pick(...local(e));
      play.emit("pick",hit);
      if(hit.kind==="spot")play.api.interact(hit.id);
      else {
        const p=hit.at;
        if(hit.kind==="water")play.api.ripple(p[0],p[2],.86);
        w.stir(p);
      }
    }
    hand=hover=null;canvas.classList.remove("near");frame();
  }
  canvas.onpointerdown=begin;canvas.onpointermove=move;
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end;
  canvas.onpointerleave=()=>{hover=null;canvas.classList.remove("near");frame();};
  canvas.addEventListener("wheel",e=>{if(!w||busy)return;e.preventDefault();zoom(exp(-clamp(e.deltaY,-120,120)*.00163),local(e));},{passive:false});
  canvas.ondblclick=()=>visit("home");
  canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true;fail(Error("图形上下文中断，正在等待浏览器恢复。"));});
  canvas.addEventListener("webglcontextrestored",()=>{lost=false;manual=false;beginScene();});
  window.addEventListener("resize",frame);window.addEventListener("blur",stopHand);
  document.addEventListener("visibilitychange",()=>{previous=0;frame();});
  document.addEventListener("keydown",e=>{
    if(!w||busy||e.altKey||e.metaKey||e.ctrlKey||$("plate").open)return;
    if(e.target.tagName==="BUTTON"&&[" ","Enter"].includes(e.key))return;
    const keys={ArrowLeft:()=>turn(-.11,0),ArrowRight:()=>turn(.11,0),
      ArrowUp:()=>turn(0,.08),ArrowDown:()=>turn(0,-.08),"+":()=>zoom(1.18),
      "=":()=>zoom(1.18),"-":()=>zoom(.85)," ":()=>setPause(!paused),
      Home:()=>visit("home"),l:()=>setLight(+!(light>.5)),L:()=>setLight(+!(light>.5)),r:()=>{stonesHome(w);frame();}};
    if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]();}
  });
  function info(){
    const meshes=[w.land,w.solid,w.green,w.canopy,w.water,...w.stones.map(s=>s.mesh),...w.actors.map(a=>a.mesh)];
    return {title:recipe.title,seed:w.variantSeed||recipe.seed,triangles:meshes.reduce((a,m)=>a+m.count/3,0),
      geometry:Object.fromEntries(["land","models","plants","canopy","water"].map((k,i)=>[k,meshes[i].count/3])),
      actors:w.actors.length,fish:w.actors.filter(a=>a.swimSize).map(a=>({p:a.p.slice(),hidden:a.hidden,bottom:w.collision.deck(a.p[0],a.p[2])})),
      stones:w.stones.length,pebbles:w.stones.map(s=>s.position.slice()),marks:w.stamps.length,loops:w.rings.length,
      ...(proof?{chroma:proof.state()}:{}),growth:w.growth,roots:w.plantStats,lightField:w.lightField,planted:w.plantedRoots,moves:w.moves||[],light:evening,angle:cam.yaw,pitch:cam.pitch,view:copy(framed()),
      time:w.time,paused,brushes:brushSets[w.id].map(q=>q.name),study:!!plate};
  }
  function sight(){
    const g=recipe.artwork.garden;
    if(!g?.form)return {};
    const b=g.borrow;
    const addresses={lead:g.lead.slice(1),echo:g.echo.slice(1)};
    if(b)addresses.borrow=b.at;
    const f=axes(),width=canvas.clientWidth,height=canvas.clientHeight,result={};
    for(const [key,v] of Object.entries(addresses)){
      const [x,y]=f.project(v),r=key==="borrow"?b.radius:.18;
      let visible=0;
      for(const [u,t] of [[0,0],[.66,0],[-.66,0],[0,.66],[0,-.66]]){
        const p=add(v,add(scale(f.right,u*r),scale(f.up,t*r)));
        const a=f.project(p),ray=f.ray(...a);
        const hit=dot(subtract(p,ray.origin),ray.direction)-r;
        if(a[0]<0||a[1]<0||a[0]>width||a[1]>height)continue;
        if(traceMesh(w.solid,ray,hit)<hit||traceMesh(w.land,ray,hit)<hit)continue;
        visible++;
      }
      result[key]={u:x/width,v:y/height,clearRays:visible,totalRays:5};
    }
    return result;
  }
  function variation(seed){
    if(recipe.album)throw Error("原景使用固定构图，只有自绘的场景能换种子。");
    if(!(Number.isInteger(seed)&&seed>0&&seed<=2147483646))throw Error("种子超出范围");
    freeze();
    const other=PaperLandscape.make({...recipe,seed});other.variantSeed=seed;studio.show(other);w=other;
    PaperInk.printStone(w,recipe.imprint);sampleBounds();
    cam=camera();w.update(0,0);draw();return info();
  }
  function freeze(){
    manual=true;stopHand();previous=0;goal=null;
  }
  function pose({view="home",yaw=0,pitch=null,zoom=null,dusk=0,time=null,shade=recipe.artwork.shadow?.strength??1,clean=true}={}){
    freeze();onMode(view);document.body.toggleAttribute("data-clean",clean);
    if(proof&&arguments[0]?.shade!=null)proof.set({enabled:shade>0});
    cam=poseOf(view);cam.yaw+=yaw;w.shadowMix=clamp(shade);
    if(pitch!=null)cam.pitch=pitch;
    if(zoom!=null)cam.zoom=zoom;
    w.evening=evening=light=dusk;
    if(time!=null){w.time=time;w.update(0,0);}
    draw();return canvas;
  }
  function resume(){
    manual=false;document.body.removeAttribute("data-clean");previous=0;setLight(light);frame();
  }
  async function beginScene(){
    try{
      if(!gl)throw Error("需要支持 WebGL 2 的浏览器。请检查浏览器硬件加速。");
      await Promise.all([studyImage.decode(),faunaStudy.decode()]);
      studio=createStudio();w=PaperLandscape.make(recipe);
      cam=camera();evening=light=w.evening||0;sampleBounds();
      studio.show(w);PaperInk.printStone(w,recipe.imprint);w.update(.001,0);draw();
      $("story").textContent=recipe.story;
      $("hint").textContent=(matchMedia("(pointer:coarse)").matches?"滑动转向 · 双指缩放":"拖动旋转 · 滚轮缩放")+
        (w.waterTint?" · 点水面":"")+(w.stones.length?" · 拖动小石":"");
      if(!play){
        play=WatercolorPlay.bind({game:recipe.artwork.game,story:recipe.story,world:()=>w,axes,frame,visit,setLight,setPause,info});
        Object.defineProperty(window,"WatercolorEngine",{value:play.api,writable:false});
      }
      const inside=recipe.artwork.game?.inside;
      $("inside").hidden=!inside;
      if(inside)$("inside").textContent=inside.name.slice(0,4);
      $("again").onclick=()=>{play.api.reset();visit("home");};
      const turn=recipe.artwork.garden.turn;
      $("turn").hidden=!turn;
      if(turn){$("turn").textContent=turn.name.slice(0,4);$("turn").title=turn.find;}
      $("detail").hidden=!(recipe.artwork.detail||w.treeStudy||brushViews[w.id]);
      $("life").hidden=!(w.archFocus||w.residents.length||w.propActors.length||w.animal||(recipe.album&&w.focusPoint));
      $("life").textContent=recipe.focus.length<=4?recipe.focus:"生灵";
      $("rocks").hidden=!w.stones.length;
      for(const id of ["home","turn","inside","detail","life","rocks"])$(id).onclick=()=>visit(id);
      function pigment(settings){
        const status=settings?proof.set(settings):proof.state();
        $("pigment").textContent={paint:"藏色",base:"原色",split:"对照"}[status.mode];
        $("pigment").setAttribute("aria-label","当前"+$("pigment").textContent+"，切换藏色显示");
        if(settings)draw();
        return status;
      }
      if(proof){
        $("pigment").hidden=false;
        pigment();
        $("pigment").onclick=()=>pigment({mode:({paint:"split",split:"base",base:"paint"})[proof.mode]});
      }
      $("light").onclick=()=>setLight(+!(light>.5));
      $("pause").onclick=()=>setPause(!paused);
      $("save").onclick=()=>{
        const link=document.createElement("a");
        link.download=recipe.title.replace(/[\\/:*?"<>|]/g,"_")+".png";
        link.href=studio.snapshot(framed(),evening);link.click();
      };
      if(plate){
        $("study").hidden=false;$("painting").src=plate;
        $("study").onclick=()=>{$("plate").showModal();};
        $("close").onclick=()=>$("plate").close();
        $("plate").onclose=()=>{previous=0;frame();};
      }
      window.watercolor={...(proof?{chroma:pigment}:{}),plate:()=>plate,entries:()=>[{title:recipe.title}],info,sight,variation,world:()=>w,checkGL:()=>gl.getError(),project:p=>axes().project(p),
        shot:(opt,quality=.942)=>pose(opt).toDataURL("image/jpeg",quality),
        print:opt=>pose(opt).toDataURL("image/png"),pose,freeze,resume,
        step:(dt=1/30,motion=true)=>{w.update(dt,motion?1:0);updateStones(w,dt,hand);draw();}};
      busy=false;$("load").hidden=$("error").hidden=true;document.body.dataset.state="ready";
      onMode("home");setPause(paused);setLight(evening);frame();
      window.dispatchEvent(new CustomEvent("watercolor:ready",{detail:play.api}));
    }catch(e){fail(e);}
  }
  beginScene();
})();
