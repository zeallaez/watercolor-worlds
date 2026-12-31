"use strict";
// A cut-through moon gate, with masonry returns, a sill and a real tiled cap.
const CourtyardWalls=(()=>{
  function moonGate(w,prop){
    const m=w.solid,first=m.count,s=prop.scale,[x,z]=prop.at,rot=prop.angle*Math.PI/180;
    const foot=w.soilAt(x,z),half=.084,c=.623,opening=.659,roof=1.482;
    const edge=(theta,r,d)=>[r*cos(theta),c+r*sin(theta),d];
    const wash=["5d6161","68625d","626364","7b7770","596063"];
    // The rectangle begins under ground. Its four corners are shared by
    // adjacent fans so the gate reads as a wall even from the other side.
    const ring=[];
    for(const [a,b] of [[[1.5,1.482],[-1.5,1.482]],[[-1.5,1.482],[-1.5,-.274]],[[-1.5,-.274],[1.5,-.274]],[[1.5,-.274],[1.5,1.482]]]){
      for(let j=0;j<38;j++)ring.push([mix(a[0],b[0],j/38),mix(a[1],b[1],j/38)]);
    }
    for(const side of [-1,1]){
      const depth=side*half;
      surface(m,ring.length,9,(u,v,i)=>{
        const [a,b]=ring[i%ring.length];
        const theta=Math.atan2(b-c,a);
        const p=blend3(edge(theta,opening,depth),[a,b,depth],v);
        const bloom=fnNoise(p[0]*3.85,p[1]*3.173,147);
        const warm=tint("d5cec0","fbf4dd",.76+.21*bloom);
        const ink=tint("716c63","92876b",.31+.27*bloom);
        const color=tint(warm,ink,.319*(1.-smooth(.13,.55,p[1]))+.168*smooth(1.263,1.515,p[1]));
        return {p,n:[0,0,side],c:color};
      },mat.plaster,true);
      for(let j=0;j<52;j++){
        const a=j*TAU/52,b=(j+1)*TAU/52,front=side*(half+.029);
        const inside=opening-.029,outside=opening+.067;
        const col=wash[(j*7+Math.floor(j/3))%5];
        m.quad(edge(a,inside,front),edge(b,inside,front),edge(b,outside,front),edge(a,outside,front),col,mat.stonework,0,[0,0,side]);
        m.quad(edge(a,outside,depth),edge(b,outside,depth),edge(b,outside,front),edge(a,outside,front),tone(col,1.14),mat.stonework);
        rod(m,edge(a,inside,front),edge(b,inside,front),.012,"434748",mat.tile,7);
        rod(m,edge(a,outside,front),edge(b,outside,front),.011,"858375",mat.tile,7);
        if(j%2===0)rod(m,edge(a,inside,front),edge(a,outside,front),.0027,"aea291",mat.stonework,4);
      }
      for(const sign of [-1,1]){
        for(let i=0;i<5;i++){
          const wide=(1.5-.566)/5;
          const l=.566+(i+.5)*wide;
          box(m,[sign*l,-.053,depth],[wide-.002,.413,.037],wash[i],mat.stonework);
        }
        box(m,[sign*1.084,.162,depth],[.844,.035,.069],"807f76",mat.stonework);
        box(m,[sign*1.471,.604,0],[.088,1.719,.217],"ded5bd",mat.plaster);
      }
      for(let j=0;j<3;j++){
        box(m,[0,roof-.062+j*.035,side*(half+.016*j)],[3.094+.059*j,.038,.043+.024*j],wash[j],mat.stonework);
      }
    }
    surface(m,112,3,(u,v)=>({p:edge(TAU*u,opening-.028,mix(-.113,.113,v)),c:"535554"}),mat.stonework,true);
    box(m,[0,.013,0],[.591,.061,.31],"9e9586",mat.stonework);
    slateCanopy(w,[0,roof+.054,0],1.632,.249,.106,.036,.079,.059);
    for(let i=first*STRIDE;i<m.count*STRIDE;i+=STRIDE){
      const a=m.data;
      const p=spinY([a[i]*s,a[i+1]*s,a[i+2]*s],rot);
      const normal=spinY([a[i+3],a[i+4],a[i+5]],rot);
      a[i]=x+p[0];a[i+1]=foot+p[1];a[i+2]=z+p[2];a.set(normal,i+3);
    }
    w.gates??=[];w.gates.push({p:[x,foot+c*s,z],width:opening*2*s,angle:rot});
  }
  return {moonGate};
})();
