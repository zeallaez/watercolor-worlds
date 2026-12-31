"use strict";
function validateScene(value,schema){
  const ok=(test,message)=>{if(!test)throw Error(message);};
  function validate(v,r,at){
    if(r.$ref)return validate(v,schema.$defs[r.$ref.split("/").pop()],at);
    const t=Array.isArray(r.type)?r.type:[r.type];
    if(v===null){ok(t.includes("null"),at+" 不能留空");return;}
    const type=Array.isArray(v)?"array":typeof v;
    ok(t.includes(type)||(t.includes("integer")&&Number.isInteger(v)),at+" 应为 "+t.join(" / "));
    if(type==="object"){
      for(const k of r.required)ok(Object.hasOwn(v,k),at+"."+k+" 缺少字段");
      for(const [k,q] of Object.entries(v)){
        ok(Object.hasOwn(r.properties,k),at+"."+k+" 未知字段");
        validate(q,r.properties[k],at+"."+k);
      }
    }else if(type==="array"){
      ok(v.length>=r.minItems&&v.length<=r.maxItems,at+" 长度为 "+r.minItems+" 至 "+r.maxItems);
      for(const [j,q] of v.entries())validate(q,r.items||r.prefixItems[j],at+"["+j+"]");
    }else if(type==="boolean")return;
    else if(type==="number"){
      ok(Number.isFinite(v)&&v>=r.minimum&&v<=r.maximum,at+" 范围为 "+r.minimum+" 至 "+r.maximum);
    }else{
      ok(v.trim()&&[...v].length>=(r.minLength||0)&&[...v].length<=(r.maxLength||5000),at+" 长度不合适或为空");
      ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ud800-\udfff]/u.test(v),at+" 存在无效字符");
      if(r.pattern)ok(new RegExp(r.pattern,"u").test(v),at+" 格式不合适");
      if(r.enum)ok(r.enum.includes(v),at+" 可取 "+r.enum.join(" / "));
    }
  }
  validate(value,schema,"scene");
  const d=value;
  if(d.water){
    for(let j=1;j<d.water.path.length;j++){
      const [x,z]=d.water.path[j],[u,v]=d.water.path[j-1];
      ok(hypot(x-u,z-v)>.01,"water.path["+j+"] 与前一点重合");
    }
  }else{
    ok(!["fjord","gorge"].includes(d.terrain.relief?.kind),"槽谷与河谷需要用 water.path 指定谷线");
    ok(!d.garden?.lotus?.length,"荷花和荷叶需要有水面");
    ok(!d.props.some(v=>v.kind!=="moonGate"),"竹筏和石桥需要水面");
    ok(!d.life.some(a=>a.kind==="minnow"),"溪鱼需要水面");
  }
  const onStage=(x,z)=>(x/3.08)**2+(z/2.36)**2<1.04;
  d.stones.forEach(([x,z,r],i)=>{
    ok(onStage(x,z),"stones["+i+"] 在纸外");
    for(let j=0;j<i;j++){
      const [a,b,t]=d.stones[j];
      ok(hypot(a-x,b-z)>.85*(r+t),"stones["+i+"] 和 ["+j+"] 初始重叠");
    }
  });
  d.life.forEach((v,i)=>ok(v.kind!=="minnow"||v.scale<=.42,"life["+i+"] 溪鱼过大"));
  for(const q of d.props)if(q.exits)ok(q.kind==="bridge"||q.kind==="moonGate","exits 仅用于桥头与月洞门");
  ok(d.rocks.filter(r=>r.kind==="cave").length<=2,"每景最多两个洞室");
  d.rocks.forEach((r,j)=>{
    ok((r.drips===undefined&&!r.deposit)||r.kind==="cave","drips 与 deposit 仅用于溶洞");
    if(r.form)ok(({karst:["tower","peak"],taihu:["perforated","window"],granite:["core"],arch:["coastal"],sandstone:["quartz"]})[r.kind]?.includes(r.form),"rocks["+j+"].form 与岩型不符");
    if(!r.sections)return;
    ok(r.kind==="arch","rocks["+j+"].sections 仅可用于石拱");
    for(const [x,y,u,v] of r.sections) ok(hypot(x-u,y-v)>.025,"rocks["+j+"] 石拱的内外壁过近");
  });
  let cost=0;
  for(const v of d.trees){
    ok(onStage(...v.at),"树根在纸外 "+v.at);
    if(["willow","maple"].includes(v.kind)&&!v.figure)ok(v.height>=1.6,"枫柳当前骨架至少高 1.6");
    else ok(abs(v.lean||0)<v.height*1.1,"树干倾斜过度 "+v.at);
    if(v.habit)ok(schema.$defs.tree.properties.habit["x-allowed"][v.kind]?.includes(v.habit),"树姿与树种不符");
    if(v.root==="crevice")ok(!["maple","willow","bamboo","birch"].includes(v.kind),"当前树种需要裸土");
    cost+=({camphor:4,plum:3,elm:4,peach:4,ginkgo:3,larch:3,birch:3,cypress:5,pine:3,spruce:3,willow:5,broadleaf:2,maple:6,bamboo:.51})[v.kind];
  }
  ok(cost<=24,"树木预算过高，请改用小灌丛或缩减数量");
  if(d.imprint){
    ok(d.imprint.stone<=d.stones.length,"imprint.stone 找不到对应的石块");
    const xyz=[0,3,6].map(i=>d.imprint.axes.slice(i,i+3));
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)ok(abs(dot(xyz[i],xyz[j])-Number(i===j))<.002,"imprint.axes 应是正交单位轴");
  }
  for(const s of d.sources){
    const u=new URL(s.url);
    ok(["https:","http:"].includes(u.protocol)&&!u.username&&!u.password&&!s.url.split("/")[2].includes("@")&&!s.url.split("/")[2].includes("\\"),"资料网址格式有误");
  }
  return d;
}

function parseSceneText(raw){
  // Treat model output as data. Allow one optional surrounding Markdown fence.
  const t=raw.trim();
  const s=(t.match(/^```(?:json)?\s*\n([\s\S]*?)\n\s*```$/i)?.[1]??t).trim();
  if(!s.startsWith("{"))throw Error("请粘贴完整的 JSON 对象，从左花括号开始。");
  if(new TextEncoder().encode(s).length>196608)throw Error("参数请控制在 192 KiB 内。");
  const parsed=JSON.parse(s),seen=[];
  // JSON.parse keeps only the last duplicate. Reject ambiguous source text,
  // including keys that differ only by character escapes.
  for(const m of s.matchAll(/"(?:\\.|[^"\\])*"\s*:?|[{}]/g)){
    const token=m[0];
    if(token==="{")seen.push(new Set());
    else if(token==="}")seen.pop();
    else if(token.endsWith(":")){
      const k=JSON.parse(token.slice(0,-1));
      if(seen.at(-1).has(k))throw Error("重复字段 "+k);
      seen.at(-1).add(k);
    }
  }
  return parsed;
}
