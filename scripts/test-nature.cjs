#!/usr/bin/env node
"use strict";
const {make,inspect,kernel}=require("./structure.cjs");
const path=require("node:path"),assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const args=process.argv.slice(2);
const items=JSON.parse(execFileSync(process.env.PYTHON||"python3",["-B",path.join(__dirname,"nature.py"),"plates","-",...args],{encoding:"utf8",maxBuffer:12e6}));
let fail=0;
for(let q of items){
 const id=q.region.split(" ")[0];
 try{
  if(id[0]==="T")q.plants.grass=0; // Decorative floor tufts are not part of the crown.
  const w=make(q,{resolution:100}),s=inspect(w,q);
  const rec={id,name:q.title,seed:q.seed,tris:s.triangles,green:w.green.count/3,leaves:w.canopy.count/3,stone:w.solid.count/3};
  if(/^[TSG]/.test(id)){
    const span=[Infinity,Infinity,Infinity],top=[-Infinity,-Infinity,-Infinity];
    for(const mesh of [w.green,w.canopy])
      for(let j=0;j<mesh.count*kernel.STRIDE;j+=kernel.STRIDE)for(let k=0;k<3;k++){
       const v=mesh.data[j+k];span[k]=Math.min(span[k],v);top[k]=Math.max(top[k],v);
      }
    rec.dims=span.map((v,i)=>+(top[i]-v).toFixed(4));
    assert.ok(w.green.count>100&&rec.dims.every(v=>v>.06&&v<6),"植物退化 "+rec.dims);
    if(id[0]==="T")assert.ok(w.layout.roots.length,"缺树根");
    else assert.ok(w.borderLog.length,"缺草木根记录");
  }
  if(id.startsWith("R"))assert.ok(rec.stone>180,"岩体模型缺失");
  if(id.startsWith("W"))assert.ok(w.water.count>120,"水面缺失");
  if(id.startsWith("C")){
    const a=kernel.cloud(w.cloud,w.natureSeed);
    rec.voxels=a.occupied;rec.mass=a.total;rec.lobes=a.count;
    assert.ok(a.occupied>325&&a.total>45000&&a.occupied<a.nx*a.ny*a.nz*.648,"云体积退化 "+a.occupied);
  }
  if(w.caveDrips){
    for(const s of w.caveDrips){
      assert.ok(!s.wet||!s.up,"石笋悬在水面");
      assert.ok((s.down+s.up>=s.p[1]-s.floorY)===s.join,"沉积上下穿插");
    }
    rec.drips=w.caveDrips.length;
  }
  console.log(JSON.stringify(rec));
 }catch(e){
  console.error(id,q.title,e.stack.split("\n").slice(0,3).join(" "));fail++;
 }
}
console.error(items.length+" studies; "+fail+" failed");
if(fail)process.exitCode=1;
