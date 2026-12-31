"use strict";
// Structural families first. A seed can move a bud within its assigned
// crown envelope. It cannot change the trunk habit or the character of a leaf.
const Nursery=(()=>{
  function roots(w,tree,p,h,bed,hue){
    for(let i=0;i<5;i++){
      const axis=i*2.4+.44,attach=bud(tree,.117+.034*sin(i));
      const path=[attach.p],widths=[attach.r*.571];
      for(let j=1;j<=7;j++){
        const t=j/7,q=polar(p,axis+.166*sin(3.14*t),0,h*t*(.111+.037*(i%2)));
        const ground=bed(q[0],q[2]);
        if(abs(ground-p[1])>.093*h)break;
        q[1]=min(path.at(-1)[1]-.002,ground+h*(.032*pow(1.-t,1.4)-.017*smooth(.42,1,t)));
        path.push(q);widths.push(attach.r*(.42*pow(1.-t,1.1)+.044));
      }
      if(path.length<3)continue;
      path.at(-1)[1]-=.03*h;
      timber(w.green,path,widths,hue,{parent:tree,steps:3,sides:8});
    }
  }
  function silver(w,p,t,bed){
    const h=t.height,height=h*.884,c=t.color,n=t.habit==="slender"?7:9;
    const q=shift(p,t.lean||0,height,-h*.039),r=h*(t.habit==="slender"?.027:.0365);
    const stem=birch(w,shift(p,0,-h*.019,0),q,r,false,c);
    const phase=w.rand(.08,TAU);
    for(let j=0;j<n;j++){
      const u=(j+.32)/n,a=j*2.39996+phase+.146*sin(4.41*j);
      const from=.275+.626*u+j%2*.017;
      const node=bud(stem.support,from);
      node.p=stem.center(from);
      const length=h*w.rand(.138,.263)*(1.-.483*u)*(t.habit==="slender"?.765:1);
      const tip=polar(node.p,a,h*(.092+.062*u)+.083*length,length);
      const radius=min(r*(.343-.186*u),node.r*.51);
      const arm=grownLimb(w.green,stem.support,node,tip,radius,.268*radius,"8e6e54",
        {material:mat.birch,phase:phase+j,load:.327,spring:.43,curl:.18*cos(j*2.73)});
      for(const side of [-1,1]){
        const root=bud(arm,side<0?.294:.617);
        const end=polar(root.p,a+side*1.128,length*w.rand(.121,.294),length*.515);
        const twig=shoot(w.green,root,end,radius*.41,"825332",{bend:.252,curl:.194*side,wind:.049,steps:6});
        crown(w,end,scale([.216,.153,.201],length*1.73),tone(c,w.rand(.743,.994)),24,
          {leaf:h*.034,wide:.326,open:true,base:bud(twig,1),kind:"birch"});
      }
      crown(w,tip,scale([.124,.09,.111],h),tone(c,w.rand(.861,1.153)),51,
        {leaf:h*.043,wide:.356,base:bud(arm,1),kind:"birch"});
    }
    w.cover(p[0],p[2],r*3);
  }
  // A short trunk with distinct successive scaffolds. Buds compete for
  // free crown sectors. Major branches are fitted before minor twigs.
  function fork(w,p,t,bed){
    const h=t.height,lean=t.lean||0,c=t.color;
    const plum=t.kind==="plum",elm=t.kind==="elm";
    const column=t.habit==="upright",old=t.habit==="gnarled";
    const hx=lean<0?-1:1,spread=column?.753:t.habit==="wide"?1.165:1;
    const phase=w.rand(.33,TAU);
    const trunk=plum?"50322c":elm?"695037":"534536";
    const boleWidth=h*(plum?.053:elm?.061:.081)*(old?1.22:1);
    const reach=plum?.763:elm?.874:.774;
    const bend=old?.117:plum?.083:elm?.037:.064;
    const path=[[p[0],p[1]-.035,p[2]]];
    for(let i=1;i<=9;i++){
      const k=i/9;
      path.push(shift(p,lean*k*.82+h*bend*sin(k*6.73+phase)*sin(k*2.03),
        h*reach*k,h*(.036*sin(3.11*k+phase)+.021*sin(9.42*k))*sin(k*2)));
    }
    const guide=timber(w.green,path,path.map((q,j)=>boleWidth*(.116+.908*pow(1-j/10,1.336))),trunk,
      {sides:23,steps:5,old:old||h>1.79,grooves:1.137,scars:old});
    roots(w,guide,p,h,bed,trunk);
    const endpoints=[],count=plum?6:elm?7:8;
    for(let j=0;j<count;j++){
      const u=(j+.291)/count;
      const t0=(elm?.437:.278)+(elm?.543:.681)*u+.013*sin(j*2.19);
      const node=bud(guide,t0);
      const reach=h*spread*(plum?.331:elm?.298:.379)*(1-.383*u)*w.rand(.827,1.089);
      const initial=phase+2.39996*j;
      let best=Infinity,tip,az;
      for(const offset of [0,.248,-.251,.492,-.501]){
        const a=initial+offset;
        const q=polar(node.p,a,h*((elm?.374:plum?.219:.238)*(1-.457*u)+.076*sin(j*2.713)),reach);
        q[0]+=lean*(.124+.107*u);
        q[1]=max(q[1],bed(q[0],q[2])+.108*h);
        let score=.097*abs(offset)+.45*max(0.,w.radius(q[0],q[2])-.938);
        score+=w.plan?.blocked(q[0],q[2],.129)&&q[1]-bed(q[0],q[2])<.482?.873:0;
        for(const other of endpoints)score+=max(0.,.386-hypot(...subtract(q,other))/h);
        if(score<best){best=score;tip=q;az=a;}
      }
      endpoints.push(tip);
      const rootR=node.r*(j<3?.677:.581);
      const beam=grownLimb(w.green,guide,node,tip,rootR,rootR*.256,trunk,
        {phase:phase+j,carry:.683,load:elm?.132:.312,spring:elm?.605:.342,curl:(old?.42:.227)*cos(j*3.241)});
      const n=plum?6:4;
      for(let i=0;i<n;i++){
        const joint=bud(beam,.268+.731*(i+.94)/n);
        const side=i%2===0?1:-1,angle=az+side*w.rand(.493,1.33);
        const l=reach*w.rand(.268,.491);
        const dest=polar(joint.p,angle,l*w.rand(.321,elm?1.304:.91),l);
        dest[0]+=hx*.024*h;
        dest[1]=max(dest[1],bed(dest[0],dest[2])+.063*h);
        const twig=shoot(w.green,joint,dest,min(h*.0063,joint.r*.476),trunk,
          {bend:old?-.243:-.141,wind:.067,curl:.241*side,steps:8,tip:.223,seek:.037*h});
        if(plum){
          for(let k=0;k<5;k++){
            const node=bud(twig,.183+.173*k);
            const branch=polar(node.p,angle+(k%2?-.931:1.074),h*(.042+.046*w.seed()),h*.06);
            const twiglet=shoot(w.green,node,branch,h*.0016,trunk,{bend:-.219,wind:.102,tip:.237,steps:4});
            for(const u of [.366,.758,1]){
              const flowerNode=bud(twiglet,u);
              const hue=tint(c,"fff3db",w.rand(.093,.701));
              blossom(w,flowerNode.p,h*w.rand(.013,.023),hue,u===1?3:2,flowerNode);
            }
          }
        }else{
          const group=h*(elm?.137:.169)*w.rand(.777,1.177);
          const hue=tone(c,w.rand(.736,1.166)*(.931+.127*u));
          crown(w,dest,[group,group*(elm?.889:.684),group*.741],hue,elm?37:52,
            {base:bud(twig,1),leaf:h*(elm?.044:.052),kind:elm?"birch":"broadleaf",wide:.311,sway:.174,open:i===0});
        }
      }
    }
    if(!plum){
      const node=bud(guide,1);
      crown(w,node.p,[.157*h,.128*h,.141*h],c,57,{base:node,leaf:h*.045,wide:.295});
    }
  }
  function grow(w,p,t,bed){
    const [x,,z]=p,h=t.height,lean=t.lean||0,c=t.color;
    const start=shift(p,0,-min(.049,h*.026),0);
    const habit=t.habit;
    if(t.kind==="birch")HiddenColor.crown(w,"birch",()=>silver(w,p,t,bed));
    else if(["camphor","plum","elm"].includes(t.kind))
      HiddenColor.crown(w,t.kind,()=>fork(w,p,t,bed));
    else if(["ginkgo","peach"].includes(t.kind)){
      const peach=t.kind==="peach";
      broadleaf(w,x,z,h,c,{start,lean,ginkgo:!peach,petals:peach,amount:peach?6:9,
        spread:(peach?.373:.224)*(habit==="wide"?1.176:habit==="slender"?.71:1),
        trunk:peach?"673b31":"746347",leaf:h*(peach?.041:.052)});
    }else if(["larch","spruce"].includes(t.kind)){
      conifer(w,x,z,h,c,{start,incline:lean/h,width:habit==="slender"?.149:habit==="wide"?.272:.206,
        whorls:habit==="slender"?9:11,sparse:t.kind==="larch"});
    }else return false;
    return true;
  }
  return {grow};
})();
