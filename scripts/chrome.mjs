// Run a clean local browser. CDP uses inherited pipes, no ports or accounts.
import {spawn} from "node:child_process";
import {accessSync,constants,existsSync,mkdtempSync,rmSync,readFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {resolve,join,delimiter} from "node:path";
import {pathToFileURL} from "node:url";
import {setTimeout as later} from "node:timers/promises";
import {StringDecoder} from "node:string_decoder";

export function browserPath(given){
  const mac=["Google Chrome","Microsoft Edge","Chromium","Brave Browser"].flatMap(name=>["/Applications",join(process.env.HOME||".","Applications")].map(d=>join(d,name+".app","Contents","MacOS",name)));
  const win=[process.env.PROGRAMFILES,process.env["PROGRAMFILES(X86)"],process.env.LOCALAPPDATA].filter(Boolean).flatMap(d=>[
    join(d,"Google","Chrome","Application","chrome.exe"),join(d,"Microsoft","Edge","Application","msedge.exe")]);
  const paths=(process.env.PATH||"").split(delimiter).filter(Boolean).flatMap(d=>["google-chrome","google-chrome-stable","chromium","chromium-browser","microsoft-edge","chrome.exe","msedge.exe"].map(n=>join(d,n)));
  const chosen=given||process.env.BROWSER_PATH;
  for(const p of chosen?[chosen]:[...mac,...win,...paths]){
    try{accessSync(p,constants.X_OK);return resolve(p);}catch{}
  }
  throw Error("未找到 Chromium 浏览器。用 --browser 指向 Chrome、Chromium 或 Edge 的可执行文件。");
}
export async function openBrowser(path,width,height,given){
  const html=readFileSync(path,"utf8");
  if(!html.slice(0,210).includes("<!-- watercolor-worlds:1 -->"))throw Error("请指定本工具生成的本地 HTML。");
  const exe=browserPath(given),profile=mkdtempSync(join(tmpdir(),"watercolor-chrome-"));
  const proc=spawn(exe,[
    "--headless=new","--remote-debugging-pipe","--user-data-dir="+profile,"--no-first-run","--no-default-browser-check",
    "--disable-background-networking","--disable-component-update","--disable-sync","--disable-extensions","--disable-breakpad",
    "--metrics-recording-only","--disable-search-engine-choice-screen","--mute-audio","--enable-webgl",
    "--disable-renderer-backgrounding","--disable-background-timer-throttling",
    "--window-size="+width+","+height,"about:blank"
  ],{stdio:["ignore","ignore","pipe","pipe","pipe"],windowsHide:true});
  const queue=new Map(),decoder=new StringDecoder("utf8"),issues=[];
  let msg=0,buffer="",log="",session="",ended=false;
  const exit=new Promise(resolve=>proc.once("close",resolve));
  function fail(err){
    ended=true;
    for(const p of queue.values())p.reject(err);
    queue.clear();
  }
  proc.on("error",fail);
  proc.stderr.on("data",b=>log=(log+b).slice(-1400));
  proc.on("exit",code=>fail(Error("浏览器退出 "+code+" "+log.slice(-480))));
  proc.stdio[3].on("error",fail);proc.stdio[4].on("error",fail);
  proc.stdio[4].on("data",b=>{
    buffer+=decoder.write(b);
    for(let k;(k=buffer.indexOf("\0"))>=0;){
      const raw=buffer.slice(0,k);buffer=buffer.slice(k+1);if(!raw)continue;
      const v=JSON.parse(raw);
      if(v.id){
        const cb=queue.get(v.id);if(!cb)continue;queue.delete(v.id);
        if(v.error)cb.reject(Error(v.error.message));else cb.resolve(v.result);
      }else if(v.method==="Runtime.exceptionThrown"){
        issues.push((v.params.exceptionDetails?.exception?.description||v.params.exceptionDetails.text).slice(0,260));
      }else if(v.method==="Network.requestWillBeSent"&&/^https?:/.test(v.params.request.url))issues.push("unexpected remote request");
    }
  });
  function call(method,params={},sid=session,ms=60000){
    return new Promise((resolve,reject)=>{
      if(ended){reject(Error("Chrome unavailable"));return;}
      const id=++msg;
      const timer=setTimeout(()=>{queue.delete(id);reject(Error("Chrome 超时 "+method));},ms);
      timer.unref();
      queue.set(id,{resolve:x=>{clearTimeout(timer);resolve(x);},reject:e=>{clearTimeout(timer);reject(e);}});
      proc.stdio[3].write(JSON.stringify({id,method,params,...sid?{sessionId:sid}:{}})+"\0");
    });
  }
  async function evaluate(expression){
    const res=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true,userGesture:true});
    if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text);
    return res.result?.value;
  }
  let closing=false;
  async function close(){
    if(closing)return;closing=true;
    if(!ended)await call("Browser.close",{},"",1800).catch(()=>{});
    if(!ended)await Promise.race([exit,later(1600,null,{ref:false})]);
    if(!ended){proc.kill();await Promise.race([exit,later(1200,null,{ref:false})]);}
    if(ended)try{rmSync(profile,{recursive:true,force:true,maxRetries:3});}catch{}
  }
  try{
    const version=(await call("Browser.getVersion")).product;
    const target=await call("Target.createTarget",{url:"about:blank"});
    session=(await call("Target.attachToTarget",{targetId:target.targetId,flatten:true},"")).sessionId;
    await call("Page.enable");await call("Runtime.enable");await call("Network.enable");
    await call("Network.setBlockedURLs",{urls:["http://*","https://*","ws://*","wss://*"]});
    await call("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-motion",value:"reduce"}]});
    await call("Emulation.setDeviceMetricsOverride",{width,height,deviceScaleFactor:1,mobile:false});
    await call("Page.navigate",{url:pathToFileURL(resolve(path)).href+"#1"});
    const until=Date.now()+57000;
    for(;;){
      const state=await evaluate("document.body?.dataset?.state");
      if(state==="ready")break;
      if(state==="failed"||state==="error")throw Error(await evaluate('document.querySelector("#error p, #error").textContent'));
      if(Date.now()>until||issues.length)throw Error("页面启动失败 "+issues.join(" | "));
      await later(100);
    }
    const scenes=await evaluate("watercolor.freeze();watercolor.entries()");
    return {version,scenes,issues,call,evaluate,close};
  }catch(e){await close();throw e;}
}
