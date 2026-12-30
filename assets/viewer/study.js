"use strict";
// A watercolor study can precede construction. This top view is a drawing
// from the recipe, so it remains available before WebGL is initialized.
const WatercolorStudy=(()=>{
  const W=1260,H=840,at=(x,z)=>[W/2+147*x,H/2+147*z];
  function plan(c,s,marks=false){
    const g=s.terrain,q=s.water,p=s.plants,ink=randomSequence(s.seed);
    const rgbHex=h=>"#"+h;
    c.fillStyle="#f9f3e7";c.fillRect(0,0,W,H);
    const dab=(x,z,rx,rz,color,turn=0,strength=.23)=>{
      c.save();c.translate(...at(x,z));c.rotate(turn);
      c.scale(147*rx,147*rz);c.fillStyle=rgbHex(color);
      for(let j=0;j<5;j++){
        c.globalAlpha=strength*(.51+.38*ink());c.beginPath();
        for(let k=0;k<=46;k++){
          const a=TAU*k/46,r=.841+.168*ink()+.124*fnNoise(sin(a)*2+x*2,cos(a)*2+z*2);
          c.lineTo(cos(a)*r,sin(a)*r);
        }
        c.closePath();c.fill();
      }
      c.restore();
    };
    const poly=(points,color,width,alpha=1)=>{
      c.save();c.strokeStyle=color;c.lineWidth=width;c.lineCap=c.lineJoin="round";c.globalAlpha=alpha;c.beginPath();
      for(const [x,z] of points)c.lineTo(...at(x,z));c.stroke();c.restore();
    };
    dab(0,0,3.1,2.31,g.colors[1],0,.207);
    for(const [x,z,sx,sz,h] of g.hills)dab(x,z,sx,sz,h>0?g.colors[2]:g.colors[0],0,clamp(abs(h),.13,.42));
    if(q){
      const river=PaperLandscape.river(q.path);
      for(let j=0;j<1800;j++){
        const x=ink()*6.28-3.14,z=ink()*4.87-2.435;
        if((x/3.04)**2+(z/2.31)**2>1)continue;
        const d=river(x,z);
        if(d<0)dab(x,z,.094+ink()*.28,.047+ink()*.13,q.colors[d<-.387?1:0],-.2,.09);
      }
      if(marks)poly(q.path,"#fff5da",2,.77);
    }
    for(const r of s.rocks){
      const [x,z]=r.at,[a,h,b]=r.size;
      dab(x+.056,z-.115*h,a,b,"655764",0,.164);
      dab(x,z,a,b,r.color,(r.rotation||0)*.017453,.56);
      dab(x-a*.127,z+b*.069,a*.73,b*.78,"edbe8e",0,.16);
    }
    for(const [x,z,r,h] of s.stones){
      dab(x,z,r,r*.81,h,.2,.61);dab(x-r*.27,z+r*.15,r*.37,r*.38,"f6e3ba",0,.34);
    }
    for(const t of s.trees){
      const [x,z]=t.at,u=x+(t.lean||0),r=t.height*(t.kind==="bamboo"?.152:.32);
      const col=t.color;
      for(let j=0;j<8;j++){
        const a=ink()*TAU;
        dab(u+.56*r*sin(a),z+.637*r*cos(a),r*.78,r*.45,col,a,.21);
      }
      poly([[x,z],[mix(x,u,.4),z+.062],[u,z]],"#543d31",max(2,r*11),.74);
      dab(x,z,.038,.038,p.greens[0],0,.7);
    }
    for(const v of s.props){
      const [x,z]=v.at,a=-v.angle*Math.PI/180;
      for(let i=-3;i<=3;i++){
        const point=d=>[x+v.scale*(d*cos(a)-i*.042*sin(a)),z+v.scale*(d*sin(a)+i*.042*cos(a))];
        poly([point(-.5),point(.5)],i%2?"#dbbc6b":"#ac8544",5,.93);
      }
    }
    for(const v of s.life){
      const [x,z]=v.at,[rx,rz]=v.range;
      if(marks){
        c.setLineDash([5,8]);poly(Array.from({length:64},(_,i)=>[x+rx*cos(i*TAU/63),z+rz*sin(i*TAU/63)]),"#98452a",2,.82);c.setLineDash([]);
      }
      dab(x,z,.067,.035,"a54124",0,.72);
    }
    c.fillStyle="#526251";c.font='24px "Songti SC",serif';c.fillText("俯 视   /   构 图",53,63);
    c.font="17px system-ui";c.fillText("+ Z   前 景",W-141,H-39);
  }
  async function view(canvas,entry,mode,marks){
    const c=canvas.getContext("2d"),s=entry.recipe;
    if(entry.plate&&mode==="plate"){
      const i=new Image();i.src=entry.plate;await i.decode();
      const cols=entry.ref?2:1,part=entry.ref?entry.ref.id%4:0;
      const sw=i.width/cols,sh=i.height/cols,k=min(1728/sw,1184/sh,1);
      canvas.width=Math.round(k*sw);canvas.height=Math.round(k*sh);
      c.drawImage(i,(part%2)*sw,floor(part/2)*sh,sw,sh,0,0,canvas.width,canvas.height);
      if(marks&&!entry.ref){
        c.font='600 '+Math.round(canvas.width*.017)+'px "Songti SC",serif';
        for(const [name,x,z] of s.study.anchors){
          const u=x*canvas.width,v=z*canvas.height;
          c.strokeStyle="#fff7de";c.fillStyle="#8c3925";c.lineWidth=3;c.beginPath();
          c.arc(u,v,7,0,TAU);c.fill();c.stroke();
          c.strokeText(name,u+13,v-7);c.fillText(name,u+13,v-7);
        }
      }
    }else{
      canvas.width=W;canvas.height=H;plan(c,s,marks);
    }
  }
  return {view,plan};
})();
