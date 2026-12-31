"use strict";
// Portable 3D skin. No keyboard listeners or game clock here. A caller may
// supply any controller that emits {p,yaw,phase,pace,found,t} snapshots.
const RoamRenderer=(()=>{
 function traveller(w){
   const jacket="2c6265",bright="4c8c81",boots="60322b",cloth=mat.cloth,skin="e9ab76",straw="e4ac55",belt="723d29";
   const layer=()=>{const a=w.actor([0,0,0]);a.walkPart=true;return a;};
   const ball=(a,p,r,c,k=cloth,n=11)=>ellipsoid(a.mesh,p,r,c,k,0,n,Math.ceil(n*.67));
   const torso=layer(),head=layer(),brim=layer(),scarf=layer();
   line(torso.mesh,[[0,-.014,0],[0,.016,0],[0,.061,0],[0,.078,0]],[.054,.051,.046,.028],jacket,cloth,14);
   rod(torso.mesh,[0,.001,0],[0,.009,0],.052,belt,cloth,14);
   for(const j of [0,1,2])ball(torso,[0,.026+j*.014,.048-j*.002],[.004,.004,.003],"e7c066");
   box(torso.mesh,[0,.037,-.048],[.082,.089,.04],"a76031");
   box(torso.mesh,[0,.063,-.066],[.087,.035,.022],"c58b4b");
   for(const d of [-1,1]){
     box(torso.mesh,[d*.021,.029,-.073],[.009,.052,.007],"723721");
     line(torso.mesh,[[d*.033,.031,-.066],[d*.032,.081,-.024],[d*.033,.069,.031],[d*.026,.029,.045]],.005,"bc8250",cloth,7);
   }
   rod(torso.mesh,[-.052,.085,-.051],[.052,.085,-.051],.017,"dad4b4",mat.paper,11);
   for(const d of [-1,1])rod(torso.mesh,[.031*d,.085,-.051],[.038*d,.085,-.051],.018,belt,cloth,11);
   ball(head,[0,.014,.011],[.048,.047,.047],skin,mat.plaster,15);
   ball(head,[0,.019,-.007],[.054,.053,.049],"49342d",cloth,15);
   for(const d of [-1,1]){
     ball(head,[.046*d,.012,.007],[.009,.014,.011],skin,cloth,8);
     ball(head,[.02*d,.014,.052],[.0044,.006,.0041],"312729",cloth,7);
     ball(head,[.026*d,.002,.048],[.008,.004,.004],"c9745c",cloth,7);
   }
   ball(head,[0,.006,.056],[.007,.008,.009],skin,cloth,8);
   // A shallow brim with a rolled hem catches the rim light as the head turns.
   surface(brim.mesh,31,4,(s,t)=>{
     const u=s*TAU,r=.049+.041*t;
     return {p:[r*cos(u),.005-.009*t+.0036*t*sin(3*u),r*sin(u)*1.063],c:tone(straw,.94+.024*t+.049*sin(21*u)),n:UP};
   },cloth,true);
   line(brim.mesh,[[0,0,0],[0,.018,0],[0,.043,0],[0,.048,0]],[.056,.054,.042,.036],straw,cloth,25);
   rod(brim.mesh,[0,.003,0],[0,.018,0],.057,"b23725",cloth,25,.055);
   line(brim.mesh,Array.from({length:29},(_,j)=>[.089*cos(j*TAU/28),-.004+.0036*sin(3*j*TAU/28),.095*sin(j*TAU/28)]),.0034,"9d622d",cloth,5);
   ball(torso,[0,.078,.009],[.047,.021,.044],"bc3825",cloth);
   line(scarf.mesh,[[0,0,0],[.013,-.026,-.028],[.031,-.057,-.062]],[.018,.015,.009],"c8442a",cloth,8);
   const arms=[],legs=[];
   for(const d of [-1,1]){
     const a=layer(),b=layer(),f=layer(),l=layer();arms.push([a,b,d]);legs.push([f,l,d]);
     rod(a.mesh,ORIGIN,[d*.006,-.051,0],.018,bright,cloth,11,.015);
     ball(a,[0,0,0],[.018,.018,.018],bright);
     rod(b.mesh,ORIGIN,[0,-.036,.011],.016,jacket,cloth,10,.012);
     ball(b,[0,-.044,.013],[.013,.016,.013],skin);
     if(d===1){
       const q=[0,-.082,.019];
       rod(b.mesh,[0,-.043,.015],[0,-.089,.019],.0034,boots,cloth,6);
       ball(b,q,[.016,.024,.016],"ffbb51",mat.lantern);
       for(const y of [-.064,-.098])rod(b.mesh,[0,y,.019],[0,y+.006,.019],.019,boots,cloth,9);
     }
     rod(f.mesh,ORIGIN,[0,-.045,0],.019,"41485c",cloth,10,.017);
     ball(l,[0,.002,0],[.018,.016,.017],"3c4550");
     rod(l.mesh,ORIGIN,[0,-.043,0],.016,"4d5660",cloth,9,.014);
     ball(l,[0,-.043,.011],[.019,.014,.031],boots,cloth,12);
     rod(l.mesh,[0,-.017,0],[0,-.034,0],.019,"814527",cloth,10);
   }
   return (s,L,scaleFactor)=>{
     const c=s.p,h=s.phase,q=s.pace,t=s.t,bob=.0085*q*(1-cos(2*h))+.0019*sin(t*3.31);
     const local=(p)=>add(c,spinY(scale(p,scaleFactor),s.yaw));
     const set=(a,p,r=0,y=0,z=0)=>{a.p=local(p);a.yaw=s.yaw+y;a.tilt=r;a.roll=z;a.stretch=scaleFactor;};
     set(torso,[0,.101+bob,0],-.037*q,.061*q*cos(h));
     const turn=.139*sin(t*1.273)*(1-q);
     set(head,[0,.198+bob,.004],-.043+.042*sin(t*1.86),turn,.052*q*sin(h));
     set(brim,[0,.234+bob,.008],.054+.042*sin(t*1.86),turn,.064*q*sin(h));
     set(scarf,[.035,.176+bob,-.027],.197*q+.123*sin(t*3),.169*sin(t*2.65));
     for(const [f,l,d] of legs){
       const a=-.547*q*d*sin(h),b=a+.56*q*max(0,d*cos(h));
       set(f,[d*.023,.102+bob,0],a);
       set(l,[d*.023,.102+bob-.045*cos(a),-.045*sin(a)],b);
     }
     for(const [a,b,d] of arms){
       const swing=.512*q*d*sin(h),u=.156+bob,v=d*.048;
       set(a,[v,u,.002],swing,0,d*.106);
       set(b,[v+d*.012,u-.048*cos(swing),-.048*sin(swing)],swing*.71-.242);
     }
     w.walker={p:c,radius:scaleFactor*.257};
   };
 }
 function tokens(w){
   return w.building.points.map((p,i)=>{
     const a=w.actor(p.p);a.token=i;
     const c="e5ac46";
     const ring=Array.from({length:25},(_,j)=>[.071*cos(j*TAU/24),0,.071*sin(j*TAU/24)]);
     line(a.mesh,ring,.005,"dc862f",mat.cloth,5);
     const gem=w.actor(p.p);gem.token=i;
     line(gem.mesh,[[0,-.061,0],[0,0,0],[0,.061,0]],[.004,.039,.004],c,mat.lantern,5);
     line(gem.mesh,[[-.048,0,0],[0,0,0],[.048,0,0]],[.002,.023,.002],"fff3be",mat.lantern,5);
     return (s,k)=>{
       const got=s.found.includes(i);
       gem.hidden=got;a.hidden=got;
       gem.p=shift(p.p,0,k*(.176+.019*sin(2.8*s.t+i)),0);
       gem.yaw=s.t*1.92+i;gem.stretch=k;
       a.p=shift(p.p,0,.015,0);a.stretch=k*(1+.192*sin(s.t*2.8+i));
     };
   });
 }
 async function create(budget=1000000){
   if(!gl)throw Error("需要 WebGL 2");
   await Promise.all([studyImage.decode(),faunaStudy.decode()]);
   let studio=createStudio(),world,person,items,magnify,cam,sky;
   function load(q,options={}){
     world=PaperLandscape.make(q,{resolution:options.resolution||115,decorate(w){
       if(!w.building)throw Error("漫游场地需要建筑或外部路线");
       person=traveller(w);items=tokens(w);
     }});
     magnify=(world.building.inside?1.473:.938)*Math.min(...world.building.span);
     world.drawBudget=budget;
     InkProof.configure(q.chroma);studio.show(world);
     return world.building;
   }
   function draw(s,params){
     const y=s.p[1],aim=params.center||[s.p[0],y+.24,s.p[2]];
     cam={...world.eye,zoom:params.zoom||1,clearPage:true,yaw:params.yaw??world.eye.yaw,pitch:params.pitch??.453,
        center:aim,extent:params.extent||[1.456,1.124]};
     sky=clamp(params.light??0);
     world.evening=sky;world.time=world.now=s.t;world.update(0,0);
     if(params.chroma)InkProof.set(params.chroma);
     person(s,sky,magnify);
     for(const f of items)f(s,magnify);
     studio.frame(cam,sky,null);return cam;
   }
   const axes=()=>cameraAxes(cam,canvas.clientWidth,canvas.clientHeight);
   return Object.freeze({load,draw,project:p=>axes().project(p),ray:(x,y)=>axes().ray(x,y),
     snapshot:()=>studio.snapshot(cam,sky),error:()=>gl.getError(),
     tune:v=>InkProof.set(v),info:()=>({chroma:InkProof.state(),factor:magnify,kind:world.building.kind,actors:world.actors.length,shapes:world.building.triangles})});
 }
 return {create};
})();
