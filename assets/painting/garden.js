"use strict";
// A miniature is defined by relative scale, held openings, interrupted routes
// and changes of viewpoint. No pot, wall or building is mandatory.
const PaperGarden=(()=>{
  function measure(w,spec){
    const g=spec.artwork.garden;
    if(!g?.form)return;
    const rest=g.reserve,groves=g.planting||[];
    for(const r of rest)w.cover(...r);
    const inside=([x,z,rx,rz],a,b)=>((a-x)/rx)**2+((b-z)/rz)**2;
    // The unprinted areas belong to the composition. Wind, brush load and
    // random understory density must not slowly occupy a reserved opening.
    const available=w.clear.bind(w);
    w.clear=(x,z,margin=0)=>{
      if(!available(x,z,margin))return false;
      if(!groves.length)return true;
      const d=min(...groves.map(region=>inside(region,x,z)));
      return d<.88+.25*fnNoise(x*2.4,z*2.4,spec.seed)+.054*fnNoise(x*8.2,z*8.2,403);
    };
    if(!g.path?.length)return;
    // Evenly spaced stones follow arc length, then each receives its own
    // orientation and weathering. A step stays seated on the sampled terrain.
    w.detail(638702+spec.seed,()=>{
      let prev=g.path[0],dist=1,span=.2;
      const count=48*(g.path.length-1);
      for(let i=1;i<=count;i++){
        const q=fair(g.path,i/count),[x,z,r]=q;
        const dx=x-prev[0],dz=z-prev[1];prev=q;dist+=hypot(dx,dz);
        if(dist<span||w.radius(x,z)>.938)continue;
        const y=w.soilAt(x,z);
        if(y<.026)continue;
        const radius=clamp(r,.055,.38);
        span=(.091+radius*.861)*w.rand(.933,1.068);dist=0;
        const angle=Math.atan2(dx,dz)+w.rand(-.134,.134);
        const c=w.pick(["9e9886","af9f87","b9b49b","9c927c","b2a286"]);
        w.rock(x,z,[radius,.046+radius*.049,span*.462],c,
          {y:y-.007,angle,exponent:.473,waterworn:true,rough:.07,sides:26,rows:11,cover:false});
        w.cover(x,z,radius*1.12,radius*1.1);
      }
    });
  }
  // Two independent plaster faces and a tiled soffit keep the opening real
  // at oblique angles. The jamb is visible from the far garden as well.
  function wall(w,v){
    const m=w.solid,r=v.radius||.721,half=(v.width??3.12)*.5,h=v.height??1.846;
    const door=v.kind==="moonGate",cy=r+.022,d=.096;
    const c=v.color||"e5dfcf",base="8b8679";
    if(!door)box(m,[0,h*.5,0],[half*2,h,2*d],c,mat.plaster);
    else {
      // Sample at uniform angle around the reveal to avoid faceting near the shoulders.
      for(const side of [-1,1]){
        const x0=(half+r)*.5*side;
        box(m,[x0,h*.5,0],[half-r,h,d*2],c,mat.plaster);
        for(const top of [-1,1]){
          surface(m,82,5,(u,t)=>{
            const a=(u-.5)*Math.PI,dx=r*sin(a),lip=cy+top*r*cos(a);
            const height=mix(lip,top===1?h:0,t);
            return {p:[dx,height,d*side],n:[0,0,side],c:tint(c,base,.16*(1.-smooth(0,.32,height)))};
          },mat.plaster);
        }
      }
      const at=(a,R,z)=>[R*cos(a),cy+R*sin(a),z];
      surface(m,112,4,(u,t)=>{
        const a=TAU*u;
        return {p:at(a,r-.006,d*(2*t-1)),n:[-cos(a),-sin(a),0],c:"a19883"};
      },mat.stonework,true);
      for(const sign of [-1,1]){
        for(let j=0;j<38;j++){
          const a=TAU*j/38,b=TAU*(j+1)/38-.006,shade=w.pick(["857e72","88877a","958d7e","908576"]);
          const z=sign*(d+w.rand(.013,.019));
          for(const extent of [0,1,2]){
            surface(m,5,1,(u,v)=>{
              const angle=mix(a,b,u),width=extent===0?v:extent===1?0:1;
              return {p:at(angle,r-.014+.087*width,extent===0?z:mix(z,sign*(d-.015),v)),c:shade};
            },mat.stonework);
          }
        }
        const edge=Array.from({length:125},(_,i)=>at(i*TAU/124,r+.084,sign*(d+.012)));
        line(m,edge,.012,"b6ae99",mat.stonework,7);
      }
      box(m,[0,.035,0],[r*.804,.067,.32],base,mat.stonework);
    }
    // A quiet length of white wall is part of the drawing. Keep tile detail high.
    for(const side of [-1,1]){
      const length=half-(door?r*.79:0);
      const count=max(2,Math.ceil(length/.241)),brick=length/count;
      for(let j=0;j<count;j++){
        const x=side*(half-brick*(j+.5));
        box(m,[x,.067,0],[brick-.004,.134,.212],w.pick(["80796d","8f8677","91897b"]),mat.stonework);
      }
    }
    box(m,[0,h-.046,0],[half*2+.029,.081,.238],"aa9f8b",mat.stonework);
    slateCanopy(w,[0,h+.021,0],half+.107,.237,.103,0,.068,.041);
  }
  function pavilion(w,v){
    const m=w.solid,wood=v.color||"754436";
    box(m,[0,-.092,0],[1.345,.247,1.173],"918670",mat.stonework);
    box(m,[0,.04,0],[1.43,.129,1.259],"9e9281",mat.stonework);
    box(m,[0,.119,0],[1.44,.062,1.281],"b5a78a",mat.stonework);
    for(const x of [-.548,.548])for(const z of [-.449,.449]){
      const p=[x,.152,z];
      lathe(m,p,[[0,.09],[.026,.09],[.049,.073],[.111,.073],[.124,.046]],"847968",mat.stonework,22);
      rod(m,shift(p,0,.103,0),shift(p,0,1.188,0),.054,wood,mat.wood,18,.047);
      lathe(m,shift(p,0,.136,0),[[0,.064],[.032,.058],[.045,.051]],"a27742",mat.wood,24);
      for(const [dx,dz] of [[-Math.sign(x),0],[0,-Math.sign(z)]]){
        const q=[x,1.013,z];
        const points=[q,shift(q,.039*dx,.092,.039*dz),shift(q,.107*dx,.132,.107*dz),shift(q,.242*dx,.21,.242*dz)];
        line(m,Array.from({length:13},(_,j)=>fair(points,j/12)),.019,tone(wood,1.04),mat.wood,8);
        box(m,[x+.083*dx,1.19,z+.083*dz],[.081+.179*abs(dx),.071,.081+.179*abs(dz)],tone(wood,1.18),mat.wood);
      }
      for(let level=0;level<3;level++){
        const y=1.161+.075*level;
        box(m,[x,y,z],[.155+.041*level,.063,.154+.039*level],tone(wood,1+level*.07),mat.wood);
      }
    }
    for(const sign of [-1,1]){
      box(m,[0,1.266,sign*.453],[1.442,.115,.083],wood,mat.wood);
      box(m,[sign*.548,1.306,0],[.098,.115,1.345],wood,mat.wood);
      box(m,[sign*.547,.39,0],[.166,.054,.881],wood,mat.wood);
      for(const z of [-.308,-.014,.324])box(m,[sign*.541,.254,z],[.072,.248,.074],wood,mat.wood);
    }
    for(let i=-7;i<=7;i++){
      const x=.097*i;
      box(m,[x,1.368,0],[.041,.046,1.448],tone(wood,i%2===0?1.06:1.17),mat.wood);
    }
    slateCanopy(w,[0,1.418,0],.865,.787,.522,.709,.071,.17);
  }
  function building(w,v,apply){
    const a=w.solid.count;
    (w.buildings??=[]).push(v);
    if(v.kind==="pavilion")pavilion(w,v);else wall(w,v);
    apply(w.solid,a,v,v.at);
    const r=v.scale??1;
    if(v.kind==="pavilion"){w.cover(v.at[0],v.at[2],r*.968,r*.893);return;}
    const yaw=(v.angle??0)*Math.PI/180;
    for(let k=0;k<=18;k++){
      const t=(k/18-.5)*(v.width??3.12)*r;
      w.cover(v.at[0]+t*cos(yaw),v.at[2]-t*sin(yaw),.21*r,.21*r);
    }
  }
  function growAt(w,t,bed,spec,index){
    const [x,z]=t.at,ledge=["pine","broadleaf","spruce"].includes(t.kind);
    const occupied=w.plantedRoots??=[];
    function fits(a,b){
      const ground=w.y(a,b),top=bed(a,b);
      if(w.foundation?.(a,b,.063))return false;
      if(nearRoof(w,[a,ground,b],.03)||nearRoof(w,[a,top,b],.12))return false;
      if(w.radius(a,b)>.973||top<.017||(!ledge&&(ground<.02||top-ground>.089)))return false;
      if(occupied.some(o=>hypot(o[0]-a,o[1]-b)<.061+.029*min(o[2],t.height)))return false;
      const r=max(.034,min(.137,t.height*(t.kind==="bamboo"?.027:.062)));
      let heels=0;
      for(let i=0;i<8;i++){
        const u=a+r*cos(TAU*i/8),v=b+r*sin(TAU*i/8),y=bed(u,v);
        if(y>top+r*1.28||(!ledge&&y>ground+.111))return false;
        if(y>top-r*1.89)heels++;
      }
      return heels>=5;
    }
    let at=t.at;
    if(!fits(x,z)){
      let best=Infinity;
      const shifts=spec.artwork.garden.reserve||[];
      for(let i=1;i<=168;i++){
        const r=.026*sqrt(i),u=x+r*cos(2.39996*i),v=z+r*sin(2.39996*i);
        if(!fits(u,v))continue;
        if(shifts.some(([cx,cz,a,b])=>((cx-u)/a)**2+((cz-v)/b)**2<1))continue;
        const score=r+.38*abs(bed(u,v)-bed(x,z));
        if(score<best){best=score;at=[u,v];}
      }
      if(!Number.isFinite(best))throw Error("trees["+index+"] 附近没有连续支撑面，请调整根部或山石的位置。");
      (w.moves??=[]).push({tree:index,from:[x,z],to:at});
    }
    occupied.push([...at,t.height]);
    return {...t,at};
  }
  function nearRoof(w,q,room){
    for(const v of w.buildings||[]){
      const [x,y,z]=spinY(subtract(q,v.at),-(v.angle||0)*Math.PI/180);
      const k=v.scale??1, open=v.kind==="pavilion";
      if(y<-.03-room||y>k*(open?2.06:(v.height??1.846)+.223)+room)continue;
      const rx=(open?.904:(v.width??3.12)*.5+.115)*k,rz=(open?.813:.257)*k;
      if(abs(x)<rx+room&&abs(z)<rz+room)return true;
    }
    return false;
  }
  return {measure,building,growAt,nearRoof};
})();
