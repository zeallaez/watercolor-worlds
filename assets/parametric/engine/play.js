"use strict";

const inertiaLimit=13;
const slowFrame=1/120;
const initialMotion=()=>({spin:[0,0,0],velocity:[0,0,0],active:false,held:false,grounded:true,wet:false,still:0,age:0});
function stonesHome(w){
  for(const s of w.stones)Object.assign(s,initialMotion(),{position:[...s.pivot],rotation:identityRotation});
  w.stamps.length=w.rings.length=0;
  w.modified=false;
}
function freezeStone(s){
  return {position:[...s.position],velocity:[...s.velocity],spin:[...s.spin],rotation:[...s.rotation],
    active:s.active,grounded:s.grounded,wet:s.wet,held:false,still:s.still,age:s.age||0};
}
function saveStones(w){
  return {stones:w.stones.map(freezeStone),stamps:w.stamps.map(mark=>({...mark})),modified:w.modified};
}
function resumeStones(w,snapshot){
  if(!snapshot)return;
  w.stones.forEach((s,i)=>Object.assign(s,snapshot.stones[i]));
  w.stamps=snapshot.stamps;
  w.modified=snapshot.modified;
}
function waterLevel(w,x,z){
  if(w.radius(x,z)>1.003)return null;
  if(w.tideLevel)return w.tideLevel(x,z);
  return w.waterTint && w.y(x,z)<-.001?0:null;
}

// One height-field sample plus the actual lower vertices of a rolling stone.
// The surface underneath never follows the height of the stone or the cursor.
function rockRestY(w,stone,support=stoneSupport(stone),x=stone.position[0],z=stone.position[2]){
  let rest=w.collision.deck(x,z)-support.bottom;
  for(const q of support.rotated){
    if(q[1]>.009)continue;
    const height=w.collision.deck(x+q[0],z+q[2])-q[1];
    if(height>rest)rest=height;
  }
  return rest-.008;
}
// A candidate on a fence or steep ledge can be supported at the centre while
// its underside intersects the wall. Prefer the nearest stable contact patch.
function placeLooseStones(w) {
  for(const stone of w.stones){
    const [x,,z]=stone.position;
    const shape=stoneSupport(stone);
    const first=w.collision.deck(x,z);
    let best=Infinity,point=null;
    for(let i=0;i<99;i++){
      const d=i===0?0:stone.radius*2.18*sqrt(i/98),angle=i*2.3999;
      const px=x+d*cos(angle),pz=z+d*sin(angle);
      if(w.plan?.blocked(px,pz,stone.radius*1.11))continue;
      const h=w.collision.deck(px,pz);
      if(d && (w.radius(px,pz)>.941 || h<-.07))continue;
      const other=w.stones.some(b=>b!==stone&&hypot(px-b.position[0],pz-b.position[2])<(stone.radius+b.radius)*.984);
      if(d && other)continue;
      stone.position=[px,h-shape.bottom-.009,pz];
      const y=rockRestY(w,stone,shape);
      const imbalance=max(0,y+shape.bottom-h);
      const excess=max(0,h-max(first,.692));
      const score=imbalance*2.8+d*.53+excess*.76+(other?1.:0.);
      if(score<best){best=score;point=[px,y,pz];}
      if(score<.024)break;
    }
    if(!point)throw Error("小石没有找到稳定位置，请避开桥头。");
    stone.position=point;
    stone.pivot=[...point];
  }
}
function makeStamp(w,x,z,r) {
  const nearby=w.stamps.find(a=>hypot(a.x-x,a.z-z)<min(a.r,r)*.55);
  if(nearby) {nearby.r=max(nearby.r,r);return;}
  if(w.stamps.length===MAX_MARKS) {
    // Always preserve the footprints beneath stones resting on blank paper.
    const reserved=new Set();
    for(const other of w.stones) {
      const [px,,pz]=other.position;
      if(w.radius(px,pz)<.895 || other.held)continue;
      let best=null,bestDistance=Infinity;
      for(const mark of w.stamps) {
        const d=hypot(mark.x-px,mark.z-pz);
        if(d<bestDistance) {best=mark;bestDistance=d;}
      }
      if(best)reserved.add(best);
    }
    const first=w.stamps.findIndex(mark=>!reserved.has(mark));
    w.stamps.splice(max(0,first),1);
  }
  w.stamps.push({x,z,r,amount:.075});
}
function impactStone(w,s,speed){
  const [x,y,z]=s.position;
  const level=waterLevel(w,x,z);
  if(level!==null && y+stoneSupport(s).bottom<=level+.072){
    w.ripple(x,z,clamp(.32+speed*.21),level);
  } else if(y+stoneSupport(s).bottom<w.y(x,z)+.082 || w.radius(x,z)>.925) {
    makeStamp(w,x,z,max(.192,s.radius*1.48)+min(.047,max(0,speed*.013)));
  }
  if(speed>1.33)w.stir(s.position);
}
function overStones(w,s,x,z) {
  const size=stoneSupport(s),rest=rockRestY(w,s,size,x,z);
  const base=max(rest,(waterLevel(w,x,z)??-1.5)-size.bottom)+.419;
  let top=base;
  for(const other of w.stones){
    if(other===s)continue;
    const [px,py,pz]=other.position;
    const shape=stoneSupport(other);
    const d=hypot((px-x)/(shape.spanX+size.spanX),(pz-z)/(shape.spanZ+size.spanZ));
    if(d>1.45)continue;
    const over=py+shape.top-size.bottom+.119;
    top=max(top,mix(base,over,1.-smooth(.84,1.45,d)));
  }
  return top;
}
function pickupStone(s) {
  const before=freezeStone(s);
  Object.assign(s,initialMotion(),{held:true,grounded:false});
  return before;
}
function dropStone(w,s,goal){
  const [x,z]=goal;
  const lifted=overStones(w,s,x,z);
  const y=clamp(s.position[1],lifted,lifted+.56);
  s.position=[x,y,z];
  s.velocity=[clamp(s.velocity[0]*.051,-.31,.31),-.109,clamp(s.velocity[2]*.051,-.31,.31)];
  s.grounded=s.held=s.wet=false;
  s.active=true;
  w.modified=true;
  s.still=s.age=0;
}
function updateStones(w,elapsed,hand){
  for(const mark of w.stamps)mark.amount=mix(mark.amount,1,1-exp(-elapsed*9.26));
  if(hand?.stone) {
    const s=hand.stone;
    const [x,z]=hand.goal,prev=[...s.position];
    const t=1.-exp(-elapsed*32);
    const px=mix(prev[0],x,t),pz=mix(prev[2],z,t);
    const high=max(overStones(w,s,px,pz),overStones(w,s,mix(px,x,.316),mix(pz,z,.316)));
    s.position=[px,mix(prev[1],high,1.-exp(-elapsed*(high>prev[1]?23:13))),pz];
    s.position[1]=max(s.position[1],rockRestY(w,s));
    s.velocity=scale(subtract(s.position,prev),1/max(.008,elapsed));
  }
  if(!w.stones.some(s=>s.active))return;
  const steps=max(1,Math.ceil(elapsed/slowFrame)),dt=elapsed/steps;
  for(let step=0;step<steps;step++){
    for(const s of w.stones) {
      if(!s.active || s.held)continue;
      s.age=(s.age||0)+dt;
      s.velocity[1]-=7.84*dt;
      s.position=add(s.position,scale(s.velocity,dt));
      s.position[0]=clamp(s.position[0],-PAPER_LIMIT,PAPER_LIMIT);
      s.position[2]=clamp(s.position[2],-PAPER_LIMIT,PAPER_LIMIT);
      const [x,y,z]=s.position,shape=stoneSupport(s);
      const floor=rockRestY(w,s,shape);
      const water=waterLevel(w,x,z);
      const wet=water!==null && y+shape.bottom<=water+.002;
      if(wet){
        if(!s.wet && s.velocity[1]<-.149) {
          impactStone(w,s,-s.velocity[1]);
          s.velocity[1]*=.526;
        }
        s.velocity[0]*=exp(-dt*1.547);
        s.velocity[2]*=exp(-dt*1.547);
      }
      s.wet=wet;
      s.grounded=y<=floor+.012 && s.velocity[1]<.24;
      if(y<floor){
        const speed=-s.velocity[1];
        s.position[1]=floor;
        s.velocity[1]=speed>.64?min(.979,speed*.229):0;
        if(speed>.716 && !s.wet)impactStone(w,s,speed);
        const d=max(.039,s.radius*.357),deck=w.collision;
        const sx=(deck.deck(x+d,z)-deck.deck(x-d,z))/(2*d);
        const sz=(deck.deck(x,z+d)-deck.deck(x,z-d))/(2*d);
        const slope=hypot(sx,sz),pull=smooth(.101,.735,slope)*2.81/max(.664,slope);
        const friction=exp(-dt*(4.11+1.41*(1.-smooth(.176,.65,slope))));
        s.velocity[0]=(s.velocity[0]-sx*pull*dt)*friction;
        s.velocity[2]=(s.velocity[2]-sz*pull*dt)*friction;
        const roll=scale([s.velocity[2],0,-s.velocity[0]],1/max(.107,s.radius));
        s.spin=blend3(s.spin,roll,1-exp(-dt*13.7));
        const arm=shape.arm;
        if(hypot(arm[0],arm[2])>s.radius*.065) {
          const impulse=min(.057,max(0,speed-.29)*.019);
          s.spin=add(s.spin,scale([-arm[2],0,arm[0]],(impulse+.81*dt)/max(.017,s.radius**2)));
        }
      }
      s.rotation=advanceRotation(s.rotation,s.spin,dt);
      s.spin=scale(s.spin,exp(-dt*(s.wet?4.14:2.67)));
      if(s.grounded) {
        const stable=hypot(...s.velocity)<.112 && hypot(...s.spin)<.275;
        s.still=stable?s.still+dt:0;
        if(s.still>.381 || s.age>inertiaLimit){
          const rest=rockRestY(w,s);
          if(s.position[1]<rest+.069){
            Object.assign(s,initialMotion(),{wet:s.wet});
            s.position[1]=rest;
            if(w.radius(x,z)>.86)impactStone(w,s,0);
          }
        }
      }
    }
    for(let i=0;i<w.stones.length;i++){
      const a=w.stones[i];if(a.held)continue;
      for(let j=i+1;j<w.stones.length;j++){
        const b=w.stones[j];
        if(!b.held)resolveStoneCollision(a,b);
      }
    }
  }
}

function atHeight(ray,h){
  // A horizontal portrait view has no unique intersection with this plane.
  const t=abs(ray.direction[1])<.000001?32:(h-ray.origin[1])/ray.direction[1];
  return add(ray.origin,scale(ray.direction,t));
}
// Broad-phase boxes for nearby triangles keep pointer tests off the GPU and
// respect the holes in the archway, the cave and the building entrances.
function hitGroups(m){
  const groups=[];
  const batch=192;
  for(let begin=0;begin<m.count;begin+=batch){
    const end=min(begin+batch,m.count);
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for(let i=begin;i<end;i++)for(let j=0;j<3;j++){
      const v=m.data[i*STRIDE+j];
      low[j]=min(low[j],v);high[j]=max(high[j],v);
    }
    groups.push({low,high,begin,end});
  }
  return groups;
}
function hitGroup(point,dir,box,maxDistance) {
  let near=0,far=maxDistance;
  for(let i=0;i<3;i++){
    if(abs(dir[i])<1.e-7){
      if(point[i]<box.low[i]||point[i]>box.high[i])return false;
    }else{
      const a=(box.low[i]-point[i])/dir[i],b=(box.high[i]-point[i])/dir[i];
      near=max(near,min(a,b));far=min(far,max(a,b));
      if(far<near)return false;
    }
  }
  return true;
}
function traceMesh(mesh,ray,maxDistance=Infinity){
  mesh.bounds??=hitGroups(mesh);
  let nearest=maxDistance;
  for(const box of mesh.bounds){
    if(!hitGroup(ray.origin,ray.direction,box,nearest))continue;
    for(let i=box.begin;i<box.end;i+=3){
      nearest=min(nearest,hitTriangle(ray.origin,ray.direction,mesh.point(i),mesh.point(i+1),mesh.point(i+2)));
    }
  }
  return nearest;
}
function pickPebble(w,ray,extent=0) {
  let winner=null,closest=Infinity,margin=Infinity;
  for(const s of w.stones){
    const v=subtract(s.position,ray.origin),t=dot(v,ray.direction);
    const length=hypot(...subtract(v,scale(ray.direction,t)));
    if(s.held || length>max(s.radius*1.31,extent))continue;
    const q=s.rotation,inv=[-q[0],-q[1],-q[2],q[3]];
    const local={origin:rotateVector(subtract(ray.origin,s.position),inv),direction:rotateVector(ray.direction,inv)};
    const d=traceMesh(s.mesh,local);
    if(d<closest) {
      winner=s;closest=d;
    }else if(closest===Infinity && length<extent && length<margin){
      winner=s;margin=length;
    }
  }
  if(!winner)return null;
  if(!isFinite(closest))closest=dot(subtract(winner.position,ray.origin),ray.direction);
  if(traceMesh(w.solid,ray,closest)<closest-.017)return null;
  const ground=traceMesh(w.land,ray,closest);
  if(ground<closest-.017){
    const p=add(ray.origin,scale(ray.direction,ground));
    if(w.radius(p[0],p[2])<.951)return null;
  }
  return winner;
}
function groundPoint(w,ray) {
  const solid=traceMesh(w.solid,ray);
  const earth=traceMesh(w.land,ray);
  const t=min(solid,earth);
  let p=isFinite(t)?add(ray.origin,scale(ray.direction,t)):atHeight(ray,.032);
  if(w.waterTint && p[1]<.0){
    const other=atHeight(ray,.0);
    if(w.radius(other[0],other[2])<1.)p=other;
  }
  return p;
}
function placement(w,ray,s) {
  const target=pickPebble(w,ray);
  if(target){
    const p=atHeight(ray,target.position[1]);
    return [mix(target.position[0],p[0],.74),mix(target.position[2],p[2],.74)];
  }
  const correction=stoneSupport(s).bottom+.009;
  const shifted={origin:shift(ray.origin,0,correction,0),direction:ray.direction};
  const [x,,z]=groundPoint(w,shifted);
  return [clamp(x,-PAPER_LIMIT,PAPER_LIMIT),clamp(z,-PAPER_LIMIT,PAPER_LIMIT)];
}
