
"use strict";
// The game owns its random stream, input and clock. Only a read-only snapshot
// crosses into this module. All live 3D objects share the landscape's draw passes.
const WatercolorGame=(()=>{
  function grid(width,height,span=3) {
    if(![width,height,span].every(n=>Number.isFinite(n)&&n>0))throw Error("画布尺寸必须为正数");
    const step=span/Math.max(width,height),hx=width*step*.5,hz=height*step*.5;
    const point=(x,y,up=0)=>[x*step-hx,up,y*step-hz];
    const logical=([x,_,z])=>[(x+hx)/step,(z+hz)/step];
    const inside=(x,z,margin=0)=>Math.abs(x)<hx+margin&&Math.abs(z)<hz+margin;
    // Camera aligned to XZ. The playing rectangle is exact even on a wide canvas.
    function bounds(w,h,fill=.755){
      const unit=fill*Math.min(w/width,h/height);
      const widthPx=width*unit,heightPx=height*unit;
      return {x:(w-widthPx)/2,y:(h-heightPx)/2,width:widthPx,height:heightPx,unit,
        extent:[hx/fill,hz/fill]};
    }
    return {width,height,step,hx,hz,point,logical,inside,bounds};
  }
  function pool(space){
    // A soft irregular bank outside the exact logical rectangle. The dry
    // margin and shadows can vary without changing an input or collision.
    const {hx,hz}=space;
    return {
      resolution:102,
      bounds:{rx:3.19,rz:3.19,radius(x,z){
        const t=Math.atan2(z,x);
        return Math.pow((x/(hx+1.11))**6+(z/(hz+1.11))**6,1/6)*(1+.022*Math.sin(8*t)+.041*Math.cos(t*5));
      }},
      waterEdge(x,z){
        const x0=Math.abs(x)-hx-.217,z0=Math.abs(z)-hz-.217;
        return Math.max(x0,z0)+.10*fnNoise(2.4*x,2.4*z,576)+.026*fnNoise(5.5*x,5.5*z,65);
      }
    };
  }
  async function mount({recipe,space,setup,layout,fill=.755,budget=1048576}){
    if(!gl)throw Error("需要 WebGL 2");
    if(!(fill>0&&fill<=1))throw Error("场地比例应在 0 和 1 之间");
    await Promise.all([studyImage.decode(),faunaStudy.decode()]);
    if(!Number.isFinite(budget)||budget<16384)throw Error("请给出有效的绘制像素预算");
    let adapter;
    const w=PaperLandscape.make(recipe,{...layout,decorate(world){
      layout?.decorate?.(world);
      adapter=setup(world,space);
    }});
    if(!adapter||typeof adapter.draw!=="function")throw Error("缺少显示函数");
    InkProof.configure(recipe.chroma);
    const studio=createStudio();
    w.drawBudget=budget;
    studio.show(w);
    const camera={yaw:0,pitch:Math.PI/2,center:[0,0,0],zoom:1,span:3.56,clearPage:true};
    function resize(amount=fill){
      if(!Number.isFinite(amount))throw Error("画面比例应为有效数字");
      fill=clamp(amount,.1,1);
      const r=space.bounds(canvas.clientWidth,canvas.clientHeight,fill);
      camera.extent=r.extent;
      return r;
    }
    resize();
    function draw(snapshot,seconds,light=recipe.light.start){
      // Never consume a simulation tick here. Multiple renders, thumbnail
      // sizes and a new day/night setting are allowed for a single snapshot.
      if(![seconds,light].every(Number.isFinite))throw Error("请检查时间和光线值");
      w.evening=clamp(light);
      w.time=w.now=Math.max(0,seconds);
      w.update(0,0);
      adapter.draw(snapshot,w.time);
      studio.frame(camera,w.evening,null);
    }
    return {draw,resize,space,
      chroma:settings=>InkProof.set(settings),
      resetChroma:()=>InkProof.configure(recipe.chroma),
      project:p=>cameraAxes(camera,canvas.clientWidth,canvas.clientHeight).project(p),
      logical:(px,py)=>{const b=space.bounds(canvas.clientWidth,canvas.clientHeight,fill);return [(px-b.x)/b.unit,(py-b.y)/b.unit]},
      ripple:(x,y,power=.4)=>{const [u,,v]=space.point(x,y);w.ripple(u,v,power);},
      info:()=>({chroma:InkProof.state(),meshes:w.actors.length,triangles:[w.solid,w.green,w.land,w.canopy,w.water,...w.actors.map(a=>a.mesh)].reduce((n,m)=>n+m.count/3,0),gl:gl.getError()})};
  }
  return {grid,pool,mount};
})();
