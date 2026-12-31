"use strict";
// A coastal citadel in courses, landings and real bridge openings. The lower
// walk and upper deck are independent layers even at a shared XZ sample.
const HarbourStudy=(()=>{
 const pi=Math.PI,B=mat.stonework,W=mat.wood,T=mat.tile,plaster=mat.plaster,cloth=mat.cloth;
 function make(kit){
   const {form,plan,w,rand,pat,entry,floorPath,focus,base:g,group,part,place,obstacle,wallTrace,stone,frame,accent}=kit;
   const port=form.kind==="port",rows=form.courses||9,iron="393c42",cap=tint(stone,"ffe7b1",.578),dark=tint(stone,"60555c",.283);
   const pick=a=>w.pick(a);
   function cragFace(x,z,rx,rz,y,tilt=.07,hue=stone,skin="split",stretch=1,detail=1){
     const bed=-.214;
     const surface=Weathering.prepare({surface:skin,weather:.645,tilt:tilt*58},Math.round(rand(100,48015)));
     const s=w.solid.count;
     crag(w,w.solid,[x,(y+bed)/2,z],[rx,(y-bed)/2,rz],hue,{
       exponent:.443,leanX:tilt*rx,leanZ:-.132*rz,rough:.179,flutes:.028,angle:rand(-.362,.272),
       m:mat.rock,sides:Math.round(28*detail),rows:Math.round(18*detail),baseTint:"56516a",topTint:"ffda9d",
       profile:t=>pow(max(0,1-abs(2*t-1)**4),.236)*mix(1.161,.697,t)*stretch,
       finish(v,{dx,dz,t,k,fold}){
         const x=v.p[0],z=v.p[2],y=v.p[1],a=t*2-1,sample=surface.stone(dx*.823,a,dz*.977);
         const bed=y*.781-.413*x+.238*z+.017*fold;
         const q=abs(sin(18.719*bed+.233*fnNoise(6*x,5*z,416)));
         const cut=x-.327*y+.413*z-.071*sin(6.8*y)+fold*.039;
         const joint=1.-smooth(.019,.108,abs(sin(7.288*cut)));
         const lip=1-smooth(.12,.61,q);
         const vein=k*(1-smooth(.061,.213,q)),f=max(.615,sample[0]-.077*vein-.116*joint-.019*lip);
         v.p[1]-=.021*joint;
         v.p[0]+=dx*k*rx*(f-1);v.p[2]+=dz*k*rz*(f-1);
         v.p[1]+=.038*(t-.5)*(.68*dx-.41*dz)+k*(.048*cos(7*bed+1.19)+.023*fnNoise(x*7.1,z*6.2,451));
         const high=.5+.5*cos(7.4*bed+1.6+.241*fold);
         v.c=surface.paint(tone(tint(tint(v.c,"877687",.268*high),"efd096",.244*(1-high)),1-vein*.189-joint*.177),sample);
         v.c=tint(v.c,"373848",.242*(1-smooth(.038,.333,y)));
       }
     });
     w.rockSections.push({start:s,end:w.solid.count,color:rgb(hue)});
   }
   function ashlar(o,x,y,z,r,height,n=10,levels=7,c=stone,draw=TAU,from=0,delta=.033){
     const full=draw>=TAU-.00001,deg=draw/n,h=height/levels;
     if(full)o.pole([x,y,z],[x,y+height,z],r+delta-.014,tone(c,.866),B,max(18,n*2),r-.012);
     for(let j=0;j<levels;j++){
       const y0=y+h*j+.0011,y1=y0+h-.0021;
       const r0=r+delta*(1-j/levels)+rand(-.002,.002),r1=r0-delta/levels;
       const block=(t,R,Y)=>[x+R*sin(t),Y,z+R*cos(t)];
       for(let i=0;i<n;i++){
         const a=from+deg*(i+(full&&(j%2===1)?.5:0)),b=a+deg;
         const side=d=>[block(a+.002,r0-d,y0),block(b-.002,r0-d,y0),block(b-.002,r1-d,y1),block(a+.002,r1-d,y1)];
         o.prism(side(0),side(min(r*.41,.097)),pat(c,.085),B);
       }
     }
   }
   function parapet(o,x,y,z,r,n,lo=0,span=TAU,s=.125){
     const cover=span/n;
     for(let j=0;j<n;j++){
       const t=lo+cover*(j+.5),p=o.sub(x+r*sin(t),y,z+r*cos(t),t);
       p.block(0,.032,0,2*(r+.016)*Math.tan(.5*cover),.089,.122,pat(stone),B);
       p.block(0,s*.52+.036,0,r*cover*.531,s,.106,pat(stone),B);
       p.block(0,s+.039,0,r*cover*.578,.021,.116,pat(cap),B);
     }
   }
   function windows(o,x,y,z,r,n,h=.137,d=.063){
     for(let j=0;j<n;j++){
       const u=TAU*j/n;
       const f=o.sub(x+r*sin(u),y,z+r*cos(u),u);
       f.block(0,0,0,d+.023,h+.024,.024,cap,B);
       f.block(0,0,.014,d,h,.011,iron,B);
       f.block(0,-h*.5,.013,d+.028,.014,.037,cap,B);
       f.block(0,0,.02,.009,h,.008,"8d6845",W);
       f.block(0,h*.07,.02,d,.011,.008,"9c835f",W);
     }
   }
   function tower(o,x,y,z,r,height,hat=false){
     const c=o.sub(x,y,z);
     ashlar(c,0,0,0,r,height,max(15,Math.round(46*r)),rows,stone);
     windows(c,0,height*.679,0,r,8,height*.131,.055);
     c.hoop(0,height*.87,0,r+.011,r+.011,.025,cap,B);
     c.lathe(0,height-.091,0,[[0,r],[.056,r+.042],[.078,r+.043],[.094,r+.036]],cap,B,30);
     if(!hat){
       for(let j=0;j<17;j++){
         const t=TAU*j/17;
         c.block((r+.009)*sin(t),height-.118,(r+.009)*cos(t),.042,.068,.068,pat(dark),B,t);
       }
       parapet(c,0,height,0,r+.015,11,0,TAU,.124);
     }else{
       c.lathe(0,height,0,[[0,r+.093],[.065,r+.079],[r*1.364,.091],[r*1.477,.059],[r*1.804,.016]],accent,T,26);
       for(let j=0;j<13;j++){
         const a=j*TAU/13;
         c.pole([(r+.077)*sin(a),.062+height,(r+.077)*cos(a)],[.022*sin(a),height+r*1.76,.022*cos(a)],.014,tone(accent,.757),T,6,.005);
       }
     }
     c.solid("圆塔",0,0,r*2+.058,r*2+.058,0,height,true);
   }
   function rail(o,p,q,n,height=.105,wood=false){
     const vec=wood?"865533":iron,size=wood?.014:.007;
     for(let j=0;j<=n;j++){
       const r=blend3(p,q,j/n);
       o.pole(r,shift(r,0,height+.014,0),j%4===0?size*1.479:size,vec,W,7);
     }
     for(let h of [.38,1])o.pole(shift(p,0,height*h,0),shift(q,0,height*h,0),size,vec,W,6);
   }
   function cottage(o,x,y,z,width,depth,rise,c="efdfbd",a=0,roof="c26333"){
     const f=o.sub(x,y,z,a),r=depth/2,t=width/2;
     f.block(0,rise/2,0,width,rise,depth,c,plaster);
     for(const k of [-1,1]){
       f.face([[k*t,rise,-r],[k*t,rise,r],[k*t,rise+.191,0]],c,plaster);
       f.block(k*t,rise*.449,0,.027,rise*.334,.088,iron,T);
       f.block(k*t,rise*.282,0,.044,.018,.114,cap,B);
       for(let side of [-1,1])f.block(k*t,rise*.474,side*.036,.04,.132,.012,frame,W);
       const b=f.sub(0,0,0,k===1?0:pi);
       const n=Math.max(2,Math.round(width/.268));
       for(let j=0;j<n;j++){
         const u=width*((j+.5)/n-.5),main=j===Math.floor(n*.5),h=main?.264:.131,y=main?.126:rise*.551;
         b.block(u,y,r+.003,.098,h,.022,frame);
         b.block(u,y,r+.016,.076,h-.017,.009,main?"68473c":iron,W);
         b.block(u,y+h*.48,r+.019,.114,.021,.039,cap,B);
         if(!main){
           for(const s of [-1,1])b.block(u+s*.066,y,r+.021,.034,h*.97,.016,pick(["426764","617c76"]),W,.415*s);
           b.block(u,y,r+.031,.009,h,.011,cream);
           b.block(u,y,r+.031,.078,.012,.011,cream);
         }
       }
       const L=width+.115,roofTiles=Math.round(L/.047);
       b.beam([0,rise+.182,0],[0,rise-.022,r+.086],L,.037,tone(roof,.851),T);
       for(let j=0;j<=roofTiles;j++){
         const u=L*(j/roofTiles-.5);
         b.pole([u,rise+.207,.002],[u,rise-.001,r+.087],.02,pat(roof,.127),T,7);
       }
       b.block(0,rise-.019,r+.068,L,.033,.039,tint(roof,frame,.354),T);
     }
     f.pole([-t-.062,rise+.218,0],[t+.062,rise+.218,0],.026,roof,T,8);
     f.block(-.237*width,rise+.194,-.058,.094,.225,.084,c,plaster);
     f.block(-.237*width,rise+.306,-.058,.119,.035,.104,roof,T);
     f.solid("瓦屋",0,0,width,depth,0,rise+.172);
   }
   const cream="fff1d3";
   function beacon(x,y,z){
     const f=g.sub(x,y,z);
     ashlar(f,0,0,0,.34,.154,21,3,pat(stone));
     f.pole([0,.122,0],[0,.188,0],.361,cap,B,32);
     const rings=[[.163,.251],[.198,.243],[.237,.231],[.578,.198],[.839,.18,accent],[1.103,.161],[1.162,.186],[1.211,.249],[1.263,.252,"4e4850"]];
     f.lathe(0,0,0,rings,"fff1d8",plaster,48);
     f.hoop(0,1.217,0,.236,.236,.021,"e3ceab",B,28);
     for(let i=0;i<24;i++){
       const a=TAU*i/24,r=.249;
       f.pole([r*cos(a),1.262,r*sin(a)],[r*cos(a),1.385,r*sin(a)],i%3===0?.008:.0045,iron,W,6);
     }
     for(let y of [1.304,1.376])f.hoop(0,y,0,.249,.249,.006,iron,W,36);
     windows(f,0,.963,0,.177,4,.092,.055);
     for(const k of [-1,1]){
       const d=f.sub(0,.197,k*.226,k===1?0:pi);
       d.block(0,.103,0,.126,.214,.036,"d7bf9e",B);
       d.block(0,.09,.024,.102,.192,.026,"5a564a",W);
       d.vault(0,.181,.018,.052,.061,.018,.029,cap,9);
       d.block(0,.192,.025,.075,.041,.017,coal,B);
     }
     f.lathe(0,1.26,0,[[0,.16],[.053,.153],[.077,.128],[.119,.081]],iron,T,28);
     f.oval(0,1.451,0,.093,.143,.093,"ffc948",mat.lantern,22);
     f.lamp(0,1.491,0,1.132,.864);
     for(let j=0;j<10;j++){
       const a=j*TAU/10;
       f.pole([.138*cos(a),1.298,.138*sin(a)],[.138*cos(a),1.61,.138*sin(a)],.01,iron,W,7);
     }
     for(let i=0;i<5;i++)f.hoop(0,1.388+.031*i,0,.104,.104,.007,"e49132",T,18);
     f.hoop(0,1.59,0,.139,.139,.019,iron,W,27);
     f.lathe(0,1.601,0,[[0,.189],[.035,.192],[.063,.16],[.096,.122],[.125,.062],[.131,.041]],accent,T,36);
     f.pole([0,1.711,0],[0,1.836,0],.013,iron,W,8);
     f.oval(0,1.774,0,.037,.037,.037,"ad4827",W);
     f.solid("灯塔",0,0,.693,.693,0,1.79,true);
   }
   const coal="4b3734";
   function skiff(x,z,angle=-.283){
     const boat=w.actor([x,.008,z],(a,t)=>{a.yaw=angle+.061*sin(t*.711);a.p[1]=.009+.009*cos(t*1.753);a.roll=.041*sin(t*1.163);a.tilt=.037*sin(t*.732);});
     boat.yaw=angle;boat.joineryMotion="小舟";
     const o=group(boat.mesh),n=22;
     const point=(s,h,k)=>{
       const l=s*2-1;
       return [k*.151*pow(max(0,1-l*l),.721)*(.487+.523*h),-.071+.166*h+.054*abs(l)**2.1,.431*l*(.913+.097*h)];
     };
     for(let k of [-1,1]){
       for(let j=0;j<n;j++)for(let i=0;i<4;i++){
         const s=j/n,t=(j+1)/n,u=i/4,v=u+.25;
         const face=[point(s,u,k),point(s,v,k),point(t,v,k),point(t,u,k)];
         if(k===-1)face.reverse();
         o.face(face,["584139","a63620","ce4125","9b211a"][i],W);o.face(face.reverse(),"a45533",W);
       }
       o.arc(Array.from({length:n+1},(_,i)=>point(i/n,1,k)),.015,cream,W);
       o.arc(Array.from({length:n+1},(_,i)=>point(i/n,.776,k)),.006,"f8b062",W);
     }
     o.oval(0,.012,0,.105,.009,.332,"8c4631",W,16);
     for(let j of [-1,1])o.block(0,.087,.167*j,.263,.011,.074,"edc687");
     o.pole([-.104,.103,-.274],[.128,.119,.31],.009,"8c623e",W,6);
     o.oval(.121,.117,.333,.029,.009,.084,"d09362",W);
     o.pole([0,.136,.425],[0,.188,.428],.009,"5e4439",W,7);
   }
   function leafTuft(x,y,z,s,bloom=0,c="668447"){
     const p=[x,y,z],m=w.solid;
     for(let j=0;j<7;j++){
       const a=j*2.392+rand(0,.542),r=rand(.133,.68)*s;
       const q=shift(p,r*cos(a),s*rand(.02,.397),r*sin(a));
       ellipsoid(m,q,[s*.435,s*.271,s*.384],pat(tint(c,j%3?"acb345":"284937",rand(.09,.413))),mat.leaf,a,8,5);
       for(let k=0;k<4;k++){
         const h=shift(q,s*rand(-.269,.27),s*rand(.02,.23),s*rand(-.269,.27)),d=rand(0,TAU);
         if(rand(0,1)<bloom){
           ellipsoid(m,h,[s*.227,s*.139,s*.178],pick(["cf3665","f3939a","d1426e","b5235f","ea6386"]),mat.bloom,d,7,4);
         }else{
           blade(m,h,shift(h,s*.4*sin(d),s*rand(.198,.606),s*.431*cos(d)),s*.145,pat(pick([c,"758d2c","9ba13c","486037"]),.13),.015,d,.127,mat.leaf);
         }
       }
     }
   }
   function cypress(x,z,y,h){
     // The whole root collar is on its own terrace. No free-floating stems
     // are scattered from projected silhouettes.
     const f=g.sub(x,y,z);
     f.oval(0,.014,0,h*.179,.046,h*.176,"7e6540",mat.rock,13);
     f.arc([[0,-.016,0],[.004,h*.214,0],[-.01,h*.475,.004],[.009,h*.821,-.008]],[.033,.028,.017,.008],frame,W,10);
     const c=pick(["445932","455639","4c693c"]),salt=rand(0,23);
     surface(w.solid,21,32,(u,v)=>{
       const a=u*TAU;
       const t=1-(1-v)**1.321,swirl=fnNoise(cos(a)*3.533+salt+t,sin(a)*2.663+t*13.411,12);
       const r=.126*h*max(0,sin(pi*t**.712))**.521*(1+.317*swirl+.097*sin(a*7+t*12));
       return {p:f.P(cos(a)*r+.017*sin(t*7),h*(.179+.843*t),sin(a)*r*.852),c:tone(tint(c,"a6a542",.383*t),.917+.196*swirl-.105*sin(a))};
     },mat.leaf,true);
     for(let i=0;i<18;i++){
       const u=i/18,a=i*2.4,t=h*(.234+.676*u),r=(.066+.042*sin(u*pi))*(1-u*.611)*h;
       f.oval(.924*r*cos(a),t,r*sin(a),.625*r,.132*h,.697*r,pat(tint(c,"849138",u*.652)),mat.leaf,9,a);
     }
     leafTuft(x,y+.028,z,h*.16,0,"647238");
   }
   function paving(name,x,z,dx,dz,y,c=stone,on=true){
     const n=max(1,Math.round(dz/.137)),h=dz/n;
     g.block(x,y-.039,z,dx,.066,dz,tone(c,.764),B);
     for(let j=0;j<n;j++){
       let l=x-dx/2;
       while(l<x+dx/2-.002){
         const right=l+rand(.206,.384);
         const end=right>x+dx/2-.083?x+dx/2:right;
         g.block((l+end)/2,y-.028,z+dz*((j+.5)/n-.5),end-l-.003,.056,h-.003,pat(c,.051),B);
         l=end;
       }
     }
     if(on)floorPath(name,x,z,dx,dz,y);
   }
   function stair(name,x,z,width,len,y0,y1,axis,n){
     const X=axis==="x",rise=(y1-y0)/n;
     for(let j=0;j<n;j++){
       const offset=((j+.5)/n-.5)*len,h=y0+rise*(j+.5);
       const a=X?x+offset:x,b=X?z:z+offset;
       g.block(a,(h-.076)/2,b,X?len/n:width,h+.076,X?width:len/n,pat(dark),B);
       g.block(a,h-.019,b,X?len/n:width+.016,.042,X?width+.016:len/n,pat(cap),B);
     }
     floorPath(name,x,z,X?len:width,X?width:len,y0,y1,axis,n);
   }
   function island(){
     const y=1.319,lo=.211,mid=.769;
     const crags=[
       [-1.774,-.416,.931,.859,1.238,-.11],[-2.246,-.551,.499,.811,1.261,-.129],
       [-2.377,.033,.431,.417,1.13,.048],[-1.484,.101,.604,.441,1.241,.187],[-1.083,-.46,.273,.587,1.145,.046],
       [1.756,-.516,.828,.744,1.247,-.078],[1.196,-.331,.347,.691,1.131,.145],
       [2.286,-.447,.532,.686,1.246,-.327],[1.587,.041,.512,.477,1.248,.164],
       [2.572,.073,.357,.456,.761,-.285],[2.147,1.007,.439,.243,.534,-.167],[2.316,-.953,.362,.577,.867,-.061]
     ];
     w.detail(1734+(form.seed??w.natureSeed),()=>{
       crags.forEach(([x,z,a,b,h,d],i)=>cragFace(x,z,a,b,h,d,pick(["cc9967","c39971","e5ba82","c8a170"]),i%3===0?"joint":i%3===1?"pits":"split",.958,1.36));
       for(const side of [-1,1])for(let i=0;i<24;i++){
         const t=i/23,x=side*(2.521+.224*sin(4.7*t)+rand(-.084,.173)),z=mix(-1.362,.639,t);
         if(w.radius(x,z)>.954||side<0&&x> -2.031||side>0&&x<2.522&&z>.247)continue;
         const a=rand(.092,.343);
         cragFace(x,z,a,.825*a,rand(.031,.308),-.39*side,pick(["bf9a70","ce9c62","dabb8a","ab8d77"]),"split",1,.558);
       }
       for(const [x,z,r,h] of [[-2.174,.286,.314,.581],[-1.528,.376,.286,.832],[-1.169,.356,.214,.718],[1.352,.317,.269,.614],[2.011,1.154,.239,.342],[2.544,.628,.182,.325],[-2.253,.623,.218,.273]]){
         cragFace(x,z,r,r*.753,h,-.287,"d4a571","split",1,.992);
       }
     });
     // Upper terraces.
     for(const sign of [-1,1]){
       const cx=sign*1.748;
       g.block(cx,1.103,-.372,1.467,.352,1.184,stone,B);
       g.wall(cx,1.044,.186,1.494,.262,.092,stone,3,.219);
       paving(sign<0?"西堡前廊":"灯塔平台",cx,-.363,1.541,1.209,y);
       g.wall(cx,y,-.957,1.546,.141,.117,stone,2,.241);
       for(let i=0;i<10;i++)g.block(cx+.148*(i-4.5),y+.151,-.948,.077,.092,.093,cap,B);
       wallTrace([cx-.744,y,-.947],[cx+.744,y,-.947],.101);
     }
     // Point loads pass down the piers. The deck, spandrel and intrados are
     // separate solids. The surface below both openings is kept independent.
     const cz=-.024;
     for(const x of [-1.028,0,1.028]){
       g.wall(x,-.116,cz,.217,.828,.498,stone,7,.163);
       g.block(x,.701,cz,.253,.052,.557,cap,B);
       g.block(x,.144,cz,.252,.317,.551,dark,B);
       g.block(x,1.002,cz,.209,.584,.49,stone,B);
     }
     for(const x of [-.514,.514]){
       g.vault(x,.711,cz,.414,.397,.091,.519,cap,21,1.251);
       for(const v of [-1,1])g.vault(x,.701,cz+v*.262,.414,.405,.087,.052,pat(stone),21);
     }
     paving("石拱桥面",0,cz,2.031,.592,y,cap);
     for(const s of [-1,1]){
       const z=cz+s*.266;
       g.wall(0,y,z,2.114,.094,.064,stone,1,.131);
       g.block(0,y+.103,z,2.141,.027,.083,cap,B);
       g.block(0,y-.077,z,2.164,.042,.071,cap,B);
       for(const x of [-.982,0,.982])g.block(x,y+.081,z,.092,.166,.092,pat(stone),B);
       wallTrace([-1.006,y,z],[1.006,y,z],.041);
     }
     // Pier, underpasses and rear waterside walk.
     const lower=[
       ["登船栈桥",-1.797,1.414,.412,1.323],["泊船岸",-1.181,.761,1.625,.421],
       ["西水门",-.514,-.058,.409,1.269],["背潮廊",0,-.856,1.449,.403],
       ["东水门",.514,-.059,.407,1.279],["石阶下",.835,.769,1.054,.411]
     ];
     for(const [name,x,z,l,d] of lower){
       g.block(x,.053,z,l-.012,.245,d-.018,dark,B);
       paving(name,x,z,l,d,lo,tint(stone,cap,.51));
     }
     for(const [x,z] of [[-1.968,1.926],[-1.627,1.926],[-1.976,1.158],[-1.621,1.216],[-1.319,.936],[-.719,.93],[-.693,-1.024],[.685,-1.024],[.357,.913],[1.13,.939]]){
       g.lathe(x,lo,z,[[0,.055],[.026,.061],[.114,.039],[.132,.058],[.163,.054]],dark,B,11);
     }
     rail(g,[-1.975,lo,1.922],[-1.975,lo,.584],7,.129,true);
     rail(g,[-.691,lo,-1.025],[.685,lo,-1.025],8,.143,true);
     rail(g,[.36,lo,.944],[1.309,lo,.944],6,.119,true);
     stair("临海石梯",1.685,.768,.418,.727,lo,mid,"x",9);
     paving("观潮台",2.258,.772,.482,.427,mid);
     g.block(2.258,.366,.772,.473,.721,.409,dark,B);
     stair("转折石梯",2.259,.401,.44,.354,y,mid,"z",8);
     rail(g,[1.315,lo,.967],[2.046,mid,.967],7,.118);
     rail(g,[2.49,mid,.958],[2.49,mid,.566],3,.129);
     rail(g,[2.49,mid,.59],[2.49,y,.178],6,.104);
     rail(g,[2.492,y,.188],[2.492,y,-.876],6,.14);
     rail(g,[2.046,mid,.965],[2.477,mid,.965],3,.121);
     // The stone shield behind the lantern opens towards both ends of
     // the path. Keep the landing free on the south side.
     ashlar(g,1.642,.939,-.469,.672,.465,26,5,stone,pi*.892,pi*.511);
     parapet(g,1.642,y+.052,-.469,.671,12,pi*.546,pi*.81,.119);
     beacon(1.693,y,-.449);
     g.wall(1.496,y,.199,.937,.108,.069,stone,1,.107);
     g.block(1.496,y+.119,.199,.956,.021,.081,cap,B);
     // Reserve the overhanging vine and end post, in addition to the
     // nominal kerb. Leave a person-wide corridor on the tower side.
     g.solid("护墙",1.562,.193,.91,.106,y,.208);
     g.solid("花枝",1.255,.202,.366,.183,y,.344);
     tower(g,-2.144,y,-.574,.301,.773);
     cottage(g,-1.456,y,-.574,.661,.486,.497);
     for(let j=0;j<3;j++){
       const x=-1.693+j*.235;
       g.vault(x,y+.176,-.222,.105,.101,.019,.109,cap,9,y+.357);
     }
     for(let j=0;j<4;j++)g.pole([-1.811+j*.235,y,-.222],[-1.811+j*.235,y+.183,-.222],.022,cap,B);
     g.block(-1.461,y+.375,-.212,.763,.041,.158,"bd5732",T);
     g.solid("柱廊",-1.462,-.241,.726,.103,y,.35);
     g.wall(-1.932,y,.211,1.006,.111,.069,stone,1,.163);
     g.block(-1.932,y+.118,.211,1.045,.021,.088,cap,B);
     cypress(-1.116,-.781,y,1.203);
     cypress(-1.018,-.652,y,.955);
     cypress(-2.349,-.186,y,.547);
     cypress(1.139,-.427,y,.614);
     const flowers=[[-1.948,1.378,.245,.171],[-1.805,1.396,.265,.172],[-1.654,1.285,.291,.198],[-1.512,1.172,.312,.154],[-1.423,1.079,.319,.091],
       [1.197,1.408,.301,.153],[1.367,1.301,.341,.148],[1.204,1.222,.326,.151],[1.129,1.121,.336,.118],[1.036,1.014,.312,.092]];
     for(const [x,h,z,r] of flowers){
       leafTuft(x,h,z,r,.646);
       for(let i=0;i<4;i++)leafTuft(x+r*rand(-.61,.678),h+r*rand(-.53,.563),z+r*rand(.674,.92),r*.39,.689);
     }
     for(const s of [-1,1])for(let i=0;i<9;i++){
       const x=s*rand(1.093,2.459),r=rand(.071,.161);
       leafTuft(x,1.388,-.927,r,i%5===1?.347:0);
     }
     for(const [x,h,z,r] of [[-2.437,1.129,.186,.136],[-1.781,1.012,.239,.138],[-1.383,.79,.429,.19],[-1.828,.697,.345,.128],[-2.42,.317,.438,.148],[-1.116,1.277,.255,.12],
       [1.557,.484,.396,.183],[1.23,.588,.366,.13],[1.788,.99,.308,.101],[2.606,.616,.19,.138],[2.435,.252,.931,.137],[2.32,1.237,-.813,.151],[1.735,.357,1.084,.095]]){
       leafTuft(x,h,z,r,.032);
     }
     // Roll broken white brush marks around headlands and the waterline.
     for(const k of [-1,1])for(let j=0;j<16;j++){
       const x=k*rand(2.59,2.893),z=rand(-1.209,1.226);
       if(w.radius(x,z)<.979)splashFilaments(w,[x,0,z],rand(.064,.239),3,true);
     }
     skiff(-1.168,1.465,-.763);
     g.arc([[-1.621,.312,1.216],[-1.545,.198,1.447],[-1.466,.143,1.774]],.008,"745332",W,5);
     entry(-1.797,1.879,lo);
     place(-1.778,1.299,lo,"小舟","靠岸的小船随着潮水轻轻起伏。");
     place(-.518,-.613,lo,"西水门","穿过第一道拱，向东绕到第二道拱下。");
     place(.516,.469,lo,"东水门","这里能看见上层桥面的背光。");
     place(2.265,.778,mid,"观潮台","海风迎面来，下一段石阶向左折。");
     place(1.703,.06,y,"灯塔","站在白塔下，试着把时间拨到黄昏。");
     place(-1.698,.041,y,"西堡","沿着石桥回看，脚下正是来时的水门。");
     focus(1.697,2.211,-.337,2.163);
   }
   function keep(){
     const forms=form.volumes||[
       {type:"keep",at:[-.83,-.43],size:[.92,1.45,.73],roof:.441},
       {type:"round",at:[-1.896,-.36],size:[.554,1.074,.554],roof:.516},
       {type:"square",at:[-.982,.255],size:[.75,.856,.65],roof:.412}
     ];
     const base=.172,front=.312;
     // The apron and curtain follow an oval island. A narrow crossing reaches
     // the front gallery from planted ground on the right.
     cragFace(-.829,-.261,1.612,1.14,.259,-.031,"97918a","joint",1,1.15);
     for(let j=0;j<34;j++){
       const r=rand(.123,.316),a=TAU*j/34;
       cragFace(-.84+1.434*cos(a),-.248+.92*sin(a),r,.639*r,rand(.056,.247),-.093,pick(["837675","95867d","797676","837867"]),"joint",.965,.591);
     }
     g.block(-.879,.435,-.324,2.242,.806,1.155,dark,B);
     g.wall(-1.294,.149,.022,1.737,.831,.157,stone,10,.176);
     const western=g.sub(-1.861,0,.144);
     western.wall(0,.148,0,.779,.885,.157,stone,11,.133);
     western.wall(0,.117,.102,.805,.11,.092,dark,2,.131);
     western.block(0,1.016,.101,.804,.059,.06,cap,B);
     for(const u of [-.293,-.15,.001,.153,.295]){
       western.block(u,.891,.099,.055,.102,.023,"594738",B);
       western.block(u,.879,.116,.014,.138,.024,frame,W);
       western.block(u,.864,.118,.082,.016,.024,frame,W);
       western.block(u,.281,.1,.019,.074,.04,"413e43",B);
     }
     western.block(-.182,.556,.101,.109,.169,.031,tint(stone,"ded5bb",.33),B);
     western.block(-.182,.554,.12,.056,.112,.024,coal,B);
     western.vault(-.182,.598,.126,.037,.039,.021,.047,cap,7);
     for(let j=0;j<8;j++)western.block(-.361,.211+.102*j,.102,.067+(j%2)*.053,.091,.068,pat(cap),B);
     g.wall(-.31,.146,-.304,1.741,.784,.383,tone(stone,.987),9,.273);
     g.wall(-.413,.146,-.872,1.769,.707,.226,dark,8,.13);
     g.wall(-1.636,.166,-.111,.617,.657,.381,stone,8,.257);
     // Make four hipped roof surfaces. Each course overlaps the one below
     // and the base of every corner hip bears on its own stone cornice.
     function hipped(o,width,depth,h,c,dormers=false){
       const X=width*.5+.069,D=depth*.5+.07;
       const A=max(.013,X-D),E=max(.013,D-X);
       const rings=[[-X,D],[X,D],[X,-D],[-X,-D]],ridge=[[-A,E],[A,E],[A,-E],[-A,-E]];
       for(let j=0;j<4;j++){
         const point=(s,t,l=0)=>{
           const k=(j+1)%4,start=mix(rings[j][0],rings[k][0],s),end=mix(ridge[j][0],ridge[k][0],s);
           return [mix(start,end,t),h*t+l-.02*sin(t*pi),mix(mix(rings[j][1],rings[k][1],s),mix(ridge[j][1],ridge[k][1],s),t)];
         };
         const n=max(5,Math.round(h/.039));
         for(let i=0;i<n;i++){
           const t=i/n,u=(i+1)/n+.006;
           const front=[point(0,t),point(1,t),point(1,u,.004),point(0,u,.004)];
           o.prism(front,front.map(p=>shift(p,0,-.018,0)),pat(c,.076),T);
         }
         for(let k=0;k<=12;k++)o.pole(point(k/12,0,.001),point(k/12,.931,.004),.0046,pat(c,.14),T,5,.0022);
         o.pole(point(0,0),point(0,1),.014,tone(c,.795),T,7);
         o.beam(point(0,0),point(1,0),.036,.05,"5b4034");
       }
       o.block(0,h-.012,0,2*A+.028,.043,2*E+.014,tone(c,.834),T);
       o.pole([0,h,0],[0,h+.073,0],.007,iron,W);
       o.oval(0,h+.055,0,.016,.021,.016,brass,W,9);
       if(dormers)for(const i of [-1,1]){
         o.block(i*X*.433,h*.249,D*.648,.093,.111,.072,tone(stone,.841),B);
         o.block(i*X*.433,h*.246,D*.658+.037,.042,.069,.008,coal,B);
         o.block(i*X*.433,h*.316,D*.648,.133,.036,.121,c,T);
       }
     }
     const brass="be9e56";
     for(const [j,v] of forms.entries()){
       const [x,z]=v.at,[l,h,d]=v.size,r=l/2,c=tint(stone,"877b79",rand(.01,.237));
       const o=g.sub(x,base,z,(v.angle||0)*pi/180),slate=v.type==="keep",roof=slate?"6c6971":tint(accent,"645352",.153*(j%4));
       cragFace(x,z,l*.652,d*.623,base+.047,-.036,"918779","joint",1.02,.688);
       if(v.type==="round"){
         ashlar(o,0,-.076,0,r,h+.08,17,rows,c,TAU,0,.032);
         windows(o,0,h*.668,0,r+.012,7,.093,.032);
         for(let i=0;i<16;i++){
           const a=TAU*i/16;
           o.block((r+.014)*sin(a),h-.096,(r+.014)*cos(a),.037,.093,.052,"746459",B,a);
         }
         o.lathe(0,h-.067,0,[[0,r-.002],[.026,r+.036],[.087,r+.047]],cap,B,23);
         o.lathe(0,h,0,[[0,r+.089],[.038,r+.068],[v.roof,.019]],roof,T,31);
         for(let i=0;i<14;i++){
           const a=TAU*i/14;
           o.pole([(r+.072)*sin(a),h+.026,(r+.072)*cos(a)],[.018*sin(a),h+v.roof,.018*cos(a)],.011,tone(roof,.823),T,6,.004);
         }
         o.pole([0,h+v.roof-.012,0],[0,h+v.roof+.112,0],.008,iron,W);
         o.solid("圆角塔",0,0,l+.062,d+.062,-.053,h,true);
         continue;
       }
       const body=slate?tone(c,.873):c;
       o.block(0,(h-.074)*.5,0,l,h+.074,d,body,B);
       for(let i=0;i<4;i++){
         const a=i*pi/2,b=i%2?d:l,e=(i%2?l:d)/2;
         const f=o.sub(sin(a)*e,0,cos(a)*e,a),sq=v.type==="square",wide=v.type==="flank";
         f.wall(0,-.027,0,b,h+.025,.042,body,rows,rand(.106,.18));
         f.block(0,h-.053,.021,b+.077,.092,.096,tint(cap,stone,.319),B);
         for(const k of [-1,1])f.block(k*b*.481,h*.472,.009,.042,h*.956,.061,pat(c,.03),B);
         if(!slate){
           const n=max(4,Math.round(b/.096));
           for(let q=0;q<n;q++){
             const u=b*((q+.5)/n-.5);
             f.block(u,h-.132,.043,.039,.119,.043,tone(body,.78),B);
             f.block(u,h-.111,.057,.044,.067,.047,tone(body,1.06),B);
           }
         }
         for(const t of slate?[.53,.912]:[.366,.718]){
           const n=wide?4:sq?2:3;
           for(let k=0;k<n;k++){
             if(!slate&&t<.5&&k%2)continue;
             const u=(k-(n-1)/2)*b*.188;
             const ww=slate?.034:sq?.021:.027,hh=slate?.048:.069;
             f.block(u,t*h,.024,ww+.022,hh+.026,.023,tone(c,1.09),B);
             f.block(u,t*h,.041,ww,hh,.017,coal,B);
             if(t>.5&&j%3===1)f.block(u,t*h,.052,ww*.57,hh*.72,.003,"cc9752",mat.lantern);
           }
         }
         if(sq&&i===0){
           f.vault(0,h*.706,.072,.129,.131,.032,.077,tone(c,.747),11);
           f.block(0,h*.748,.036,.204,.121,.018,"504947",B);
           for(const t of [-.077,0,.077])f.block(t,h*.764,.054,.016,.121,.023,frame);
         }
       }
       hipped(o.sub(0,h+.008,0),l,d,v.roof,roof,j===0);
       if(slate){
         const y=h+v.roof;
         o.pole([0,y,0],[0,y+.421,0],.007,"674839",W,7);
         for(let i=0;i<13;i++){
           const p=(t,H)=>[.228*t,H+.015*sin(t*8)-.033*t,.032*sin(6*t)];
           const a=i/13,b=(i+1)/13,u=y+.373;
           o.face([p(a,u-.139),p(b,u-.139),p(b,u),p(a,u)],"ac412f",cloth);
         }

       }
       o.solid("石塔",0,0,l,d,-.074,h);
     }
     const A=-.589,Q=1.218,d=.537;
     const portal=g.sub(-.672,0,d,pi/2);
     portal.vault(0,.638,.018,.139,.146,.047,.271,stone,13,.965);
     for(const v of [-1,1])portal.wall(v*.238,0,.015,.196,.974,.266,stone,9,.136);
     portal.block(0,.517,-.114,.274,.472,.036,frame,W);
     portal.block(0,.857,.155,.729,.081,.104,cap,B);
     hipped(g.sub(-.698,.953,d-.033),.41,.548,.228,accent);
     for(const k of [0,1,2])g.block(-.82+.143*k,.413,.912,.034,.093,.022,"543d34",B);
     const len=Q-A;
     for(const s of [-1,1]){
       g.block((A+Q)/2,front-.068,d+.195*s,len+.083,.1,.082,frame);
       for(let i=0;i<=8;i++){
         const u=mix(A,Q,i/8),v=d+s*.192;
         g.block(u,.164,v,.067,.347,.076,"71614e");
         g.block(u,.582,v,.037,.547,.032,"543a2a");
         g.beam([u,.679,v],[u+.111,.838,v],.039,.032,frame);
       }
       g.block((A+Q)/2,.487,d+.19*s,len+.02,.039,.034,frame);
       g.block((A+Q)/2,.822,d+.19*s,len+.074,.072,.071,frame);
     }
     g.sub((A+Q)/2,0,d,pi/2).plank(0,front,0,.463,len,.061,tint(frame,cream,.261),24);
     floorPath("湖上木廊",(A+Q)/2,d,len,.38,front);
     part("廊桥屋面",(v,p)=>p&&p.p[0]>.03&&p.p[2]>.121,m=>hipped(group(m,[(A+Q)/2,.85,d]),len+.043,.384,.151,"946348"));
     g.wall(1.526,.014,.883,1.183,.314,.214,stone,4,.194);
     g.wall(1.046,.012,.11,.364,.338,1.136,stone,3,.124);
     g.wall(1.636,.033,.958,.622,.304,.242,stone,3,.145);
     paving("树下岸台",1.41,.534,.67,.423,.355,cap);
     for(let i=0;i<29;i++){
       const a=i/28*3.83-1.19,x=1.892+.768*cos(a),z=.654+.902*sin(a);
       if(z<.673&&x<1.26)continue;
       const r=rand(.088,.28);
       cragFace(x,z,1.222*r,r,rand(.11,.259),-.066,pick(["76695d","978679","a19b88","807765"]),"clast",.981,.631);
     }
     for(const [x,z,r] of [[1.675,.732,.191],[2.39,.243,.22],[2.137,-.828,.187],[1.064,-.201,.138],[1.796,.99,.18],[2.494,-.433,.164],[2.327,.788,.169]]){
       const y=w.y(x,z);
       if(y>.159)leafTuft(x,y,z,r,0,"6f8031");
     }
     for(let j=0;j<26;j++){
       const u=rand(1.342,2.634),v=rand(.926,1.504),r=rand(.088,.239);
       if(w.radius(u,v)>.941||hypot((u-2.254)/.671,(v-1.069)/.933)<.693)continue;
       cragFace(u,v,r,.831*r,1.126*r,-.026,pick(["837979","937e64","777474"]),"joint",.966,.611);
       if(j%5===1)leafTuft(u,r,v,.138,0);
     }
     entry(1.499,d,.355);place(.531,d,front,"桥心","从屋檐下看水中倒影。");focus(.316,.785,.278,2.112);
   }
   if(port)island();else keep();
 }
 return {make};
})();
