#!/usr/bin/env node
// No npm dependencies. Use with local, trusted pages built by world.py.
import {existsSync,readFileSync,writeFileSync,readdirSync,mkdirSync,lstatSync} from "node:fs";
import {join,resolve,dirname,basename} from "node:path";
import {openBrowser} from "./chrome.mjs";


const help=`watercolor-worlds · offline studio (Node 18+)
  node scripts/capture.mjs check FILE.html --out review [--all | --scene 1] [--width 960 --height 640]
  node scripts/capture.mjs brushes FILE.html --out inks [--all | --scene 1] [--variants]
  node scripts/capture.mjs film FILE.html --out cut [--scene 1 | --all | --plan shots.json] [--fps 30]
    [--width 1280 --height 720] [--voice local.wav] [--music local.wav] [--frames-only] [--proof]
  All modes support --browser /path/to/chromium. Output must be a new or empty directory.
  Use only trusted local pages and audio. The browser starts offline with an empty temporary profile.`;
function ensure(ok,message){if(!ok)throw Error(message);}
function argumentsOf(tokens){
  const args={},[cmd,path,...opts]=tokens;
  ensure(["check","brushes","film"].includes(cmd)&&path,help);
  const flags=["all",...cmd==="brushes"?["variants"]:[],...cmd==="film"?["frames-only","proof"]:[]];
  const params=["out","browser","scene","width","height",...cmd==="film"?["fps","plan","voice","music"]:[]];
  for(let i=0;i<opts.length;i++){
    const key=opts[i].slice(2);
    ensure(opts[i].startsWith("--")&&!Object.hasOwn(args,key),"Duplicate or unexpected argument "+opts[i]);
    if(flags.includes(key))args[key]=true;
    else if(params.includes(key)&&opts[i+1]&&!opts[i+1].startsWith("--"))args[key]=opts[++i];
    else throw Error("Unexpected or incomplete argument "+opts[i]);
  }
  ensure(args.out,"--out 需要指定一个新的输出目录");
  const number=(key,lo,hi,def)=>{
    const n=Number(args[key]??def);
    ensure(Number.isInteger(n)&&n>=lo&&n<=hi,"--"+key+" 范围 "+lo+"…"+hi);
    return n;
  };
  const file=resolve(path),out=resolve(args.out);
  ensure(lstatSync(file).isFile(),"请指定本地单页");
  ensure(!existsSync(out)||(lstatSync(out).isDirectory()&&!readdirSync(out).length),"请选择新的空目录保留已有审片");
  ensure([args.scene,args.all,args.plan].filter(Boolean).length<2,"--scene、--all 和 --plan 只能选一项");
  const width=number("width",300,2560,cmd==="film"?1280:960);
  const height=number("height",240,1920,cmd==="film"?720:640);
  ensure(cmd!=="film"||(width%2===0&&height%2===0&&width*height<=3200000),"视频宽高需为偶数，画面总像素不超过 320 万");
  return {...args,file,cmd,out,width,height,scene:number("scene",1,44,1),fps:number("fps",1,60,30)};
}
const pad=n=>String(n).padStart(2,"0");
const html=s=>String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
function localImage(url){
  ensure(/^data:image\/(png|jpeg);base64,/.test(url),"Expected an image");
  return Buffer.from(url.split(",")[1],"base64");
}
function write(out,p,d){
  writeFileSync(join(out,p),d,{flag:"wx"});
}
async function scene(browser,i){
  if(i!==await browser.evaluate("watercolor.index()"))await browser.evaluate("watercolor.load("+i+")");
  return browser.evaluate("watercolor.info()");
}
function inspectMesh(){
  const w=watercolor.world(),c=watercolor.info();
  const meshes=[w.solid,w.land,w.green,w.canopy,w.water,...w.actors.map(a=>a.mesh),...w.stones.map(s=>s.mesh)];
  let invalid=0,active=0,missing=0,dry=0,checked=0,movement=0,hidden=0;
  for(const m of meshes){
    const a=m.data;
    for(let k=0;k<m.count*STRIDE;k++){if(!Number.isFinite(a[k]))invalid++;}
  }
  const fish=w.actors.filter(a=>a.swimSize),starts=fish.map(a=>a.p.slice());
  for(let k=0;k<180;k++){
    w.now=w.time=k/15;w.update(0,0);
    for(const a of w.actors){
      if(a.hidden)continue;
      if(!a.p.every(Number.isFinite))missing++;else if(a.animate)active++;
    }
    fish.forEach((a,i)=>{
      if(a.hidden){hidden++;return;}
      const [x,y,z]=a.p;
      if(y>=-.001||w.collision.deck(x,z)>y+.001)dry++;
      checked++;movement=Math.max(movement,Math.hypot(...subtract(a.p,starts[i])));
    });
  }
  w.time=w.now=0;w.update(0,0);
  return {invalid,active,missing,fish:fish.length,checked,dry,hidden,movement,vertices:c.triangles*3};
}
function renderProbe(params){
  const c=watercolor.pose(params),sheet=document.createElement("canvas");
  sheet.width=144;sheet.height=96;
  const ctx=sheet.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(c,0,0,sheet.width,sheet.height);
  const p=ctx.getImageData(0,0,144,96).data,code=[];
  let colored=0,black=0,box=[144,96,0,0];
  for(let i=0;i<p.length;i+=4){
    const diff=Math.abs(p[i]-p[0])+Math.abs(p[i+1]-p[1])+Math.abs(p[i+2]-p[2]);
    if(diff>65){
      colored++;
      const x=(i/4)%144,y=Math.floor(i/576);
      box=[Math.min(x,box[0]),Math.min(y,box[1]),Math.max(x,box[2]),Math.max(y,box[3])];
    }
    if(p[i]+p[i+1]+p[i+2]<24)black++;
    if(i%16===0)code.push(Math.round((p[i]*.29+p[i+1]*.58+p[i+2]*.13)));
  }
  const r=watercolor.info();
  const marks=r.pebbles.map(q=>watercolor.project(q));
  const ok=!watercolor.checkGL()&&black<144*96*.97&&colored>42;
  return {url:c.toDataURL("image/jpeg",.95),ok,colored,box,marks,code};
}
async function interactions(browser,width,height){
  const run=browser.evaluate;
  const mouse=(type,x,y)=>browser.call("Input.dispatchMouseEvent",{type,x,y,button:"left",buttons:type==="mouseReleased"?0:1,clickCount:1});
  await run('watercolor.pose({view:"wide"})');
  const [px,py]=[Math.round(width*.33),Math.round(height*.29)];
  const h0=await run("watercolor.info().angle");
  await mouse("mousePressed",px,py);await mouse("mouseMoved",px+47,py+19);await mouse("mouseReleased",px+47,py+19);
  const delta=await run("Math.abs(watercolor.info().angle-("+JSON.stringify(h0)+"))");
  const zoom0=await run("watercolor.info().view.zoom");
  await run('document.getElementById("zoomIn").click()');
  const zoomed=await run("watercolor.info().view.zoom")>zoom0;
  await run('watercolor.pose({view:"top"});document.getElementById("stone").click();watercolor.step(0,false)');
  const list=await run('watercolor.info().pebbles.map(p=>watercolor.project(p))');
  const result={rotate:delta>.025,zoom:zoomed,stones:list.length};
  if(list.length){
    let picked=false;
    for(const [i,[x,y]] of list.entries()){
      if(x<0||y<0||x>width||y>height)continue;
      const base=await run("watercolor.info().pebbles["+i+"]");
      await mouse("mousePressed",x,y);
      if(!(await run("watercolor.world().stones["+i+"].held"))){
        await mouse("mouseReleased",x,y);continue;
      }
      picked=true;
      const x1=Math.round(x+Math.sign(width/2-x)*width*.084);
      const lifted=await run('(()=>{for(let i=0;i<7;i++)watercolor.step(.05,false);return watercolor.info().pebbles['+i+'][1]})()');
      await mouse("mouseMoved",x1,y+11);
      await run('for(let i=0;i<5;i++)watercolor.step(.05,false);true');
      await mouse("mouseReleased",x1,y+11);
      const after=await run('(()=>{const w=watercolor.world();let n=0;for(;n<60*(inertiaLimit+2)&&w.stones.some(s=>s.active);n++){w.update(1/60,0);updateStones(w,1/60,null);}const s=w.stones['+i+'];const row={p:s.position.slice(),held:s.held,active:s.active,seconds:n/60,wet:s.wet,marks:w.stamps.length};stonesHome(w);return row;})()');
      result.lift=Number((lifted-base[1]).toFixed(4));result.travel=Number(Math.hypot(after.p[0]-base[0],after.p[2]-base[2]).toFixed(4));result.settled=!after.held&&!after.active;result.marks=after.marks;result.wet=after.wet;result.seconds=+after.seconds.toFixed(3);
      break;
    }
    result.picked=picked;
  }
  await run('if(!document.getElementById("markers").hidden)document.getElementById("stone").click()');
  return result;
}
async function inspect(browser,i,args){
  const info=await scene(browser,i),pictures=[],alerts=[],errors=[],codes={};
  const definitions=[["front","白天",{}],["reverse","转身",{yaw:174}],["top","俯视",{view:"top"}],
    ["dusk","黄昏",{light:1}],["detail","枝叶或石面",{view:"tree"}],["life","生灵",{view:"life"}],["section","剖面",{slice:-.22}]];
  if(info.album===17)definitions.push(["eyes","石窟眉眼",{view:"eyes"}],["profile","侧看眼睑",{view:"profile"}]);
  if(info.album===9)definitions.push(["wood","倒木",{view:"wood"}]);
  if(info.album===20)definitions.push(["glow","萤火虫",{view:"glow",time:.536,light:1}]);
  if(info.imprint)definitions.push(["mark","石上印记",{view:"mark"}]);
  const geometry=await browser.evaluate("("+inspectMesh.toString()+")()");
  if(geometry.invalid||geometry.missing)errors.push("网格或姿态存在无效坐标");
  if(geometry.fish&&(!geometry.checked||geometry.dry||geometry.movement<.018))errors.push("鱼的活动范围需要调整");
  if(geometry.hidden)alerts.push("鱼主动避障隐藏 "+geometry.hidden+" 次");
  for(const [key,name,params] of definitions){
    const res=await browser.evaluate("("+renderProbe.toString()+")("+JSON.stringify({time:1.7,...params})+")");
    const path=pad(i+1)+"-"+key+".jpg";
    write(args.out,path,localImage(res.url));codes[key]=res.code;
    if(!res.ok)errors.push(name+" 未形成有效画面或 WebGL 报错");
    if(["front","reverse"].includes(key)&&(res.box[1]<2||res.box[0]<2||res.box[2]>141||res.box[3]>93))alerts.push(name+" 画面靠边，检查取景");
    pictures.push({key,name,path,box:res.box,inkFraction:+(res.colored/(144*96)).toFixed(4)});
  }
  const diff=key=>+(codes[key].reduce((s,v,k)=>s+Math.abs(v-codes.front[k]),0)/codes.front.length).toFixed(3);
  const yawChange=diff("reverse"),lightChange=diff("dusk");
  if(yawChange<.3)errors.push("旋转图像差异不足");
  if(lightChange<.5)errors.push("日暮图像差异不足");
  let markCheck;
  if(info.imprint){
    markCheck=await browser.evaluate(`(()=>{
      const w=watercolor.world(),proof=w.proof;
      const a=watercolor.pose({view:"mark",time:1.7});
      const image=()=>{const c=document.createElement("canvas");c.width=264;c.height=176;
        const ctx=c.getContext("2d");ctx.drawImage(a,0,0,c.width,c.height);return ctx.getImageData(0,0,c.width,c.height).data;};
      const before=image();
      const keep=proof.stone;
      proof.stone=null;
      try{
        const view=watercolor.info().view,base=w.eye;
        const yaw=(view.yaw-base.yaw)*180/Math.PI,pitch=(view.pitch-base.pitch)*180/Math.PI;
        watercolor.pose({center:view.center,zoom:view.zoom/(w.zoom||1),yaw,pitch,time:1.7});
        const after=image();let changed=0;
        for(let i=0;i<before.length;i+=4)if(Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>19)changed++;
        return {stone:w.stones.indexOf(keep)+1,changed};
      }finally{proof.stone=keep;}
    })()`);
    if(!markCheck.changed)alerts.push("当前机位看不到印记，检查石头朝向和遮挡");
  }
  const action=await interactions(browser,args.width,args.height);
  if(!action.rotate||!action.zoom)errors.push("输入未改变视角");
  if(action.seconds>=13)alerts.push("石块触发静止时限，检查摩擦和落点");
  if(action.stones&&(!action.picked||!action.settled||action.travel<.015||action.lift<.02))errors.push("拾石或落地异常");
  if(browser.issues.length)errors.push(...browser.issues.splice(0));
  return {scene:i+1,info,geometry,action,markCheck,yawChange,lightChange,pictures,alerts,errors};
}
function review(report){
  const sections=report.scenes.map(row=>{
    const cards=row.pictures.map(p=>`<a href="${p.path}"><img src="${p.path}" alt="${p.name}" loading="lazy"><span>${p.name}</span></a>`).join("");
    const bad=row.errors.map(html).join(" · "),notes=row.alerts.map(html).join(" · ");
    return `<section><h2>${pad(row.scene)}　${html(row.info.title)}</h2>
<p>${row.info.triangles.toLocaleString()} 个三角面　·　${row.info.stones} 块可拾石　·　${row.geometry.checked} 次水下位置检查</p>
<p>旋转亮度平均差 ${row.yawChange}　·　日暮平均差 ${row.lightChange}　·　抬升 ${row.action.lift??"无活动石"}　·　位移 ${row.action.travel??"—"}</p>
<p class="issue">${bad||"自动检查通过"}　${notes}</p><div>${cards}</div></section>`;
  }).join("\n");
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>水彩工坊 · 审片</title>
<style>body{max-width:1300px;width:93%;margin:42px auto 80px;color:#213a34;font:15px/1.6 system-ui;background:#f8f5ed}h1,h2{font-family:Georgia,"Songti SC",serif;letter-spacing:.1em}p{margin:5px 0}.issue{color:#954525}div{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(min(100%,286px),1fr));margin:18px 0 42px}a{color:inherit;text-decoration:none}img{width:100%;display:block;margin-bottom:4px}section{border-top:1px solid #c3c1b6;padding-top:8px;margin-top:24px}</style>
<h1>水彩工坊 · 审片</h1><p>${html(report.browser)}　·　${report.width} × ${report.height}　·　${report.scenes.length} 景</p>
<p>逐张点开看原尺寸。检查树根与石面、枝梢留白、远近虚实、水中遮挡与剖面。像素差只确认画面有变化，美术取舍需要看图。</p>
${sections}</html>`;
}
async function brushes(browser,indices,args){
  const manifest=[];
  for(const i of indices){
    const info=await scene(browser,i);
    const variants=args.variants?[["dry",-100],["normal",0],["wet",100]]:[["current",null]];
    for(const [label,n] of variants){
      for(let j=0;j<4;j++){
        const tag=pad(i+1)+"-"+(j+1)+"-"+label;
        if(n!==null){
          await browser.evaluate(`document.getElementById('fine').hidden&&document.getElementById('palette').click();document.querySelectorAll('#swatches button')[${j}].click();(()=>{
            const s=document.getElementById("brushFlow");s.value=${n};s.dispatchEvent(new Event("input",{bubbles:true}));return true;
          })()`);
        }
        for(const tip of [true,false]){
          const url=await browser.evaluate(`watercolor.brush(${j},${tip})`);
          write(args.out,tag+(tip?"-tip.png":"-tile.png"),localImage(url));
        }
        manifest.push({prefix:tag,scene:info.title,slot:j+1,...info.brushes[j],water:n??info.brushes[j].water});
      }
    }
    console.log(i+1,info.title,variants.length*4,"brushes");
  }
  write(args.out,"brushes.json",JSON.stringify(manifest,null,2));
}
async function main(){
  const tokens=process.argv.slice(2);
  if(!tokens.length||tokens.includes("--help")){console.log(help);return;}
  const args=argumentsOf(tokens);
  const browser=await openBrowser(args.file,args.width,args.height,args.browser);
  try{
    const indices=args.all?browser.scenes.map((_,i)=>i):[args.scene-1];
    ensure(indices.every(i=>i>=0&&i<browser.scenes.length),"不存在这个场景编号。总数 "+browser.scenes.length);
    mkdirSync(args.out,{recursive:true});
    if(args.cmd==="brushes")return await brushes(browser,indices,args);
    if(args.cmd==="film")return await (await import("./film.mjs")).captureMovie(browser,indices,args);
    const report={browser:browser.version,width:args.width,height:args.height,scenes:[]};
    for(const i of indices){
      const row=await inspect(browser,i,args);report.scenes.push(row);
      console.log(pad(i+1),row.info.title,row.info.triangles,row.errors.length?row.errors.join(" / "):"OK",row.alerts.join(" / "));
    }
    report.passed=report.scenes.every(row=>!row.errors.length);
    write(args.out,"inspection.json",JSON.stringify(report,null,2));
    write(args.out,"index.html",review(report));
    if(!report.passed)process.exitCode=1;
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
