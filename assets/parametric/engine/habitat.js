"use strict";

const MAX_STONES=9;
const MAX_MARKS=28;
const MAX_SPLASHES=6;
const PAPER_LIMIT=24;
const BLACK_EARTH = "625545";

class Habitat {
  constructor(id,opts) {
    this.id=id;
    this.seed=randomSequence(3008+id*527);
    this.land=new Mesh(100000);
    this.solid=new Mesh(16000);
    this.green=new Mesh(24000);
    this.canopy=new Mesh(4096);
    this.canopy.blades=[];
    this.water=new Mesh();
    this.actors=[];
    this.stones=[];
    this.pigment=new Float32Array([1,1,1,1]);
    // These are artist-facing percentages and offset angles. The renderer
    // converts them into four local texture transforms without repainting a tile.
    this.brushSize=new Uint16Array([100,100,100,100]);
    this.brushTurn=new Int16Array(4);
    this.brushFlow=new Int8Array(4);
    this.stamps=[];
    this.rings=[];
    this.exclusions=[];
    this.rootGroups=[];
    this.lowSprays=[];
    this.onStir=[];
    this.lamps=[];
    this.time=0;
    this.now=0;
    this.stirTime=-100;
    this.focusPoint=null;
    this.header=null;
    Object.assign(this,{
      rx:3.08,rz:2.36,ground:"a59467",mud:"926341",waterTint:null,
      height:(x,z)=>.11+.038*fnNoise(x*2,z*2),groundMat:mat.earth,
      eye:{yaw:.14,pitch:.48,span:3.48,center:[0,1.04,0]},
      light:[-.58,.82,.48],sunset:[.93,.37,.29], chop:.5, drift:.38
    },opts);
    this.waterTint=this.waterTint?.map(rgb);
    this.buildLand();
  }
  rand(a=0,b=1) {return mix(a,b,this.seed());}
  detail(seed,draw) {
    // A secondary motif must not move the other authored objects or critters.
    const prev=this.seed;
    this.seed=randomSequence(14981*this.id+seed);
    try{draw();}finally{this.seed=prev;}
  }
  pick(values) {return values[floor(this.seed()*values.length)];}
  radius(x,z) {return outline(x,z,this.rx,this.rz);}
  y(x,z) {
    const d=this.radius(x,z);
    if (d>1.15) return this.offshore?-.034:.032;
    let h=this.height(x,z);
    if(this.offshore)return mix(h,-.034,smooth(.824,1.006,d));
    if(this.waterTint && h<0)h=mix(h,-.008,smooth(.77,.985,d));
    // Close the rim while it is still painted. The reverse side must meet the
    // sheet before the alpha wash disappears, especially on a terrace or dune.
    const edge=this.falloff?this.falloff(x,z,d):smooth(.881,1.017,d);
    return mix(h,.032,edge);
  }
  at(x,z,rise=0) {return [x,this.y(x,z)+rise,z];}
  color(x,z,h) {return typeof this.ground==="function"?this.ground(x,z,h):rgb(this.ground);}
  buildLand() {
    const steps=this.resolution||116, border=14, segments=steps+border*2;
    const coord=(i,r)=>{
      const a=2*(i-border)/steps-1;
      if (abs(a)<=1) return a*r;
      return Math.sign(a)*(r+(PAPER_LIMIT+2-r)*pow((abs(a)-1)/(2*border/steps),2));
    };
    const bed=this;
    const spot=steps+1,soil=new Float32Array(spot*spot);
    // Same two triangles and diagonal as surface(). A terrace edge or a
    // narrow gully can differ appreciably from the unsampled height field.
    this.soilAt=(x,z)=>{
      const u=(x/(bed.rx*1.13)+1)*steps*.5,v=(z/(bed.rz*1.13)+1)*steps*.5;
      const i=floor(u),k=floor(v);
      if(i<0||k<0||i>=steps||k>=steps)return bed.y(x,z);
      const a=i+k*spot,s=u-i,t=v-k;
      const side=s<t?soil[a+spot]:soil[a+1];
      return (1-max(s,t))*soil[a]+min(s,t)*soil[a+spot+1]+abs(s-t)*side;
    };
    surface(this.land,segments,segments,(s,t,i,j)=>{
      const x=coord(i,bed.rx*1.13),z=coord(j,bed.rz*1.13);
      const h=bed.y(x,z);
      if(i>=border && i<=border+steps && j>=border && j<=border+steps)soil[i-border+(j-border)*spot]=h;
      const k=bed.radius(x,z), tintColor=bed.color(x,z,h);
      return {p:[x,h,z],c:tintColor,aux:k};
    },this.groundMat);
    if(this.waterTint) {
      surface(this.water,64,60,(s,t)=>{
        const x=(s*2-1)*this.rx*1.09, z=(t*2-1)*this.rz*1.09;
        return {p:[x,0,z],n:UP,c:this.waterTint[0],aux:this.radius(x,z)};
      },mat.water);
    }
  }
  actor(p,animate=null) {
    const actor={mesh:new Mesh(),origin:[...p],p:[...p],yaw:0,tilt:0,roll:0,beat:0,stretch:1,animate};
    this.actors.push(actor);
    return actor;
  }
  focus(x,y,z,zoom=2.22){this.focusPoint={p:[x,y,z],zoom};}
  cover(x,z,rx,rz=rx) {this.exclusions.push([x,z,rx,rz]);}
  clear(x,z,extra=0) {
    return !this.exclusions.some(([ox,oz,rx,rz])=>abs(ox-x)<rx+extra && abs(oz-z)<rz+extra &&
      ellipse(x,z,ox,oz,rx+extra,rz+extra)<1);
  }
  rock(x,z,size,color,params={}) {
    const y=params.y??this.y(x,z)+size[1]*.42;
    crag(this,this.solid,[x,y,z],size,color,params);
    if(params.cover!==false)this.cover(x,z,size[0]*.93,size[2]*.94);
    return y+size[1];
  }
  scatter(count,condition,pigments,lo=.035,hi=.145,elongation=1.22,finish=null) {
    for(let i=0,placed=0;i<count*14 && placed<count;i++){
      const x=this.rand(-this.rx,this.rx),z=this.rand(-this.rz,this.rz);
      if(this.radius(x,z)>.951 || !this.clear(x,z)) continue;
      const y=this.y(x,z);
      if(!condition(x,z,y))continue;
      const r=mix(lo,hi,this.seed()**2);
      const start=this.solid.count;
      this.rock(x,z,[r*elongation,r*this.rand(.38,.91),r],this.pick(pigments),
        {sides:r>.072?16:10,rows:r>.072?10:6,rough:.148,exponent:.845,waterworn:true,cover:r>.083});
      finish?.(x,z,start,this.solid.count);
      placed++;
    }
  }
  pebble(x,z,r,c,depth=.81) {
    const mesh=new Mesh();
    const size=[r,r*this.rand(.62,.88),r*depth];
    const sides=44,rows=24;
    crag(this,mesh,ORIGIN,size,c,{rows,sides,rough:.098,exponent:.906,waterworn:true});
    // Support samples come from the same model at half the ring frequency.
    // Include both poles exactly once, so rotations remain inexpensive.
    const corners=[mesh.point(0),mesh.point(mesh.count-2)];
    for(let j=2;j<rows;j+=2)for(let i=0;i<sides;i+=2)corners.push(mesh.point((j*sides+i)*6));
    // A loose pebble on a wet margin has a permanent gravel shelf beneath it.
    // The contact surface remains in place when the user lifts the stone away.
    let base=this.y(x,z);
    if(this.waterTint && base<-.68*size[1]){
      const top=-.40*size[1], half=(top-base)*.56+.017;
      crag(this,this.solid,[x,top-half,z],[r*1.54,half,r*1.33],tone(c,.78),
        {rows:13,sides:25,rough:.096,exponent:.776,waterworn:true});
      base=top;
    }
    const y=base+size[1]-.012;
    const stone={mesh,shape:{size},hand:(hash2(this.id,this.stones.length,439)-.5)*2.91,corners,pivot:[x,y,z],radius:r,position:[x,y,z],
      rotation:identityRotation,mass:max(.028,8*size[0]*size[1]*size[2]),active:false,
      wet:false,spin:[0,0,0],velocity:[0,0,0],still:0,grounded:true,held:false};
    this.stones.push(stone);
    this.cover(x,z,r*1.02,r*depth*1.10);
    return stone;
  }
  stonesAt(list,colors=["9c9181","b7b0a0","858991","b3a088"]) {
    list.forEach(([x,z,r,c],i)=>this.pebble(x,z,r,c||colors[i%colors.length]));
  }
  ripple(x,z,size=.75,level=0) {
    this.rings.push({x,z,size,level,at:this.now});
    if(this.rings.length>MAX_SPLASHES)this.rings.shift();
  }
  stir(point) {
    if(this.now-this.stirTime<.3)return;
    this.stirTime=this.now;
    this.stirPoint=point;
    for (const callback of this.onStir) callback(point);
  }
  update(dt,motion) {
    this.now+=dt;
    this.time+=dt*motion;
    const age=this.now-this.stirTime;
    this.gust=smooth(0,.34,age)*(1-smooth(.55,3.5,age));
    for(const a of this.actors) a.animate?.(a,this.time,age,this.gust);
  }
  // Tag a stem, its flowers and all its leaves as one rooted unit. In the
  // shader each vertex can look up the same footprint even when it sways.
  root(begin,p,kind="earth"){
    this.rootGroups.push({begin,end:this.green.count,p,kind});
  }
  seatPlants(){
    const m=this.green,b=m.data;
    let read=0,write=0,pruned=0,seated=0,bound=0;
    const carry=end=>{
      if(end>read && read!==write)b.copyWithin(write*STRIDE,read*STRIDE,end*STRIDE);
      write+=end-read;read=end;
    };
    for(const group of this.rootGroups){
      const {begin,end,p,kind}=group;
      const [x,y,z]=p;
      carry(begin);
      const rock=this.collision.sample(x,z);
      const soil=this.y(x,z);
      let rise=0;
      if(kind==="shelf") {
        const base=max(soil,rock);
        if(abs(base-y)<.79){
          rise=base-y-.007;
          if(abs(rise)>.018)seated++;
        }
      }else if(rock>y+.035) {
        // Deny an occupied root site instead of letting stalks poke out of
        // masonry, rice bridges, flights of stairs or a neighbouring rock.
        read=end;pruned++;continue;
      }
      const root=Math.round((x+4)*480)*4096+Math.round((z+4)*480);
      const pin=kind!=="shelf"||abs(soil-y-rise)<.034;
      let spread=1;
      if(kind==="blade"){
        // Follow the complete curve. The tip may hang back towards
        // rock even if the centre is well above it.
        for(let v=begin*STRIDE;v<end*STRIDE;v+=STRIDE){
          const t=b[v+11];
          if(t<.32)continue;
          const f=b[v+10];
          if(this.collision.sample(b[v],b[v+2])>b[v+1]-.012 ||
              this.collision.sample(b[v]+.18*f,b[v+2]+.085*f)>b[v+1]-.012)spread=.31;
        }
      }
      for(let i=begin*STRIDE;i<end*STRIDE;i+=STRIDE){
        if(spread!==1) {
          b[i]=mix(x,b[i],spread);b[i+2]=mix(z,b[i+2],spread);
        }
        b[i+1]+=rise;
        if(pin)b[i+11]=root;
      }
      if(pin)bound++;
      carry(end);
    }
    carry(m.count);
    m.count=write;
    this.plantStats={seated,pruned,bound};
    this.rootGroups.length=0;
  }
  finish() {
    const growth=treeCells.get(this.green);
    if(growth){
      this.growth={examined:growth.examined,redirected:growth.redirected};
      treeCells.delete(this.green);
    }
    this.collision=new Relief(this);
    if(this.sunken)this.collision.shelter();
    settleSprays(this);
    checkLeafRoom(this);
    this.seatPlants();
    this.land.trim();this.solid.trim();this.green.trim();this.canopy.trim();this.water.trim();
    canopyExposure(this);
    this.actors.forEach(a=>a.mesh.trim());
    this.stones.forEach(a=>a.mesh.trim());
    placeLooseStones(this);
    this.update(0,1);
    return this;
  }
}

// The deck under a loose stone includes the bridge, roofs and the actual rock mesh.
// The grid also gives an occlusion test for pickup from either side of a scene.
class Relief {
  constructor(world) {
    this.w=world;
    this.size=228;
    this.data=new Float32Array(this.size**2).fill(-9);
    this.step=7.6/(this.size-1);
    const m=world.solid;
    for(let i=0;i<m.count;i+=3) {
      const k=m.data[i*STRIDE+9];
      if(k===mat.leaf || k===mat.foam || k===mat.glint || k===mat.pool)continue;
      const a=m.point(i),b=m.point(i+1),c=m.point(i+2);
      const ax=(a[0]+3.8)/this.step,az=(a[2]+3.8)/this.step;
      const dx=(b[0]-a[0])/this.step,dz=(b[2]-a[2])/this.step;
      const ex=(c[0]-a[0])/this.step,ez=(c[2]-a[2])/this.step;
      const det=dx*ez-dz*ex;
      if(abs(det)<.001) continue;
      const left=max(0,Math.ceil(ax+min(0,dx,ex))), right=min(this.size-1,floor(ax+max(0,dx,ex)));
      const back=max(0,Math.ceil(az+min(0,dz,ez))), front=min(this.size-1,floor(az+max(0,dz,ez)));
      for(let z=back;z<=front;z++){
        for(let x=left;x<=right;x++) {
          const u=((x-ax)*ez-(z-az)*ex)/det;
          const v=((z-az)*dx-(x-ax)*dz)/det;
          if(u>=-.0001 && v>=-.0001 && u+v<=1.0001){
            const address=x+z*this.size;
            this.data[address]=max(this.data[address],a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
          }
        }
      }
    }
  }
  // A shallow shoulder ahead of submerged wood lets a fish rise gently
  // before the moving tail reaches it. Only used in the turquoise lake.
  shelter(){
    const {size:n,step,data}=this;
    const avoid=new Float32Array(n*n).fill(-.45),kernel=[];
    for(let x=-6;x<=6;x++)for(let z=-6;z<=6;z++){
      const d=hypot(x,z)*step;
      if(d<=.204)kernel.push([x+z*n,max(0,d-.075)*.605]);
    }
    for(let x=6;x<n-6;x++)for(let z=6;z<n-6;z++){
      const k=x+z*n;
      // A vertical wall is handled by the hard deck and lateral search.
      const h=min(-.063,data[k]);
      if(h<-.164)continue;
      for(const [off,drop] of kernel)if(h-drop>avoid[k+off])avoid[k+off]=h-drop;
    }
    this.tailRoom=(x,z)=>{
      const a=(x+3.8)/step,b=(z+3.8)/step;
      const i=floor(a),j=floor(b),u=a-i,v=b-j,k=i+n*j;
      if(i<0||j<0||i>=n-1||j>=n-1)return -.45;
      return mix(mix(avoid[k],avoid[k+1],u),mix(avoid[k+n],avoid[k+n+1],u),v);
    };
  }
  sample(x,z) {
    const u=Math.round((x+3.8)/this.step),v=Math.round((z+3.8)/this.step);
    if(u<0 || v<0 || u>=this.size || v>=this.size)return -9;
    return this.data[u+v*this.size];
  }
  deck(x,z,r=0) {
    const h=max(this.w.y(x,z),this.sample(x,z));
    if(!r)return h;
    const b=r*.55;
    return max(h,this.deck(x-b,z)-b*.34,this.deck(x+b,z)-b*.34,
      this.deck(x,z-b)-b*.34,this.deck(x,z+b)-b*.34);
  }
}

const views = [
  [-.16,.44,3.56,1.18],[-.08,.47,3.72,1.41],[.08,.48,3.53,.85],[.1,.45,3.59,1.54],
  [.09,.43,3.72,1.73],[-.145,.513,3.61,1.50],[.03,.45,3.59,1.15],[-.15,.37,3.66,1.19],
  [.09,.60,3.60,.92],[-.24,.51,3.49,.71],[.22,.47,3.55,.66],[.17,.48,3.55,.78],
  [.17,.64,3.61,.64],[.16,.76,3.58,.91],[.17,.53,3.59,.73],[.16,.75,3.45,.55],
  [-.291,.182,3.85,1.844],[.301,.308,4.158,1.491],[-.17,.326,3.682,1.226],[-.18,.65,3.60,.75]
];
function buildView(id,options) {
  const [yaw,pitch,span,cy]=views[id];
  return new Habitat(id,{eye:{yaw,pitch,span,center:[0,cy,0]},...options});
}
const paintings=[];
