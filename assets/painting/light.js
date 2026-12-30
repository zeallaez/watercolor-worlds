"use strict";
// Scene-space colour study for static indirect light. One cell per 10 cm in
// scene units. Coordinates in the texture are X Z Y. Nothing here uses a view.
const PaperLight=(()=>{
  const nx=72,nz=58,ny=56,plane=nx*nz,total=plane*ny,unit=10,y0=8;
  function grid(w){
    const red=new Float32Array(total),blue=new Float32Array(total),
      area=new Float32Array(total),stop=new Float32Array(total),pool=new Uint8Array(total);
    function raster(mesh,porous){
      const d=mesh.data,stride=3*STRIDE;
      for(let i=0;i<mesh.count*STRIDE;i+=stride){
        const k=d[i+9];
        // Paper, the margin and the table receive the shadow. A white sheet
        // cannot block the sky or colour itself by means of a phantom ground.
        if(k===55||k===56||k===57||k===21||k===18||k===17||k===5||
          (mesh===w.land&&(d[i+11]>1||w.bareStage)))continue;
        const x=d[i],y=d[i+1],z=d[i+2],b=i+STRIDE,c=b+STRIDE,
          u=d[b]-x,v=d[b+1]-y,l=d[b+2]-z,a=d[c]-x,h=d[c+1]-y,j=d[c+2]-z;
        const spans=Math.max(Math.abs(u),Math.abs(v),Math.abs(l),Math.abs(a),Math.abs(h),Math.abs(j));
        const count=Math.max(1,Math.min(88,Math.ceil(spans*12)));
        const strength=porous?(k===mat.grass?.046:.119):1;
        const r=d[i+6],g=d[i+7],bl=d[i+8],grey=.223*r+.701*g+.076*bl;
        const rLift=(r-grey)*strength,bLift=(bl-grey)*strength;
        for(let row=0;row<=count;row++)for(let col=0;col<=count-row;col++){
          const s=row/count,t=col/count;
          const X=Math.floor((x+u*s+a*t)*unit+.5*nx),Y=Math.floor((y+v*s+h*t)*unit+y0),
            Z=Math.floor((z+l*s+j*t)*unit+.5*nz);
          if(X<0||Y<0||Z<0||X>=nx||Y>=ny||Z>=nz)continue;
          const index=X+Z*nx+Y*plane;
          red[index]+=rLift;blue[index]+=bLift;area[index]+=strength;
          stop[index]=Math.min(porous?Math.max(.59,stop[index]):1,stop[index]+strength*.108);
          if(!porous)stop[index]=.972;
        }
      }
    }
    if(!w.bareStage)raster(w.land,false);
    raster(w.solid,false);raster(w.green,true);raster(w.canopy,true);
    if(w.waterTint){
      for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
        const a=(x+.5-.5*nx)/unit,b=(z+.5-.5*nz)/unit;
        if(w.radius(a,b)>.955||w.y(a,b)>=-.006)continue;
        const index=x+z*nx+y0*plane,c=w.waterTint[1],grey=.223*c[0]+.701*c[1]+.076*c[2];
        pool[index]=1;stop[index]=Math.max(stop[index],.823);
        red[index]+=c[0]-grey;blue[index]+=c[2]-grey;area[index]+=1;
      }
    }
    for(let i=0;i<total;i++){
      if(!area[i])continue;
      red[i]/=area[i];blue[i]/=area[i];
    }
    // A short, deterministic spherical quadrature. A leaf is a thin filter,
    // a solid truncates the ray, and open upper sectors contribute sky.
    const dirs=[];
    for(const [pitch,count] of [[1,1],[.71,6],[.17,8],[-.39,7],[-.86,4],[-1,1]]){
      for(let i=0;i<count;i++){
        const angle=(i+pitch)*2*Math.PI/count,side=Math.sqrt(Math.max(0,1-pitch*pitch)),ray=[];
        for(let d=1;d<=14;d++){
          const dx=Math.round(d*side*Math.cos(angle)),dz=Math.round(d*side*Math.sin(angle)),dy=Math.round(d*pitch);
          const delta=dx+dz*nx+dy*plane;
          if(ray.length&&ray[ray.length-1].delta===delta)continue;
          ray.push({dx,dy,dz,delta,w:1/(1+.056*d*d)});
        }
        dirs.push({up:pitch>0?Math.pow(pitch,.64):0,ray});
      }
    }
    const sky=dirs.reduce((n,d)=>n+d.up,0);
    const out=new Uint8Array(total*4);
    for(let y=0,i=0;y<ny;y++)for(let z=0;z<nz;z++)for(let x=0;x<nx;x++,i++){
      let r=0,b=0,wet=0,open=0;
      for(const dir of dirs){
        let through=1;
        for(const s of dir.ray){
          if(x+s.dx<0||x+s.dx>=nx||y+s.dy<0||y+s.dy>=ny||z+s.dz<0||z+s.dz>=nz)break;
          const cell=i+s.delta,coverage=stop[cell];
          if(coverage===0)continue;
          const w=through*coverage*s.w;
          r+=w*red[cell];b+=w*blue[cell];wet+=w*pool[cell];
          through*=1-coverage;
          if(through<.065)break;
        }
        open+=through*dir.up;
      }
      out[i*4]=Math.round(255*clamp(.5+5.46*r/dirs.length));
      out[i*4+1]=Math.round(255*clamp(4.25*wet/dirs.length));
      out[i*4+2]=Math.round(255*clamp(.5+5.46*b/dirs.length));
      out[i*4+3]=Math.round(255*clamp(open/sky));
    }
    return out;
  }
  function create(){
    const field=gl.createTexture(),blockers=gl.createSampler();
    for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.samplerParameteri(blockers,p,gl.NEAREST);
    for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.samplerParameteri(blockers,p,gl.CLAMP_TO_EDGE);
    gl.samplerParameteri(blockers,gl.TEXTURE_COMPARE_MODE,gl.NONE);
    function bake(world){
      const t=performance.now(),src=grid(world);
      gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_3D,field);
      gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])
        gl.texParameteri(gl.TEXTURE_3D,key,gl.CLAMP_TO_EDGE);
      gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,nx,nz,ny,0,gl.RGBA,gl.UNSIGNED_BYTE,src);
      gl.generateMipmap(gl.TEXTURE_3D);gl.activeTexture(gl.TEXTURE0);
      world.lightField={cells:total,bakeMs:Math.round(performance.now()-t)};
    }
    function bind(u,world,depth){
      gl.uniform1i(u.uRoom,4);gl.uniform1i(u.uBlockers,5);
      gl.uniform3f(u.uCell,unit/nx,unit/nz,unit/ny);
      gl.uniform1f(u.uTint,world.shadowMix??1);
      gl.uniform3fv(u.uZenith,world.zenith||[.424,.558,.856]);
      gl.uniform3fv(u.uTwilight,world.twilight||[.49,.385,.768]);
      gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_3D,field);
      bindTexture(5,depth);gl.bindSampler(5,blockers);
    }
    const positions=new Float32Array(8*4),colours=new Float32Array(8*4);
    function lights(u,w){
      let count=0;
      function add(p,reach,tint,power){
        if(power<.003||count>=8)return;
        positions.set([p[0],p[1],p[2],reach],count*4);
        colours.set([...tint,power],count*4);count++;
      }
      if(w.play){
        for(const [index,s] of w.play.spots.entries()){
          if(s.kind==="custom"||index>w.play.cursor)continue;
          const found=index<w.play.cursor;
          const t=w.now-(w.play.times[index]??-100);
          const f=found?smooth(0,1.21,t):0;
          const k=s.kind==="lotus"?1:s.kind==="bell"?.42:.78;
          const p=s.at;
          add(p,max(.31,s.radius*5.54),[1.,.543,.158],k*(.185+f*.466+.206*w.evening+.32*exp(-t*1.298)));
        }
      }
      for(const p of w.lamps)add(p,.371+abs(p[3])*.62,[1.,.433,.108],.66*smooth(.19,.955,w.evening));
      gl.uniform1i(u.uHaloCount,count);
      if(count>0){
        gl.uniform4fv(u.uHaloAt,positions);
        gl.uniform4fv(u.uHaloDye,colours);
      }
    }
    function release(){gl.bindSampler(5,null);bindTexture(5,null);}
    return {bake,bind,lights,release};
  }
  return {create};
})();
