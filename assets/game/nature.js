"use strict";
// SDK access to the same field studies. Return fresh values so two games
// can request the same specimen without sharing the recipe or its state.
function createFormsLibrary(rows){
  const byID=new Map(rows.map(a=>[a.id,a]));
  const clone=v=>JSON.parse(JSON.stringify(v));
  const columns={tree:"trees",shrub:"shrubs",grass:"herbs",stone:"rocks",water:"water",cloud:"cloud",land:"terrain"};
  function find(key){
    const k=String(key).trim(),item=byID.get(k.toUpperCase())||rows.find(v=>v.name===k||v.latin&&v.latin.toLowerCase()===k.toLowerCase());
    if(!item)throw Error("未知形态 "+k);
    return item;
  }
  function search(word=""){
    const terms=String(word).trim().toLowerCase().split(/\s+/);
    return rows.filter(({id,name,type,group,note,latin,label})=>{
      const src=[id,name,type,group,note,latin,label].join(" ").toLowerCase();
      return terms.every(t=>src.includes(t));
    }).map(({id,name,type,group,note,latin,label})=>({id,name,type,group,note,latin,label}));
  }
  function sample(key,seed){
    const data=clone(find(key).q);
    if(seed===undefined||seed===data.seed)return data;
    if(!Number.isInteger(seed)||seed<1||seed>99999999)throw Error("种子范围 1 至 99999999");
    for(const group of ["trees","rocks","shrubs","herbs"])for(const a of data[group]||[]){
      if(a.seed!==undefined)a.seed=1+((a.seed-data.seed+seed-1)%99999999+99999999)%99999999;
    }
    if(data.cloud)data.cloud.seed=seed;
    if(data.terrain.relief)data.terrain.relief.seed=seed;
    data.seed=seed;
    return data;
  }
  function part(key,options={}){
    const row=find(key),type=row.group;
    if(type==="land")throw Error("地貌可能包含多块岩体和水系，请使用 sample() 取得完整底景。");
    const q=sample(key,options.seed),column=columns[type];
    const item=q[column],shape=Array.isArray(item)?item[0]:item;
    const merged={...shape,...clone(options)};
    if(type==="water")delete merged.seed;
    for(const name of ["figure","look"])if(shape[name])merged[name]={...shape[name],...(merged[name]||{})};
    return merged;
  }
  function withForm(recipe,key,options={}){
    const row=find(key),type=row.group;
    if(type==="land")throw Error("请先用 sample() 建立底景，再逐项添加物件。");
    const output=clone(recipe),col=columns[type],piece=part(key,options);
    if(type==="water"&&output.water){
      // Borrow the appearance only. A creek, bridge and playing board keep
      // their own footprint. Seeded appearance uses the host scene's seed.
      const {look,chop,drift,colors}=piece;
      output.water={...output.water,look,chop,drift,colors};
    }else if(type==="cloud"||type==="water")output[col]=piece;
    else (output[col]??=[]).push(piece);
    const ref=row.q.sources[0];
    if(output.sources&&output.sources.length<20&&!output.sources.some(v=>v.url===ref.url))
      output.sources.push(clone(ref));
    return output;
  }
  return Object.freeze({search,sample,part,withForm});
}
