"use strict";
// The builder uses the same local frames for the model, the floor graph,
// the lamp positions and the room plan. A room remains a 3D construction
// when its optional study plate, caption and all the viewer controls are gone.
const Workshop=(()=>{
 const pi=Math.PI, W=mat.wood,B=mat.stonework,T=mat.tile,C=mat.cloth;
 function build(w,form){
   const kind=form.kind,inside=!["port","keep"].includes(kind);
   const frame=form.frame||"8a5036",stone=form.surface||"bba887",accent=form.accent||"a2382e";
   const span=[form.width||1,form.height||1,form.depth||1];
   const scaled=p=>p.map((x,j)=>x*span[j]);
   const plan=w.building={kind,inside,paths:[],obstacles:[],points:[],walls:[],sheets:[],span,roles:{},limit:[],spawn:null};
   const start=w.solid.count,actorStart=w.actors.length,sets=[],lights=[],windows=[],first=w.lamps.length;
   if(inside){w.land.count=0;w.room=true;}
   const rand=(a,b)=>w.rand(a,b), pat=(c,d=.066)=>tone(c,rand(1-d,1+d));
   const place=(x,z,y,name,tip="",what="stop")=>plan.points.push({name,tip,what,p:scaled([x,y,z])});
   function entry(x,z,y,heading=pi){plan.spawn={p:scaled([x,y,z]),heading};}
   function floorPath(name,x,z,dx,dz,y,end=y,axis="z",steps=0){
     const p=scaled([x,y,z]),s=scaled([dx,end,dz]);
     plan.paths.push({name,x:p[0],z:p[2],xw:s[0]/2,zw:s[2]/2,y:p[1],to:s[1],axis,steps});
   }
   function obstacle(name,x,z,dx,dz,y=0,top=4,angle=0,round=false){
     const p=scaled([x,y,z]),s=scaled([dx,top,dz]);
     plan.obstacles.push({name,x:p[0],z:p[2],y:p[1],top:s[1],hx:s[0]/2,hz:s[2]/2,angle,round});
   }
   function focus(x,y,z,d=2.76){w.archFocus=[...scaled([x,y,z]),d];}
   function glow(p,r=.86,halo=.21){
     if(form.light===0)return;
     const burn=form.light??1;
     if(r>0&&lights.length<24)lights.push(...scaled(p),r*burn);
     if(halo>0)w.lamps.push([...scaled(p),-halo*burn]);
   }
   function wallTrace(a,b,thick){plan.walls.push([scaled(a),scaled(b),thick]);}
   function part(name,test,f){
     const a=w.actor([0,0,0]);a.joinery=name;
     sets.push({a,test});
     f(a.mesh,a);
     plan.roles[name]=(plan.roles[name]||0)+a.mesh.count/3;
     return a;
   }
   function group(m,origin=[0,0,0],a=0){
     const ca=cos(a),sa=sin(a);
     const P=(x,y,z)=>[origin[0]+ca*x+sa*z,origin[1]+y,origin[2]+ca*z-sa*x];
     const map=v=>P(...v);
     const sub=(x,y,z,b=0)=>group(m,P(x,y,z),a+b);
     function block(x,y,z,l,h,d,c=frame,k=W,angle=0){
       if(l>0&&h>0&&d>0)box(m,P(x,y,z),[l,h,d],c,k,a+angle);
     }
     function pole(b,t,r,c=frame,k=W,n=9,u=r){rod(m,map(b),map(t),r,c,k,n,u);}
     function beam(b,t,width,deep,c=frame,k=W){
       const from=map(b),to=map(t),u=normalize(subtract(to,from)),side=normalize(cross(u,abs(u[1])>.993?[0,0,1]:UP));
       const v=scale(side,width*.5),e=scale(normalize(cross(side,u)),deep*.5);
       const ring=p=>[add(add(p,v),e),add(subtract(p,v),e),subtract(subtract(p,v),e),add(subtract(p,e),v)];
       const p=ring(from),q=ring(to);
       for(let j=0;j<4;j++){const i=(j+1)%4;m.quad(p[j],q[j],q[i],p[i],c,k);}
       m.quad(...p,c,k);m.quad(...q.slice().reverse(),c,k);
     }
     const arc=(pts,r,c=frame,k=W,n=6)=>line(m,pts.map(map),r,c,k,n);
     const oval=(x,y,z,l,h,d,c,k=B,n=12,r=0)=>ellipsoid(m,P(x,y,z),[l,h,d],c,k,a+r,n,max(5,Math.round(n*.52)));
     function face(points,c,k=B){const v=points.map(map);if(v.length===3)m.tri(...v,c,k);else m.quad(...v,c,k);}
     function lathe(x,y,z,profile,c,k=B,n=22,closed=true){
       const point=(j,r,h)=>P(x+cos(j)*r,y+h,z+sin(j)*r);
       for(let i=1;i<profile.length;i++){
         const [lo,r0]=profile[i-1],[hi,r1,color=c]=profile[i];
         for(let j=0;j<n;j++){
           const a=TAU*j/n,b=a+TAU/n;
           const n0=normalize(spinY([(hi-lo)*cos(a),r0-r1,(hi-lo)*sin(a)],Math.atan2(sa,ca)));
           const n1=normalize(spinY([(hi-lo)*cos(b),r0-r1,(hi-lo)*sin(b)],Math.atan2(sa,ca)));
           const u=point(a,r0,lo),v=point(a,r1,hi),s=point(b,r1,hi),t=point(b,r0,lo),pigment=rgb(color);
           const put=(p,dir)=>m.vertex(p,dir,pigment,k);
           put(u,n0);put(v,n0);put(s,n1);put(u,n0);put(s,n1);put(t,n1);
           if(closed){
             if(i===1&&r0>0)m.tri(P(x,y+lo,z),u,t,c,k,0,[0,-1,0]);
             if(i===profile.length-1&&r1>0)m.tri(P(x,y+hi,z),s,v,color,k,0,UP);
           }
         }
       }
     }
     function hoop(x,y,z,rx,rz,r,c,k=W,n=20){
       arc(Array.from({length:n+1},(_,j)=>[x+rx*cos(TAU*j/n),y,z+rz*sin(TAU*j/n)]),r,c,k,6);
     }
     // Closed prism with an arbitrary quadrilateral section. The faces of a
     // keystone, the actual underside of a vault and the back all exist.
     function prism(front,back,c,k=B){
       const u=front.map(map),v=back.map(map);
       m.quad(...u,c,k);m.quad(...v.slice().reverse(),c,k);
       for(let j=0;j<4;j++){const i=(j+1)%4;m.quad(u[j],v[j],v[i],u[i],c,k);}
     }
     function vault(x,y,z,rx,ry,border,depth,c,n=17,top=null,style=B){
       const at=(a,dr,d)=>[x+(rx+dr)*cos(a),y+(ry+dr)*sin(a),z+d];
       for(let j=0;j<n;j++){
         const t=pi*j/n,u=t+pi/n,e=j===(n-1)/2?.016:0;
         const ring=(d,b=0)=>[at(t+.001,b,d),at(t+.001,b+border+e,d),at(u-.001,b+border+e,d),at(u-.001,b,d)];
         prism(ring(.5*depth+e),ring(-.5*depth-e),pat(c,.072),style);
         if(top!==null){
           const fill=d=>{const a=at(t,border-.002,d),b=at(u,border-.002,d);return [a,[a[0],top,a[2]],[b[0],top,b[2]],b];};
           prism(fill(depth*.48),fill(-depth*.48),pat(c,.023),style);
         }
       }
     }
     function wall(x,y,z,dx,dy,dz,col=stone,rows=5,step=.42,k=B){
       const h=dy/rows;block(x,y+dy/2,z,dx,dy,dz*.916,tone(col,.742),k);
       for(let r=0;r<rows;r++){
         let l=-dx/2;
         for(let j=0;l<dx/2-.002&&j<128;j++){
           const end=min(dx/2,l+step*(j===0&&r%2?.49:rand(.85,1.16)));
           const right=dx/2-end<step*.32?dx/2:end;
           block(x+(l+right)/2,y+(r+.5)*h,z,right-l-.004,h-.005,dz*rand(.962,1.038),pat(col),k);
           l=right;
         }
       }
     }
     function plank(x,y,z,l,d,depth,c=frame,b=9,k=W,cut=false){
       block(x,y-depth*.55,z,l,depth*.89,d,tone(c,.652),k);
       for(let i=0;i<b;i++){
         const split=cut?rand(.21,.78):1;
         for(const [u,v] of (cut?[[0,split],[split,1]]:[[0,1]]))
           block(x+l*((u+v)*.5-.5),y-depth/2,z+d*((i+.5)/b-.5),l*(v-u)-.003,depth,d/b-.004,pat(c,.082),k);
       }
     }
     function solid(name,x,z,dx,dz,y=0,h=3,r=false){
       const [u,v,t]=P(x,y,z),b=abs(sa)>.999;
       obstacle(name,u,t,b?dz:dx,b?dx:dz,v,v+h,b?0:a,r);
     }
     function aperture(x,y,z,width,height,nx,ny){
       if(windows.length>=48)return;
       const dir=abs(sa)>.88?Math.sign(sa):2*Math.sign(ca);
       windows.push(...scaled(P(x,y,z)),width*.5*(abs(sa)>.88?span[2]:span[0]),dir,height*.5*span[1],nx,ny);
     }
     function lamp(x,y,z,r,h){glow(P(x,y,z),r,h);}
     return {m,P,sub,block,pole,beam,arc,oval,face,prism,vault,wall,plank,lathe,hoop,solid,lamp,aperture};
   }
   const base=group(w.solid);
   const kit={w,form,frame,stone,accent,span,rand,pat,place,entry,floorPath,obstacle,focus,glow,wallTrace,group,part,base,plan};
   if(inside)InteriorStudy.make(kit);else HarbourStudy.make(kit);
   // Axis scales affect both points AND inverse-transpose normals. All
   // arches/landings and their navigation surfaces use the same transform.
   function resize(m,i=0){
     if(span.every(x=>x===1))return;
     const d=m.data;
     for(let k=i*STRIDE;k<m.count*STRIDE;k+=STRIDE){
       let len=0;
       for(let j=0;j<3;j++){d[k+j]*=span[j];d[k+j+3]/=span[j];len+=d[k+j+3]**2;}
       len=1/sqrt(max(1e-13,len));for(let j=0;j<3;j++)d[k+j+3]*=len;
     }
   }
   resize(w.solid,start);
   for(const a of w.actors.slice(actorStart)){
     resize(a.mesh);
     if(!a.joinery){
       a.p=scaled(a.p);a.origin=scaled(a.origin);
       const f=a.animate;
       if(f)a.animate=(p,...args)=>{
         const loc=p.p;p.p=loc.map((x,k)=>x/span[k]);
         p.origin=p.origin.map((x,k)=>x/span[k]);f(p,...args);p.p=scaled(p.p);p.origin=scaled(p.origin);
       };
     }
   }
   w.firelight=new Float32Array(lights);
   w.apertures=new Float32Array(windows);
   w.skirts=new Float32Array(inside?plan.obstacles.filter(o=>o.y<.21).slice(0,20).flatMap(o=>[o.x,o.z,o.hx,o.hz]):[]);
   w.reveal=eye=>{
     const d=max(.001,hypot(eye.view[0],eye.view[2])),look=[eye.view[0]/d,eye.view[1],eye.view[2]/d];
     for(const {a,test} of sets)a.hidden=!!test?.(look,w.walker,eye)&&(form.cutaway!==false||!!w.walker);
   };
   plan.sheets=sets.map(s=>s.a.joinery);
   plan.triangles=(w.solid.count-start+w.actors.slice(actorStart).reduce((n,a)=>n+a.mesh.count,0))/3;
   plan.lights=w.lamps.length-first;
 }
 function drawPlan(c,p,{title="",marks=true,avatar=null,height=null,turn=0,compact=false}={}){
   const W=c.canvas.width,H=c.canvas.height;
   c.save();c.clearRect(0,0,W,H);c.fillStyle=compact?"#fcf7e8ec":"#fcf7e9";c.fillRect(0,0,W,H);
   const paths=p.paths,limit=p.limit?.length>0;
   const edge=Math.max(.5,...paths.map(r=>abs(r.x)+r.xw+.174)),deep=Math.max(.5,...paths.map(r=>abs(r.z)+r.zw+.199));
   const s=compact?min(W,H)*.46/Math.hypot(edge,deep):min(W*.419/edge,H*.412/deep);
   const detail=(str,x,z,k=1,color="#684335")=>{
     c.save();c.translate(x,z);c.scale(1/s,1/s);c.rotate(-turn);c.textAlign="center";c.textBaseline="middle";
     c.font="600 "+Math.round(18*k)+'px "Songti SC",serif';c.lineWidth=4.5;c.strokeStyle="#f7eedc";c.fillStyle=color;
     c.strokeText(str,0,0);c.fillText(str,0,0);c.restore();
   };
   if(!compact){
     c.fillStyle="#664637";c.font='600 29px "Songti SC",serif';c.fillText(title+"　/　平面与动线",46,55);
     c.font='20px "Songti SC",serif';c.fillStyle="#617465";
     c.fillText("白色留路　　棕色避让　　朱点落脚"+(p.inside?"":"　　蓝灰下层　　赭色上层"),47,H-39);
   }
   c.translate(W*.5,H*.51);c.rotate(turn);c.scale(s,s);
   if(limit){
     c.beginPath();c.ellipse(0,0,...p.limit,0,0,TAU);c.clip();
   }
   c.lineWidth=compact?.018:.013;
   for(const r of paths.slice().sort((a,b)=>a.y-b.y)){
     c.save();c.translate(r.x,r.z);
     const raised=max(r.to,r.y)>.91;
     const away=compact&&height!==null&&abs(r.y-height)>.47&&abs(r.to-height)>.47;
     c.globalAlpha=away?.18:.899;
     c.fillStyle=r.steps?"#e0bb81":raised?"#e9d8af":p.inside?"#f4ebd9":"#bfced1";c.strokeStyle=raised?"#ad7843":"#637978";
     if(raised&&!r.steps)c.setLineDash([.074,.028]);
     c.fillRect(-r.xw,-r.zw,r.xw*2,r.zw*2);c.strokeRect(-r.xw,-r.zw,r.xw*2,r.zw*2);
     if(r.steps){
       for(let i=1;i<r.steps;i++){
         const t=i/r.steps;
         if(r.axis==="z")c.fillRect(-r.xw,-r.zw+2*r.zw*t,2*r.xw,.013);
         else c.fillRect(-r.xw+2*r.xw*t,-r.zw,.013,2*r.zw);
         c.strokeStyle="#945535";c.beginPath();
         if(r.axis==="z"){c.moveTo(-r.xw,r.zw*(2*t-1));c.lineTo(r.xw,r.zw*(2*t-1));}
         else {c.moveTo(r.xw*(2*t-1),-r.zw);c.lineTo(r.xw*(2*t-1),r.zw);}
         c.stroke();
       }
     }
     c.restore();
   }
   for(const [a,b,d] of p.walls){
     c.strokeStyle="#826850";c.lineWidth=d*.72;c.beginPath();c.moveTo(a[0],a[2]);c.lineTo(b[0],b[2]);c.stroke();
   }
   const write=[];
   for(const f of p.obstacles){
     if(compact&&height!==null&&(height>f.top||height+.26<f.y))continue;
     c.save();c.translate(f.x,f.z);c.rotate(-f.angle);
     c.fillStyle="#a08161a6";c.strokeStyle="#825635";c.lineWidth=.011;
     c.beginPath();
     if(f.round)c.ellipse(0,0,f.hx,f.hz,0,0,TAU);else c.rect(-f.hx,-f.hz,f.hx*2,f.hz*2);
     c.fill();c.stroke();c.restore();
     if(marks&&!compact&&f.name&&max(f.hx,f.hz)>.317)write.push(f);
   }
   for(const f of write)detail(f.name,f.x,f.z,.866);
   for(const dot of p.points){
     const [x,y,z]=dot.p;
     c.beginPath();c.arc(x,z,compact?.089:.049,0,TAU);c.fillStyle="#9b4029";c.fill();
     if(!compact&&marks)detail(dot.name,x,z-.121,1.02,"#932e1b");
   }
   if(!compact&&p.spawn){
     const [x,y,z]=p.spawn.p;detail("起点",x,z,1.19,"#32665a");
   }
   if(avatar){
     const [x,y,z]=avatar.p;c.translate(x,z);c.rotate(-avatar.yaw);
     c.beginPath();c.moveTo(0,.177);c.lineTo(-.137,-.157);c.lineTo(0,-.096);c.lineTo(.137,-.157);c.closePath();
     c.fillStyle="#0e5558";c.strokeStyle="#fffbef";c.lineWidth=.032;c.fill();c.stroke();
   }
   c.restore();
 }
 return {build,drawPlan};
})();
