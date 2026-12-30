"use strict";
(()=>{
const el=id=>document.getElementById(id);
const buttons=s=>[...document.querySelectorAll(s)];
const pressed=(b,v)=>b.setAttribute("aria-pressed",String(!!v));
const click=(id,fn)=>el(id).onclick=fn;
const make=(tag,text)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;return e;};
const sourceHTML=document.documentElement.outerHTML;
const data=JSON.parse(el("bundle").textContent);
const entries=data.cards.slice();
const albumList=data.selection?data.selection.map(id=>catalogue[id-1]):catalogue;
if(data.gallery)for(const ref of albumList)entries.push({recipe:{album:ref.id+1,title:ref.name,region:ref.province+" · "+ref.place,focus:ref.life,story:ref.composition},ref,plate:data.plates?.[Math.floor(ref.id/4)]});
const pad=n=>String(n).padStart(2,"0");
const copy=obj=>JSON.parse(JSON.stringify(obj));
const reduced=matchMedia("(prefers-reduced-motion: reduce)");
const coarse=matchMedia("(pointer:coarse)");
const modal=()=>document.querySelector("dialog[open]");
let pos=0,w,cam,goal,mode="",busy=false,lost=false,studio=null,paused=reduced.matches,evening=0,sun=0;
let manual=false,frameID=0,previous=0,notice=0,hand=null,hover=null,pair=null,ink=1,above=false,marks=false,plateMode="plate";
let bare=null,original=null,quiet=false,pendingPic=null;
const slots=new Map(),touches=new Map(),ranges={},layerNames=["地面","山石","植被","水与点景"];
const entry=()=>entries[pos];
const d=()=>entry().recipe;
const spec=()=>brushSets[w.id][ink];
const camera=()=>({...w.eye,center:[...w.eye.center],zoom:w.zoom||1,clearPage:true});
const axes=()=>cameraAxes(cam,canvas.clientWidth,canvas.clientHeight);
function toast(msg,ms=2600){
  const t=el("toast");t.textContent=msg;t.hidden=false;
  clearTimeout(notice);notice=setTimeout(()=>t.hidden=true,ms);
}
function fail(e){
  el("cover").hidden=true;el("error").hidden=false;
  el("error").querySelector("p").textContent=String(e?.message||e).slice(0,440);
  document.body.dataset.state="failed";
  manual=true;
}
function download(url,name){
  const a=make("a");a.href=url;a.download=name;
  document.body.append(a);a.click();a.remove();
}
const safeName=t=>t.trim().replace(/[\\/:*?"<>|]/g,"_").slice(0,62)||"landscape";
function saveText(v,name,kind="application/json"){
  const url=URL.createObjectURL(new Blob([v],{type:kind+";charset=utf-8"}));
  download(url,name);setTimeout(()=>URL.revokeObjectURL(url),15000);
}
function initBook(){
  el("pages").replaceChildren();
  for(const [i,{recipe:r}] of entries.entries()){
    if(i===0&&data.gallery&&data.cards.length)el("pages").append(make("h3","新作 · 可改参数"));
    if(i===data.cards.length)el("pages").append(make("h3",albumList.length===20?"山河入纸 · 二十景":"山河入纸 · 选景"));
    const b=make("button");
    b.append(make("i",r.album?pad(r.album):String.fromCharCode(65+i)),make("b",r.title),make("small",r.region));
    b.onclick=()=>{el("book").close();openEntry(i);};
    el("pages").append(b);
  }
}
function title(){
  const s=d(),ref=entry().ref,custom=!s.album;
  el("count").textContent=entries.length>1?pad(pos+1)+" / "+pad(entries.length):"";
  el("nav").hidden=entries.length===1;
  el("heading").textContent=s.title;
  el("region").textContent=s.region;
  el("note").textContent=s.story;
  document.querySelector(".caption").classList.toggle("wide",s.title.length>6);
  document.title=s.title+" · 山河入纸";
  el("trees").hidden=custom?!w.treeStudy:false;
  el("trees").textContent=custom?"枝叶":studyLabels[w.id];
  el("life").hidden=custom&&!(w.residents.length||w.propActors.length);
  el("life").textContent=(s.focus&&s.focus.length<=4)?s.focus:"生灵";
  el("stone").hidden=!w.stones.length;
  el("original").textContent=entry().plate?"原稿":ref?"取材":"构图";
  el("cardSection").hidden=!custom;el("handSection").hidden=custom;
  el("toCustom").parentElement.hidden=!data.cards.length;
  el("handSection").querySelector("p").textContent=data.cards.length?
    "这里可以分层、调笔和留影。要编辑参数或用聊天改景，请回到可编辑的场景。":
    "可以分层、调笔和留影。要更改模型，请在工坊源码的独立副本中编辑这幅小景。";
  el("hint").textContent=(coarse.matches?"滑动转向　双指缩放":"拖动转向　滚轮靠近")+(w.stones.length?"　石块可以拿起":"")+(w.waterTint?"　轻点水面":"");
  buttons("#pages button").forEach((b,i)=>b.setAttribute("aria-current",String(i===pos)));
}
function showDialog(id){
  stopHand();el(id).showModal();
}
function restoreScreen(){
  if(!modal()&&!manual)frame();
}
function ready(){
  el("cover").hidden=el("error").hidden=true;document.body.dataset.state="ready";frame();
}
function sizes(){
  const meshes=[w.land,w.solid,w.green,w.canopy,w.water,...w.stones.map(s=>s.mesh),...w.actors.map(a=>a.mesh)];
  const count=m=>Math.floor(m.count/3);
  return {triangles:meshes.reduce((s,m)=>s+count(m),0),geometry:{land:count(w.land),rock:count(w.solid),plants:count(w.green),leaf:count(w.canopy),water:count(w.water)},bytes:meshes.reduce((s,m)=>s+m.uploadBytes,0)};
}
function record(){
  const info=sizes();
  return {title:d().title,version:1,seed:d().seed,album:d().album,webgl:!!gl&&!gl.isContextLost(),
    ...info,actors:w.actors.length,stones:w.stones.length,roots:w.plantStats,shoots:w.growth,
    time:w.time,light:evening,view:copy(cam),size:[canvas.width,canvas.height],
    marks:w.stamps.length,imprint:w.imprint?.stone||null,pebbles:w.stones.map(s=>[...s.position]),loops:w.rings.length,
    fish:w.actors.filter(a=>a.swimSize).map(a=>({p:a.p.slice(),hidden:a.hidden,bottom:w.collision.deck(a.p[0],a.p[2])})),
    brushes:brushSets[w.id].map((b,j)=>({name:b.name,shape:b.gesture,water:w.brushFlow[j],strength:w.pigment[j],size:w.brushSize[j],turn:w.brushTurn[j]})),
    paused,mode,layer:currentStage,angle:cam.yaw,pitch:cam.pitch};
}
function buildWorld(i,replace=null){
  if(!gl||lost)throw Error("浏览器没有启用 WebGL 2。可先查看构图，或在支持硬件加速的浏览器中打开本页。");
  i=(i+entries.length)%entries.length;
  const row=replace||entries[i];
  if(!row.ref)validateScene(row.recipe,data.schema);
  if(!studio)studio=createStudio();
  if(w){stopHand();finishOuting();}
  let fresh=PaperLandscape.make(row.recipe);
  if(w&&!replace){
    slots.set(pos,{stones:w.modified?saveStones(w):null,brush:inkSettings(),imprint:w.imprint||null});
  }
  const saved=replace?null:slots.get(i);
  if(saved){
    resumeStones(fresh,saved.stones);
    for(const k of Object.keys(saved.brush))fresh[k].set(saved.brush[k]);
  }
  if(replace){entries[i]=row;slots.delete(i);initBook();}
  pos=i;w=fresh;cam=camera();goal=null;mode="";hover=null;bare=null;
  above=false;original=baseInk();ink=1;closeFine();
  el("toast").hidden=el("markers").hidden=el("slice").hidden=true;
  document.body.removeAttribute("data-cut");
  setStage("all");title();
  sun=evening=w.evening??0;setLight(evening);
  studio.show(w);sketch.renderMark(w,saved?saved.imprint:row.recipe.imprint);w.update(.001,0);syncTools();
  studio.frame(cam,evening,null);
  previous=0;
}
async function openEntry(i,replace=null){
  if(busy)return false;
  busy=true;el("cover").hidden=false;
  document.body.dataset.state="building";
  try{
    if(!manual)await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    if(gl)await Promise.all([studyImage.decode(),faunaStudy.decode()]);
    buildWorld(i,replace);
    ready();
    return true;
  }catch(e){
    if(replace&&w){
      ready();el("status").textContent=e.message;return false;
    }
    fail(e);return false;
  }finally{busy=false;}
}
function chooseCoat(key){
  if(!["base","paint","dry","wet"].includes(key))throw Error("未知的生灵着色模式");
  w.animalInk=key==="base"?0:1;
  w.animalWater=key==="dry"?-1:key==="wet"?1:null;
}
function applyCoat(key){
  chooseCoat(key);syncTools();frame();
}
let crossing=null,listening=null,audio=null;
function finishOuting(){
  if(crossing)crossing.end();
  crossing=listening=null;
  document.body.removeAttribute("data-outing");
}
function beginOuting(silent=false){
  const label=entry().ref&&PaperOuting.kinds[w.id];
  if(!label)return;
  stopHand();finishOuting();setMarkers(false);setStage("all");setSlice(null);
  const narrow=innerWidth<innerHeight*.918;
  mode="life";
  if(w.id===2){
    crossing=PaperOuting.crossing(w);
    document.body.dataset.outing="waiting";
    goal={...camera(),...PaperOuting.crabView(narrow)};
    toast("把大螃蟹左边的小石头移远些，让它走回洞口。",4700);
  }else if(w.id===1){
    goal={...camera(),...PaperOuting.bird(w,narrow)};
    document.body.dataset.outing="listening";
    if(!silent)wakeBird();
    else toast("轻点树干，听一听。",3600);
  }else if(w.id===18){
    goal={...camera(),...PaperOuting.bridge(narrow)};
    document.body.dataset.outing="bridge";
    toast("沿着水面，看看这道拱是怎么砌出来的。",3600);
  }
  syncTools();frame();
}
function wakeBird(){
  try{
    const Context=window.AudioContext||window.webkitAudioContext;
    if(!Context)throw Error("Web Audio unavailable");
    audio??=new Context();
    audio.resume().catch(()=>toast("浏览器限制了声音，请开启本页音频。"));
    listening=PaperOuting.listen(w);
    paused=false;toast("听它连敲几下，再轻点树干。",2250);
  }catch{toast("这里无法播放敲击声。仍可以观察啄木鸟。");}
  frame();
}
function playKnock(){
  const y=PaperOuting.knock(listening.taps,audio.sampleRate);
  const buffer=audio.createBuffer(1,y.length,audio.sampleRate);
  buffer.getChannelData(0).set(y);
  const b=audio.createBufferSource(),amp=audio.createGain();
  amp.gain.value=.297;b.buffer=buffer;b.connect(amp);amp.connect(audio.destination);b.start();
}
function advanceOuting(dt){
  if(crossing&&!crossing.home){
    crossing.step(dt);
    const result=crossing.home?"home":crossing.clear?"crossing":"waiting";
    if(result!==document.body.dataset.outing){
      document.body.dataset.outing=result;
      if(result==="home")toast("回家了。再点「送蟹回家」可以重玩。",3200);
      if(result==="crossing")el("toast").hidden=true;
    }
  }
  if(listening&&listening.step()){
    playKnock();
    if(listening.taps>=4)listening=null;
  }
}
function syncTools(){
  const inspect=mode==="life"||mode==="glow"||mode==="wood"||!!document.body.dataset.outing;
  el("subject").hidden=!inspect||!w.hasAnimals;
  const face=!!w.eyesView&&["tree","front","eyes","profile","portrait"].includes(mode);
  el("portraitTools").hidden=!face;
  if(face)for(const b of buttons("[data-portrait]"))pressed(b,b.dataset.portrait===mode);
  const label=entry().ref&&PaperOuting.kinds[w.id];
  el("outing").hidden=!label;
  if(label&&el("outing").textContent!==label)el("outing").textContent=label;
  el("logView").hidden=!w.woodStudy&&!w.lanternStudy;
  const text=w.lanternStudy?(mode==="glow"?"萤群":"近看"):(mode==="wood"?"小鱼":"倒木");
  if(el("logView").textContent!==text)el("logView").textContent=text;
  const choice=w.animalInk===0?"base":w.animalWater>0?"wet":w.animalWater<0?"dry":"paint";
  for(const b of buttons("[data-coat]"))pressed(b,b.dataset.coat===choice);
  pressed(el("life"),mode==="life");pressed(el("trees"),mode==="tree"||face);
  pressed(el("light"),sun>.5);pressed(el("stone"),!el("markers").hidden);
  pressed(el("pause"),paused);el("pause").textContent=paused?"继续":"暂停";
  pressed(el("palette"),!el("fine").hidden);
  document.body.toggleAttribute("data-near",!!mode||cam?.zoom>(w?.zoom||1)*1.31);
}
function setLight(amount){
  sun=clamp(amount);el("light").textContent=sun>.5?"白天":"黄昏";syncTools();frame();
}
function viewCamera(kind){
  const base=camera();
  if(kind==="mark"&&w.proof)return markCamera();
  if(kind==="tree"&&(w.treeStudy||studyFrames[w.id]||w.portrait))return {...base,...studyView(w)};
  if(w.eyesView&&["front","eyes","profile"].includes(kind))
    return {...base,...portraitView(w,kind,innerWidth<innerHeight*.93)};
  if(kind==="glow"&&w.lanternStudy){
    const b=w.lanternStudy;
    return {...base,yaw:-.119,pitch:.202,center:[...b.body.p],zoom:b.zoom*(innerWidth<.91*innerHeight?.631:.863)};
  }
  if(kind==="wood"&&w.woodStudy)return {...base,...w.woodStudy,zoom:innerWidth<innerHeight*.91?2.57:w.woodStudy.zoom};
  if(kind==="life"&&w.focusPoint){
    const point=w.focusPoint;
    const angles={0:[-.15,.36],2:[.17,.29],5:[-.24,.385],6:[.068,.32],7:[.176,.274],9:[-.283,.61],
      8:[.31,.882],10:[.54,.61],12:[.069,.426],13:[.11,.796],14:[.154,.29],15:[.51,.266],
      16:[-.218,.283],18:[-.02,.251],19:[.18,.243]};
    const [yaw,pitch]=point.angles||angles[w.id]||(w.residents?.[0]?.swimSize?[.33,.953]:[w.eye.yaw,w.eye.pitch]);
    return {...base,center:[...(w.follow?.p||point.p)],zoom:point.zoom,yaw,pitch};
  }
  if(kind==="stone"&&w.stones.length){
    const s=w.stones[0];
    return {...base,center:[...s.position],pitch:.682,zoom:4.6};
  }
  if(kind==="top")return {...base,pitch:Math.PI/2,yaw:0,center:[0,0,0],zoom:1.02};
  return base;
}
function visit(kind){
  stopHand();finishOuting();setMarkers(false);
  if(mode===kind)kind="";
  mode=kind;goal=viewCamera(kind);
  if(kind==="glow")setLight(1);
  if(kind!=="glow"&&kind!=="wood"&&kind!=="life"){w.animalInk=1;w.animalWater=null;}
  if(kind==="life"){
    if(w.id===19)setLight(1);
    if(!paused)w.stir(w.focusPoint.p);
    if(entry().ref)toast(entry().ref.observation,3500);
  }
  syncTools();frame();
}
function setMarkers(on){
  el("markers").hidden=!on;el("markers").replaceChildren();
  if(on){
    for(const [i,s] of w.stones.entries()){
      const b=make("button");
      b.dataset.number=i+1;b.setAttribute("aria-label","拾起第 "+(i+1)+" 块石头");
      b.onpointerdown=e=>begin(e,s);
      b.onkeydown=e=>{if(e.code==="Enter"){
        stopHand();const before=pickupStone(s),[x,,z]=before.position;
        dropStone(w,s,[x+.3,z+.35]);frame();
      }};
      el("markers").append(b);
    }
  }
  pressed(el("stone"),on);frame();
}
function placeMarkers(){
  if(el("markers").hidden)return;
  const view=axes();
  Array.from(el("markers").children).forEach((b,i)=>{
    const s=w.stones[i],[x,y]=view.project(s.position);
    b.style.left=x+"px";b.style.top=y+"px";b.hidden=!!s.held;
  });
}
function update(dt){
  const a=reduced.matches?1:1-exp(-dt*8);
  evening=mix(evening,sun,reduced.matches?1:1-exp(-dt*3.8));
  if(abs(sun-evening)<.0015)evening=sun;
  w.evening=evening;w.update(dt,paused?0:mode==="glow"?.239:1);updateStones(w,dt,hand);
  advanceOuting(dt);
  if(goal){
    const follow=mode==="life"?w.follow:mode==="glow"?w.lanternStudy?.body:null;
    const t=follow?follow.p:goal.center;
    cam.center=blend3(cam.center,t,mode==="glow"&&!reduced.matches?1-exp(-24*dt):a);
    cam.yaw+=Math.atan2(sin(goal.yaw-cam.yaw),cos(goal.yaw-cam.yaw))*a;
    cam.pitch=mix(cam.pitch,goal.pitch,a);cam.zoom=mix(cam.zoom,goal.zoom,a);
    if((!follow||paused)&&hypot(...subtract(cam.center,t))<.003&&abs(cam.zoom-goal.zoom)<.003&&abs(cam.pitch-goal.pitch)<.002&&abs(sin(.5*(cam.yaw-goal.yaw)))<.002){
      cam={...goal,center:[...t]};goal=null;
    }
  }
  syncTools();
}
function draw(){
  studio.frame(cam,evening,hover);placeMarkers();
}
function frame(){
  if(!w||lost||manual||frameID||document.hidden||modal())return;
  frameID=requestAnimationFrame(t=>{
    frameID=0;
    if(lost||manual||busy||document.hidden||modal()){previous=0;return;}
    try{
      const dt=previous?clamp((t-previous)/1000,.0001,.09):.016;previous=t;
      update(dt);draw();
      if(!paused||goal||crossing?.clear&&!crossing.home||sun!==evening||hand?.stone||w.stones.some(s=>s.active)||w.stamps.some(s=>s.amount<.999)||w.rings.some(r=>w.now-r.at<2.59)||w.now-w.stirTime<3.6)frame();
      else previous=0;
    }catch(e){fail(e);}
  });
}
function manualCamera(){
  goal=null;
  mode=w.eyesView&&["tree","front","eyes","profile","portrait"].includes(mode)?"portrait":"";
  syncTools();frame();
}
function local(e){
  const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top];
}
const ray=p=>axes().ray(...p);
function slide(x,y){
  const f=axes();
  cam.center=add(cam.center,add(scale(f.right,x*2*f.halfWidth/canvas.clientWidth),scale(f.up,-y*2*f.halfHeight/canvas.clientHeight)))
    .map((n,i)=>clamp(n,i===1?-2.3:-7,i===1?5.4:7));
}
function zoom(ratio,p=null){
  manualCamera();const z=cam.zoom;cam.zoom=clamp(cam.zoom*ratio,.65,w.eyesView?18.73:w.lanternStudy?w.lanternStudy.zoom*1.315:w.animal?.species==="woodpecker"?12.63:7.17);
  if(mode==="portrait"&&cam.zoom<=1.33){mode="";syncTools();}
  if(p){
    const [dx,dy]=subtract(p,axes().project(cam.center));
    slide(dx*(cam.zoom/z-1),dy*(cam.zoom/z-1));
  }
}
function turn(dx,dy){manualCamera();cam.yaw+=dx;cam.pitch=clamp(cam.pitch+dy,w.portrait&&(cam.zoom>1.7||cam.pitch<.085)?-.241:.085,Math.PI/2);}
function stopHand(){
  if(hand?.stone)Object.assign(hand.stone,hand.before);
  hand=hover=pair=null;touches.clear();canvas.classList.remove("near");frame();
}
function pinch(){
  const [a,b]=[...touches.values()];return {p:blend3(a,b,.5),size:hypot(...subtract(a,b))};
}
function begin(e,stone=null){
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
  stone=pan||w.hideRock?null:stone||pickPebble(w,ray(p),margin);
  hand={p,start:p,id:e.pointerId,stone,pan,moved:false};
  if(stone){
    goal=null;
    hand.before=pickupStone(stone);hand.goal=[stone.position[0],stone.position[2]];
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
    if(hit!==hover){hover=hit;canvas.classList.toggle("near",!!hit);frame();}
    return;
  }
  if(hand.id!==e.pointerId)return;
  const [dx,dy]=subtract(p,hand.p);
  hand.moved||=hypot(...subtract(p,hand.start))>3;
  hand.p=p;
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
  }else if(!hand.moved&&!hand.pan){
    const p=groundPoint(w,ray(local(e))),h=waterLevel(w,p[0],p[2]);
    if(h!==null&&p[1]<h+.062)w.ripple(p[0],p[2],.86,h);
    const wood=w.animal?.species==="woodpecker"&&document.body.dataset.outing==="listening";
    if(wood){
      const [x,y]=axes().project(w.animal.hole);
      const pt=local(e);
      if(abs(pt[0]-x)<max(44,canvas.clientWidth*.149)&&abs(pt[1]-y)<canvas.clientHeight*.72)wakeBird();
    }else if(!crossing)w.stir(p);
  }
  hand=hover=null;canvas.classList.remove("near");frame();
}
canvas.onpointerdown=e=>begin(e);canvas.onpointermove=move;
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=end;
canvas.onpointerleave=()=>{hover=null;canvas.classList.remove("near");frame();};
canvas.addEventListener("wheel",e=>{if(!w)return;e.preventDefault();zoom(exp(-clamp(e.deltaY,-120,120)*.00163),local(e));},{passive:false});
canvas.ondblclick=()=>visit("");
canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true;fail(Error("显卡上下文中断，等待浏览器恢复。"));});
canvas.addEventListener("webglcontextrestored",()=>{lost=false;manual=false;studio=null;openEntry(pos);});
window.addEventListener("resize",frame);
window.addEventListener("blur",stopHand);
document.addEventListener("visibilitychange",()=>{previous=0;frame();});
reduced.addEventListener?.("change",()=>{paused=reduced.matches;frame();});
document.addEventListener("keydown",e=>{
  if(!w||modal()||e.metaKey||e.ctrlKey||e.altKey||["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName))return;
  const arrow={ArrowLeft:[.14,0],ArrowRight:[-.14,0],ArrowUp:[0,.076],ArrowDown:[0,-.076]}[e.key];
  if(arrow)turn(...arrow);
  else if(e.code==="Space"&&e.target.tagName!=="BUTTON")el("pause").click();
  else if(e.key==="+"||e.key==="=")zoom(1.18);
  else if(e.key==="-")zoom(1/1.18);
  else if(e.key==="Home")visit("");
  else if(e.key.toLowerCase()==="l")el("light").click();
  else if(e.key.toLowerCase()==="b")el("palette").click();
  else if(e.key.toLowerCase()==="c")setSlice(above?null:.28);
  else if(e.key==="Escape"){
    if(hand)stopHand();else if(above)setSlice(null);else if(!el("fine").hidden)closeFine();else visit("");
  }else return;
  e.preventDefault();
});
let currentStage="all";
const stages={land:"地形",stone:"加山石",branch:"加枝干",canopy:"加树冠",river:"加水面",all:"全景"};
function setStage(k){
  const i=Object.keys(stages).indexOf(k);
  if(i<0)return;
  currentStage=k;w.hideRock=i<1;w.hidePlants=i<2;w.bareBranches=i<3;
  w.hideWater=i<4;w.hideLife=i<5;
  buttons("#stages button").forEach(b=>pressed(b,b.dataset.stage===k));frame();
}
function setSlice(z){
  above=z!==null;
  w.sliceAt=above?clamp(z,-2.3,2.3):null;
  document.body.toggleAttribute("data-cut",above);
  el("slice").hidden=!above;
  if(above){
    el("depth").value=z;el("depthLabel").textContent=z.toFixed(2);
    setMarkers(false);
  }
  frame();
}
for(const [key,label] of Object.entries(stages)){
  const b=make("button",label);b.dataset.stage=key;
  b.onclick=()=>{setStage(key);el("desk").close();toast(label);};
  el("stages").append(b);
}
el("depth").oninput=e=>setSlice(Number(e.target.value));
click("cutDone",()=>setSlice(null));
click("cut",()=>{closeFine();setSlice(.28);});
click("prev",()=>openEntry(pos-1));click("next",()=>openEntry(pos+1));
click("pick",()=>showDialog("book"));
click("contents",()=>entries.length>1?showDialog("book"):showStudy());
for(const b of buttons("[data-coat]"))b.onclick=()=>{el("toast").hidden=true;applyCoat(b.dataset.coat);};
click("outing",()=>beginOuting());
click("logView",()=>{el("toast").hidden=true;visit(w.lanternStudy?(mode==="glow"?"life":"glow"):(mode==="wood"?"life":"wood"));});
for(const b of buttons("[data-portrait]"))b.onclick=()=>{
  el("toast").hidden=true;
  mode="";visit(b.dataset.portrait);
};
click("trees",()=>visit(w.eyesView&&!el("portraitTools").hidden?"":"tree"));click("life",()=>visit("life"));
click("zoomIn",()=>zoom(1.24));click("zoomOut",()=>zoom(1/1.24));
click("home",()=>{setStage("all");setSlice(null);visit("");});
click("stone",()=>{setStage("all");setMarkers(el("markers").hidden);if(!el("markers").hidden)toast("按住标出的石头，移到别处再松手。");});
click("light",()=>setLight(sun>.5?0:1));
click("pause",()=>{paused=!paused;if(!paused&&(mode==="life"||mode==="glow"))goal=viewCamera(mode);syncTools();frame();});
click("undo",()=>{stopHand();finishOuting();stonesHome(w);el("desk").close();frame();});
function saveShot(){download(studio.snapshot(cam,evening),safeName(d().title)+".png");}
click("photo",saveShot);click("snapshot",saveShot);click("report",()=>saveText(JSON.stringify(record(),null,2),"inspection.json"));
click("retry",()=>location.reload());click("errorStudy",()=>showStudy());
buttons("dialog").forEach(dlg=>{dlg.onclose=restoreScreen;dlg.querySelector("[data-close]").onclick=()=>dlg.close();});
function inkSettings(){
  const out={};
  for(const k of ["pigment","brushFlow","brushSize","brushTurn"])out[k]=[...w[k]];
  if(bare)out.pigment=bare.slice();
  return out;
}
function baseInk(){
  const out={};
  for(const [key,prop,def] of [["pigment","strength",1],["brushFlow","water",0],["brushSize","size",100],["brushTurn","turn",0]]){
    out[key]=Array.from({length:4},(_,j)=>d().brushes?.[j]?.[prop]??def);
  }
  return out;
}
function crop(context,source,size=192){
  context.clearRect(0,0,size,size);context.drawImage(source,0,0,size,size);
}
function swatch(){
  const s=spec(),sample=w.swatches[ink];
  el("findPrint").hidden=el("erasePrint").hidden=!w.proof;
  el("brushName").textContent=s.name;el("layer").textContent=tipNames[s.tip]+" · "+s.gesture;
  buttons("#swatches button").forEach((b,j)=>pressed(b,j===ink));
  crop(el("tip").getContext("2d"),paperPigment(sample.nib,s,nibSeed(w.id,ink),1));
  crop(el("field").getContext("2d"),sample);
  for(const [k,settings] of Object.entries(ranges)){
    let value=k==="pigment"?Math.round((bare||w.pigment)[ink]*100):w[k][ink];
    settings.slider.value=value;settings.out.textContent=value+settings.unit;
  }
  pressed(el("washOff"),!!bare);el("washOff").textContent=bare?"还原罩染":"对照底色";frame();
}
function restorePaint(){
  if(!bare||!w)return;
  w.pigment.set(bare);bare=null;
}
function closeFine(){
  restorePaint();el("fine").hidden=true;document.body.removeAttribute("data-fine");
  syncTools();frame();
}
function tune(){
  if(!el("fine").hidden){closeFine();return;}
  setSlice(null);setMarkers(false);
  el("swatches").replaceChildren(...brushSets[w.id].map((b,i)=>{
    const button=make("button",layerNames[i]),stripe=make("i");button.title=b.name;
    stripe.style.background="linear-gradient(100deg,"+b.inks.map(rgbStyle).join(",")+")";
    button.append(stripe);button.onclick=()=>{ink=i;swatch();};return button;
  }));
  el("fine").hidden=false;document.body.setAttribute("data-fine","");
  syncTools();swatch();
}
for(const [label,key,low,high,step,unit] of [
  ["含水","brushFlow",-100,100,1,"%"],["浓度","pigment",0,185,1,"%"],["大小","brushSize",36,270,1,"%"],["转角","brushTurn",-180,180,1,"°"]]){
  const row=make("label",label),slider=make("input"),out=make("output");
  slider.type="range";slider.min=low;slider.max=high;slider.step=step;slider.id=key;
  ranges[key]={slider,out,unit};
  slider.oninput=()=>{
    restorePaint();const v=Number(slider.value);
    w[key][ink]=key==="pigment"?v/100:v;
    if(key==="brushFlow")studio.recoat(ink);
    swatch();
  };
  row.append(slider,out);el("mix").append(row);
}
click("palette",tune);click("closeFine",closeFine);
click("washOff",()=>{
  if(bare)restorePaint();else{bare=Array.from(w.pigment);w.pigment.fill(0);}
  swatch();
});
click("clearInk",()=>{
  restorePaint();for(const k of Object.keys(original))w[k].set(original[k]);
  for(let j=0;j<4;j++)studio.recoat(j);swatch();
});
click("nib",()=>download(w.swatches[ink].nib.toDataURL(),safeName(spec().name)+"-笔尖.png"));
click("tile",()=>download(w.swatches[ink].toDataURL(),safeName(spec().name)+"-纹理.png"));
function imprint(rows,chosen) {
  const eye={...cam,pitch:clamp(cam.pitch,.373,.863)};
  const {right,up,view}=cameraAxes(eye,canvas.clientWidth,canvas.clientHeight);
  const visibility=s=>{
    const ray={origin:add(s.position,scale(view,9)),direction:scale(view,-1)};
    const until=9-s.radius*.75;
    let weight=s.radius+(s===w.tracing ? .29 : 0)+(s===w.proof?.stone ? .18 : 0);
    if(traceMesh(w.land,ray,until)<until||traceMesh(w.solid,ray,until)<until)weight-=1;
    if(traceMesh(w.green,ray,until)<until)weight-=.35;
    if(s.active || s.position[1]<.0)weight-=.21;
    return weight;
  };
  const rank=w.stones.map(stone=>({stone,score:visibility(stone)})).sort((a,b)=>b.score-a.score);
  const stone=w.stones[chosen-1]||rank[0].stone;
  const [x,y,z,k]=stone.rotation;
  const axes=[right,up,view].flatMap(v=>rotateVector(v,[-x,-y,-z,k]));
  const record={stone:w.stones.indexOf(stone)+1,axes:axes.map(v=>Math.round(clamp(v,-1,1)*1e6)/1e6),dabs:rows};
  sketch.renderMark(w,record);
  visitMark();
}
function visitMark(){
  if(!w.proof)return;
  stopHand();closeFine();setStage("all");setSlice(null);setMarkers(false);mode="mark";
  const {stone,axes}=w.proof;
  const n=rotateVector(axes.slice(6),stone.rotation);
  goal=markCamera();
  toast(n[1]<-.21?"印记翻到了下面。再滚动一次，或在工坊里将石块归位。":
    "印在第 "+w.imprint.stone+" 块石头上。转动或换光看看。",3450);
  syncTools();frame();
}
function markCamera(){
  const {stone,axes}=w.proof;
  const n=rotateVector(axes.slice(6),stone.rotation);
  return {...camera(),center:[...stone.position],yaw:Math.atan2(n[0],n[2]),pitch:clamp(Math.asin(clamp(n[1],-1,1)),.151,1.164),zoom:6.12};
}
const sketch=paperTest({el,modal:showDialog,imprint,restoreScreen,download:(art,name)=>download(art.toDataURL(),safeName(name)+".png")});
click("tryInk",()=>{closeFine();sketch.open(w,entry(),ink);});
click("findPrint",visitMark);
click("erasePrint",()=>{w.proof=w.imprint=null;swatch();toast("已洗掉石面印记。");});
function studyNotes(){
  const item=entry(),s=d(),ref=item.ref;
  el("studyHeading").textContent=s.region+"　"+s.title;
  const parts=ref?[["构图",ref.composition],["观察",ref.observation]]:[["用意",s.study.intent],["取舍",s.study.decision],["避免",s.study.avoid]];
  el("studyText").replaceChildren(...parts.map(([k,v])=>{const p=make("p");p.append(make("strong",k+"　"),document.createTextNode(v));return p;}));
  const sources=ref?.sources||s.sources;
  el("sources").replaceChildren(...sources.map(row=>{
    const li=make("li"),a=make("a",row.label+" ↗");a.target="_blank";a.rel="noopener noreferrer";a.href=row.url||row.href;
    li.append(a);if(row.use)li.append("　"+row.use);return li;
  }));
  el("modes").hidden=el("concept").hidden=!!ref&&!item.plate;
  el("plan").hidden=el("spots").hidden=!!ref;
  el("plate").textContent=ref?"水彩构图稿":"水彩试稿";
  el("plate").hidden=!item.plate;
  el("plan").textContent=item.plate?"构图俯视":"构图俯视 · 参数草图";
}
async function studyPaint(){
  if(entry().ref&&!entry().plate)return;
  pressed(el("plate"),plateMode==="plate");pressed(el("plan"),plateMode==="plan");pressed(el("spots"),marks);
  try{await WatercolorStudy.view(el("concept"),entry(),plateMode,marks);}
  catch(e){el("studyHeading").textContent="试稿无法解码，请选择有效图片";if(entry().ref)el("concept").hidden=true;else {plateMode="plan";WatercolorStudy.plan(el("concept").getContext("2d"),d(),marks);}}
}
function showStudy(){
  marks=false;plateMode=entry().plate?"plate":"plan";studyNotes();showDialog("ideas");studyPaint();
}
el("ideas").onclose=()=>{if(!w&&!manual)openEntry(pos);else restoreScreen();};
click("original",showStudy);click("plate",()=>{plateMode="plate";studyPaint();});
click("plan",()=>{plateMode="plan";studyPaint();});click("spots",()=>{marks=!marks;studyPaint();});
click("savePlan",()=>download(el("concept").toDataURL(),safeName(d().title)+"-构图.png"));
function activeRecipe(){
  const r=copy(d());
  if(!r.album){
    r.light.start=Math.round(sun*1000)/1000;
    if(w.imprint)r.imprint=copy(w.imprint);else delete r.imprint;
    r.brushes.forEach((b,j)=>{
      b.strength=Math.round((bare||w.pigment)[j]*100)/100;
      b.size=w.brushSize[j];b.water=w.brushFlow[j];b.turn=w.brushTurn[j];
    });
  }
  return r;
}
function renderBrief(){
  if(!el("dialogue").open||entry().ref)return;
  const wish=el("wish").value.trim()||"保留题材和主要轮廓，整理前后景虚实，并改为日落前的暖光。";
  const content=el("recipe").value;
  let scene;
  try{scene=JSON.stringify(parseSceneText(content));}catch{scene=content.slice(0,18000);}
  el("brief").value=data.chat+"\n\n我的创作要求\n"+wish+"\n\n当前场景参数\n"+scene;
}
function formatted(v){
  const s=JSON.stringify(v,null,2);
  return new TextEncoder().encode(s).length>185000?JSON.stringify(v):s;
}
function editor(v){el("recipe").value=formatted(v);renderBrief();}
el("wish").oninput=el("recipe").oninput=renderBrief;
el("dialogue").ontoggle=renderBrief;
click("toCustom",()=>{el("desk").close();openEntry(0);});
click("copyPrompt",async()=>{
  renderBrief();const t=el("brief");
  try{
    await navigator.clipboard.writeText(t.value);
    el("promptHint").textContent="已复制。把完整提示发给助手，收到 JSON 后点「去粘贴回复」。";
  }catch{
    t.focus();t.select();t.setSelectionRange(0,t.value.length);
    el("promptHint").textContent="浏览器限制自动复制。提示词已选中，请用复制命令或长按复制。";
  }
});
click("receive",()=>{
  el("dialogue").open=false;el("advanced").open=true;
  el("status").textContent="请把回复的整段 JSON 粘贴到选中的位置，再点「用新参数重建」。";
  const input=el("recipe");
  input.focus();input.select();input.setSelectionRange(0,input.value.length);
  input.scrollIntoView({block:"center"});
});
click("firstDraft",()=>{
  const initial=data.cards[pos];
  pendingPic=initial.plate?{url:initial.plate,name:initial.recipe.study.image}:null;
  editor(initial.recipe);el("advanced").open=true;
  el("status").textContent="已取回打开本页时的参数，点击「用新参数重建」恢复。";
});
function desk(){
  const info=sizes();
  el("geometry").textContent=info.triangles.toLocaleString()+" 个三角面，"+(info.bytes/1048576).toFixed(1)+" MiB 网格缓冲。"+w.stones.length+" 块活动石，"+w.actors.length+" 个动画部件。";
  el("guide").textContent="逐层查看。选「全景」恢复所有层。笔触面板可对照底色。";
  el("status").textContent="";el("advanced").open=false;el("dialogue").open=false;
  el("wish").value="";
  el("promptHint").textContent="提示词包含当前参数。发送前请检查内容，页面不会上传文件。";
  pendingPic=null;editor(activeRecipe());showDialog("desk");
}
function draft(){
  const recipe=parseSceneText(el("recipe").value);
  validateScene(recipe,data.schema);
  const image=recipe.study.image;
  const plate=image?(pendingPic?.name===image?pendingPic.url:image===d().study.image?entry().plate:null):null;
  if(image&&!plate)throw Error("请用「选试稿」选择 "+image+"，或删除 study.image 字段。");
  return {recipe,plate};
}
function action(fn){
  return async()=>{try{el("status").textContent="";await fn();}catch(e){el("status").textContent=e.message;el("advanced").open=true;}};
}
click("more",desk);click("load",()=>el("file").click());click("addStudy",()=>el("pic").click());
el("file").onchange=action(async()=>{
  const file=el("file").files[0];if(!file)return;el("file").value="";
  if(file.size>196608)throw Error("参数文件请控制在 192 KiB 内。");
  const config=parseSceneText(await file.text());validateScene(config,data.schema);
  pendingPic=null;editor(config);el("advanced").open=true;el("status").textContent="参数已校验，点「用新参数重建」后显示。";
});
el("pic").onchange=action(async()=>{
  const file=el("pic").files[0];if(!file)return;el("pic").value="";
  if(!["image/png","image/webp","image/jpeg"].includes(file.type)||file.size>12000000)throw Error("试稿需为 12 MB 以下的 PNG、JPEG 或 WebP。");
  const fileReader=new FileReader();
  const url=await new Promise((resolve,reject)=>{
    fileReader.onload=()=>resolve(fileReader.result);fileReader.onerror=()=>reject(Error("读取试稿失败"));fileReader.readAsDataURL(file);
  });
  const test=new Image();test.src=url;await test.decode();
  const c=parseSceneText(el("recipe").value);
  c.study.image=/^[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.(png|jpg|jpeg|webp)$/.test(file.name)?file.name:"study."+file.type.split("/")[1];
  pendingPic={url,name:c.study.image};editor(c);el("advanced").open=true;
  el("status").textContent="本地试稿 "+c.study.image+" 已选好。用新参数重建后可在「原稿」查看。";
});
click("apply",action(async()=>{const row=draft();if(await openEntry(pos,row))el("desk").close();}));
click("reseed",action(()=>{const c=parseSceneText(el("recipe").value);c.seed=1+(Math.imul(c.seed,1664525)+1013904223>>>0)%2147483646;editor(c);}));
click("exportCard",action(()=>{const r=validateScene(parseSceneText(el("recipe").value),data.schema);saveText(formatted(r)+"\n","scene.json");}));
click("savePage",action(()=>{
  const row=draft();
  const json=JSON.stringify({schema:data.schema,cards:[row],gallery:false,study:false,chat:data.chat}).replaceAll("<","\\u003c").replaceAll(">","\\u003e").replaceAll("&","\\u0026");
  const start='<script id="bundle" type="application/json">',end='<'+"/script>";
  const i=sourceHTML.indexOf(start)+start.length,j=sourceHTML.indexOf(end,i);
  if(i<start.length||j<0)throw Error("无法定位页面模板，请使用 build。");
  const label=make("span",row.recipe.title+" · 山河入纸").innerHTML;
  const head=sourceHTML.slice(0,i).replace(/<title>[\s\S]*?<\/title>/,()=>"<title>"+label+"</title>");
  const body=head+json+sourceHTML.slice(j);
  saveText("<!doctype html>\n<!-- watercolor-worlds:1 -->\n"+body+"\n",safeName(row.recipe.title)+".html","text/html");
}));
// Public read-only diagnostics plus deterministic frame capture. The caller
// controls scene time. No script loading, host access or external services.
function controlled(){
  if(frameID)cancelAnimationFrame(frameID);
  manual=true;frameID=0;previous=0;
  goal=null;stopHand();paused=true;
}
function frameAt(options={}){
  controlled();
  const {view="wide",time=0,light=d().light?.start??0,layer="all",yaw=0,pitch=0,zoom=1,slice=null,center=null}=options;
  if(["eyes","front","profile"].includes(view)&&!w.eyesView||view==="wood"&&!w.woodStudy||view==="glow"&&!w.lanternStudy)
    throw Error("本景没有指定的特写机位 "+view);
  if("coat" in options)chooseCoat(options.coat);
  evening=sun=w.evening=clamp(light);
  w.time=w.now=max(0,time);w.update(0,0);
  cam=viewCamera(view);
  cam.yaw+=yaw*Math.PI/180;cam.pitch=clamp(cam.pitch+pitch*Math.PI/180,w.portrait?-.241:.064,1.57079);cam.zoom*=zoom;
  if(center)cam.center=[...center];mode=view;
  setStage(layer);setSlice(slice);
  if("pigments" in options)w.pigment.set(options.pigments);
  draw();
  return canvas;
}
function resume(){
  document.body.removeAttribute("data-clean");manual=false;paused=reduced.matches;mode="";
  setStage("all");setSlice(null);visit("");frame();
}
function planSlot(i){
  if(!Number.isInteger(i)||i<0||i>=entries.length)throw Error("景号越界");
  controlled();buildWorld(i);return record();
}
window.watercolor={
  entries:()=>entries.map(({recipe:r})=>({title:r.title,region:r.region,focus:r.focus,seed:r.seed,album:r.album})),
  index:()=>pos,initial:()=>copy(d()),info:record,load:planSlot,pose:frameAt,resume,
  print:options=>frameAt(options).toDataURL("image/png"),
  shot:(options,quality=.96)=>frameAt(options).toDataURL("image/jpeg",quality),
  brush:(i,nib=false)=>{const item=w.swatches[i];return (nib?item.nib:item).toDataURL("image/png");},
  concept:async(type="plan",marks=true)=>{
    if(entry().ref&&type==="plan")throw Error("手工范例不带俯视草图。");
    if(entry().ref&&!entry().plate)throw Error("手工范例的试稿需要在 demo 命令中加 --plates。");
    if(type==="plate"&&!entry().plate)throw Error("没有水彩原稿，可使用 plan 镜头。");
    await WatercolorStudy.view(el("concept"),entry(),type,marks);return el("concept");
  },
  project:p=>axes().project(p),card:activeRecipe,validate:r=>validateScene(r,data.schema),
  checkGL:()=>gl.getError(),freeze:controlled,
  step:(dt=1/30,motion=true)=>{w.update(dt,motion?1:0);updateStones(w,dt,hand);draw();},
  world:()=>w
};
initBook();
const key=location.hash.slice(1);
const [address,requested]=key.split("?");
const init=address.startsWith("ref-")?entries.findIndex(x=>x.recipe.album===Number(address.slice(4).replace(/-(wood|face|eyes)$/,""))):Number(address)-1;
pos=Number.isInteger(init)&&init>=0&&init<entries.length?init:0;
if(key==="study"||(data.study&&!key)){
  el("cover").hidden=true;document.body.dataset.state="study";showStudy();
}else openEntry(pos).then(ok=>{
  if(!ok)return;
  const q=new URLSearchParams(requested||"");
  if(!key&&data.first)q.set("view",data.first);
  if(q.get("view")==="play"&&entry().ref&&PaperOuting.kinds[w.id])beginOuting(true);
  else if((address==="ref-17-eyes"||q.get("view")==="eyes")&&w.eyesView)visit("eyes");
  else if(["front","profile"].includes(q.get("view"))&&w.eyesView)visit(q.get("view"));
  else if((address==="ref-17-face"||q.get("view")==="face")&&w.portrait)visit("tree");
  else if((address==="ref-09-wood"||q.get("view")==="wood")&&w.woodStudy)visit("wood");
  else if(q.get("view")==="glow"&&w.lanternStudy)visit("glow");
  else if(q.get("view")==="life"&&w.focusPoint)visit("life");
  if(q.get("dusk")==="1")setLight(1);
  if(q.has("ink"))applyCoat(q.get("ink"));
});
})();
