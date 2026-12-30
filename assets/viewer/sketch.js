"use strict";

// A test sheet for the four actual masks. Only marks and their parameters are
// retained per page. They can be redrawn without storing 20 full-size bitmaps.
function paperTest({el,download,imprint,modal,restoreScreen}) {
  let world;
  const box=el("trial"),sheet=el("scratch"),c=sheet.getContext("2d");
  const colors=el("trial-inks"),sizes=el("pen-width"),choices=el("trial-nibs");
  const boards=new WeakMap(),stamps=new Map();
  const flow=el("trial-flow"),labels=["干笔","原笔","湿染"];
  const W=sheet.width,H=sheet.height;
  let id=-1,family,board,pen=null,nib=0,color=1,water=0,demo=true;
  const cutPaper=document.createElement("canvas");
  cutPaper.width=W;cutPaper.height=H;
  const p=cutPaper.getContext("2d");
  function preparePaper() {
    const rng=randomSequence(419);
    const image=p.createImageData(W,H);
    for(let i=0;i<image.data.length;i+=4){
      const v=rng()*7+rng()*7-7;
      image.data[i]=249+v; image.data[i+1]=245+v;image.data[i+2]=235+v;image.data[i+3]=255;
    }
    p.putImageData(image,0,0);
    for(let k=0;k<3100;k++){
      const x=rng()*W,y=rng()*H,a=TAU*rng(),r=4+rng()*12;
      p.strokeStyle=k%3?"#a8875110":"#faf7f082";
      p.beginPath();p.moveTo(x,y);
      p.quadraticCurveTo(x+.61*r*cos(a),y+.52*r*sin(a),x+r*cos(a+.18),y+r*sin(a+.18));p.stroke();
    }
  }
  function clean() {
    c.setTransform(1,0,0,1,0,0);
    c.globalAlpha=1;c.drawImage(cutPaper,0,0);
  }
  function tintMask(j,k,wet) {
    const key=(j*3+k)*3+wet+1;
    let tile=stamps.get(key);
    if(!tile){
      tile=paperPigment(world.original[j].nib,family[j],nibSeed(id,j),k,wet);
      stamps.set(key,tile);
    }
    return tile;
  }
  function press([j,k,x,y,diameter,a,amount,wet=water],ctx=c,scale=1,ox=0,oy=0){
    const cs=cos(a)*scale,sn=sin(a)*scale;
    ctx.setTransform(cs,sn,-sn,cs,x*scale+ox,y*scale+oy);
    ctx.globalAlpha=clamp(amount);
    ctx.drawImage(tintMask(j,k,wet),-.5*diameter,-.5*diameter,diameter,diameter);
  }
  function saveInk() {
    if(demo){
      download(tintMask(nib,color,water),family[nib].name+"-"+labels[water+1]+"-"+["重色","中间色","浅色"][color]);
      return;
    }
    const art=document.createElement("canvas");
    art.width=W;art.height=H;
    const layer=art.getContext("2d");
    for(const path of board)for(const dab of path)press(dab,layer);
    download(art,"自绘笔触");
  }
  function renderMark(w,record){
    if(!record)return;
    const m=document.createElement("canvas"),ctx=m.getContext("2d");
    m.width=m.height=512;
    world=w;id=w.id;family=brushSets[id];stamps.clear();
    for(const dab of record.dabs)press(dab,ctx);
    w.proof={mark:m,stone:w.stones[record.stone-1],axes:record.axes};
    w.imprint=record;
    stamps.clear();
  }
  function putOnStone(){
    if(!world.stones.length)return;
    let rows;
    if(demo){
      const d=512*clamp(.653+Number(sizes.value)*.00213,.65,water>0?1.04:1.13);
      rows=[[nib,color,256,256,d,0,1,water]];
    }else{
      const dabs=board.flat();
      if(!dabs.length)return;
      let l=W,r=0,t=H,b=0,diam=0;
      for(const [, ,x,y,d,,,wet] of dabs){
        const e=d*(wet>0?.50:.456);
        l=min(l,x-e);r=max(r,x+e);t=min(t,y-e);b=max(b,y+e);diam=max(diam,d);
      }
      const scale=.886*512/max(1,r-l,b-t,diam*.9);
      const ox=(512-(l+r)*scale)/2,oy=(512-(t+b)*scale)/2;
      rows=dabs.map(([j,k,x,y,d,a,ink,flow])=>[j,k,x*scale+ox,y*scale+oy,d*scale,a,ink,flow]);
    }
    const round=n=>Math.round(n*10000)/10000;
    const chosen=Number(el("which").value);
    box.close();
    imprint(rows.map(row=>row.map(round)),chosen);
  }
  function example(){
    clean();
    const spec=family[nib];
    const r=randomSequence(nibSeed(id,nib));
    // A single mark beside a graded passage, so the two can be compared
    // against the pressure controls and the characteristics of the paper.
    press([nib,color,W*.22,H*.465,468,0,1]);
    const individual=["leaf","needle","grain","dab","moss"].includes(spec.tip);
    const n=individual?9:28;
    for(let i=0;i<n;i++){
      const v=i/(n-1),t=sin(v*Math.PI);
      const angle=(r()-.5)*nibs[spec.tip][2]*.44;
      const x=W*(.42+.474*v);
      const y=H*(.559-.218*v+.103*sin(v*6.4-.35))+(r()-.5)*33;
      const d=mix(.61,1.4,t)*Number(sizes.value)*(.74+r()*.42);
      press([nib,color,x,y,d,angle,individual?.86:.6-.32*v]);
    }
    restoreControls();
  }
  function restoreControls(){
    el("undo-trial").disabled=!board.length;
    const blank=!demo&&!board.length;
    for(const action of ["clear-trial","print-trial","save-trial","save-ink"])el(action).disabled=blank;
    el("print-trial").hidden=el("which-label").hidden=!world.stones.length;
    el("print-trial").title=demo?"把这一枚笔尖印到本景一颗小石子上":"把试笔纸上的画印到本景一颗小石子上";
    el("save-ink").title=demo?"保存这枚带颜色的透明笔尖":"只保存自己画下的笔迹，不带纸底";
    el("trial-guide").hidden=!demo;
  }
  function redraw(){
    clean();
    for(const path of board)for(const mark of path)press(mark);
    restoreControls();
  }
  function chooseFlow(next){
    water=next;
    for(const b of flow.children)b.setAttribute("aria-pressed",String(Number(b.dataset.wet)===next));
    if(demo)example();
  }
  for(const b of flow.children)b.onclick=()=>chooseFlow(Number(b.dataset.wet));
  function chooseColor(k){
    color=k;
    [...colors.children].forEach((b,i)=>b.setAttribute("aria-pressed",String(k===i)));
    if(demo)example();
  }
  function choose(j){
    nib=j;
    const spec=family[j];
    el("trial-title").textContent=spec.name;
    const note=document.createElement("span");
    note.textContent=tipNames[spec.tip]+" · "+Math.round(spec.angle*180/Math.PI)+"°";
    el("trial-info").replaceChildren(note);
    [...choices.children].forEach((b,i)=>b.setAttribute("aria-pressed",String(i===j)));
    const labels=["重色","中间色","浅色"];
    colors.replaceChildren(...spec.inks.map((ink,k)=>{
      const b=document.createElement("button");
      b.type="button";b.style.background=rgbStyle(ink);
      b.title=labels[k]+" "+rgbStyle(ink);b.setAttribute("aria-label",b.title);
      b.onclick=()=>chooseColor(k);
      return b;
    }));
    chooseColor(color);
  }
  function here(e){
    const r=sheet.getBoundingClientRect();
    const force=e.pointerType==="pen"?clamp(e.pressure,.125,1):.81;
    return [clamp((e.clientX-r.left)*W/r.width,0,W),clamp((e.clientY-r.top)*H/r.height,0,H),force];
  }
  function mark([x,y,f],first){
    const r=pen.rng,kind=family[nib].tip,shape=nibs[kind];
    const cluster=["leaf","needle","grain","dab","moss"].includes(kind);
    const width=Number(sizes.value);
    const scatter=first?0:width*(cluster?.146:.052);
    const ang=(r()-.5)*shape[2]*(first?0:.51);
    const d=width*(.374+.745*f)*(first?1:.803+.324*r());
    const wet=first?.96:cluster?.59+.33*r():.319+.258*r();
    const m=[nib,color,x+(r()-.5)*scatter,y+(r()-.5)*scatter,d,ang,clamp(wet*(.391+.693*f)),water];
    if(pen.count>=1100){
      pen.next=Infinity;
      el("trial-note").textContent="这一页笔迹已满。可保存透明图、印到石上或先撤一笔。";
      return;
    }
    pen.count++;
    pen.stroke.push(m);
    press(m);
    pen.next=width*(cluster?.239:.087)*(.78+r()*.49);
  }
  sheet.onpointerdown=e=>{
    if(pen||e.button!==0)return;
    e.preventDefault();
    sheet.setPointerCapture(e.pointerId);
    if(demo){demo=false;clean();}
    const count=board.reduce((n,row)=>n+row.length,0);
    if(count>=1100){el("trial-note").textContent="试笔纸已满，可保存或撤笔。";return;}
    pen={id:e.pointerId,last:here(e),stroke:[],count,rng:randomSequence(314+board.length*17+nib)};
    board.push(pen.stroke);
    mark(pen.last,true);restoreControls();
  };
  function move(e) {
    const pt=here(e);
    let gap=hypot(pt[0]-pen.last[0],pt[1]-pen.last[1]);
    while(gap>=pen.next){
      pen.last=blend3(pen.last,pt,pen.next/gap);
      gap-=pen.next;
      mark(pen.last,false);
    }
    pen.next-=gap;
    pen.last=pt;
  }
  sheet.onpointermove=e=>{
    if(e.pointerId!==pen?.id)return;
    const coalesced=e.getCoalescedEvents?.();
    if(coalesced?.length)coalesced.forEach(move);
    else move(e);
  };
  for(const type of ["pointerup","pointercancel","lostpointercapture"]){
    sheet.addEventListener(type,e=>{if(e.pointerId===pen?.id)pen=null;});
  }
  function undo(){
    if(!board.length)return;
    pen=null;board.pop();redraw();
  }
  el("undo-trial").onclick=undo;
  el("clear-trial").onclick=()=>{pen=null;demo=false;board.length=0;redraw();};
  el("save-trial").onclick=()=>download(sheet,"试笔纸");
  el("save-ink").onclick=saveInk;
  el("print-trial").onclick=putOnStone;
  sizes.oninput=()=>{if(demo)example();};
  box.onkeydown=e=>{
    if(e.key.toLowerCase()==="z"&&(e.metaKey||e.ctrlKey)){e.preventDefault();undo();}
  };
  box.onclose=()=>{pen=null;stamps.clear();restoreScreen();};
  let paperReady=false;
  function open(w,entry,j) {
    world=w;
    const initialWater=Math.round(world.brushFlow[j]/100);
    const which=el("which");
    which.replaceChildren(...["自动",...w.stones.map((s,i)=>"石块 "+(i+1))].map((name,k)=>{
      const o=document.createElement("option");o.value=k;o.textContent=name;return o;
    }));
    el("trial-note").textContent=w.stones.length?"印记会和石头一起翻转。可编辑的场景还可以通过「工坊」保存这枚印记。":"此景没有活动石。可在这里试色或保存笔迹。";
    if(!paperReady){preparePaper();paperReady=true;}
    stamps.clear();id=world.id;
    family=brushSets[id];
    // A very pale mist or limewash reads better in its deep swatch on ivory.
    color=dot(family[j].inks[1],[.21,.72,.07])>.724?0:1;
    demo=false;chooseFlow(initialWater);
    if(!boards.has(entry))boards.set(entry,[]);
    board=boards.get(entry);
    demo=board.length===0;
    el("trial-region").textContent=entry.recipe.title+" · 试笔纸";
    choices.replaceChildren(...family.map((s,i)=>{
      const button=document.createElement("button"),ico=document.createElement("canvas");
      button.type="button";button.title=s.gesture;
      ico.width=ico.height=96;
      ico.getContext("2d").drawImage(tintMask(i,0,0),0,0,96,96);
      button.append(ico,document.createTextNode(s.name));
      button.onclick=()=>choose(i);
      return button;
    }));
    choose(j);
    if(!demo)redraw();
    for(const b of flow.children)b.toggleAttribute("autofocus",b.getAttribute("aria-pressed")==="true");
    modal(box.id);
  }
  return {open,renderMark};
}
