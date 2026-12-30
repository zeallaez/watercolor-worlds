"use strict";
// An optional flat, composition-first study. Its only inputs are brush
// instructions and paper coordinates. No source pixels and no 3D scene.
const PaperInk=(()=>{
  function paint(ctx,tile,x,y,d,angle,a){
    const co=cos(angle),si=sin(angle);
    ctx.setTransform(co,si,-si,co,x,y);
    ctx.globalAlpha=clamp(a);ctx.drawImage(tile,-.5*d,-.5*d,d,d);
  }
  function printStone(world,record){
    if(!record)return;
    const mark=document.createElement("canvas"),ctx=mark.getContext("2d");
    mark.width=mark.height=512;
    const cache=new Map();
    for(const [j,k,x,y,d,a,alpha,wet] of record.dabs){
      const key=j*12+k*3+wet;
      if(!cache.has(key)){
        const spec=brushSets[world.id][j],mask=world.original[j].nib;
        cache.set(key,paperPigment(mask,spec,nibSeed(world.id,j),k,wet));
      }
      paint(ctx,cache.get(key),x,y,d,a,alpha);
    }
    world.proof={mark,stone:world.stones[record.stone-1],axes:record.axes};
    world.imprint=record;
  }
  function sheet(rows,seed=741){
    const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=800;
    const c=canvas.getContext("2d",{willReadFrequently:true}),rng=randomSequence(seed);
    const tips=new Map(),pigments=new Map(),all=brushSets.slice(0,20).flat();
    c.fillStyle="#fbf6ec";c.fillRect(0,0,1200,800);
    function hatch(path,closed,noise){
      const q=new Path2D(),l=path.length;
      q.moveTo(...path[0]);
      for(let j=0;j<l-(closed?0:1);j++){
        const [x,y]=path[j],[a,b]=path[(j+1)%l];
        const len=hypot(a-x,b-y),n=Math.ceil(len/4);
        for(let k=1;k<=n;k++){
          const t=k/n;
          q.lineTo(mix(x,a,t)+noise*(rng()-.5),mix(y,b,t)+noise*(rng()-.5));
        }
      }
      if(closed)q.closePath();
      return q;
    }
    for(const [type,tint,alpha,width,path] of rows){
      c.setTransform(1,0,0,1,0,0);
      c.lineJoin="round";c.lineCap="round";c.globalAlpha=alpha;
      if(type==="wash"){
        c.fillStyle=c.strokeStyle="#"+tint;
        // Successive charges give a broken meniscus and gathers at turns.
        const edge=hatch(path,true,2.9);
        c.globalAlpha=alpha*.26;c.lineWidth=1.27;c.stroke(edge);
        for(let j=0;j<6;j++){
          c.globalAlpha=1-pow(1-alpha,1/6);
          c.fill(hatch(path,true,1.24+width*(2+j*.91)));
        }
      }else if(type==="line"){
        c.strokeStyle="#"+tint;c.lineWidth=width*.89;c.stroke(hatch(path,false,.67));
        c.globalAlpha*=.36;c.lineWidth*=.68;c.stroke(hatch(path,false,width*.81));
      }else{
        const idx=type-1,k=[idx,width,tint].join("/");
        const spec=all[idx],seed=nibSeed(floor(idx/4),idx%4);
        if(!tips.has(idx))tips.set(idx,makeTip(spec,seed,384));
        if(!pigments.has(k))pigments.set(k,paperPigment(tips.get(idx),spec,seed,tint,width));
        for(const [x,y,d,a] of path)paint(c,pigments.get(k),x,y,d,a*Math.PI/180,alpha);
      }
    }
    const pic=c.getImageData(0,0,1200,800),d=pic.data;
    for(let i=0;i<d.length;i+=4){
      const pressure=(rng()+rng()-1)*(6.+(255-d[i+1])*.043);
      for(let j=0;j<3;j++)d[i+j]+=pressure;
    }
    c.putImageData(pic,0,0);return canvas;
  }
  return {printStone,sheet};
})();
