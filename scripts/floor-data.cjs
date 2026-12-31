#!/usr/bin/env node
"use strict";
// Flatten only the navigation contract for an independent plan-view game.
const {make}=require("./structure.cjs"),fs=require("node:fs");
const list=JSON.parse(fs.readFileSync(0,"utf8"));
for(const q of list){
 const w=make(q,{resolution:115}),b=w.building;
 if(!b?.spawn||!b.paths.length)throw Error("需要可行走场地 "+q.title);
 process.stdout.write(JSON.stringify(b)+"\n");
}
