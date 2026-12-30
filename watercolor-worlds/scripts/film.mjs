// Render each frame from a scene clock. No screen recording or AI API.
import {writeFileSync,readFileSync,statSync,mkdirSync,renameSync,existsSync} from "node:fs";
import {resolve,join,extname} from "node:path";
import {spawn,spawnSync} from "node:child_process";

const requireThat=(ok,msg)=>{if(!ok)throw Error(msg);};
const pad=(n,w=2)=>String(n).padStart(w,"0");
const seconds=(frame,fps)=>frame/fps;
function srtTime(frame,fps){
  const ms=Math.round(1000*frame/fps),s=Math.floor(ms/1000);
  return [pad(Math.floor(s/3600)),pad(Math.floor(s/60)%60),pad(s%60)].join(":")+","+pad(ms%1000,3);
}
function automatic(scenes,indices){
  const list=[];
  for(const i of indices){
    const r=scenes[i],scene=i+1;
    const title=r.region+"  ·  "+r.title;
    list.push({scene,seconds:3.8,title,text:"",from:{yaw:-11,zoom:.927},to:{yaw:6,zoom:1.017}});
    list.push({scene,seconds:2.4,title:r.title,text:"",view:"tree",from:{yaw:9,zoom:.91},to:{yaw:-3,zoom:1.013}});
    list.push({scene,seconds:3.2,title:r.focus||r.title,text:"",view:"life",from:{zoom:.85},to:{zoom:1}});
    list.push({scene,seconds:3.6,title,text:"",from:{yaw:8,zoom:1.015,light:.19},to:{yaw:-8,zoom:.94,light:1}});
  }
  return list;
}
function shotPlan(browser,indices,args){
  const file=args.plan?resolve(args.plan):null;
  if(file)requireThat(statSync(file).size<=524288,"镜头表太长");
  const src=file?JSON.parse(readFileSync(file,"utf8")):{shots:automatic(browser.scenes,indices)};
  const fps=args.fps;
  requireThat(src&&Array.isArray(src.shots)&&src.shots.length>0&&src.shots.length<=640,"镜头表缺少 shots 数组");
  const keys=new Set(["scene","view","layer","type","seconds","title","text","from","to","ink","marks","coat"]);
  const validFrame={time:[0,86400],yaw:[-720,720],pitch:[-90,90],zoom:[.4,6],light:[0,1],slice:[-2.3,2.3]};
  function params(o={},label){
    requireThat(o&&typeof o==="object"&&!Array.isArray(o),label+" 镜头参数错误");
    for(const [k,v] of Object.entries(o)){
      if(k==="pigments"||k==="center"){
        const len=k==="center"?3:4;
        requireThat(Array.isArray(v)&&v.length===len&&v.every(n=>Number.isFinite(n)&&(len===3?Math.abs(n)<=5:n>=0&&n<=1.85)),label+"."+k+" 无效");continue;
      }
      const r=validFrame[k];
      requireThat(Array.isArray(r)&&Number.isFinite(v)&&v>=r[0]&&v<=r[1],label+"."+k+" 无效");
    }
    return o;
  }
  let start=0,elapsed=0;
  const shots=src.shots.map((s,j)=>{
    const id="shots["+j+"]";
    requireThat(s&&Object.keys(s).every(k=>keys.has(k)),id+" 未识别镜头字段");
    const {scene=1,coat="paint",seconds:duration,type="scene",view="wide",layer="all",title="",text="",ink=1,marks=true}=s;
    requireThat(Number.isInteger(scene)&&scene>0&&scene<=browser.scenes.length,id+" 场景编号越界");
    requireThat(Number.isFinite(duration)&&duration>=1/fps&&duration<=600,id+" 时长错误");
    requireThat(["scene","plate","plan","ink"].includes(type),id+" 类型错误");
    requireThat(["wide","top","life","tree","stone","mark","eyes","front","profile","wood","glow"].includes(view),id+" 机位错误");
    const special={eyes:17,front:17,profile:17,wood:9,glow:20}[view];
    requireThat(!special||browser.scenes[scene-1].album===special,id+" 该机位需要手工原景 "+special+"，请核对合辑顺序");
    requireThat(["base","paint","dry","wet"].includes(coat),id+" 生灵着色错误");
    requireThat(["land","stone","branch","canopy","river","all"].includes(layer),id+" 层次错误");
    requireThat(Number.isInteger(ink)&&ink>=1&&ink<=4&&typeof marks==="boolean",id+" 笔号或标注错误");
    requireThat([title,text].every(t=>typeof t==="string"&&[...t].length<=140&&!/[\r\n\0]/.test(t)),id+" 标签或字幕过长，拆成短句");
    const from=params(s.from,id+".from"),to=params(s.to,id+".to");
    for(const k of ["center","time"])if((k in from)!==(k in to))throw Error(id+" 请同时指定起止 "+k);
    const stop=Math.round((elapsed+=duration)*fps);
    const entry={scene,start,frames:stop-start,seconds:duration,type,view,layer,coat,title,text,from,to,ink,marks};
    start=stop;return entry;
  });
  const band=src.band??Math.max(84,Math.round(args.height*100/1080)*2);
  requireThat(Number.isInteger(band)&&band%2===0&&band>=0&&band<=600,"band 需要 0 到 600 之间的偶数");
  if(band>0)requireThat(band>=64,"黑边太窄，可将 band 改为 0 只导出外置 SRT");
  return {width:args.width,height:args.height,band,fps,frames:start,shots};
}
function metadata(plan,out){
  let j=0;
  const track=[],script=["# 逐镜文稿",""];
  for(const shot of plan.shots){
    const from=srtTime(shot.start,plan.fps),to=srtTime(shot.start+shot.frames,plan.fps);
    const msg=[shot.title,shot.text].filter(Boolean).join("\n");
    if(msg){
      track.push(++j+"\n"+from+" --> "+to+"\n"+msg+"\n");
      script.push("## "+from+"　"+shot.title,"",shot.text,"");
    }
  }
  const put=(p,d)=>writeFileSync(join(out,p),d,{flag:"wx"});
  put("captions.srt",track.join("\n"));
  put("script.md",script.join("\n"));
  put("timeline.json",JSON.stringify(plan,null,2));
}
function probe(file){
  const p=spawnSync(process.env.FFPROBE_PATH||"ffprobe",["-v","error","-protocol_whitelist","file,pipe","-show_entries","format=duration:stream=codec_type,width,height,duration,nb_frames,sample_rate,channels","-of","json",file],{encoding:"utf8",maxBuffer:1000000});
  requireThat(p.status===0,"ffprobe 无法读取本地文件 "+file);
  return JSON.parse(p.stdout);
}
function audio(plan,args){
  const options=[],filters=[],outputs=[];
  let input=1;
  for(const k of ["voice","music"]){
    if(!args[k])continue;
    const file=resolve(args[k]);
    requireThat([".wav",".flac",".mp3",".aiff",".m4a",".aac",".ogg",".opus"].includes(extname(file).toLowerCase())&&statSync(file).isFile(),"仅支持已获授权的本地音频文件");
    const info=probe(file),track=info.streams.find(s=>s.codec_type==="audio");
    requireThat(track,"找不到音频轨");
    if(k==="voice")requireThat(Number(track.duration??info.format.duration)<=plan.frames/plan.fps+.005,"人声比成片长，请按实际台词调整镜头时长。没有裁切或加速人声。");
    options.push("-protocol_whitelist","file,pipe","-i",file);
    const vol=k==="music"?(args.voice ? .165 : .77):.95;
    const length=plan.frames/plan.fps;
    const fade=k==="music"?",afade=t=out:st="+Math.max(0,length-1.1)+":d="+Math.min(1.1,length):"";
    filters.push("["+(input++)+":a]aresample=48000,aformat=channel_layouts=stereo,volume="+vol+",apad,atrim=end_sample="+Math.round(length*48000)+fade+"["+k+"]");
    outputs.push("["+k+"]");
  }
  if(!outputs.length)return {options,encode:["-map","0:v:0","-an"]};
  const joiner=outputs.length===2?"amix=inputs=2:normalize=0,":"";
  filters.push(outputs.join("")+joiner+"alimiter=limit=0.89:latency=1[a]");
  return {options,encode:["-filter_complex",filters.join(";"),"-map","0:v:0","-map","[a]","-c:a","aac","-b:a","192k","-ar","48000"]};
}

// Runs inside the page. Time, camera and shader inputs are exact functions
// of the frame ordinal. The subtitle strip is physically outside the art.
function runSheet(plan){
  const {width:W,height:H,band,fps}=plan;
  const canvas=document.createElement("canvas");
  canvas.width=W;canvas.height=H+band;
  const ctx=canvas.getContext("2d",{alpha:false});
  const smooth=x=>x*x*x*(x*(x*6-15)+10);
  const mix=(a,b,u)=>Array.isArray(a)?a.map((v,i)=>mix(v,b[i],u)):a+(b-a)*u;
  const defaults={yaw:0,pitch:0,light:0,zoom:1,pigments:[1,1,1,1]};
  const held={};
  function title(s,point,color,maxSize){
    if(!s)return;
    const minSize=Math.max(10,Math.round(H*.022));
    let size=Math.max(minSize,Math.floor(maxSize));
    const font=()=>{ctx.font=`500 ${size}px "Source Han Sans CN","PingFang SC","Noto Sans CJK SC","Microsoft YaHei",sans-serif`;};
    font();
    while(ctx.measureText(s).width>W*.94&&size>minSize){size--;font();}
    if(size>band*.47||ctx.measureText(s).width>W*.96)throw Error("字幕太长或黑边过窄，请分镜 "+s.slice(0,14));
    ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=color;
    ctx.fillText(s,W/2,H+point*band);
  }
  function imprint(shot,t){
    const w=watercolor.world(),slot=shot.ink-1,sample=w.swatches[slot],spec=brushSets[w.id][slot];
    const size=Math.min(H*.71,W*.5);
    if(!held.mask)held.mask=paperPigment(sample.nib,spec,nibSeed(w.id,slot),1);
    const start=.58*size;
    ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-spec.angle*.18);
    ctx.save();ctx.beginPath();ctx.rect(-start,-size/2,size*1.21*smooth(Math.min(1,t*2.58)),size);ctx.clip();
    ctx.drawImage(held.mask,-start,-size*.5,size*1.16,size);ctx.restore();
    const reveal=smooth(Math.min(1,Math.max(0,(t-.34)/.61)));
    if(reveal>0){
      ctx.globalAlpha=reveal*.88;
      ctx.beginPath();ctx.arc(0,0,reveal*size*.592,0,Math.PI*2);ctx.clip();
      ctx.drawImage(sample,-size*.59,-size*.59,size*1.18,size*1.18);
    }
    ctx.restore();
  }
  return async function frame(i,j){
    const shot=plan.shots[i],t=j/Math.max(1,shot.frames-1),u=smooth(t);
    const reset=held.i!==i;
    if(reset){
      if(watercolor.index()!==shot.scene-1)watercolor.load(shot.scene-1);
      held.i=i;held.mask=held.study=null;
      const d=watercolor.initial();
      held.pigments=d.brushes?.map(b=>b.strength??1)||defaults.pigments;
      if(shot.type==="plate"||shot.type==="plan")held.study=await watercolor.concept(shot.type,shot.marks);
    }
    ctx.fillStyle="#f8f4eb";ctx.fillRect(0,0,W,H);
    if(held.study){
      const img=held.study;
      let k=Math.min(W/img.width,H/img.height);
      ctx.drawImage(img,(W-k*img.width)/2,(H-k*img.height)/2,k*img.width,k*img.height);
    }else if(shot.type==="ink")imprint(shot,t);
    else{
      const opt={time:(shot.start+j)/fps,layer:shot.layer,view:shot.view,coat:shot.coat,pigments:held.pigments};
      for(const key of new Set([...Object.keys(shot.from),...Object.keys(shot.to)])){
        const a=shot.from[key]??defaults[key]??shot.to[key],b=shot.to[key]??a;
        // Frame rate should not speed up or slow down with a camera ease.
        opt[key]=mix(a,b,key==="time"?t:u);
      }
      const glCanvas=watercolor.pose(opt);
      ctx.drawImage(glCanvas,0,0,W,H);
      const err=watercolor.checkGL();
      if(err)throw Error("WebGL "+err);
    }
    if(band){
      ctx.fillStyle="#000";ctx.fillRect(0,H,W,band);
      title(shot.title,shot.text ? .27 : .51,"#efcd95",band*(shot.text ? .208 : .267));
      title(shot.text,shot.title ? .735 : .51,"#faf8f2",band*.251);
    }
    return canvas.toDataURL("image/jpeg",.983).split(",")[1];
  };
}
async function encoderFor(args,plan){
  const {options,encode}=audio(plan,args);
  const ffmpeg=process.env.FFMPEG_PATH||"ffmpeg";
  const temporary=join(args.out,"film.partial.mp4");
  const parameters=["-nostdin","-hide_banner","-loglevel","error","-n","-f","image2pipe","-framerate",String(plan.fps),"-vcodec","mjpeg","-i","pipe:0",
    ...options,...encode,"-c:v","libx264","-threads","4","-crf","15","-preset","medium","-pix_fmt","yuv420p",
    "-vf","scale=out_color_matrix=bt709:out_range=tv","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-movflags","+faststart",temporary];
  const child=spawn(ffmpeg,parameters,{stdio:["pipe","ignore","pipe"],windowsHide:true});
  let log="",dead=null;
  child.stderr.on("data",b=>{log=(log+b).slice(-1500);});
  child.stdin.on("error",e=>{dead=e;});
  const done=new Promise(resolve=>{child.on("error",e=>{dead=e;resolve(-1);});child.on("close",resolve);});
  function check(){
    if(dead||child.exitCode!==null)throw Error(log||"FFmpeg 无法写入 "+String(dead?.message||child.exitCode));
  }
  return {
    async write(frame){
      check();
      if(!child.stdin.write(frame)){
        await new Promise((ok,fail)=>{
          const onEnd=()=>{cleanup();fail(Error(log||"FFmpeg pipe closed"));};
          const onDrain=()=>{cleanup();ok();};
          const cleanup=()=>{child.stdin.off("close",onEnd);child.stdin.off("drain",onDrain);};
          child.stdin.once("close",onEnd);child.stdin.once("drain",onDrain);
          if(child.stdin.destroyed)onEnd();
        });
      }
    },
    async abort(){child.stdin.destroy();if(child.exitCode===null)child.kill();await done;},
    async finish(){
      child.stdin.end();const code=await done;
      requireThat(code===0,log||"FFmpeg 导出失败 "+code);
      const details=probe(temporary);
      const v=details.streams.find(s=>s.codec_type==="video"),a=details.streams.find(s=>s.codec_type==="audio");
      requireThat(v?.width===plan.width&&v.height===plan.height+plan.band,"成片画幅异常");
      requireThat(Number(v.nb_frames)===plan.frames&&Math.abs(Number(v.duration)-seconds(plan.frames,plan.fps))<.003,"帧数或时长不符");
      if(args.voice||args.music)requireThat(a&&a.channels===2&&Number(a.sample_rate)===48000&&Math.abs(Number(v.duration)-Number(a.duration))<.054,"音频规格或尾长异常");
      writeFileSync(join(args.out,"verification.json"),JSON.stringify(details,null,2),{flag:"wx"});
      renameSync(temporary,join(args.out,"film.mp4"));
    }
  };
}
export async function captureMovie(browser,indices,args){
  const plan=shotPlan(browser,indices,args);
  metadata(plan,args.out);
  await browser.evaluate("window.paintFilm=("+runSheet.toString()+")("+JSON.stringify(plan)+");true");
  const frames=args.proof||args["frames-only"];
  if(frames)mkdirSync(join(args.out,"frames"));
  const encoder=frames?null:await encoderFor(args,plan);
  try{
    for(const [i,shot] of plan.shots.entries()){
      for(let j=0;j<shot.frames;j++){
        if(args.proof&&j!==0&&j!==Math.floor(shot.frames*.5)&&j!==shot.frames-1)continue;
        const data=await browser.evaluate("paintFilm("+i+","+j+")");
        const buf=Buffer.from(data,"base64");
        requireThat(buf.length>320,"Blank frame");
        if(frames)writeFileSync(join(args.out,"frames",pad(shot.start+j,7)+".jpg"),buf,{flag:"wx"});
        else await encoder.write(buf);
      }
      console.log(pad(i+1),shot.title,shot.frames,"frames");
    }
    requireThat(!browser.issues.length,browser.issues.join(" / "));
    if(encoder)await encoder.finish();
    console.log("OK",args.proof?"proof frames":frames?"full image sequence":"film.mp4",plan.frames+" frames at "+plan.fps+" fps");
  }catch(e){
    if(encoder)await encoder.abort();
    throw e;
  }
}
