#!/usr/bin/env node
"use strict";
// Offline geometry audit, shared with the browser. It never loads the
// study photo, texture atlas, DOM, network or a model. Only trusted bundled
// engine files are compiled. An arbitrary scene is parsed strictly as data.
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const home=path.resolve(__dirname,".."),asset=path.join(home,"assets");
const text=p=>fs.readFileSync(p,"utf8");
const schema=JSON.parse(text(path.join(asset,"parametric","scene.schema.json")));
const ordered=text(path.join(__dirname,"parametric.py")).match(/^ENGINE = "([^"]+)"/m)[1].split(" ");
const skip=new Set(["nibs","surface-study","fauna-study","paint","studio"]);
const modules=ordered.filter(k=>!skip.has(k)).map(k=>{
  const local=path.join(asset,"parametric","engine",k+".js");
  return fs.existsSync(local)?local:path.join(asset,"engine",k+".js");
})
  .concat(path.join(asset,"game","lotus.js")).concat(["validate","compose"].map(k=>path.join(asset,"parametric",k+".js")));
const source=modules.map(text).join(";\n");
const loader=new vm.Script(source+';\n({create:(spec,options)=>PaperLandscape.make(spec,options),validate:validateScene,mat,STRIDE,walk:walkingSurface,cloud:SkyStudy.volume})',{filename:"engine-bundle.js"});
const kernel=loader.runInThisContext();
function read(file){
 const p=fs.existsSync(file)?(fs.statSync(file).isDirectory()?path.join(file,"scene.json"):file):
   path.join(asset,"parametric","examples",file+".json");
 if(fs.lstatSync(p).isSymbolicLink()||!fs.statSync(p).isFile()||fs.statSync(p).size>196608)throw Error("需要本地场景 JSON 文件");
 return JSON.parse(text(p));
}
function make(spec,options){
 kernel.validate(spec,schema);
 return kernel.create(spec,options);
}
function inspect(w,spec){
 const meshes=[w.land,w.solid,w.green,w.canopy,w.water,...w.actors.map(s=>s.mesh),...w.stones.map(s=>s.mesh)];
 let triangles=0;
 for(const m of meshes){
   if(m.count%3||!Number.isFinite(m.count))throw Error("缺少三角形");
   triangles+=m.count/3;
   for(let j=0;j<m.count*kernel.STRIDE;j++)if(!Number.isFinite(m.data[j]))
     throw Error("无效坐标 "+meshes.indexOf(m)+"/"+j);
 }
 const layout=w.layout;
 return {title:spec.title,seed:spec.seed,triangles,changes:layout.changes,groups:w.families,roots:layout.roots,
   bridges:layout.ways.map(({path,...s})=>s),soil:w.plantStats,shoots:w.branchStats};
}
module.exports={kernel,read,make,inspect,schema};
if(require.main===module){
 const files=process.argv.slice(2);
 if(!files.length)files.push("willow","jiangnan","courtyard","port","hall","chillon");
 for(const path of files){
   try{
     const spec=read(path),w=make(spec),r=inspect(w,spec);
     console.log(JSON.stringify(r));
     if(r.bridges.some(b=>!b.ok))process.exitCode=1;
   }catch(e){console.error(path,e.stack.split("\n").slice(0,4).join("\n"));process.exitCode=1;}
 }
}
