#!/usr/bin/env node
// Browser proofs of a single artwork. No server, network requests or npm modules.
import {openBrowser} from "./chrome.mjs";
import {existsSync,readFileSync,mkdirSync,writeFileSync} from "node:fs";
import {join,resolve} from "node:path";
import {parseArgs} from "node:util";
import assert from "node:assert/strict";
import {setTimeout as wait} from "node:timers/promises";

const {values,positionals}=parseArgs({allowPositionals:true,options:{
  browser:{type:"string"},width:{type:"string",default:"1140"},height:{type:"string",default:"780"},
  seeds:{type:"string",default:""},views:{type:"string",default:"home,left,right,turn,top,back,detail,life,home-dusk"},
  game:{type:"boolean"},mobile:{type:"boolean"},lighting:{type:"boolean"},stones:{type:"boolean"},
  png:{type:"boolean"},help:{type:"boolean"}
}});
if(values.help||positionals.length!==2){
  console.log("node scripts/review.mjs artwork.html new-proof-directory [--lighting] [--mobile] [--stones] [--game] [--seeds 13,28] [--views home,left,right,back,top,detail,turn,life,inside,home-dusk] [--png] [--browser path]");
  process.exit(values.help?0:2);
}
const [file,out]=positionals.map(p=>resolve(p)),W=Number(values.width),H=Number(values.height);
const seeds=values.seeds?values.seeds.split(",").map(Number):[];
const views=values.views.split(",");
assert(seeds.length<=16&&seeds.every(x=>Number.isInteger(x)&&x>=1&&x<=2147483646),"Invalid seeds");
assert(views.length<=24&&views.every(s=>/^(home|left|right|side|top|back|detail|turn|life|rocks|inside|brush[1-4])(-dusk)?$/.test(s)),"Invalid views");
assert([W,H].every(n=>n>=280&&n<=4096&&Number.isInteger(n)),"Invalid image dimensions");
assert(!existsSync(out),"Use a fresh output directory to preserve earlier proofs");
assert(readFileSync(file,"utf8").slice(0,200).includes("<!-- single-artwork -->"),"Select an artwork created by paint.py");
const b=await openBrowser(file,W,H,values.browser);
const {evaluate,call}=b,report={browser:b.version,views:[],warnings:[],controls:[]};
function write(name,uri){
  const [prefix,data]=uri.split(",");
  const ext=prefix.includes("png")?".png":".jpg";
  writeFileSync(join(out,name+ext),Buffer.from(data,"base64"));
}
function inspect(opts,png){
  const api=window.watercolor;
  const src=api.pose(opts),size=154,h=Math.round(size*src.height/src.width);
  const tile=document.createElement("canvas");
  tile.width=size;tile.height=h;
  const c=tile.getContext("2d",{willReadFrequently:true});
  c.drawImage(src,0,0,size,h);
  const pixels=c.getImageData(0,0,size,h).data,values=[0,0,0],edge=[0,0,0,0];
  let n=0,x0=size,x1=0,y0=h,y1=0,contrast=0,dark=0;
  for(let j=0;j<h;j++)for(let i=0;i<size;i++){
    const k=(j*size+i)*4;
    const diff=Math.hypot(...[0,1,2].map(t=>pixels[k+t]-pixels[t]));
    if(diff<28)continue;
    const y=.223*pixels[k]+.701*pixels[k+1]+.076*pixels[k+2];
    x0=Math.min(i,x0);x1=Math.max(i,x1);y0=Math.min(j,y0);y1=Math.max(j,y1);
    if(!i)edge[0]++;if(i===size-1)edge[1]++;if(!j)edge[2]++;if(j===h-1)edge[3]++;
    values[y<103?0:y<179?1:2]++;contrast+=diff;dark+=y;n++;
  }
  const image=src.toDataURL(png?"image/png":"image/jpeg",.949);
  const anchors=api.sight();
  const projection={coverage:n/(size*h),valueGroups:values.map(v=>v/Math.max(n,1)),mean:dark/Math.max(n,1),
    bbox:[x0/size,y0/h,(x1+1)/size,(y1+1)/h],edge,contrast:contrast/Math.max(n,1)};
  return {projection,image,anchors,spots:window.WatercolorEngine.spots(),error:api.checkGL()};
}
async function capture(name,view,extra={}){
  const opts={view:view.replace(/-dusk$/,""),time:1.72,dusk:Number(view.endsWith("-dusk")),clean:true,...extra};
  const {image,...record}=await evaluate("("+inspect.toString()+")("+JSON.stringify(opts)+","+!!values.png+")");
  assert.equal(record.error,0,name+": WebGL");
  assert(record.projection.coverage>.001,name+": empty canvas");
  if(["home","back","top","left","right","side"].includes(opts.view)&&record.projection.edge.some(n=>n>3))
    report.warnings.push(name+" touches the margin. Inspect the silhouette.");
  if(opts.view==="home"&&record.anchors.lead?.clearRays===0)report.warnings.push(name+" lead may be behind geometry");
  if(report.borrowView===view&&record.anchors.borrow?.clearRays===0)report.warnings.push(name+" borrowed view appears blocked");
  write(name,image);report.views.push({name,opts,...record});
}
const mouse=async(type,p,buttons=0)=>call("Input.dispatchMouseEvent",{type,x:p[0],y:p[1],button:"left",buttons,clickCount:1});
async function click(p){
  await mouse("mousePressed",p,1);await mouse("mouseReleased",p);
}
async function button(id){
  const point=await evaluate('(()=>{const r=document.getElementById('+JSON.stringify(id)+').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()');
  await click(point);
}
async function ready(){
  await evaluate("new Promise(f=>requestAnimationFrame(()=>requestAnimationFrame(()=>f(true))))");
}
async function reset(view="home"){
  await evaluate("watercolor.pose({clean:false,view:"+JSON.stringify(view)+"});watercolor.resume();true");await ready();
}
async function controls(){
  await reset();
  const begin=await evaluate("watercolor.info()");
  const p=[W*.715,H*.287];
  await mouse("mousePressed",p,1);await mouse("mouseMoved",[p[0]-63,p[1]+15],1);await mouse("mouseReleased",[p[0]-63,p[1]+15]);
  await ready();
  assert(Math.abs(await evaluate("watercolor.info().angle")-begin.angle)>.2,"Orbit did not change");
  await button("home");await ready();
  assert(Math.abs(await evaluate("watercolor.info().angle")-begin.angle)<.01,"Home failed");
  await button("light");await ready();assert((await evaluate("watercolor.info().light"))>.97,"Dusk failed");
  await button("light");await ready();assert((await evaluate("watercolor.info().light"))<.02,"Day failed");
  const pz=await evaluate("watercolor.info().view.zoom");
  await call("Input.dispatchMouseEvent",{type:"mouseWheel",x:W*.5,y:H*.5,deltaX:0,deltaY:-91});
  await ready();assert((await evaluate("watercolor.info().view.zoom"))>pz,"Zoom failed");
  report.controls.push("orbit","home","dusk","day","wheel");
  await reset();
  if(begin.fish.length){
    const ring=await evaluate("(()=>{const a=WatercolorEngine,p=watercolor.info().fish[0].p;return a.ripple(p[0],p[2])&&watercolor.world().rings.length>0})()");
    assert(ring,"Water event failed");report.controls.push("ripple");
  }
}
async function gameTest(){
  const state=await evaluate("WatercolorEngine.state()");
  assert(state.game,"--game needs a game defined in this artwork");
  if(state.game!=="bell-in-the-rock"){
    await evaluate("WatercolorEngine.reset()");
    const ids=await evaluate("WatercolorEngine.spots().map(s=>s.id)");
    report.route=[];
    for(const [i,id] of ids.entries()){
      let hit=false;
      for(const view of ["home","turn","inside","detail","side","back","left","right","top","life"]){
        await reset(view);
        const spot=(await evaluate("WatercolorEngine.spots()"))[i];
        if(!spot.visible)continue;
        const available=await evaluate("(()=>{const a=WatercolorEngine,p=a.spots()["+i+"].point,box=a.canvas.getBoundingClientRect();return document.elementFromPoint(box.x+p[0],box.y+p[1])===a.canvas&&a.pick(...p).id==="+JSON.stringify(id)+"})()");
        if(!available)continue;
        await click(spot.point);await ready();
        const current=await evaluate("WatercolorEngine.state()");
        assert.equal(current.stage,i+1,"Click did not advance "+id);
        report.route.push({id,view});hit=true;break;
      }
      assert(hit,"No unobstructed click in the standard views for "+id+". Try moving the spot or adding a turn/inside view.");
    }
    const saved=await evaluate("WatercolorEngine.save()");
    report.game=await evaluate("WatercolorEngine.state()");
    assert(report.game.complete);
    assert.equal(await evaluate("WatercolorEngine.reset().stage"),0);
    assert.equal(await evaluate("WatercolorEngine.load("+JSON.stringify(saved)+").complete"),true);
    await capture("opened",report.route.at(-1).view);
    await evaluate("WatercolorEngine.reset()");
    report.controls.push("ordered pick","restore");
    return;
  }
  await reset();
  await evaluate("WatercolorEngine.reset()");
  let spots=await evaluate("WatercolorEngine.spots()");
  assert(spots[0].visible&&!spots[1].visible,"Front must hide lotus behind real stone");
  assert.equal(await evaluate("WatercolorEngine.interact('lotus')"),false);
  await button("inside");await ready();
  assert(await evaluate("WatercolorEngine.spots()[1].visible"));
  assert.equal(await evaluate("WatercolorEngine.interact('lotus')"),false,"Wrong sequence");
  await button("home");await ready();
  await click(spots[0].point);await ready();
  assert.equal(await evaluate("WatercolorEngine.state().stage"),1,"Bell click failed");
  await button("inside");await ready();
  spots=await evaluate("WatercolorEngine.spots()");
  await click(spots[1].point);await ready();
  assert(await evaluate("WatercolorEngine.state().complete"),"Lotus click failed");
  const saved=await evaluate("WatercolorEngine.save()");
  assert.equal(await evaluate("WatercolorEngine.reset().stage"),0);
  assert.equal(await evaluate("WatercolorEngine.load("+JSON.stringify(saved)+").complete"),true);
  await capture("opened","inside");await capture("opened-dusk","inside-dusk");
  report.game=await evaluate("WatercolorEngine.state()");
  report.controls.push("occlusion","ordered pick","restore");
  await evaluate("WatercolorEngine.reset()");
}
async function moveStone(){
  await reset("top");
  const begin=await evaluate("watercolor.info().pebbles");assert(begin.length>0,"No movable stone in this scene");
  const [index,x,y]=await evaluate("(()=>{for(const [i,p] of watercolor.info().pebbles.entries()){const v=watercolor.project(p);if(WatercolorEngine.pick(...v).kind==='stone')return [i,...v]}return []})()");
  assert(Number.isInteger(index),"No visible stone from above");
  const d=[x+(x<W*.5?-1:1)*.114*W,y-.066*H];
  await mouse("mousePressed",[x,y],1);await mouse("mouseMoved",d,1);await ready();
  const picked=await evaluate("watercolor.world().stones["+index+"].held");
  assert(picked,"Stone not held");
  await mouse("mouseReleased",d);
  await evaluate("(()=>{for(let i=0;i<118;i++)updateStones(watercolor.world(),.033,null);return true})()");
  await ready();
  const result=await evaluate("watercolor.info().pebbles");
  assert(Math.hypot(...begin[index].map((v,i)=>v-result[index][i]))>.061,"Stone did not move");
  report.controls.push("pick stone","drag","drop");report.relocation={from:begin[index],to:result[index]};
  await evaluate("stonesHome(watercolor.world());true");
}
async function mobile(){
  await call("Emulation.setDeviceMetricsOverride",{width:390,height:844,mobile:true,deviceScaleFactor:1});
  await reset();
  const layout=await evaluate('(()=>{const r=[...document.querySelectorAll("header button,footer button,h1")].filter(x=>!x.hidden).map(x=>[x.id,x.getBoundingClientRect()]);return {overflow:r.filter(([id,b])=>b.x<0||b.y<0||b.right>innerWidth+1||b.bottom>innerHeight+1).map(x=>x[0]),count:r.length}})()');
  const {data}=await call("Page.captureScreenshot",{format:"jpeg",quality:95});
  writeFileSync(join(out,"phone.jpg"),Buffer.from(data,"base64"));
  assert(layout.overflow.length===0,"Phone control overflow "+layout.overflow);
  await call("Emulation.setTouchEmulationEnabled",{enabled:true,maxTouchPoints:2});
  const angle=await evaluate("watercolor.info().angle");
  for(const [type,points] of [["touchStart",[{x:143,y:276}]],["touchMove",[{x:219,y:298}]],["touchEnd",[]]])
    await call("Input.dispatchTouchEvent",{type,touchPoints:points});
  await ready();
  assert(Math.abs(await evaluate("watercolor.info().angle")-angle)>.18,"Phone orbit failed");
  report.mobile=layout;report.controls.push("phone layout","touch orbit");
}
try{
  mkdirSync(out,{recursive:true});
  report.info=await evaluate("watercolor.info()");
  report.borrowView=await evaluate('JSON.parse(document.getElementById("spec").textContent).scene.artwork.garden.borrow?.view||null');
  if(report.borrowView==="dusk")report.borrowView="home-dusk";
  await reset();
  const {data}=await call("Page.captureScreenshot",{format:"jpeg",quality:95});
  writeFileSync(join(out,"page.jpg"),Buffer.from(data,"base64"));
  for(const view of views)await capture(view,view);
  if(values.lighting){
    const before=report.info.chroma;
    for(const view of ["home","detail","home-dusk"]){
      await capture(view+"-base",view,{shade:0});
      await capture(view+"-pigment",view,{shade:1});
    }
    if(before)await evaluate(`watercolor.chroma(${JSON.stringify(before)})`);
  }
  await controls();
  if(values.game)await gameTest();
  if(values.stones)await moveStone();
  if(values.mobile)await mobile();
  if(seeds.length){
    await call("Emulation.setDeviceMetricsOverride",{width:W,height:H,deviceScaleFactor:1,mobile:false});
    for(const seed of seeds){
      const item=await evaluate("watercolor.variation("+seed+")");
      assert(item.fish.every(f=>!f.hidden&&f.p[1]>f.bottom),"Stranded fish at seed "+seed);
      for(const view of ["home","turn","home-dusk"])
        await capture(seed+"-"+view,view);
    }
  }
  assert.equal(await evaluate("watercolor.checkGL()"),0,"Final WebGL error");
  assert.equal(b.issues.length,0,b.issues.join("\n"));
  console.log(report.info.title,report.views.length+" views",report.controls.join(" / "));
  for(const s of report.warnings)console.warn("Check: "+s);
}catch(e){
  report.failure=e.message;
  console.error(e.stack);process.exitCode=1;
}finally{
  report.browserIssues=b.issues;
  writeFileSync(join(out,"review.json"),JSON.stringify(report,null,2)+"\n");
  await b.close();
}
