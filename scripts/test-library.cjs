#!/usr/bin/env node
"use strict";
// Build SDK in memory. Exercise public access without canvas or browser state.
const vm=require("node:vm"),assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const {make,read,kernel,schema}=require("./structure.cjs");
const py=process.env.PYTHON||(process.platform==="win32"?"python":"python3");
const code=src=>execFileSync(py,["-B","-c",src],{cwd:__dirname,maxBuffer:40*1024*1024,encoding:"utf8",env:{...process.env,PYTHONIOENCODING:"utf8"}});
const context=vm.createContext({});
const raw=code("import game;print(game.library())");
new vm.Script(raw,{filename:"offline-sdk.js"}).runInContext(context);
const api=context.WatercolorWorlds,{nature}=api;
const clean=x=>JSON.parse(JSON.stringify(x));
const check=q=>kernel.validate(q,schema);
const data=JSON.parse(code("import nature,json;print(json.dumps([{k:nature.specimen(k,s) for k in nature.INDEX} for s in (None,1,71339,99999999)],ensure_ascii=False))"));
const all=nature.search();assert.equal(all.length,480);
assert.equal(nature.search("黄山松").length>0,true);
const pond=api.pond(),base=JSON.stringify(pond);
const groups={},kinds=new Set();
for(const {id,group,type} of all){
  groups[group]=(groups[group]||0)+1;kinds.add(group+"."+type);
  const sample=nature.sample(id);check(sample);
  const name=sample.title;sample.title="";
  assert.equal(nature.sample(id.toLowerCase()).title,name);
  for(const [j,s] of [undefined,1,71339,99999999].entries()){
    const q=clean(nature.sample(id,s));check(q);
    // Use the same JSON round trip on both sides to normalize signed zero.
    assert.deepEqual(q,clean(data[j][id]),id+" · JS/Python recipe mismatch "+s);
  }
  if(group==="land"){
    assert.throws(()=>nature.part(id));continue;
  }
  const part=nature.part(id,{seed:53});
  const changed=nature.withForm(pond,id,{seed:53});check(changed);
  if(group==="water"){
    assert.deepEqual(clean(changed.water.path),clean(pond.water.path));
    assert.equal(changed.water.look.type,part.look.type);
  }else if(group==="cloud")assert.equal(changed.cloud.seed,53);
  else assert.ok(part.at&&part.seed===53);
  assert.equal(JSON.stringify(pond),base);
}
assert.equal(kinds.size,93);
assert.throws(()=>nature.sample("T900"));
assert.throws(()=>nature.part("T67",{seed:0}));
assert.equal(api.places.length,10);
for(const id of api.places){
  const q=api.place(id);check(q);
  assert.equal(q.study.image,undefined);q.title="changed";
  const q2=api.place(id);assert.equal(q2.title,read(id).title);
  const b=make(q2,{resolution:58}).building;
  const n=api.navigation(b);
  assert.ok(n.go(0));
  for(let f=0;f<2000&&n.snapshot().auto;f++)n.tick(0,0);
  assert.ok(n.snapshot().found.includes(0));
}
assert.throws(()=>api.place("toString"));
assert.throws(()=>api.create(null));
console.log(JSON.stringify({groups,types:kinds.size,recipes:all.length*data.length,worlds:api.places.length,network:0,globals:Object.getOwnPropertyNames(context)}));
