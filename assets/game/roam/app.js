"use strict";
(()=>{
 const $=k=>document.getElementById(k),on=(name,fn)=>$(name).addEventListener("click",fn),tag=(name,text)=>{const n=document.createElement(name);n.textContent=text;return n;};
 const payload=JSON.parse($("gameData").textContent),{cards}=payload,D=document.body.dataset;
 const {hypot,abs,cos,sin,min,max,atan2,PI}=Math,rad=PI/180,limit=(x,lo,hi)=>min(hi,max(lo,x)),two=n=>String(n).padStart(2,"0");
 const map=$("plain"),mini=$("mini").getContext("2d"),ctx=map.getContext("2d"),field=$("scene"),memo=new Map(),pressed=new Set();
 let nav,model,layer=null,index=-1,flat=payload.plain,paused=false,pending=false,trouble="",lost=false,manual=false;
 let yaw=0,pitch=.52,touchX=0,touchY=0,temperature=.087,sunset=false,pigment=true,zoom=1,full=false,look=null,view=null,scale=1,turn=0;
 let time=0,lastDraw=0,rest=0,notice=0,sign=0,action=-1,pin=0,seen=false;
 const dark=()=>document.hidden||!!document.querySelector("dialog[open]");
 const state=()=>nav.snapshot();
 const current=()=>cards[index];
 const frame=cb=>requestAnimationFrame(cb);
 const ok=(i,v)=>$(i).setAttribute("aria-pressed",String(v));
 function toast(words,millis=2800){
   clearTimeout(notice);$("callout").textContent=words;$("callout").hidden=false;
   if(millis)notice=setTimeout(()=>$("callout").hidden=true,millis);
 }
 function issue(e){
   D.state="failed";$("cover").hidden=true;$("error").hidden=false;$("error").textContent=String(e.message||e);
 }
 function unlock(){
   pressed.clear();touchX=touchY=0;$("touchpad").querySelector("i").style.transform="";
 }
 function refresh(){
   const q=current(),s=state();$("floor").textContent=s.floor;
   $("folio").textContent=two(index+1);$("region").textContent=q.region;$("title").textContent=q.title;document.title=q.title+" · 纸上漫游";
   $("tally").textContent=(s.done?"已到齐 ":"路线簿 ")+s.found.length+" / "+model.points.length;
   $("progress").replaceChildren(...model.points.map((p,j)=>{
     const i=tag("i","");i.className=s.found.includes(j)?"on":"";return i;
   }));
   $("pause").textContent=paused?"继续":"暂停";ok("pause",paused);
   $("light").textContent=sunset?"白天":"黄昏";$("lens").textContent=full?"跟随":"全景";
   $("scheme").textContent=flat?"水彩":"平面";ok("scheme",flat);
   $("pigment").hidden=$("light").hidden=$("lens").hidden=flat;ok("pigment",pigment);
   $("scheme").hidden=!layer;$("miniButton").hidden=flat;$("portSign").hidden=true;
   D.zoom=flat||full?"wide":"near";
   field.hidden=flat;map.hidden=!flat;
   $("goList").disabled=cards.length===1;$("change").hidden=cards.length===1;
   const i=cards.findIndex(x=>x.plan.kind==="port"),room=cards.findIndex(x=>x.plan.kind==="cabin");
   action=-1;
   if(model.kind==="port"&&room>=0&&s.near===model.points.length-1)action=room;
   else if(model.inside&&i>=0&&s.done&&hypot(s.p[0]-model.spawn.p[0],s.p[2]-model.spawn.p[2])<.481)action=i;
   $("pass").hidden=action===-1;$("pass").textContent=action===room?"进猎人小屋 ›":"回到海岛 ›";
 }
 function camera(s,immediate,dt){
   const q=current(),small=field.clientWidth<field.clientHeight*.918,base=q.camera.target;
   const wanted=full?base:[s.p[0],s.p[1]+(model.inside?.353:.261),s.p[2]];
   const extent=full?[model.inside?3.236:3.451,model.inside?2.656:2.379]:[small?1.161:1.471,small?1.076:1.027];
   if(!full&&model.inside){extent[0]*=1.12;extent[1]*=1.126;}
   const k=immediate||!look?1:1-Math.exp(-dt*8.28);
   if(!look)look=wanted.slice();
   for(let j=0;j<3;j++)look[j]+=(wanted[j]-look[j])*k;
   const h=extent[0]/zoom,v=extent[1]/zoom;
   view={yaw,pitch,center:look.slice(),extent:[h,v],light:temperature,chroma:{enabled:pigment}};
 }
 function view2D(s){
   const ratio=Math.min(2,window.devicePixelRatio||1),w=Math.round(map.clientWidth*ratio),h=Math.round(map.clientHeight*ratio);
   if(map.width!==w||map.height!==h){map.width=w;map.height=h;}
   const edges=model.paths.flatMap(o=>[abs(o.x)+o.xw+.174]),deep=model.paths.flatMap(o=>[abs(o.z)+o.zw+.199]);
   scale=min(w,h)*.46/hypot(max(.5,...edges),max(.5,...deep));
   turn=-yaw;Workshop.drawPlan(ctx,model,{compact:true,height:s.p[1],avatar:s,turn});
   ctx.save();ctx.translate(w*.5,h*.51);ctx.rotate(turn);ctx.scale(scale,scale);
   model.points.forEach(({p},i)=>{
     ctx.beginPath();ctx.arc(p[0],p[2],.081,0,PI*2);ctx.fillStyle=s.found.includes(i)?"#316957":"#a9462c";
     ctx.fill();ctx.save();ctx.translate(p[0],p[2]);ctx.rotate(-turn);ctx.scale(1/scale,1/scale);
     ctx.fillStyle="#fffce6";ctx.font="600 "+max(10,Math.floor(scale*.113))+"px system-ui";ctx.textBaseline="middle";ctx.textAlign="center";ctx.fillText(s.found.includes(i)?"✓":String(i+1),0,0);ctx.restore();
   });
   ctx.restore();
 }
 function draw(immediate=false,dt=.018){
   if(!nav||pending||lost)return;
   const s=state();
   if(flat)view2D(s);
   else{
     camera(s,immediate,dt);layer.draw(s,view);
     const p=layer.project([s.p[0],s.p[1]+(model.inside?.548:.386),s.p[2]]);
     const arrow=$("portSign");arrow.hidden=!full;arrow.style.left=p[0]+"px";arrow.style.top=(p[1]-6)+"px";
     Workshop.drawPlan(mini,model,{compact:true,avatar:s,turn:-yaw,height:s.p[1]});
   }
   if($("floor").textContent!==s.floor)$("floor").textContent=s.floor;
 }
 function style(setFlat){
   flat=!!setFlat||!layer;refresh();draw(true);
   toast(flat?"平面行走 · 收集进度保留":"水彩漫游 · 收集进度保留",1463);
 }
 function switchView(){
   full=!full;zoom=1;
   if(full)pitch=model.inside?.491:.411;
   else pitch=model.inside?.562:.579;
   refresh();draw(true);
 }
 function changeTime(){
   sunset=!sunset;if(paused||manual)temperature=sunset?1:0;
   refresh();draw();
 }
 function changePause(){
   paused=!paused;unlock();refresh();time=0;draw(true);
   if(paused)toast("暂停中 · 仍可旋转、缩放或切换画面",1600);
 }
 function home(clear=false){
   const guard=nav.snapshot().found;nav.home();
   if(!clear){const row=nav.save();row.state.found=guard;nav.resume(row);}
   yaw=full?current().camera.yaw*rad:0;pitch=full?.441:.583;zoom=1;
   look=null;unlock();refresh();draw(true);
 }
 function cache(){
   if(index<0||!nav)return;
   memo.set(index,{walk:nav.save(),yaw,pitch,temperature,sunset,zoom,full,pigment});
 }
 function choose(i,reset=false){
   if(pending||i>=cards.length||i<0)return;
   pending=true;cache();unlock();$("callout").hidden=true;
   const q=cards[i],old=memo.get(i);index=i;
   model=q.plan;
   if(layer){
     const built=layer.load(q.recipe);
     const stable=k=>JSON.stringify(built[k])===JSON.stringify(model[k]);
     // Ignore the final floating-point digits across JavaScript backends.
     const precision=(a,b)=>typeof b==="number"?+b.toFixed(6):b;
     for(const k of ["paths","points","obstacles","spawn"])if(!stable(k)&&JSON.stringify(built[k],precision)!==JSON.stringify(model[k],precision))throw Error("两版场地有差异 "+k);
   }
   nav=createNavigation(model);look=null;rest=0;paused=false;time=0;
   if(old&&!reset){
     nav.resume(old.walk);({yaw,pitch,temperature,sunset,zoom,full,pigment}=old);
   }else{
     full=true;zoom=1;yaw=q.camera.yaw*rad;pitch=model.inside?q.camera.pitch*rad:.445;
     sunset=false;temperature=q.recipe?.light.start??0;pigment=true;
   }
   seen=state().done;pending=false;refresh();draw(true);
   D.state="ready";$("cover").hidden=true;
   if(trouble)toast(trouble,3600);
 }
 function run(i){
   $("cover").hidden=false;
   frame(()=>frame(()=>{try{choose(i);}catch(e){issue(e);}}));
 }
 function heading(u,v){return [u*cos(yaw)+v*sin(yaw),-u*sin(yaw)+v*cos(yaw)];}
 function move(u,v,duration=1/90,fast=false){
   const before=state();
   const id=nav.tick(u,v,duration,fast);
   const s=state();
   if(id>=0||s.near!==before.near)refresh();
   if(id<0)return;
   const point=model.points[id];
   if(s.done&&!seen&&model.kind==="port"){
     seen=true;sunset=true;refresh();toast("六处已访 · 灯塔亮了。西堡的门通往猎人小屋。",4100);
   }else toast(point.name+"　"+point.tip,3034);
 }
 function cycle(now){
   frame(cycle);
   if(!nav||dark()||pending||manual||lost||D.state==="failed"){time=0;return;}
   if(!time)time=now;
   const dt=limit((now-time)*.001,0,.12);time=now;
   if(paused)return;
   const b=k=>pressed.has(k)?1:0;
   const u=(b("ArrowRight")||b("KeyD"))-(b("ArrowLeft")||b("KeyA"))+touchX;
   const v=(b("ArrowDown")||b("KeyS"))-(b("ArrowUp")||b("KeyW"))+touchY;
   const spinning=b("KeyE")-b("KeyQ"),active=hypot(u,v)>.05;
   yaw+=spinning*dt*1.816;
   if(active&&full&&!flat&&innerWidth<650){full=false;pitch=.614;refresh();}
   const [dx,dz]=heading(u,v);
   rest+=dt;while(rest>=1/90){
     move(dx,dz,1/90,b("ShiftLeft")||b("ShiftRight"));rest-=1/90;
   }
   const delta=(sunset?1:current().recipe?.light.start||0)-temperature;
   temperature+=delta*(1-Math.exp(-dt*3.866));
   const budget=active||spinning||state().auto?1000/63:1000/29;
   if(now-lastDraw<budget)return;
   try{draw(false,dt+.009);lastDraw=now;}catch(e){issue(e);}
 }
 function travel(destination){
   if(paused)paused=false;
   if(!nav.go(destination)){toast("这里暂时走不到，请点石路、地板或路线簿。",1761);refresh();return false;}
   if(!flat&&full&&innerWidth<650){full=false;pitch=.624;look=null;}
   refresh();time=0;return true;
 }
 function clickAt(x,z){
   if(flat){
     const px=x*map.width/map.clientWidth,py=z*map.height/map.clientHeight;
     const [u,v]=heading((px-map.width/2)/scale,(py-map.height*.51)/scale);
     const closest=model.points.findIndex(({p})=>hypot(u-p[0],v-p[2])<.179);
     if(closest>=0)return travel(closest);
     const hits=model.paths.filter(q=>abs(u-q.x)<q.xw&&abs(v-q.z)<q.zw);
     hits.sort((a,b)=>abs(a.y-state().p[1])-abs(b.y-state().p[1]));
     for(const q of hits){
       const f=limit(.5+.5*(q.axis==="z"?(v-q.z)/q.zw:(u-q.x)/q.xw),0,1);
       const p=[u,q.y+f*(q.to-q.y),v];
       if(nav.go(p))return travel(p);
     }
     return toast("请点路线上的空白处。");
   }
   let target=-1,near=24;
   model.points.forEach(({p:[a,b,c]},i)=>{
     const [u,v]=layer.project([a,b+.126,c]),d=hypot(x-u,z-v);
     if(d<near){near=d;target=i;}
   });
   if(target>=0)return travel(target);
   const ray=layer.ray(x,z),o=ray.origin,d=ray.direction;
   const hits=[];
   for(const r of model.paths){
     const h=r.to-r.y,i=r.axis==="x"?0:2,dw=r.axis==="x"?r.xw:r.zw,p=i===0?r.x:r.z;
     const den=d[1]-h*d[i]/(2*dw);if(abs(den)<1e-6)continue;
     const t=(r.y+h*(.5+(o[i]-p)/(2*dw))-o[1])/den;
     if(t<0)continue;
     const point=o.map((v,k)=>v+t*d[k]);
     if(abs(point[0]-r.x)>r.xw+.072||abs(point[2]-r.z)>r.zw+.072)continue;
     hits.push([t,point]);
   }
   for(const [t,p] of hits.sort((a,b)=>a[0]-b[0]))if(nav.go(p))return travel(p);
   toast("请点路面，或打开路线簿。",1632);
 }
 function gesture(target){
   const ptr=new Map();let tap=true,size=0;
   const dist=()=>{const [a,b]=[...ptr.values()];return b?hypot(a.x-b.x,a.y-b.y):0;};
   target.onpointerdown=e=>{
     if(pending||!nav||e.button>0)return;
     target.setPointerCapture(e.pointerId);
     ptr.set(e.pointerId,{x:e.clientX,y:e.clientY,d:0});
     size=dist();tap=ptr.size===1;
   };
   target.onpointermove=e=>{
     const a=ptr.get(e.pointerId);if(!a)return;
     const x=e.clientX-a.x,y=e.clientY-a.y;a.x=e.clientX;a.y=e.clientY;a.d+=hypot(x,y);
     if(a.d>5)tap=false;
     if(ptr.size===1&&!tap){yaw-=x*.008;pitch=limit(pitch+y*.005,.133,1.481);}
     else if(ptr.size===2&&size>5){const d=dist();zoom=limit(zoom*d/size,.673,2.433);size=d;}
     draw(true);
   };
   target.onpointerup=e=>{const a=ptr.get(e.pointerId);ptr.delete(e.pointerId);if(tap&&a)clickAt(e.clientX,e.clientY);};
   target.onpointercancel=e=>{ptr.delete(e.pointerId);tap=false;};
   target.onwheel=e=>{if(!flat){e.preventDefault();zoom=limit(zoom*Math.exp(-e.deltaY*.00136),.673,2.433);draw(true);}};
 }
 gesture(map);gesture(field);
 const pad=$("touchpad");
 function steer(e){
   const r=pad.getBoundingClientRect(),x=e.clientX-r.x-r.width*.5,y=e.clientY-r.y-r.height*.5,d=max(.001,hypot(x,y)),u=r.width*.305;
   const s=min(u,d)/d;pad.querySelector("i").style.transform="translate(calc(-50% + "+(x*s)+"px),calc(-50% + "+(y*s)+"px))";
   touchX=d<6?0:x/d;touchY=d<6?0:y/d;
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);steer(e);};pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))steer(e);};
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=unlock;
 function menu(id){
   unlock();if(!$("cover").hidden)return;
   if(id==="book"){
     $("stops").replaceChildren(...cards.map((q,j)=>{
       const item=tag("button","");item.setAttribute("aria-current",j===index?"true":"false");
       const text=tag("div","");text.append(tag("strong",q.title),tag("small",q.region));
       item.append(tag("i",two(j+1)),text);
       item.onclick=()=>{$("book").close();if(j!==index)run(j);};return item;
     }));
   }
   if(id==="marks"){
     $("logHead").textContent=current().title+" · 路线簿";$("story").textContent=current().story;
     $("spotList").replaceChildren(...model.points.map((m,j)=>{
       const item=tag("button",""),done=state().found.includes(j);item.dataset.visited=String(done);
       const text=tag("div","");text.append(tag("strong",m.name),tag("small",m.tip));
       item.append(tag("i",done?"✓":two(j+1)),text);
       item.onclick=()=>{$("marks").close();travel(j);};return item;
     }));
   }
   $(id).showModal();
 }
 on("lens",switchView);on("pause",changePause);on("light",changeTime);
 on("pigment",()=>{pigment=!pigment;refresh();draw();});on("scheme",()=>style(!flat));
 on("change",()=>menu("book"));on("goList",()=>menu("book"));on("pass",()=>{if(action>=0)run(action);});
 on("help",()=>menu("about"));on("itinerary",()=>menu("marks"));on("miniButton",()=>menu("marks"));
 on("return",()=>home());on("restart",()=>{$("about").close();home(true);});
 on("save",()=>{
   const a=tag("a","");a.href=flat?map.toDataURL():layer.snapshot();a.download=current().title+"-漫游.png";a.click();
 });
 const keys=new Set("KeyW KeyA KeyS KeyD KeyE KeyQ ArrowUp ArrowDown ArrowLeft ArrowRight ShiftLeft ShiftRight".split(" "));
 window.addEventListener("keydown",e=>{
   if(!nav||pending||e.ctrlKey||e.metaKey||e.altKey||dark())return;
   if(keys.has(e.code)){e.preventDefault();pressed.add(e.code);return;}
   if(e.repeat)return;
   const fn={Space:changePause,KeyM:()=>layer&&style(!flat),KeyF:switchView,KeyL:changeTime,Home:()=>home(),
      KeyR:()=>menu("marks"),KeyB:()=>menu("book"),Enter:()=>{if(action>=0)run(action);}}[e.code];
   if(fn){e.preventDefault();fn();}
 });
 window.addEventListener("keyup",e=>pressed.delete(e.code));window.addEventListener("blur",unlock);
 document.addEventListener("visibilitychange",()=>{unlock();time=0;});
 window.addEventListener("resize",()=>{if(nav&&!lost)draw(true);});
 field.addEventListener("webglcontextlost",e=>{e.preventDefault();lost=true;unlock();$("cover").hidden=false;});
 field.addEventListener("webglcontextrestored",async()=>{
   try{
     layer=await RoamRenderer.create(1236800);layer.load(current().recipe);lost=false;
     refresh();draw(true);time=0;$("cover").hidden=true;toast("画面已恢复，位置和进度已保留。");
   }catch(e){lost=false;layer=null;style(true);$("cover").hidden=true;toast("先用平面继续漫游。");}
 });
 window.walkabout=Object.freeze({
   read:()=>({index,flat,paused,full,yaw,pitch,temperature,pigment,trouble,lost,kind:model.kind,player:state(),
      ui:layer?.info(),gl:layer?.error()??null}),
   freeze:v=>{manual=v!==false;unlock();time=0;draw(true);},
   routes:()=>JSON.parse(JSON.stringify(model)),save:()=>nav.save(),
   steps:(count,u=0,v=0)=>{
     if(!manual||!Number.isInteger(count)||count<0||count>5000)throw Error("请先暂停时钟");
     for(let i=0;i<count;i++)move(u,v);draw(true);return state();
   },
   zoom:(ratio,a=yaw,b=pitch)=>{zoom=limit(ratio,.67,2.43);yaw=a;pitch=b;draw(true);},
   choose:i=>{if(!manual)throw Error("请先暂停时钟");choose(i);},
   travel,toScreen:p=>flat?null:layer.project(p),resume:record=>{nav.resume(record);refresh();draw(true);},
   snap:()=>flat?map.toDataURL("image/jpeg",.94):layer.snapshot()
 });
 async function start(){
   if(!payload.plain){
     try{
       layer=await RoamRenderer.create(1236800);
     }catch(e){
       if(gl)throw e;flat=true;trouble="此浏览器缺少 WebGL 2，已打开平面漫游。";
     }
   }
   const key=location.hash.slice(1),j=cards.findIndex(q=>q.plan.kind===key);
   choose(j>=0?j:0,true);frame(cycle);
 }
 start().catch(issue);
})();
