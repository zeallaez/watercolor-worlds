"use strict";
// Each space starts with its load path. Openings are left between actual
// timbers, masonry, snow courses or lattice. Furnishings then reserve their
// own part of the floor so that the same room can be used as a walking level.
const InteriorStudy=(()=>{
 const pi=Math.PI,W=mat.wood,B=mat.stonework,L=mat.lantern,C=mat.cloth,S=mat.snow,
       metal="43404a",brass="d9a04a",coal="493735",cream="ecd6a1",red="963c2e",blue="336c71";
 function make(kit){
   const {w,form,plan,base:g,frame,stone,accent,rand,pat,part,group,place,entry,floorPath,focus,wallTrace}=kit;
   const kind=form.kind,bays=form.bays||5,rows=form.courses||10;
   const paint=["542e2a","925942","dd9747",accent,blue,cream],pick=a=>w.pick(a);
   const wallAngle=[0,pi/2,-pi/2,pi];
   // All four elevations exist. Remove only the foreground ones, in pairs
   // when viewed from a corner. Stumps and the cut edge of the floor remain.
   function room(x,z,y,mode,panel){
     const timber=mode==="timber",depth=timber?.16:.132;
     g.block(0,-.053,0,2*x+.2,.265,2*z+.2,tone(stone,.71),B);
     if(timber)g.plank(0,.088,0,2*x+.14,2*z+.14,.092,tint(stone,frame,.5),rows+6,W,true);
     else paving(g,0,.088,0,2*x+.11,2*z+.11,rows,stone);
     for(let i=0;i<4;i++){
       const r=wallAngle[i],side=i===1||i===2,b=side?z:x,d=side?x:z;
       const origin=[-d*sin(r),0,-d*cos(r)],f=group(w.solid,origin,r);
       f.block(0,.116,0,b*2+.08,.082,depth+.038,frame,timber?W:B);
       wallTrace(f.P(-b,0,0),f.P(b,0,0),depth);
       part("围护"+i,v=>v[0]*sin(r)+v[2]*cos(r)<-.115,m=>panel(group(m,origin,r),i,b,y,depth));
     }
     floorPath("屋内",0,0,2*x-.25,2*z-.25,.088);
   }
   function paving(o,x,y,z,width,depth,n,color){
     const h=depth/n;
     for(let row=0;row<n;row++){
       let left=-width/2;
       for(let i=0;i<36&&left<width/2-.004;i++){
         const next=left+1.48*h*(i===0&&row%2?.52:rand(.921,1.04)),right=width/2-next<h*.53?width/2:next;
         o.block(x+(left+right)/2,y-.043,z-depth/2+(row+.5)*h,right-left-.006,.086,h-.005,pat(color,.052),B);
         left=right;
       }
     }
   }
   function opening(o,x,bottom,w,h,depth,style="plain",columns=3,n=3){
     const a=o.sub(x,bottom,.006),carved=style==="carved",lacquer=carved?tint(frame,red,.24):tone(frame,.886);
     if(columns>1)a.aperture(0,h/2,0,w,h,columns,n);
     const ledge=depth*.5+.044;
     for(const q of [-1,1]){
       a.block(w*q/2,h/2,0,.07,h+.116,depth+.052,lacquer);
       a.block(0,(1+q)*h/2,0,w+.155,.069,depth+(q<0?.16:.082),lacquer);
       if(carved)a.block(w*q/2,h/2,ledge,.014,h+.096,.019,brass);
     }
     for(let j=1;j<columns;j++)a.block(w*(j/columns-.5),h/2,.002,.024,h,.039,frame);
     for(let i=1;i<n;i++)a.block(0,h*i/n,.002,w,.022,.044,frame);
     if(style==="paper")for(let j=0;j<columns;j++)for(let i=0;i<n;i++){
       const x=w*((j+.5)/columns-.5),y=h*(i+.5)/n;
       if((i+j)%5===1)a.block(x,y,-.026,w/columns-.012,h/n-.014,.011,pat("ffefc1",.017),mat.paper);
     }
     if(carved)border(a,0,h+.078,ledge,w+.21,.139,7);
   }
   function border(o,x,y,z,w,h,n=7){
     o.block(x,y,z,w,h,.03,blue);
     for(const s of [-1,1])o.block(x,y+s*h*.453,z+.019,w,.012,.016,brass);
     for(let i=0;i<n;i++){
       const u=x+w*((i+.5)/n-.5),b=min(w/n,h)*.31;
       o.arc([[u-b,y,z+.021],[u,y+b,z+.021],[u+b,y,z+.021],[u,y-b,z+.021],[u-b,y,z+.021]],.0095,i%2?cream:brass,W,4);
       o.block(u,y,z+.022,b*.55,b*.54,.011,accent);
     }
   }
   function carpet(o,x,y,z,w,d,pattern=accent){
     o.block(x,y,z,w,.024,d,pattern,C);
     const stops=[cream,"883530","e5ad5b","4c5965",pattern];
     for(let i=0;i<5;i++)o.block(x,y+.014+i*.0014,z,w-.064*(i+1),.006,d-.064*(i+1),stops[i],C);
     for(const v of [-1,1]){
       for(let j=0;j<=26;j++){
         const u=x+(j/26-.5)*(w-.057);
         o.pole([u,y,z+v*d*.493],[u+.009,y-.007,z+v*(d/2+rand(.025,.061))],.0064,j%4?cream:frame,C,4);
       }
       for(let i=0;i<9;i++)o.block(x+v*(w*.5-.114),y+.023,z+d*(i-4)/11,.057,.006,.055,cream,C,.79);
     }
     const l=w>d?3:2,b=d>w?3:2;
     for(let j=0;j<b;j++)for(let i=0;i<l;i++){
       const a=x+(w-.46)*((i+.5)/l-.5),t=z+(d-.38)*((j+.5)/b-.5),r=.359*min((w-.29)/l,(d-.26)/b);
       for(let k=0;k<4;k++)o.block(a,y+.025+.002*k,t,r*(1-.201*k),.006,r*(1-.201*k),[brass,red,blue,cream][k],C,.7854);
     }
   }
   function bench(o,x,z,b,h,d,legs=true,shade=frame,name="长凳"){
     o.plank(x,h,z,b,d,.066,shade,max(1,Math.round(d/.143)));
     for(const end of [-1,1]){
       const u=x+end*b*.393;
       if(legs){
         for(const side of [-1,1])o.beam([u+end*.037,.083,z+side*(d*.34+.036)],[u,h-.046,z+side*d*.31],.063,.063,tone(shade,.846));
         o.block(u,.094+h*.25,z,.056,.048,d*.85,shade);
       }else o.block(u,(.088+h)*.5,z,.104,h-.115,d*.72,shade);
     }
     o.block(x,h*.47+.09,z,b*.852,.064,.048,shade);
     o.solid(name,x,z,b,d,.08,h);
   }
   // Wick, tongue and plume use the same local axes as the vessel.
   // The artist may scale a room without moving the flame off its holder.
   function breath(o,x,y,z,height,radius,phase=0,smoke=false){
     if(!smoke&&form.light===0)return;
     const a=w.actor(o.P(x,y,z));
     a.glaze=true;
     const p=(.061+phase*.61803399)%1;
     surface(a.mesh,smoke?7:10,smoke?20:11,(s,t)=>{
       const theta=TAU*s;
       const r=radius*(smoke?.28+1.269*t:(.371+1.314*sin(2.19*pi*t*.5))*Math.pow(1-t,1.02)+.012);
       const d=r*(1.+.137*sin(theta*3.+phase-2.89*t));
       const twist=(smoke?.04:.086)*height*t*t*sin(p*16.+3.4*t);
       return {p:[d*cos(theta)+twist,t*height,d*.836*sin(theta)],
         n:normalize([cos(theta),smoke?-.066:.31*t-.141,sin(theta)]),
         c:[1,.33+.622*p,p],aux:t,flex:height};
     },smoke?mat.vapour:mat.flame,true);
   }
   function tea(o,x,y,z,s=1,tea=true){
     const a=o.sub(x,y,z);
     a.lathe(0,0,0,[[0,.034*s],[.009*s,.041*s],[.035*s,.062*s],[.074*s,.071*s],[.081*s,.069*s],[.082*s,.052*s]],tea?"f0dfc3":brass,mat.tile,14);
     a.oval(0,.081*s,0,.053*s,.005*s,.053*s,tea?"864e31":"784147",B,12);
   }
   function pot(o,x,y,z,s=1){
     const a=o.sub(x,y,z);
     a.lathe(0,0,0,[[0,.081*s],[.034*s,.111*s],[.137*s,.122*s],[.186*s,.088*s],[.196*s,.059*s],[.218*s,.077*s],[.241*s,.024*s],[.263*s,.033*s]],brass,mat.tile,21);
     if(kind!=="hall")breath(a,.223*s,.196*s,0,.319*s,.028*s,2.654,true);
     a.arc([[.071*s,.061*s,0],[.153*s,.107*s,0],[.18*s,.184*s,0],[.223*s,.196*s,0]],[.052*s,.029*s,.022*s,.03*s],"bd8036",B,10);
     a.arc(Array.from({length:13},(_,i)=>[s*(-.084-.10*sin(pi*i/12)),s*(.133+.086*cos(pi*i/12)),0]),.013*s,coal,W,6);
   }
   function lantern(o,x,y,z,s=1,hook=0){
     const a=o.sub(x,y,z);
     if(hook)a.pole([0,.25*s,0],[0,hook,0],.009,coal,W,6);
     a.lathe(0,0,0,[[0,.089*s],[.024*s,.107*s],[.052*s,.074*s]],metal,B,14);
     a.oval(0,.132*s,0,.07*s,.098*s,.07*s,"ffb348",L,12);
     for(const v of [-1,1])a.pole([v*.079*s,.026*s,0],[v*.079*s,.214*s,0],.008*s,coal);
     a.lathe(0,.208*s,0,[[0,.094*s],[.041*s,.054*s],[.064*s,.045*s]],"a17037",B,14);
     a.arc(Array.from({length:11},(_,j)=>[.067*s*cos(pi*j/10),(.253+.078*sin(pi*j/10))*s,0]),.007*s,metal,W,6);
     a.lamp(0,.135*s,0,1.23*s,.554*s);
   }
   function ironStove(o,x,z,h,top,s=1,round=false){
     const a=o.sub(x,h,z),b=.27*s;
     a.block(0,0,0,.8*s,.057,.71*s,"7e6760",B);
     if(round)a.lathe(0,.038,0,[[0,.183*s],[.099*s,.187*s],[.128*s,.251*s],[.476*s,.224*s],[.491*s,.244*s],[.548*s,.224*s]],metal,B,24);
     else{
       for(const i of [-1,1])for(const j of [-1,1])a.block(i*b*.76,.122*s,j*b*.72,.069*s,.227*s,.067*s,coal,B);
       a.block(0,.353*s,0,b*1.91,.391*s,b*1.81,metal,B);
       a.block(0,.14*s,0,b*2.12,.051*s,b*2.12,coal,B);
     }
     a.block(0,.294*s,b*.875,.317*s,.244*s,.055,coal,B);
     a.block(0,.29*s,b*.95+.016,.229*s,.151*s,.038,"e78534",L);
     for(let j=-2;j<=2;j++)a.block(.038*j*s,.29*s,b*.95+.04,.019*s,.168*s,.021,metal,B);
     a.lamp(0,.281*s,.37*s,1.06*s,.25*s);
     a.lathe(0,.525*s,0,[[0,b*1.11],[.034*s,b*1.1],[.066*s,.112*s],[.128*s,.082*s],[top-h-.532*s,.077*s],[top-h-.48*s,.093*s]],"48404a",B,16);
     for(let y=.641*s;y<top-h;y+=.49)a.pole([0,y,0],[0,y+.026,0],.088*s,coal,B,15);
     a.solid("铁炉",0,0,.66*s,.68*s,.02,top);
   }
   function chest(o,x,z,w,h,d,col=frame,style="brass",y=.09){
     const a=o.sub(x,y,z);
     a.block(0,h/2,0,w,h,d,col);
     for(const j of [0,h])a.block(0,j,0,w+.039,.048,d+.031,tone(col,.8));
     for(let i of [-1,1]){
       a.block(i*w*.469,h/2,d/2,.038,h,.036,style==="paint"?brass:metal);
       const u=i*w*.227;
       if(style==="paint"){
         a.block(u,h*.5,d/2,w*.417,h*.791,.035,accent);
         a.block(u,h*.5,d/2+.021,w*.356,h*.677,.023,tint(col,cream,.26));
         a.oval(u,h*.49,d/2+.037,w*.139,h*.224,.013,blue,B,12);
         for(let j=0;j<8;j++)a.oval(u+.066*cos(j*TAU/8),h*.49+.054*sin(j*TAU/8),d/2+.058,.026,.025,.008,brass,B,7);
         a.oval(u,h*.49,d/2+.065,.039,.034,.012,red,B,9);
       }else{
         for(let j=0;j<2;j++){
           a.block(u,(j+.5)*h*.5,d/2,w*.433,h*.442,.023,pat(col,.09));
           a.oval(u,(j+.55)*h*.5,d/2+.025,.029,.027,.015,brass,B,8);
         }
       }
     }
     if(style==="paint")border(a,0,h*.91,d/2+.034,w*.97,.092,7);
     a.solid("立柜",0,0,w,d,0,h+.046);
   }
   function quilt(o,x,y,z,l,d,c,checked=false){
     const a=o.sub(x,y,z);
     a.oval(0,.015,0,l*.55,.097,d*.544,tint(c,cream,.28),C,16);
     const p=(u,v)=>{
       const edge=max(0,v-.836)/.164;
       return [l*(u-.5),.089+.033*sin(pi*v)+.021*sin(18*u+v)*(.31+v)+.004*sin(63*u+v)-edge*.229,d*(min(.847,v)-.38)+.027*sin(2.5*edge)];
     };
     surface(a.m,30,20,(u,v)=>({p:a.P(...p(u,v)),c:tone(c,.916+.112*sin(u*26+v*1.21))}),C);
     for(let i=0;i<14;i++){
       const u=(i+.5)/14;
       a.arc(Array.from({length:25},(_,j)=>shift(p(u,j/24),0,.004,.004)),i%3?.005:.011,i%4===0?cream:tint(c,blue,.61),C,4);
     }
     if(checked)for(let i=0;i<9;i++)a.arc(Array.from({length:23},(_,j)=>shift(p(j/22,(i+.5)/9),0,.005,.004)),.008,i%3?coal:cream,C,4);
   }
   function bunks(o,l,depth,double=true){
     const high=double?[.572,1.343]:[.431];
     for(const x of [-1,1])for(const z of [-1,1])o.block(x*l*.48,high.at(-1)*.5+.18,z*depth*.447,.09,high.at(-1)+.286,.09,frame);
     high.forEach((y,i)=>{
       o.plank(0,y,0,l,depth,.092,tint(frame,"ffcd87",.21),5);
       o.block(0,y+.051,0,l*.96,.116,depth*.934,"e1bf90",C);
       quilt(o,.136,y+.084,0,l*.78,depth, i?tint(accent,coal,.2):accent,!i||kind==="cabin");
       o.oval(-l*.358,y+.173,0,l*.123,.092,depth*.381,"eddbba",C,15);
       for(const j of [-1,1])o.block(0,y-.031,j*depth*.478,l,.124,.072,tone(frame,1.133));
     });
     o.solid("卧铺",0,0,l,depth,.08,high.at(-1)+.254);
   }
   function roof(x,z,y,rise,color,slate=false){
     const pitch=rise/x;
     for(const s of [-1,1])part("屋坡"+s,v=>v[0]*s>-.217||v[1]>.73,m=>{
       const o=group(m);
       const along=u=>[s*(x+.16)*u,y+rise+.072-u*(x+.16)*pitch];
       const boards=slate?13:10;
       for(let j=0;j<boards;j++){
         const [u,h]=along(j/boards),[b,lo]=along((j+1)/boards);
         o.beam([u,h,0],[b,lo,0],2*z+.304,.075,pat(color,.092),slate?mat.tile:W);
         if(slate)for(let a=0;a<14;a++){
           const t=(a-6.5+((j%2)*.34))*(z+.143)*2/14;
           o.beam([u,h+.059,t],[b,lo+.035,t],2*(z+.146)/14-.004,.036,pat(color,.11),mat.tile);
         }
       }
       for(let j=0;j<=bays;j++){
         const t=(j/bays-.5)*z*2;
         o.beam([0,y+rise,t],[s*(x+.16),y-.16*pitch,t],.112,.127,tint(frame,"cd8b4d",.23));
       }
       o.block(s*x,y-.031,0,.151,.144,z*2+.266,frame);
     });
     part("屋脊",v=>v[1]>.68,m=>group(m).pole([0,y+rise,-z-.14],[0,y+rise,z+.151],.066,frame,W,8));
   }
   function gable(o,b,y,rise,side=true,fill=true){
     o.block(0,y,0,b*2+.22,.132,.144,frame);
     if(fill)for(let j=0;j<8;j++)o.block(0,y+(j+.5)*rise/8,-.056,2*b*(1-(j+.4)/8),rise/8-.003,.094,pat(stone));
     o.block(0,y+rise/2,.052,.096,rise,.132,frame);
     for(const k of [-1,1]){
       o.beam([k*(b+.175),y-.076,0],[0,y+rise+.048,0],.145,.142,tone(frame,1.046));
       if(side)o.beam([k*b*.64,y,.049],[0,y+rise*.856,.049],.118,.085,frame);
     }
   }
   function woodPanel(o,i,b,h,d,antarctic){
     const door=i===3,win=door?[[-.014,.42,.08,1.72]]:
       i===0?(antarctic?[[-1.221,.389,.91,1.822],[.091,.394,.91,1.822]]:[[.657,.512,.975,1.896]]):
       i===(antarctic?1:2)?[[.075,.52,1,1.789]]:[];
     const layers=rows+3;
     function beam(x0,x1,j,lo,hi){
       if(x1-x0<.012)return;
       const y=(lo+hi)*.5,c=pat(frame,.136);
       if(antarctic)o.block((x0+x1)/2,y,0,x1-x0,hi-lo-.002,d,c);
       else{
         const r=(hi-lo)*.546;
         o.pole([x0,y,0],[x1,y,0],r,c,W,11);
         for(const [x,s] of [[x0,-1],[x1,1]]){
           o.pole([x,y,0],[x+s*.004,y,0],r*.874,"c59358",W,11);
           if(abs(x)>b-.06)o.pole([x+s*.004,y,0],[x+s*.007,y,0],r*.514,"b68250",W,9);
         }
       }
     }
     for(let j=0;j<layers;j++){
       const dh=(h-.103)/layers,lo=.103+j*dh,hi=lo+dh;
       const extension=antarctic?0:(j+i)%2?.157:.09;
       let left=-b-extension;
       for(const [x,r,y0,y1] of win)if(hi>y0+.037&&lo<y1-.037){
         beam(left,x-r,j,lo,hi);left=x+r;
       }
       beam(left,b+extension,j,lo,hi);
     }
     for(const [x,r,y0,y1] of win)opening(o,x,y0,2*r,y1-y0,d,"plain",door?1:2,door?1:2);
     if(i===0||door)gable(o,b,h,antarctic?.73:.925);
     else o.block(0,h,0,b*2+.16,.147,.181,frame);
     if(antarctic)for(const u of [-b+.044,b-.044])o.block(u,h*.5,.088,.094,h,.117,"7b4934");
   }
   function lodge(polar){
     const x=2.01,z=1.649,y=2.259;
     room(x,z,y,"timber",(o,i,b,h,d)=>woodPanel(o,i,b,h,d,polar));
     roof(x,z,y,polar?.73:.925,polar?"a58974":"876652");
     part("拉梁",v=>v[1]>.58,m=>gable(group(m,[0,0,-.491]),x,y,polar?.73:.925,false,false));
     for(let j=0;j<46;j++){
       const a=TAU*j/46,X=cos(a),Z=sin(a),s=min((x+.146)/max(.01,abs(X)),(z+.152)/max(.01,abs(Z)));
       if(!polar&&j%3>0)continue;
       const r=rand(.146,.293),p=[X*s,rand(-.096,-.031),Z*s];
       crag(w,w.solid,p,[r,.58*r,.72*r],polar?"e8eff5":"ad9069",{m:polar?S:mat.rock,sides:9,rows:6,rough:.194});
       if(!polar)for(let i=0;i<12;i++){
         const k=rand(0,TAU);
         blade(w.solid,p,shift(p,.168*cos(k),rand(.112,.285),.168*sin(k)),.02,pat("948453"),.066,k,.215);
       }
     }
     if(polar){
       bunks(g.sub(1.455,.018,-.404,-pi/2),2.16,.865);
       chest(g,-.614,-1.258,2.46,.617,.558,"61504a","brass");
       chest(g.sub(-1.59,0,-.031,pi/2),0,0,1.677,.776,.487,tint(frame,stone,.331),"brass");
       for(const v of [-.902,.713])for(const t of [-1.805,-1.433])g.block(t,1.086,v,.049,.469,.042,"854b2f");
       for(const h of [.91,1.294]){
         g.block(-1.614,h,-.095,.483,.059,1.681,"9a6949");
         for(let j=0;j<9;j++){
           const z=-.813+j*.181,r=rand(.05,.075),t=rand(.149,.21);
           g.lathe(-1.54,h+.03,z,[[0,r],[t,r],[t+.033,r*.488],[t+.093,r*.47],[t+.101,r*.64,cream]],pick(["664032","86421e","405962","7e5426"]),mat.tile,12);
           g.block(-1.54+r,h+.133,z,.008,.085,r*1.138,pat("efd8ab"),C);
         }
       }
       for(const a of [-1.204,-.297,.123]){
         const o=g.sub(a,.741,-1.182);
         o.block(0,0,0,.301,.076,.199,"8b5733");o.pole([0,0,0],[0,.33,0],.019,brass);
         o.pole([0,.317,-.036],[0,.317,.012],.107,brass,B,22);
         o.pole([0,.317,.012],[0,.317,.016],.088,cream,B,22);
         o.pole([0,.317,.022],[.03,.39,.022],.006,coal);
         for(let j=0;j<12;j++)o.pole([.079*cos(j*TAU/12),.317+.079*sin(j*TAU/12),.02],[.063*cos(j*TAU/12),.317+.063*sin(j*TAU/12),.02],.004,metal);
       }
       const f=g.sub(-.203,0,.195,.054);
       bench(f,0,0,1.782,.814,.924,true,"ab7648","航图桌");
       f.block(-.114,.822,.033,1.172,.014,.746,"f1dab2",mat.paper,.088);
       for(let j=0;j<6;j++)f.arc(Array.from({length:21},(_,i)=>[-.57+i*.048,.833,.052*j-.151+.033*sin(i*.65+j*.352)+.006*cos(i*3.211+j)]),.0045,"906c52",W,4);
       f.pole([-.71,.873,-.312],[-.694,.873,.341],.051,cream,mat.paper,11);
       f.pole([.014,.839,.342],[.324,.839,.214],.011,"684642");
       lantern(f,.641,.826,-.24,1.064);tea(f,.588,.817,.137);
       bench(f,-.162,.727,1.234,.421,.28,false);
       lantern(g,-.571,1.79,-.633,1.387,.961);
       place(.723,-.816,.088,"海图","一边是工作台，一边是卧铺。");focus(-.061,.972,.195,2.693);
       entry(.656,1.345,.093);
     }else{
       bunks(g.sub(-1.441,0,-.266,pi/2),2.429,.884);
       ironStove(g,1.432,-.939,.101,3.084,1.231);
       for(let j=0;j<3;j++)for(let k=0;k<4-j;k++){
         const u=1.59+.151*(k-1.5+j*.5),y=.203+j*.134;
         g.pole([u,y,-.216],[u,y,.256],.079,pat(frame),W,10);
         g.pole([u,y,.256],[u,y,.26],.068,pat("dca66a"),W,10);
       }
       g.solid("干柴",1.59,0,.69,.533);
       const f=g.sub(.127,0,-.04,-.116);
       bench(f,0,0,1.336,.704,.747,true,"aa7142","木桌");
       bench(f,.09,.625,.907,.429,.291,false,"946243");
       bench(f,-.897,.014,.347,.397,.352,true);
       f.lathe(.19,.704,-.164,[[0,.113],[.116,.156],[.132,.147],[.134,.13,cream]],"ab7041",mat.tile,19);
       pot(f,-.382,.713,-.162,.937);tea(f,.262,.707,.141);tea(f,-.141,.707,.182);
       lantern(g,-.391,1.182,-1.382,1.416,1.154);
       g.lamp(.574,1.374,-1.581,1.866,0);
       g.block(-.391,1.734,-1.404,.117,.097,.44,frame);
       place(.925,-.276,.088,"炉边","柴垛前的地板保留一条窄路。");focus(.614,.656,-.472,2.991);entry(-.537,1.344,.091);
     }
   }
   // Snow courses lean inward with decreasing radius. Each block has an
   // inner and outer shell plus jambs, so a cut exposes real thickness.
   function polarHouse(){
     const radius=1.844,high=2.237,n=max(8,Math.round(rows*1.085));
     g.pole([0,-.16,0],[0,.094,0],radius+.164,"ccdaeb",S,72);
     plan.limit=[...kit.span.slice(0,1).map(v=>v*radius),kit.span[2]*radius];
     floorPath("雪台",0,0,2*radius,2*radius,.094);
     const door=.427;
     for(let j=0;j<n;j++){
       const levels=k=>(j+k)*1.526/n;
       const count=max(6,Math.round(TAU*radius*cos(levels(.5))/.534));
       const start=(j%2)*.42;
       for(let i=0;i<count;i++){
         const t=(i+start)*TAU/count,u=TAU/count,a=t+u/2;
         const xx=sin(a),zz=cos(a),da=Math.atan2(sin(a+door),cos(a+door));
         if(j<Math.ceil(n*.219)&&abs(da)<.317)continue;
         const toneA=pat(tint("b8cfec","f9f6f1",.27+.41*j/n+.21*cos(3*a)),.038);
         w.snowSet??={};
         const salt=rand(.183,.208);
         const blockPoint=(h,b,r)=>[(radius+r)*cos(h)*sin(b),.073+(high+r)*sin(h),(radius+r)*cos(h)*cos(b)];
         // An inner arc joint closes the chord error when courses use
         // different counts. The cut is vertical even near the crown.
         const slices=max(2,Math.ceil(96/count));
         for(let k=0;k<slices;k++){
           const a0=t+u*k/slices,a1=t+u*(k+1)/slices,mid=(a0+a1)*.5;
           const vertical=j/n>.316?24:0;
           const sector= Math.floor((mid%TAU)/(TAU/24))+vertical,theta=(sector+.5)*TAU/24;
           if(!w.snowSet[sector])w.snowSet[sector]=part("雪砖"+sector,v=>(v[1]>.738?vertical>0:v[0]*sin(theta)+v[2]*cos(theta)>.228),()=>{}).mesh;
           const e=group(w.snowSet[sector]),lo=levels(0),hi=levels(1);
           const pts=r=>[blockPoint(hi,a0,r),blockPoint(hi,a1,r),blockPoint(lo,a1,r),blockPoint(lo,a0,r)];
           e.prism(pts(.006),pts(salt),toneA,S);
         }
       }
     }
     delete w.snowSet;
     // Entrance tunnel has an open bore. It stays below the raised bedding.
     const entryFrame=g.sub(0,0,0,-door);
     for(let j=0;j<4;j++){
       const d=1.813+j*.206;
       entryFrame.vault(0,.384,d,.408,.433,.144,.209,pat("d6e2ef",.025),11,null,S);
       for(const s of [-1,1])entryFrame.block(.479*s,.207,d,.151,.426,.208,"e0e5ef",S);
     }
     entryFrame.block(0,.022,2.182,1.186,.118,.951,"d6dfef",S);
     for(let j=0;j<19;j++){
       const a=TAU*j/19,r=rand(.223,.392);
       crag(w,w.solid,[2.085*cos(a),-.041,2.085*sin(a)],[r,.279*r,.77*r],"cfddef",{m:S,rows:6,sides:12});
     }
     for(const s of [0,pi/2]){
       const o=g.sub(0,0,0,s);
       const b=s===0?-.086:-.305,len=s===0?2.22:1.531;
       for(let j=0;j<2;j++){
         const d=1.291-j*.484;
         o.block(b,.291,-d,len+.084,.42,.474,pat("b2c3df",.027),S);
         o.block(b,.508,-d,len+.13,.113,.514,pat("d5dce6",.041),S);
       }
       quilt(o,b,.549,-1.037,len,1.127,s===0?accent:"bc916d",false);
       o.solid("高睡台",b,-1.029,len+.082,1,.089,.613);
       for(let i=0;i<8;i++)o.oval(b-len*.41+.021*sin(1.3*i),.664,-1.394+i*.104,.19,.112,.104,pat(s===0?"af8e76":"e0c9ad"),mat.fur,9);
     }
     g.lathe(.144,.094,.07,[[0,.21],[.136,.163],[.162,.146]],"a8adbe",S,14);
     g.oval(.144,.282,.07,.222,.066,.147,"675143",B);
     g.arc([[.009,.337,.118],[.137,.351,.118],[.278,.336,.118]],.014,coal,W);
     for(let j=0;j<8;j++)breath(g,.019+j*.036,.335+.012*sin(j*.45),.118,rand(.081,.154),.019,j+2);
     g.lamp(.144,.456,.096,1.721,.743);
     g.solid("油灯",.144,.079,.454,.274);
     entry(-.278,1.124,.094);place(.684,.277,.094,"灯芯","低入口通向较高的睡台。");focus(.15,.512,.031,3.225);
   }
   function pennant(o,x,y,z,d,h){
     const f=o.sub(x,y,z);
     f.pole([-d*.67,0,0],[d*.67,0,0],.023,brass,W,10);
     const point=(u,v)=>[(u-.5)*d,-v*(h-.19*abs(u-.5)),.028*sin(u*28+.41*v)+.039*v*v];
     surface(f.m,36,8,(u,v)=>({p:f.P(...point(u,v)),c:tone(accent,.923+.121*sin(u*28))}),C);
     for(let j of [.068,.932])f.arc([0,.3,.65,.999].map(t=>shift(point(j,t),0,0,.009)),.009,brass,C);
     for(const k of [.69,.942])f.arc(Array.from({length:24},(_,j)=>shift(point(j/23,k),0,0,.011)),.009,cream,C);
     for(let j=0;j<4;j++)f.oval(.037*cos(j*pi*.5),-.417*h+.062*sin(j*pi*.5),.057,.031,.044,.009,brass,C,8);
   }
   function lancet(o,x,h,w=.389){
     const floor=.691,spring=1.827,rise=.647,H=rise+spring;
     const a=o.sub(x,0,0),col=tint(stone,"feeabb",.213);
     a.aperture(0,(floor+spring+.21)*.5,0,w*2,spring+.21-floor,2,5);
     a.wall(0,.097,0,2*w,floor-.097,.191,stone,3,.327);
     a.wall(0,H,0,2*w,h-H,.182,stone,3,.306);
     a.block(0,floor,.038,2*w+.118,.073,.347,col,B);
     for(const s of [-1,1]){
       const X=t=>s*w*(1-t*t),Y=t=>spring+rise*(t+.32*t*t)/1.32;
       for(let i=0;i<13;i++){
         const lo=i/13,hi=(i+1)/13;
         const ring=d=>[[X(lo),Y(lo),d],[X(hi),Y(hi),d],[s*(w+.002),Y(hi),d],[s*(w+.002),Y(lo),d]];
         a.prism(ring(.101),ring(-.101),pat(stone,.046));
       }
       a.pole([s*w,floor,.125],[s*w,spring,.125],.043,col,B);
       a.arc(Array.from({length:19},(_,j)=>[X(j/18),Y(j/18),.125]),.041,col,B,8);
       a.arc(Array.from({length:21},(_,j)=>[s*w*.47+(w*.47)*cos(pi*j/20),spring+.211*sin(pi*j/20),0]),.026,col,B);
     }
     a.pole([0,floor,0],[0,spring,0],.032,col,B);
     a.arc(Array.from({length:19},(_,j)=>[.103*sin(TAU*j/18),spring+.388+.106*cos(TAU*j/18),0]),.023,col,B,7);
     for(let j=1;j<=4;j++)a.block(0,floor+(spring-floor)*j/5,0,2*w,.014,.026,metal);
   }
   function greatHall(){
     const x=1.881,z=2.188,h=2.836,limestone=tint(stone,"736a73",.381);
     room(x,z,h,"stone",(o,i,b,y)=>{
       if(i===1||i===2){
         let left=-b;
         const slots=i===1?[-1.307,.043,1.391]:[-.584,.996];
         for(const u of slots){
           const right=u-.396;
           o.wall((left+right)/2,.093,0,right-left,h-.093,.192,limestone,rows,.442);
           lancet(o,u,h,.398);left=u+.396;
         }
         o.wall((b+left)/2,.093,0,b-left,h-.093,.197,limestone,rows,.433);
         o.block(0,h,0,b*2+.143,.142,.217,frame);
         for(let j=0;j<4;j++){
           const t=(j/3-.5)*3.778;
           o.block(t,h-.403,.129,.122,.791,.135,frame);
           o.beam([t,h-.691,.158],[t,h,.727],.115,.123,frame);
         }
       }else if(i===3){
         for(const s of [-1,1])o.wall((b+.512)*s/2,.092,0,b-.512,h-.092,.207,limestone,rows);
         o.vault(0,1.283,0,.513,.538,.098,.221,stone,15,h);
         gable(o,b,h,.947,true,true);
       }else{
         o.wall(0,.094,0,2*b,h-.094,.206,limestone,rows);
         gable(o,b,h,.947,true,true);
         for(const s of [-1,1])pennant(o,-.311+s*.755,2.448,.134,.341,1.271);
       }
     });
     roof(x,z,h,.947,"66606a",true);
     for(let j=0;j<3;j++){
       const t=(j-1)*1.788;
       part("桁架"+j,v=>v[2]*t>.44||v[1]>.534,m=>gable(group(m,[0,0,t]),x,h,.947,true,false));
     }
     // Dais, risers and side passage are distinct walkable parts.
     for(let i=0;i<3;i++)g.block(-.345,.153+i*.083,-1.674-.055*i,2.141-.012*i,.119,.941-.117*i,pat(stone),B);
     floorPath("高台",-.345,-1.771,2.119,.551,.377);
     floorPath("登阶",-.345,-1.361,2.119,.336,.373,.091,"z",3);
     const throne=g.sub(-.345,.368,-1.794);
     throne.block(0,.195,0,.461,.389,.44,"6b402a");
     throne.block(0,.409,0,.473,.063,.463,accent,C);
     throne.block(0,.678,-.154,.481,.699,.085,"875537");
     throne.block(0,.733,-.101,.373,.503,.029,accent,C);
     for(const v of [-1,1]){
       throne.pole([v*.233,0,-.148],[v*.233,1.139,-.148],.04,brass,W,8);
       throne.oval(v*.233,1.136,-.148,.054,.077,.054,brass,B);
       throne.beam([v*.28,1.006,-.136],[0,1.222,-.136],.094,.07,brass);
       throne.block(.236*v,.542,.039,.072,.062,.441,frame);
       throne.block(.236*v,.413,.223,.051,.277,.064,frame);
     }
     throne.solid("首座",0,0,.577,.514);
     const hearth=g.sub(1.269,.109,-1.901);
     hearth.block(0,.557,-.109,1.019,1.208,.246,"493336",B);
     for(const s of [-1,1])hearth.wall(s*.456,.023,.152,.153,.739,.531,stone,5);
     hearth.vault(0,.691,.135,.393,.24,.119,.55,stone,11,1.14);
     hearth.block(0,1.126,.125,1.175,.091,.709,tint(stone,cream,.38),B);
     hearth.block(0,1.672,.012,.827,1.091,.537,limestone,B);
     hearth.block(0,2.48,-.026,.658,.87,.428,limestone,B);
     hearth.block(0,.037,.227,1.105,.11,.729,stone,B);hearth.solid("壁炉",0,.136,1.13,.791);
     for(let j=0;j<7;j++){
       const u=rand(-.237,.232),b=rand(.1,.209);
       hearth.pole([-.23,.119+j*.012,b],[.283,.133+j*.012,b+.15],.049,pat(coal),W,7);
       const height=rand(.267,.511);
       breath(hearth,u,.174,b+.05,height,.066,j);
       if(j%2===0)breath(hearth,u-.022,.172,b+.123,height*.662,.047,13+j);
     }
     hearth.lamp(0,.42,.366,1.97,.979);
     const table=g.sub(-.207,0,.454,pi/2);
     bench(table,0,0,2.19,.732,.712,true,"905732","宴桌");
     for(const sign of [-1,1])bench(table,0,sign*.577,2.031,.422,.242,false);
     table.block(0,.74,0,2.217,.018,.224,accent,C);
     for(const sign of [-1,1]){
       table.block(sign*1.105,.564,0,.025,.36,.232,accent,C);
       table.block(sign*1.119,.426,0,.009,.023,.225,brass,C);
       table.block(0,.751,.091*sign,2.229,.012,.012,brass,C);
       for(let j=0;j<3;j++){
         const u=.622*(j-1),v=.223*sign;
         table.oval(u,.748,v,.114,.021,.112,"cb9963",mat.tile,16);
         table.oval(u,.767,v,.079,.013,.079,"e9c299",mat.tile,15);
         table.lathe(u+.202,.736,v,[[0,.047],[.014,.047],[.024,.018],[.094,.014],[.114,.056],[.177,.057],[.18,.044,coal]],brass,B,12);
       }
     }
     pot(table,.081,.747,.006,.934);
     const lamp=g.sub(-.115,2.012,.09);
     lamp.hoop(0,.074,0,.354,.354,.028,"7d5329",B,28);
     for(let j=0;j<8;j++){
       const u=.353*cos(TAU*j/8),v=.353*sin(TAU*j/8);
       if(j%2===0)lamp.pole([u,.08,v],[0,.694,0],.009,coal,W,5);
       lamp.lathe(u,.074,v,[[0,.048],[.023,.053],[.04,.023],[.144,.021,cream]],brass,B,10);
       lamp.pole([u,.216,v],[u,.239,v],.004,coal,B,5);
       breath(lamp,u,.226,v,.101,.019,j+1);
     }
     lamp.pole([0,.657,0],[.071,1.704,-.084],.024,"6d4c2d");lamp.lamp(0,.247,0,1.442,.433);
     entry(.811,1.743,.09);place(.786,-.881,.089,"石炉","转到侧廊，观察窗棂在石地上留下的分割。");
     focus(.12,1.003,-1.47,2.152);
   }
   function tibet(){
     const x=1.934,z=1.7,h=2.468;
     room(x,z,h,"timber",(o,i,b,y,d)=>{
       const win=i===1||i===2,paper=i!==1,left=i===0,door=i===3;
       const r=door?.452:win?b*.731:.47,lo=door?.08:.786,hi=door?1.832:2.008;
       if(win||door){
         for(const v of [-1,1])o.block(v*(b+r)*.5,h*.5,0,b-r+.042,h,.185,pat(stone,.031),mat.plaster);
         o.block(0,(hi+h)/2,0,2*r,h-hi,.185,stone,mat.plaster);
         if(!door)o.block(0,lo/2,0,2*r,lo,.185,stone,mat.plaster);
         opening(o,0,lo,r*2,hi-lo,d,"carved",door?1:bays,door?1:3);
         if(!door){
           for(const v of [-1,1]){
             const u=b*.881*v;
             o.block(u,h/2,.125,.111,h,.137,frame);
             border(o,u,h-.347,.218,.282,.197,3);
           }
         }
       }else o.block(0,h*.5,0,2*b,h,.184,stone,mat.plaster);
       o.block(0,h-.071,.091,2*b+.074,.155,.258,frame);
       border(o,0,h-.129,.227,b*2,.164,14);
       for(let j=0;j<2*b/.25;j++)o.block(-b+.125+j*.25,h+.037,.112,.122,.105,.352,j%2?frame:"c88135");
       for(let j of [-b+.126,b-.126])o.block(j,h/2,.076,.122,h,.148,frame);
       if(left){
         const t=o.sub(-.217,1.482,.138);
         t.block(0,0,0,.636,.944,.051,red,C);t.block(0,0,.03,.552,.808,.043,"485466",C);
         t.block(0,0,.058,.394,.538,.022,tint(cream,accent,.292),C);
         for(const v of [-1,1])t.pole([-.386,.49*v,.015],[.386,.49*v,.015],.023,brass,W,9);
         t.oval(0,.056,.078,.121,.173,.014,brass,C,16);
         border(t,0,-.38,.049,.519,.102,4);
       }
     });
     const couch=(o,l,n)=>{
       o.block(0,.225,0,l,.241,.637,"7c4733");
       o.block(0,.397,0,l,.135,.68,accent,C);
       o.block(0,.43,.334,l,.029,.021,brass,C);
       border(o,0,.262,.325,l,.141,n*2);
       for(let j=0;j<n;j++){
         const u=l*((j+.5)/n-.5),d=l/n-.041;
         o.block(u,.642,-.191,d,.387,.167,pat(red,.086),C);
         o.block(u,.657,-.097,d*.911,.298,.033,blue,C);
         o.block(u,.657,-.076,d*.813,.247,.019,j%2?accent:"a64632",C);
         for(let i=0;i<4;i++){
           const t=i*pi*.5;
           o.oval(u+.071*cos(t),.651+.058*sin(t),-.06,.047,.035,.013,brass,C,8);
         }
         o.oval(u,.651,-.051,.036,.036,.009,"ead9aa",C,8);
         o.block(u,.47,.082,.245,.013,.246,blue,C,.785);
         o.block(u,.48,.082,.143,.011,.144,brass,C,.785);
       }
       o.solid("卡垫",0,0,l,.67,.088,.811);
     };
     couch(g.sub(-1.445,0,.044,pi/2),2.885,5);
     couch(g.sub(-.313,0,-1.199),1.565,3);
     carpet(g,-.312,.11,.217,1.914,2.153,red);floorPath("坐毯",-.312,.217,1.914,2.153,.136);
     const t=g.sub(-.344,.043,.114,pi/2);
     chest(t,0,0,1.293,.421,.656,"bc5e30","paint");
     for(const side of [-1,1])t.block(0,.552,.28*side,1.294,.015,.03,brass);
     t.plank(0,.558,0,1.383,.692,.056,"a96535",4);
     pot(t,.24,.567,-.006,1.234);tea(t,-.384,.558,.181,1.147);tea(t,.449,.558,.202);
     t.oval(-.156,.572,-.147,.137,.032,.134,"c09456",mat.tile,13);
     for(let j=0;j<6;j++)t.oval(-.156+.082*cos(j),.616,-.147+.066*sin(j),.042,.032,.047,j%2?"eed8a3":"f7b163",mat.tile,9);
     chest(g,1.106,-1.322,1.03,.735,.491,"b26435","paint");
     for(let j=0;j<4;j++){
       const x=.75+j*.221;
       g.lathe(x,.851,-1.398,[[0,.081],[.136,.082],[.16,.041],[.198,.064],[.224,.023]],j%2?brass:"50837a",mat.tile,11);
     }
     lantern(g,1.34,.844,-1.19,1.027);
     for(const k of [-1,1]){
       const a=g.sub(1.031,0,k<0?-.698:.843);
       a.lathe(0,.08,0,[[0,.213],[.141,.208],[.212,.164],[.26,.139]],"baa593",B,12);
       a.pole([0,.31,0],[0,2.19,0],.115,"aa412b",W,18,.101);
       for(const j of [0,1,2,3])a.block(0,2.059+j*.079,0,.29+.168*j,.084,.28+j*.039,[brass,blue,accent,frame][j]);
       border(a,0,2.216,.189,.757,.141,6);
       a.solid("彩柱",0,0,.41,.41,0,2.44,true);
     }
     g.block(1.031,2.417,0,.243,.19,3.412,frame);
     for(const t of [-.698,.843])part("彩梁"+t,v=>v[2]*t>.243||v[1]>.73,m=>{
       const a=group(m);a.block(0,2.486,t,3.893,.148,.176,frame);border(a,0,2.462,t+.095,3.79,.095,17);
     });
     entry(.243,1.321,.088);place(.464,-.089,.089,"铜壶","酥油茶的铜色留在矮桌上，周围用冷蓝收住。");focus(-.33,.581,.093,3.413);
   }
   function ger(){
     const radius=2.123,r=radius-.063,H=1.49,dome=2.588,R=.521;
     const n=4*bays+8;
     g.pole([0,-.103,0],[0,.09,0],radius+.016,"bf9e78",W,88);
     g.hoop(0,.091,0,radius,radius,.047,cream,C,84);
     plan.limit=[kit.span[0]*r,kit.span[2]*r];
     floorPath("毡面",0,0,r*2,r*2,.09);
     // The top ring, poles, tension band and diamond lattice are independent
     // structural parts. The equal division also locates each rafter foot.
     g.hoop(0,dome,0,R,R,.066,accent,W,48);g.hoop(0,dome+.084,0,R+.027,R+.027,.041,brass,W,44);
     for(let j=0;j<3;j++){
       const t=j*pi/3;
       for(const v of [-1,1])g.arc(Array.from({length:13},(_,i)=>{const r=mix(R,.154,i/12);return [v*r*cos(t),dome+.077+.127*sin(pi*i/24),v*r*sin(t)];}),.021,frame,W,7);
     }
     g.hoop(0,dome+.204,0,.154,.154,.026,frame,W,26);
     for(let j=0;j<n;j++){
       const a=TAU*j/n,u=a+TAU/n,mid=(a+u)*.5,s=sin(mid),c=cos(mid);
       const arcPoint=(a,y,d)=>[sin(a)*d,y,cos(a)*d];
       const at=(t,y,d)=>arcPoint(mix(a,u,t),y,d);
       if(c>.95)continue;
       part("哈那"+j,v=>v[0]*s+v[2]*c>.078,m=>{
         const o=group(m);
         const wall=(d)=>[at(0,.083,d),at(1,.083,d),at(1,H,d),at(0,H,d)];
         o.prism(wall(radius+.035),wall(radius-.021),pat(tint(stone,"f9e8cb",.36),.036),C);
         for(const y of [.114,.53,1.36,H])o.pole(at(0,y,r),at(1,y,r),y===H?.034:.018,y===H?frame:tint(cream,frame,.51),W,7);
         for(const sign of [-1,1]){
           for(let k=0;k<4;k++){
             const t=k%2;
             const a=sign>0?t:1-t;
             o.pole(at(a,.111+k*(H-.113)/4,r),at(1-a,.111+(k+1)*(H-.113)/4,r),.018,pat(frame),W,6);
           }
         }
         for(let k=0;k<4;k++)o.oval(...at(.5,.111+(k+.5)*(H-.113)/4,r-.018),.027,.026,.029,"5c3926",W,6);
       });
     }
     for(let j=0;j<n;j++){
       const a=TAU*j/n,b=a+TAU/n,m=(a+b)/2;
       part("乌尼"+j,v=>v[0]*sin(m)+v[2]*cos(m)>-.092||v[1]>.79,mesh=>{
         const o=group(mesh),point=(k,r,y)=>[r*sin(k),y,r*cos(k)];
         const pitch=e=>[point(a,radius+.055,H+e),point(b,radius+.055,H+e),point(b,R+.053,dome+e),point(a,R+.053,dome+e)];
         o.prism(pitch(.078),pitch(.028),pat(tint(stone,"f8e9d6",.454),.032),C);
         o.pole(point(m,r,H-.031),point(m,R,dome),.034,pat("b8532d",.08),W,8,.027);
         o.pole(point(m,1.41,1.886),point(m,1.341,1.94),.037,brass,W,7);
       });
     }
     for(const k of [-1,1]){
       const f=g.sub(k*.474,0,0);
       f.lathe(0,.079,0,[[0,.128],[.089,.125],[.14,.071],[.296,.067],[.323,.074],[.386,.055],[2.194,.054],[2.274,.086],[2.393,.082]],"a83922",W,14);
       for(let j of [.393,2.238,2.317])f.pole([0,j,0],[0,j+.044,0],.079,brass,B,12);
       f.block(0,2.474,0,.17,.137,.512,accent);border(f,0,2.378,.089,.296,.134,3);
       f.solid("支顶柱",0,0,.255,.255,0,2.536,true);
     }
     part("门楣",v=>v[2]>.204,m=>{
       const o=group(m);
       for(const k of [-1,1])o.block(.54*k,H/2,2.017,.148,H,.181,frame);
       o.block(0,H-.07,2.017,1.275,.171,.183,frame);border(o,0,H-.081,2.119,1.311,.194);
     });
     carpet(g,0,.11,.364,2.64,1.969);floorPath("毡毯",0,.364,2.64,1.969,.136);
     ironStove(g,0,0,.166,2.987,.881,true);
     const aft=g.sub(.215,0,-1.679);
     chest(aft,0,0,1.061,.477,.468,"bb632c","paint");
     for(const v of [-1,1]){
       const o=g.sub(1.337*v,0,-.396,-pi*v*.423);
       if(v<0)bunks(o,1.568,.617,false);
       else {chest(o,0,0,1.012,.441,.549,red,"paint");lantern(o,.251,.566,.016,.842);}
     }
     const teaTable=g.sub(1.141,0,.711,-.838);
     bench(teaTable,0,0,.582,.409,.393,true,"bf7340","小几");
     pot(teaTable,.071,.421,-.052,.762);tea(teaTable,-.142,.423,.082,.824);
     entry(.038,1.593,.091);place(-.57,.581,.094,"天窗","炉管从中央穿出，毡和木椽向边缘落到网壁上。");focus(0,.89,-.04,2.622);
   }
   function bracket(o,y,s){
     // Each tier sits on the blocks below. Arms are longer above the
     // column, with a bearing block for the next beam at both extremities.
     const a=o.sub(0,y,0);
     a.block(0,0,0,.314*s,.119*s,.304*s,"8b4528");
     for(let j=0;j<3;j++){
       const c=j%2?frame:tint(frame,"e3ae68",.41),z=.09+j*.128;
       const f=a.sub(0,0,0,j%2===0?0:pi/2);
       const len=.221+.066*j;
       f.block(0,z*s,0,len*2*s,.086*s,.141*s,c);
       for(const k of [-1,1]){
         f.beam([k*(len-.125)*s,z*s,0],[k*(len+.061)*s,(z+.067)*s,0],.131*s,.064*s,c);
         f.block(k*(len+.017)*s,(z+.112)*s,0,.13*s,.075*s,.14*s,"ba7945");
         if(j===2)f.block(k*len*s,(z+.253)*s,0,.091*s,.243*s,.11*s,frame);
       }
       f.block(0,(z+.062)*s,0,.151*s,.078*s,.155*s,"94542d");
     }
     for(const k of [-1,1])a.beam([0,.119*s,k*.065*s],[0,.557*s,k*.431*s],.108*s,.082*s,frame);
     a.block(0,.57*s,0,.831*s,.098*s,.227*s,"bc6d3b");
   }
   function temple(){
     const X=2.154,Z=1.849,H=2.66;
     room(X,Z,H,"stone",(o,i,b,h,d)=>{
       if(i===1||i===2){
         const n=max(3,Math.floor(bays*.69)),width=b*2/n;
         o.wall(0,.092,0,b*2,.462,.179,stone,2);
         o.block(0,h-.271,0,b*2,.549,.171,pat("9b5a44"),mat.plaster);
         for(let j=0;j<n;j++){
           const x=(j+.5)*width-b;
           o.block(x-width*.5,1.424,0,.13,2.673,.212,frame);
           opening(o,x,.568,width-.123,1.53,.143,"paper",5,6);
           o.block(x,2.239,.071,width,.088,.162,"743c25");
         }
       }else if(i===0){
         o.block(0,1.348,0,2*b,h,.194,"8b6755",mat.plaster);
         for(let j=0;j<6;j++){
           const u=(j-2.5)*.694;
           o.block(u,1.421,.095,.046,2.348,.071,frame);
           o.block(u,1.266,.144,.014,1.978,.019,"cd9253");
         }
       }else{
         for(const k of [-1,1]){
           o.block(k*1.488,1.434,0,1.287,h,.148,"aa643b");
           for(let j=0;j<5;j++){
             o.block(k*(.947+.245*j),1.37,.09,.035,h,.076,frame);
             for(let a=0;a<5;a++)o.oval(k*(.976+j*.233),.546+.433*a,.125,.023,.023,.018,brass,B,7);
           }
         }
         o.block(0,h-.17,0,1.754,.413,.203,frame);
       }
       o.block(0,h,0,b*2+.281,.192,.272,"693624");
       for(let j=0,n=Math.ceil(b*2/.153);j<n;j++)o.block(-b+2*b*(j+.5)/n,h+.138,0,.085,.087,.58,"a25736");
     });
     const sx=1.242;
     for(const x of [-sx,sx]){
       for(const z of [-1.147,.991]){
         const a=g.sub(x,0,z);
         a.lathe(0,.083,0,[[0,.198],[.051,.219],[.109,.219],[.146,.188],[.161,.139],[.194,.145]],"ab9a84",B,20);
         a.lathe(0,.266,0,[[0,.127],[.1,.13],[1.41,.119],[1.698,.113],[1.799,.108],[1.871,.112]],accent,W,21);
         bracket(a,2.116,.868);
         a.solid("朱柱",0,0,.423,.423,.08,2.748,true);
       }
       g.block(x,2.742,0,.236,.213,3.952,"773c27");
       g.block(x,2.924,0,.294,.155,4.203,tint(frame,"cc925a",.28));
     }
     for(let j=0;j<4;j++){
       const z=(j-1.5)*.795;
       part("明栿"+j,v=>v[2]*z>.665||v[1]>.755,m=>{
         const o=group(m);
         o.block(0,2.716,z,4.601,.168,.191,frame);
         if(j===0||j===3)o.block(0,2.631,z+.066,4.59,.059,.096,tint(frame,"dbc797",.476));
       });
     }
     for(const s of [-1,1])part("殿顶"+s,v=>v[2]*s>-.082||v[1]>.74,m=>{
       const o=group(m);
       for(let j=0;j<16;j++){
         const x=4.802*(j/15-.5);
         o.beam([x,3.462,0],[x,2.798,2.191*s],.117,.145,"955128");
         if(j%4===0)o.block(x,3.218,.014,.141,.516,.148,frame);
       }
       for(let j=0;j<37;j++){
         const x=4.782*(j/36-.5);
         o.beam([x,3.511,0],[x,2.851,2.193*s],.131,.065,"5e5652",mat.tile);
         o.pole([x,3.592,.009],[x,2.914,2.219*s],.046,pat("827778"),mat.tile,8);
       }
     });
     part("正脊",v=>v[1]>.74,m=>{
       const o=group(m);
       o.block(0,3.496,0,4.812,.173,.244,"6a5043");
       for(const k of [-1,1]){
         o.block(k*sx,3.182,0,.182,.512,.173,frame);
         o.beam([k*sx,2.968,0],[k*(sx-.524),3.471,0],.157,.128,frame);
       }
     });
     const f=g.sub(0,0,-1.124);
     for(let i=0;i<4;i++)f.block(0,.144+i*.082,0,1.678-.143*i,.101,1.088-.075*i,pat("b79663"),B);
     f.lathe(0,.414,0,[[0,.619],[.051,.664],[.097,.552],[.135,.518]],"bb8950",B,44);
     for(let i=0;i<22;i++){
       const a=TAU*i/22;f.oval(.566*cos(a),.467,.518*sin(a),.057,.074,.092,"d3a961",B,10,-a);
     }
     // A real seated relief from this engine's portrait study, scaled into
     // the sanctuary. The paper study contributes neither geometry nor pixels.
     const start=w.solid.count;
     w.solid.smallShrine=true;carvedFigure(w,f.P(0,.536,0),.551);delete w.solid.smallShrine;
     delete w.visage;delete w.portrait;delete w.eyesView;
     const data=w.solid.data;
     for(let i=start*STRIDE;i<w.solid.count*STRIDE;i+=STRIDE){data[i+6]*=1.097;data[i+7]*=1.048;data[i+8]*=.828;}
     for(let j=0;j<4;j++){
       const r=.571+j*.055;
       f.arc(Array.from({length:47},(_,i)=>[r*cos(i*TAU/46),1.478+1.172*r*sin(i*TAU/46),-.473]),j===2?.042:.016,["cf9555","755036","ca9353","bd8852"][j],B,7);
     }
     f.solid("佛座",0,0,1.673,1.071);
     const a=g.sub(0,0,-.328);
     bench(a,0,0,1.545,.614,.396,true,"844328","供案");
     a.block(0,.496,.136,1.41,.152,.069,frame);
     for(const k of [-1,1]){
       a.lathe(.57*k,.612,0,[[0,.09],[.049,.087],[.103,.048],[.154,.021],[.203,.083],[.226,.074],[.241,.033],[.336,.029,cream]],brass,B,13);
       a.pole([.57*k,.937,0],[.57*k,.974,0],.0041,coal,B,6);
       breath(a,.57*k,.957,0,.122,.024,3.868+k*.521);
       a.lamp(k*.556,.961,0,1.103,.301);
     }
     a.lathe(0,.619,.013,[[0,.083],[.068,.145],[.174,.152],[.202,.114],[.213,.139]],"906243",B,16);
     for(const k of [-1,0,1])a.pole([.023*k,.832,0],[.041*k,1.053,0],.005,"ab6332",W,5);
     for(const k of [-1,0,1])breath(a,.041*k,1.051,0,.631-.083*k,.022,2.731+.147*k,true);
     for(const k of [-1,1])g.oval(k*.361,.137,.488,.248,.061,.195,"c79650",C,18);
     entry(0,1.458,.09);place(0,.275,.088,"供案","朱柱间是明间，抬头看梁与斗栱的搭接。");focus(0,1.48,-1.016,3.273);
   }
   function seal(){
     const X=2.156,Z=2.093,wall="decdb8",tiles="65606a",Y=1.267;
     g.block(0,-.049,0,2*X+.082,.216,2*Z+.08,"a28a70",B);
     paving(g,0,.092,0,X*2,Z*2,rows+3,"bcafa3");
     floorPath("天井",0,0,4.117,3.927,.092);
     const roof=(o,l,d,y,rise=.314)=>{
       const n=Math.ceil(l/.092);
       const at=(u,t,sign)=>[l*(u-.5),y+rise*(1-t)+.135*(2*u-1)**6+.046*t*t,sign*d*t*.5];
       for(const v of [-1,1]){
         for(let j=0;j<n;j++){
           const t=j/n,u=t+1/n;
           const r=h=>[shift(at(t,0,v),0,h,0),shift(at(u,0,v),0,h,0),shift(at(u,1,v),0,h,0),shift(at(t,1,v),0,h,0)];
           const front=r(0),back=r(-.059);
           if(v===1)o.prism(front.reverse(),back.reverse(),pat(tiles,.118),mat.tile);
           else o.prism(front,back,pat(tiles,.118),mat.tile);
           o.pole(shift(at(t,0,v),0,.028,0),shift(at(t,1,v),0,.028,0),.022,pat("817c7a",.111),mat.tile,7);
           o.oval(...at(t,1,v),.029,.031,.028,"797477",mat.tile,7);
         }
         o.arc(Array.from({length:30},(_,i)=>shift(at(i/29,.993,v),0,-.073,0)),.046,frame,W,7);
       }
       o.arc(Array.from({length:34},(_,i)=>shift(at(i/33,0,1),0,.052,0)),.065,tiles,mat.tile,8);
     };
     function gallery(o,len,depth,n,levels,front=false,stairs=false){
       o.block(0,.083,0,len,.091,depth,"90715a");
       o.block(0,.097+(levels*1.092)/2,-depth*.483,len,levels*1.144,.093,wall,mat.plaster);
       const b=len/n;
       for(const k of [-1,1])o.block(k*len*.49,.11+levels*.563,0,.13,levels*1.135,depth,wall,mat.plaster);
       for(let j=0;j<levels;j++){
         const h=.131+1.136*j;
         o.block(0,h+1.036,depth*.397,len+.021,.105,.097,frame);
         o.block(0,h+.934,depth*.192,len,.085,.087,frame);
         if(j>0){
           o.plank(0,h,0,len,depth+.062,.075,tint(frame,cream,.323),7);
           o.block(0,h+.304,depth*.5,len,.041,.046,frame);
           o.block(0,h+.092,depth*.5,len,.057,.056,frame);
         }
         for(let i=0;i<=n;i++){
           const x=b*i-len*.5;
           o.pole([x,h,depth*.371],[x,h+1.077,depth*.371],.046,tone(frame,.893),W,12,.042);
           o.pole([x,h-.034,depth*.371],[x,h+.115,depth*.371],.061,"978478",B,10);
           if(i===n)continue;
           if(j>0)for(let k=0;k<5;k++)o.block(x+b*(k+.5)/5,h+.18,depth*.5,.024,.273,.031,frame);
           // Paired timber leaves swing inward. Keep the main axis open
           // on both floors, and an entrance at the reverse wing.
           const open=(i===1&&n===3)||(i===0&&front);
           for(let k=0;k<2;k++){
             const s=k?1:-1,d=b*.4;
             const leaf=o.sub(x+b*.5+(open?.412:.204)*s,h,depth*.122+(open?-.196:0),open?-s*1.382:0);
             leaf.block(0,.221,0,d,.353,.049,pat("9e5b39"));
             leaf.block(0,.212,.031,d*.779,.261,.016,tone(frame,.744));
             leaf.block(0,.213,.04,d*.68,.201,.018,tone(frame,1.098));
             for(const u of [-1,1])leaf.block(d*u*.492,.464,0,.033,.922,.054,frame);
             for(let q=0;q<4;q++){
               leaf.block(d*(q/4-.375),.641,0,.018,.464,.021,frame);
               leaf.block(0,.399+q*.164,0,d,.023,.031,frame);
             }
             leaf.block(0,.888,0,d,.046,.055,frame);
           }
         }
       }
       if(!front){
         const a=o.sub(0,0,.038);
         roof(a,len+.18,depth+.346,.117+levels*1.136,.365);
       }else roof(o,len+.133,depth+.275,1.309,.248);
     }
     part("正房",v=>v[2]<-.29,m=>gallery(group(m,[0,0,-1.628]),4.242,1.014,3,2));
     part("倒座",v=>v[2]>.208,m=>gallery(group(m,[0,0,1.788],pi),4.242,.604,3,1,true));
     // A cut through the entrance preserves the outline of the lintel.
     part("檐口",v=>v[2]<.205||v[1]>.727,m=>{
       const o=group(m,[0,0,1.861]);
       o.block(0,.711,0,4.278,.098,.166,frame);
       for(const j of [-2,-1,1,2])o.block(j*.94,.417,0,.09,.617,.103,frame);
       roof(o,4.39,.491,.793,.108);
     });
     for(const v of [-1,1]){
       part("耳房"+v,view=>view[0]*v>.441,m=>gallery(group(m,[1.796*v,0,.183],-v*pi/2),2.542,.697,2,2,false,v>0));
       const stop=v<0?1.336:1.467;
       g.solid("耳墙",1.773*v,.135,.633,2.649,0,2.588);
       wallTrace([1.466*v,0,-1.145],[1.466*v,0,1.465],.077);
     }
     // The stair base opens on the south side. A real sloped flight joins
     // the upper landing. Only the run, never a single XZ height, is reused.
     const length=1.741,xstep=1.202;
     for(let i=0;i<13;i++){
       const y=.093+(i+1)*(Y-.093)/13,z=.79-length*(i+.5)/13;
       g.block(xstep,y-.033,z,.399,.066,length/13,pat("97573a"));
       if(i%3===0)g.block(xstep-.183,y+.123,z,.028,.246,.025,frame);
     }
     for(const u of [-1,1])g.beam([xstep+u*.176,.059,.812],[xstep+u*.176,Y-.059,-.969],.044,.063,frame);
     g.pole([1.016,.426,.784],[1.016,1.527,-.899],.021,frame,W,7);
     g.block(xstep,Y-.038,-1.069,.448,.076,.329,frame);
     floorPath("木梯",xstep,.79-length/2,.390,length,Y+(Y-.093)/26,.093+(Y-.093)/26,"z",13);floorPath("梯头",xstep,-1.083,.414,.322,Y);
     floorPath("走马廊",0,-1.262,3.614,.29,Y);
     g.plank(0,Y,-1.262,3.614,.31,.063,tint(frame,cream,.302),4);
     for(const s of [-1,1])g.block(s*.856,Y/2,-1.359,.079,Y,.079,frame);
     g.solid("梯侧",.994,-.064,.111,1.818,.074,1.388);
     g.solid("正房",0,-1.674,4.136,.911,0,1.222);
     for(const v of [-1,1])g.solid("倒座",v*1.374,1.781,1.495,.673);
     wallTrace([-2.105,0,-1.339],[2.105,0,-1.339],.083);
     wallTrace([-2.121,0,1.529],[2.121,0,1.529],.066);
     // A tea table behind the open leaves, a stone jar and a single potted
     // camellia mark the depth of the court. Pots carry their own soil.
     g.block(.016,.35,-1.799,.627,.049,.325,frame);
     for(const k of [-1,1])g.block(k*.215,.236,-1.794,.056,.223,.26,frame);
     tea(g,.087,.381,-1.788,.614);pot(g,-.116,.373,-1.812,.673);
     lantern(g,.514,1.693,-1.236,.723,.591);
     g.lathe(.671,.094,.605,[[0,.098],[.051,.136],[.185,.173],[.28,.147],[.305,.166],[.332,.164],[.326,.137],[.243,.135,"446366"]],"70665b",mat.tile,24);
     g.solid("水缸",.671,.605,.356,.356,0,.458,true);
     const f=g.sub(-.566,.096,.036);
     f.lathe(0,0,0,[[0,.109],[.039,.097],[.2,.166],[.212,.189],[.236,.186],[.242,.149,coal]],"99492e",mat.tile,17);
     f.solid("山茶盆",0,0,.433,.431,0,.993,true);
     const tips=[];
     for(let k=0;k<4;k++){
       const a=k*2.389;
       const b=f.P(0,.231,0),t=f.P(.153*cos(a),.671+k*.051,.177*sin(a));
       const mid=shift(blend3(b,t,.47),rand(-.067,.073),0,-.054);
       line(w.solid,[b,mid,t],[.027,.023,.01],"684231",W,8);
       for(let q=0;q<4;q++){
         const u=a+q*2.4,r=rand(.12,.225),tip=shift(t,r*cos(u),rand(.014,.196),r*sin(u));
         rod(w.solid,blend3(mid,t,.65),tip,.011,frame,W,7,.004);
         tips.push(tip);
         for(let j=0;j<10;j++){
           const p=shift(tip,rand(-.069,.077),rand(-.071,.051),rand(-.068,.069));
           ellipsoid(w.solid,p,[.079,.036,.041],pick(["60803a","3e6134","366247","6b873e","809244"]),mat.leaf,rand(0,pi),7,4);
         }
       }
     }
     for(let i=0;i<29;i++){
       const b=shift(pick(tips),rand(-.097,.09),rand(.019,.103),rand(-.055,.098));
       for(let j=0;j<5;j++)ellipsoid(w.solid,shift(b,.022*sin(j*1.257),.019*cos(j*1.257),0),[.021,.022,.023],pat(i%4?"ce5354":"f3c1a0"),mat.bloom,0,6,4);
     }
     entry(.031,1.437,.093);place(-.145,-.774,.093,"正房","穿过倒座，顺天井看堂屋与左右耳房。");place(-.107,-1.262,Y,"二楼","从木梯上楼，透过栏杆看天井。");focus(-.173,.836,-.147,2.073);
   }
   const variants={cabin:()=>lodge(false),polar:()=>lodge(true),iglu:polarHouse,hall:()=>greatHall(),tibet:()=>tibet(),ger:()=>ger(),seal:()=>seal(),temple:()=>temple()};
   variants[kind]();
 }
 return {make};
})();
