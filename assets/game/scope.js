"use strict";
// One browser global; no document query, keyboard handler, timer, or GL
// context until the host explicitly supplies a dedicated canvas.
((host)=>{
  if(Object.hasOwn(host,"WatercolorWorlds"))throw Error("WatercolorWorlds 已加载");
  const sessions=new WeakMap();
  /* MOVEMENT */
  const places=/* PLACES */null;
  function place(key="port"){
    if(!Object.hasOwn(places,key))throw Error("请指定场地 "+Object.keys(places).join(" "));
    return JSON.parse(JSON.stringify(places[key]));
  }
  /* FORM_LIB */
  const nature=createFormsLibrary(/* FORMS */null);
  function create(target){
    if(!target||typeof target.getContext!=="function")throw TypeError("请指定水彩画布");
    if(sessions.has(target))return sessions.get(target);
    /* ENGINE */
    const schema=/* SCHEMA */null;
    const paint=Object.freeze({mat,ORIGIN,UP,TAU,nearSide,polar,shift,add,subtract,scale,
      normalize,blend3,tint,cos,sin,clamp,smooth,mix,ellipsoid,line,blade,surface,grass,flexTube});
    let busy=false;
    async function attach(cfg){
      if(busy)throw Error("请为另一处画面指定新画布。同一局请复用当前舞台。");
      const {setup,recipe,space}=cfg;
      if(typeof setup!=="function"||!space)throw Error("需要场地坐标和显示函数");
      validateScene(recipe,schema);
      busy=true;
      try {
        return await WatercolorGame.mount({...cfg,setup:(world,map)=>setup(world,map,paint)});
      }catch(err){busy=false;throw err;}
    }
    async function walk(recipe,settings={}){
      if(busy)throw Error("一块画布只绑定一个舞台。请使用 select() 换景。");
      validateScene(recipe,schema);
      if(!recipe.architecture)throw Error("漫游需要包含 architecture 的场景");
      busy=true;
      try{
        const layer=await RoamRenderer.create(settings.budget);
        let nav,plan;
        function select(q){
          validateScene(q,schema);
          if(!q.architecture)throw Error("场景缺少建筑和路网");
          const map=layer.load(q),motion=createNavigation(map,settings.motion);
          nav=motion;plan=map;
          return map;
        }
        select(recipe);
        return Object.freeze({
          select,get plan(){return plan;},get navigation(){return nav;},
          draw:(view={},player=nav.snapshot())=>layer.draw(player,view),
          project:layer.project,ray:layer.ray,tune:layer.tune,
          info:layer.info,error:layer.error,snapshot:layer.snapshot
        });
      }catch(err){busy=false;throw err;}
    }
    const api=Object.freeze({...WatercolorGame,paint,lotus:LotusPond,mount:attach,walk});
    sessions.set(target,api);
    return api;
  }
  function pond(){
    const recipe=/* POND */null;
    recipe.rocks=[]; // Relative placement around a non-square board belongs to the caller.
    return recipe;
  }
  Object.defineProperty(host,"WatercolorWorlds",{value:Object.freeze({create,pond,nature,place,places:Object.freeze(Object.keys(places)),navigation:createNavigation,version:1}),configurable:true});
})(globalThis);
