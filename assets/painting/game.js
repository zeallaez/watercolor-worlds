"use strict";
// The built-in example is a two-step discovery. A host game may subscribe
// to frame, pick, interact, change, view, drop and ready without using it.
const WatercolorPlay=(()=>{
  function bell(w,spot,index){
    const {at:p,radius:r}=spot;
    const root=shift(p,0,1.09*r,0);
    const casting=w.actor(root,(self,t)=>{
      const age=w.now-(w.play.times[index]??-100);
      self.roll=.044*sin(t*1.29)+.581*exp(-age*1.43)*sin(age*13.4);
      self.tilt=.054*cos(t*1.8);
    });
    const m=casting.mesh,at=shift(ORIGIN,0,-1.315*r,0);
    const profile=[[0,.631],[.04,.684],[.13,.616],[.23,.528],[.63,.429],[.81,.286],[.91,.147],[.958,.021]];
    lathe(m,at,profile.map(row=>row.map(v=>v*r)),"b27935",51,42);
    for(const h of [.055,.242,.614]){
      const radius=h<.1?.68:h<.4?.54:.438;
      lathe(m,at,[[h*r,radius*r],[(h+.054)*r,(radius-.011)*r]],"f0ce81",53,42);
    }
    rod(m,at,shift(at,0,-.562*r,0),.029*r,"924032",mat.wood);
    rod(m,shift(at,0,.899*r,0),ORIGIN,.063*r,"90432b",mat.wood);
    ellipsoid(m,shift(at,0,-.26*r,0),[.157*r,.184*r,.156*r],"896134",51,0,15,9);
    for(let i=0;i<11;i++){
      const ang=TAU*i/11,base=shift(at,0,-.54*r,0);
      const path=[base,polar(base,ang,-.39*r,.078*r),polar(base,ang,-r*(.88+.09*sin(i*1.77)),.121*r)];
      line(m,path,[.018*r,.039*r,.019*r],i%3===0?"cf632a":"a13421",mat.cloth,6);
    }
  }
  function lotus(w,spot,index){
    const {at:p,radius:r}=spot;
    const base=shift(p,0,-.42*r,0);
    // A real stem and bent, notched blades sit on the water plane. Both
    // their silhouettes and the flower are present in the reflection pass.
    const anchor=[p[0],min(base[1]-.31,w.y(p[0],p[2])-.09),p[2]];
    const stem=[anchor,shift(base,-r*.115,-r*.641,r*.105),base];
    line(w.solid,Array.from({length:15},(_,i)=>fair(stem,i/14)),r*.044,"607944",mat.wood,9);
    if(w.waterTint&&w.y(p[0],p[2])<0){
      for(let j=0;j<7;j++){
        const a=j*2.39996+.18,rad=r*[.86,.63,.723,.46,.88,.47,.539][j];
        const center=polar([p[0],.012+.0024*j,p[2]],a,0,r*(1.16+j*.237));
        if(w.y(center[0],center[2])>-.06)continue;
        const ink=["588773","79955c","638a69","597059"][j%4];
        function leafAt(u,t){
          const angle=a+.17+(TAU-.34)*u+.29*t;
          const reach=rad*t*(1+.061*cos(angle*3.1)+.023*sin(12*angle+.271*j));
          const q=polar(center,angle,rad*(.22*t*t+.068*cos(angle*2.+j)*t+.039*sin(angle*7.)*t*t),reach);
          q[2]=center[2]+.83*(q[2]-center[2]);
          return q;
        }
        surface(w.solid,51,10,(u,t)=>({p:leafAt(u,t),c:tint(ink,"dbbd70",.081+.006*j+.259*t**7)}),mat.leaf);
        for(let k=0;k<7;k++){
          const pts=Array.from({length:9},(_,l)=>shift(leafAt((k+.35)/7,l*.117),0,.0015,0));
          line(w.solid,pts,pts.map((_,l)=>.00165-.000154*l),tone(ink,1.32),mat.leaf,4);
        }
      }
    }
    for(let j=0;j<21;j++){
      const a=TAU*j*.381966,span=j<8?1.19:j<15?1.03:.912;
      const q=w.actor(base,(self,t)=>{
        const awake=w.play.cursor>index;
        const age=w.now-(w.play.times[index]??-100);
        const open=awake?smooth(.03+.018*j,1.409+.018*j,age):0;
        self.yaw=a;
        self.tilt=(j<8?.288:j<15?.174:.072)+open*(j<8?.998:j<15?.746:.542)+.031*sin(1.1*t+j);
        self.p=shift(base,0,.048*r*sin(t*1.86)+j*.008*r,0);
      });
      surface(q.mesh,12,21,(u,t)=>{
        const side=2*u-1,wide=pow(max(0,sin(Math.PI*t)),.627)*(.213+.18*t);
        return {p:scale([wide*side,span*t,.049+.31*sin(Math.PI*t)+.084*side*side*sin(t*Math.PI)-.065*t],r),
          c:tint(j<8?"ae846f":"e79776",j%3?"fff0d8":"ffb3aa",.162+.81*sin(2.48*t)-.152*abs(side))};
      },54);
    }
    for(let i=0;i<9;i++){
      const ang=TAU*i/9;
      const q=w.actor(base,(self,t)=>{
        const age=w.now-(w.play.times[index]??-100);
        const open=w.play.cursor>index?smooth(.55,1.623,age):0;
        self.stretch=.24+open*.661;
        self.p=polar(base,ang,r*(.49+.173*open+.041*cos(t*1.6)),.134*r);
      });
      ellipsoid(q.mesh,ORIGIN,scale([.078,.139,.078],r),"fadd63",mat.lantern,0,8,6);
    }
  }
  function build(w,game){
    w.play={cursor:0,times:[],spots:game.spots};
    game.spots.forEach((spot,i)=>{
      if(spot.kind==="bell")bell(w,spot,i);
      if(spot.kind==="lotus")lotus(w,spot,i);
      if(spot.kind==="custom")return;
      const a=w.actor(spot.at,(self,t)=>{
        const on=i<=w.play.cursor,found=i<w.play.cursor,age=w.now-(w.play.times[i]??-100);
        self.stretch=on?(.51+.187*sin(t*2.151+i)+.62*Number(found)+1.128*exp(-age*.91)):0;
        const h=spot.radius*(spot.kind==="bell"?-.38:.24);
        self.p=shift(spot.at,0,h+.021*sin(1.71*t),0);
        self.hidden=!on;
      });
      a.lightOnly=true;
      const s=spot.radius*(spot.kind==="light"?.73:.154);
      ellipsoid(a.mesh,ORIGIN,[s,s,s],"ffd466",mat.lantern,0,14,9);
      // A small flight of painted motes supplies feedback before the next
      // camera move. They travel in 3D and can go behind real rock.
      for(let j=0;j<9;j++){
        const f=w.actor(spot.at,(q,t)=>{
          const age=w.now-(w.play.times[i]??-100)-j*.149;
          q.hidden=age<0||age>3.16;
          if(q.hidden)return;
          const angle=j*2.39996+age*.852;
          q.p=polar(spot.at,angle,.197*age,.137*age+.041);
          q.stretch=sin(age*Math.PI/3.16)*(.439+.173*cos(j+4.2*t));
        });
        f.lightOnly=true;
        ellipsoid(f.mesh,ORIGIN,[.027,.019,.022],"ffe68a",mat.lantern,0,8,5);
      }
    });
  }
  function bind(env){
    const game=env.game,events=new Map();
    const current=()=>env.world().play;
    function emit(type,detail){
      for(const fn of [...(events.get(type)||[])])fn(detail);
    }
    function on(type,fn){
      if(typeof fn!=="function")throw TypeError("expected an event listener");
      if(!events.has(type))events.set(type,new Set());
      const set=events.get(type);set.add(fn);return ()=>set.delete(fn);
    }
    const publicState=()=>({game:game?.id??null,stage:current()?.cursor??0,
      found:game?game.spots.slice(0,current().cursor).map(s=>s.id):[],
      complete:!!game&&current().cursor===game.spots.length});
    function message(s){
      const line=document.getElementById("story");
      line.textContent=s||env.story;
      document.getElementById("again").hidden=!publicState().complete;
    }
    function sight(spot){
      const w=env.world(),f=env.axes(),p=f.project(spot.at),ray=f.ray(...p);
      const depth=dot(subtract(spot.at,ray.origin),ray.direction);
      const end=depth-spot.radius*.62;
      const walled=traceMesh(w.solid,ray,end)<end||traceMesh(w.land,ray,end)<end;
      const inView=p[0]>0&&p[1]>0&&p[0]<canvas.clientWidth&&p[1]<canvas.clientHeight;
      return {id:spot.id,point:p,radius:max(17,spot.radius*canvas.clientWidth*.5/f.halfWidth),
              visible:!walled&&inView,distance:depth};
    }
    function near(x,y){
      if(!game)return null;
      const f=env.axes();
      let chosen=null;
      for(const sp of game.spots){
        const pt=f.project(sp.at);
        if(hypot(x-pt[0],y-pt[1])>max(17,sp.radius*canvas.clientWidth*.5/f.halfWidth))continue;
        const s=sight(sp);
        if(s.visible&&(!chosen||chosen.distance>s.distance))chosen=s;
      }
      return chosen;
    }
    function pick(x,y){
      if(!Number.isFinite(x)||!Number.isFinite(y))throw TypeError("expected canvas coordinates");
      const hit=near(x,y);
      const ray=env.axes().ray(x,y),w=env.world();
      const stone=pickPebble(w,ray);
      if(stone)return {kind:"stone",index:w.stones.indexOf(stone),at:stone.position.slice()};
      if(hit)return {kind:"spot",id:hit.id,at:game.spots.find(p=>p.id===hit.id).at.slice()};
      const p=groundPoint(w,ray),h=waterLevel(w,p[0],p[2]);
      return {kind:h!==null&&p[1]<h+.062?"water":w.radius(p[0],p[2])>1?"paper":"solid",at:p};
    }
    function interact(id){
      if(!game)return false;
      const i=game.spots.findIndex(s=>s.id===id);
      if(i<0||!sight(game.spots[i]).visible)return false;
      const spot=game.spots[i],w=env.world(),p=current();
      if(i>p.cursor){message(game.spots[p.cursor].hint);return false;}
      p.times[i]=w.now;w.stir(spot.at);
      const fresh=i===p.cursor;
      if(fresh)p.cursor++;
      const state=publicState();
      message(state.complete?game.finish:spot.after);
      emit("interact",{...state,id,fresh});
      if(fresh)emit("change",state);
      env.frame();return true;
    }
    function restore(snapshot){
      const s=typeof snapshot==="string"?JSON.parse(snapshot):snapshot;
      if(!game||s?.version!==1||s.id!==game.id||!Number.isInteger(s.stage)||s.stage<0||s.stage>game.spots.length)
        throw Error("进度不适用于这个小景");
      const w=env.world(),p=current();
      p.cursor=s.stage;p.times=Array(p.cursor).fill(w.now-8);
      message(p.cursor===game.spots.length?game.finish:p.cursor?game.spots[p.cursor-1].after:env.story);
      w.update(0,0);emit("change",publicState());env.frame();return publicState();
    }
    const reset=()=>restore({version:1,id:game?.id,stage:0});
    const api=Object.freeze({version:1,on,pick,interact,state:publicState,
      save:()=>game?JSON.stringify({version:1,id:game.id,stage:current().cursor}):null,load:restore,reset,
      project:point=>env.axes().project(point),spots:()=>game?game.spots.map(sight):[],
      view:env.visit,light:env.setLight,pause:env.setPause,
      ripple:(x,z,size=.75)=>{
        if(![x,z,size].every(Number.isFinite))throw TypeError("invalid ripple");
        const w=env.world(),level=waterLevel(w,x,z);
        if(level===null)return false;w.ripple(x,z,clamp(size,.1,1.25),level);env.frame();return true;
      },
      info:env.info,canvas,
      actors:()=>env.world().actors.map((a,i)=>({index:i,at:a.p.slice(),hidden:!!a.hidden,kind:a.nature||"part"}))
    });
    return {api,near,emit,message,active:()=>current()?.times.some(t=>env.world().now-t<4.68)??false};
  }
  return {build,bind};
})();
