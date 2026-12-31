"use strict";
// Geometry and route regression tests for the standalone game and SDK.
const assert=require("node:assert/strict");
const {make,read,kernel}=require('./structure.cjs'),{createNavigation}=require('../assets/game/navigation.js');
let levels=0,legs=0,stations=0,samples=0,issues=0;
function routes(map,id,scale){
 const start=createNavigation(map).snapshot().p;
 for(const [j,src] of [start,...map.points.map(x=>x.p)].entries()){
   for(let i=0;i<map.points.length;i++){
     if(j===i+1)continue;
     legs++;
     const b=createNavigation({...map,spawn:{p:src}});
     const ok=b.go(i),target=map.points[i].p;
     let ticks=0;
     for(;ok&&ticks<3000&&b.snapshot().auto;ticks++){
       b.tick(0,0);
       if(ticks===4){
         const snap=b.snapshot(),record=b.save();b.home();b.resume(record);assert.deepEqual(b.snapshot(),snap);
       }
     }
     const end=b.snapshot();
     if(!ok||end.auto||Math.hypot(...end.p.map((a,k)=>a-target[k]))>.141||!end.found.includes(i)){
       console.error("route failed",id,scale,j-1,"→",i,ok,ticks,end.p.map(n),end.floor, target.map(n));issues++;
     }
   }
 }
 const c=createNavigation(map),before=c.save();
 for(const delta of [{found:[-1]},{id:100000},{queue:[{}]},{p:[9,0,9]},{t:null}]){
   assert.throws(()=>c.resume({state:{...before.state,...delta}}));
   assert.deepEqual(c.save(),before);
 }
 assert.throws(()=>c.tick(0,0,.6));assert.equal(c.go([null,0,0]),false);
}
const n=v=>Number(v.toFixed(3));
for(const id of (process.argv.length>2?process.argv.slice(2):["port","cabin","iglu","polar","hall","tibet","ger","seal","temple","chillon"])){
 const q=read(id),w=make(q,{resolution:72}),map=w.building;
 const a=createNavigation(map),hits=[],bed=kernel.walk(w,-3.9,-3.6,3.9,3.6,[w.solid]),seen=[];
 let worst=0,first=null,count=0,miss=0;
 for(let i=0;i<map.points.length;i++){
   const ok=a.go(i);
   for(let step=0;ok&&step<3000;step++){
     const row=a.snapshot(),[x,y,z]=row.p;
     let high=-9,tall=null;
     for(let m=0;m<=8;m++){
       const u=x+(m===0?0:a.size.radius*.774*Math.cos(m*.7854)),v=z+(m===0?0:a.size.radius*.774*Math.sin(m*.7854));
       const floor=bed(u,v,y+a.size.head);
       const d=floor-y;
       if(m===0){count++;if(d<-.041)miss++;}
       const limit=(["临海石梯","转折石梯","木梯","登阶","高台","观潮台","天井"].includes(row.floor)&&m>0)?.118:.043;
       if(d<-.045&&m===0){high=1;tall=[n(d),m];break;}
       if(d>limit&&d>high){high=d;tall=[n(d),m,n(u),n(v)];}
     }
     if(tall){
       if(!first)hits.push(first=[row.floor,...row.p.map(n),0,tall]);first[4]++;worst=Math.max(worst,high);
     }else first=null;
     if(!row.auto)break;
     a.tick(0,0);
   }
   if(!a.snapshot().found.includes(i))hits.push(["miss",i]);
 }
 levels++;samples+=count;stations+=map.points.length;
 if(hits.length||miss){console.error("mesh",id,n(worst),count,miss,JSON.stringify(hits).slice(0,419));issues++;}
 routes(map,id,"1");
 for(const [width,height,depth] of [[.82,.84,.82],[1.22,1.22,1.22],[.82,1.22,1.22],[1.12,.88,.82]]){
   const option={...q,architecture:{...q.architecture,width,height,depth}};
   const scaled=make(option,{resolution:71}).building;routes(scaled,id,[width,height,depth].join(","));
 }
 console.log(id,map.points.length,count,hits.length,miss);
}
console.log({levels,stations,legs,samples,issues});
if(issues)process.exitCode=1;
