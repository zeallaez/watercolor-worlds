"use strict";
// Reserve circulation and quiet areas before rocks, trunks, bedding or gravel.
// All tests use the same metric coordinates as the rendered geometry.
const GardenPlan=(()=>{
  const round=v=>Math.round(v*1e4)/1e4;
  function frame(prop){
    const [x,z]=prop.at,s=prop.scale,angle=prop.angle*Math.PI/180;
    const axis=[cos(angle),-sin(angle)];
    const local=(u,v=0)=>[x+s*(axis[0]*u-axis[1]*v),z+s*(axis[1]*u+axis[0]*v)];
    return {s,local};
  }
  function plan(spec,terrain){
    const bridges=[],routes=[],reserve=[],changes=[],roots=[];
    const quiet=spec.garden?.quiet||[];
    for(const prop of spec.props){
      if(prop.kind==="moonGate"){
        const {s,local}=frame(prop);
        const [x,z]=prop.at,h=terrain(x,z);
        if(h<.077)throw Error("月洞门要落在平整的干地上。");
        for(const k of [-1.44,1.44]){
          const q=local(k);
          if(terrain(...q)<.043||outline(...q,3.08,2.36)>.945)throw Error("院墙一端悬空，请调整门位。");
        }
        const portal={at:prop.at,scale:s,ways:[],local,gate:true};
        bridges.push(portal);
        for(const sign of [-1,1]){
          const p=local(0,.068*sign),u=local(0,.52*sign);
          const end=prop.exits?.[sign===1?0:1]||local(0,sign*1.056);
          const path=[],far=terrain(...end);
          if((end[0]-x)*(u[0]-x)+(end[1]-z)*(u[1]-z)<.16*s*s)
            throw Error("门前与门后要各留出一条路。");
          for(let j=0;j<=25;j++){
            const t=j/25,f=1-t;
            const [X,Z]=p.map((a,i)=>a*f*f+2*u[i]*f*t+end[i]*t*t);
            if(terrain(X,Z)<.048||outline(X,Z,3.08,2.36)>.923)
              throw Error("月洞门一侧的走道被水岸截断。");
            path.push([X,Z,mix(h,far,smooth(.001,1,t))]);reserve.push([X,Z,.302*s]);
          }
          portal.ways.push(path);
          routes.push({path,s:s*.816});
        }
        for(let i=-15;i<=15;i++)reserve.push([...local(i*.1),s*.217]);
        continue;
      }
      if(prop.kind!=="bridge")continue;
      const {s,local}=frame(prop);
      const [cx,cz]=prop.at;
      if(terrain(cx,cz)>-.017)throw Error("桥眼下没有水。请移到水道收窄处或移动水道。");
      const crossing={at:prop.at,scale:s,ways:[],local};
      bridges.push(crossing);
      for(const side of [-1,1]){
        const a=local(side*1.86);
        const b=local(side*2.21);
        const end=prop.exits?.[side<0?0:1]||local(side*3.1,side*.37);
        const [dx,dz]=[end[0]-a[0],end[1]-a[1]];
        if(dx*(b[0]-a[0])+dz*(b[1]-a[1])<.083*s*s)throw Error("桥头小路应继续向岸上延伸。");
        const c=[end[0]-.32*dx,end[1]-.169*dz];
        const path=[];
        const n=max(16,Math.ceil(22*hypot(dx,dz)));
        const toe=.412*s;
        const goal=terrain(...end);
        for(let j=0;j<=n;j++){
          const t=j/n,f=1-t;
          const [x,z]=a.map((v,k)=>v*f*f*f+3*b[k]*t*f*f+3*c[k]*t*t*f+end[k]*t*t*t);
          const height=terrain(x,z);
          if(height<.021||outline(x,z,3.08,2.36)>.936)
            throw Error((side<0?"左":"右")+"桥头接不到岸上的路，请检查桥位、尺度和出口。");
          const h=mix(toe,goal,smooth(.013,1,t));
          path.push([x,z,h]);reserve.push([x,z,.398*s]);
        }
        routes.push({path,s});crossing.ways.push(path);
      }
      for(let j=-14;j<=14;j++)reserve.push([...local(j*1.86/14),s*.468]);
    }
    function elevation(x,z,h){
      if(!routes.length||h<.001)return h;
      let best=1,rise=h;
      for(const {path,s} of routes){
        for(const [u,v,y] of path){
          const d=((x-u)*(x-u)+(z-v)*(z-v))/(s*s*.397);
          if(d<best){best=d;rise=y;}
        }
      }
      return mix(h,rise,(1.-smooth(.214,1.,best))*smooth(.001,.052,h));
    }
    function blocked(x,z,r=0){
      return reserve.some(([a,b,u])=>(x-a)**2+(z-b)**2<(u+r)**2);
    }
    function setup(w){
      for(const [x,z,r] of reserve)w.cover(x,z,r);
      for(const region of quiet)w.cover(...region);
    }
    function move(w,source,radius,free,reach,label){
      const [x,z]=source;
      const ok=(a,b)=>!blocked(a,b,radius)&&free(a,b);
      if(ok(x,z))return source;
      // Nearest feasible patch in area order. No random seed or camera involved.
      for(let ring=1;ring<=20;ring++){
        const d=reach*ring/20,steps=ring*6+5;
        for(let j=0;j<steps;j++){
          const a=j*TAU/steps+ring*2.399963;
          const px=round(x+d*cos(a)),pz=round(z+d*sin(a));
          if(w.radius(px,pz)>.931||!ok(px,pz))continue;
          const point=[px,pz];
          changes.push({item:label,from:source.slice(),to:point});
          return point;
        }
      }
      throw Error(label+" 找不到合适的落脚点，请给桥头或树根留出空间。");
    }
    function clearRock(w,r,i){
      if(!bridges.length)return r;
      const size=max(r.size[0],r.size[2])*1.07;
      const dry=w.y(...r.at)>0;
      const at=move(w,r.at,size,(x,z)=>(w.y(x,z)>0)===dry,.98,"山石 "+(i+1));
      return {...r,at};
    }
    function loose(w,coords){
      if(!bridges.length)return coords;
      const placed=[];
      for(const [i,[x,z,r,c]] of coords.entries()){
        const at=move(w,[x,z],r*1.29,(a,b)=>w.y(a,b)>.025&&w.clear(a,b,r*.74)&&
          !placed.some(([u,v,q])=>hypot(a-u,b-v)<1.084*(r+q)),1.12,"小石 "+(i+1));
        placed.push([...at,r,c]);
      }
      return placed;
    }
    // A tree needs an area of land around the collar, not a single centre hit.
    function site(w,t,i,bed){
      const isCane=t.kind==="bamboo",isShore=t.kind==="willow";
      const r=clamp(t.height*(isCane?.0255:isShore?.132:.094),.032,.37);
      const pocket=t.root==="crevice";
      const allows=!["willow","maple","bamboo"].includes(t.kind);
      if(pocket&&!allows)throw Error(t.kind+" 需要裸土，不能植入石缝。");
      function canGrow(x,z){
        if(roots.some(a=>hypot(x-a.at[0],z-a.at[1])<(a.radius+r)*.831))return false;
        const y=w.soilAt(x,z),relief=bed(x,z);
        if(pocket){
          if(relief<=max(.072,y+.089))return false;
          // The support must be a rock, not a bridge, building or arch span.
          if(!spec.rocks.some(a=>a.kind!=="arch"&&hypot((x-a.at[0])/a.size[0],(z-a.at[1])/a.size[2])<1.19))return false;
        }else if(y<.023||relief-y>.032)return false;
        let bound=0;
        for(let j=0;j<12;j++){
          const u=x+r*cos(j*TAU/12),v=z+r*sin(j*TAU/12);
          const dirt=w.soilAt(u,v),rock=bed(u,v);
          if(pocket?rock>dirt+.038&&abs(rock-relief)<r*.995:
            dirt>.008&&rock-dirt<.051&&abs(dirt-y)<max(.085,r*.79))bound++;
        }
        return bound>=(pocket?8:isCane?7:9);
      }
      const at=move(w,t.at,r+.057,canGrow,pocket?.405:isCane?.369:.791,"树木 "+(i+1));
      const [x,z]=at;
      let y=w.soilAt(x,z);
      if(pocket)y=rootBed(w,bed,x,z,r);
      roots.push({kind:t.kind,at,radius:round(r),surface:pocket?"crevice":"soil",y:round(y),ground:round(w.soilAt(x,z))});
      return {...t,at,seat:y};
    }
    function lay(w){
      for(const {path,s} of routes){
        const at=(n,d)=>{
          const i=clamp(n,0,1)*(path.length-1),j=min(path.length-2,floor(i));
          const [x,z]=blend3(path[j],path[j+1],i-j);
          const dx=path[j+1][0]-path[j][0],dz=path[j+1][1]-path[j][1],r=s*d/hypot(dx,dz);
          const a=x-r*dz,b=z+r*dx;
          return [a,w.soilAt(a,b)+.012,b];
        };
        // A worn earth path with broken slabs and soft verges, tapering into the bank.
        surface(w.solid,8,path.length-1,(u,v)=>{
          const side=(u-.5)*(.617+.037*sin(14*v))*(1.-.23*v);
          const p=at(v,side);p[1]-=.033*abs(u*2-1)**4+.026*smooth(.93,1,v);
          return {p,c:tint("998463","d0b67f",.48+.27*sin(u*3)+.17*cos(v*14))};
        },mat.earth);
        const n=7;
        for(let j=0;j<n;j++){
          const col=["a5977f","b8a993","b6aa8a","a29680"][j%4];
          const width=.237*(1.-.27*j/n)*(.927+.076*sin(7.33*j));
          const tilt=.041*sin(j*2.71);
          surface(w.solid,8,5,(u,v)=>{
            const t=(j+.056+v*.843+(u-.5)*tilt)/n;
            const p=at(t,(u*2-1)*width*(.941+.057*sin(4.16*v+.47*j)));
            p[1]+=.012+.005*sin(u*3.14)-.018*(abs(2*u-1)**7+abs(2*v-1)**7);
            return {p,c:tint(col,"d8c9a1",.131+.104*cos(v*4.64+j))};
          },mat.stonework);
        }
      }
    }

    // Test three continuous walking lines along each access, through the
    // arch deck and down the opposite approach, on the final triangles.
    function survey(w){
      const ways=[];
      if(bridges.length){
        const deck=walkingSurface(w,-3.7,-2.95,3.7,2.95);
        for(const {scale:s,ways:[a,b],local,at,gate} of bridges){
          const spine=a.slice(1).reverse().map(p=>p.slice(0,2));
          if(gate){
            for(let j=0;j<=6;j++)spine.push(local(0,.068*(j/3-1)));
          }else for(let j=0;j<=92;j++)spine.push(local(1.86*(j/46-1)));
          spine.push(...b.slice(1).map(p=>p.slice(0,2)));
          const lanes=[];
          for(const side of [-.146,0,.146]){
            let prev=-1,delta=0,blockedByStone=0;
            const points=spine.map(([x,z],j)=>{
              const p=spine[max(j-1,0)],q=spine[min(spine.length-1,j+1)];
              const dx=q[0]-p[0],dz=q[1]-p[1],d=side*s/max(.00001,hypot(dx,dz));
              const u=x-d*dz,v=z+d*dx;
              // For a gate choose the sill, not the roof in the height field.
              const small=gate&&hypot(u-at[0],v-at[1])<.368*s;
              const h=small?deck(u,v,w.soilAt(u,v)+.771*s):deck(u,v);
              if(j)delta=max(delta,abs(h-prev));
              prev=h;
              if(w.stones.some(t=>hypot(u-t.position[0],v-t.position[2])<t.radius+.038))blockedByStone++;
              return [round(u),round(h),round(v)];
            });
            const wet=points.filter(p=>p[1]<.012).length;
            lanes.push({rise:round(delta),wet,blockedByStone,points});
          }
          const ok=lanes.every(l=>l.rise<=.149*s+.026&&!l.wet&&!l.blockedByStone);
          const profile=lanes[1].points;
          ways.push({kind:gate?"moonGate":"bridge",at,width:round(s*.292),samples:lanes.reduce((n,l)=>n+l.points.length,0),
            path:profile,ok,lanes:lanes.map(({points,...metrics})=>metrics)});
        }
      }
      return {ways,roots,changes,quiet};
    }
    return {setup,elevation,clearRock,loose,site,lay,blocked,survey,bridges};
  }
  // A narrow mineral seam includes a real soil pocket, shaded lips, roots
  // and moss. No point sampled on a plain boulder is a soil permit by itself.
  function rootBed(w,bed,x,z,r){
    const y=bed(x,z),h=.342*r,theta=1.064+.369*fnNoise(x*1.43,z*1.14,984);
    function pt(u,v){
      const d=spinY([r*(1.43*u+.131*sin(v*3)),0,r*(.827*v+.093*sin(u*4.2))],theta);
      const a=x+d[0],b=z+d[2],k=hypot(u,v);
      const base=clamp(bed(a,b),y-r*.59,y+r*.25);
      return [a,mix(y+h,base,smooth(.054,1,k))-.16*r*smooth(.81,1,k),b];
    }
    surface(w.solid,44,12,(u,v)=>{
      const q=pt(v*cos(u*TAU),v*sin(u*TAU));
      const soil=tint("543a2c","847244",.42+.35*fnNoise(q[0]*7,q[2]*7,58));
      return {p:q,c:tint(soil,"6b793d",.53*smooth(.31,.741,v))};
    },mat.earth,true);
    for(let j=0;j<11;j++){
      const t=(j*2.399963+.33),d=pt(.768*cos(t),.667*sin(t));
      const width=r*(.11+.108*cos(t*2.776)**2);
      crag(w,w.solid,shift(d,0,-r*.083,0),[width,width*.69,width*.57],j%3?"6c684b":"726051",
        {sides:12,rows:8,rough:.112,exponent:.612,angle:theta+.361*sin(t),topTint:"a79461"});
      if(j%3!==1)grass(w,d,.39*r,j%2?"777b38":"757441",9,.017);
    }
    return y+h;
  }
  return {plan,frame};
})();
