"use strict";
const canvas=document.querySelector("#scene");
const gl=canvas.getContext("webgl2",{alpha:false,antialias:false,depth:false,powerPreference:"default"});

function shaderProgram(vertexSource, fragmentSource) {
  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  }
  const vertex = compile(gl.VERTEX_SHADER, vertexSource), fragment = compile(gl.FRAGMENT_SHADER, fragmentSource);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  const u = {};
  for (let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++) {
    const name=gl.getActiveUniform(program,i).name;
    u[name.replace("[0]","")]=gl.getUniformLocation(program,name);
  }
  return {program,u};
}

function directionalShadow(size=1536,compare=true) {
  const map = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,map);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,size,size,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,compare?gl.LINEAR:gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,compare?gl.LINEAR:gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  if(compare)gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);
  gl.drawBuffers([gl.NONE]);
  gl.readBuffer(gl.NONE);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("Could not initialize the shadow map");
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  return {framebuffer,map,size};
}


function targetTexture() {
  const tex=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,tex);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  return tex;
}
function colorTarget(hasDepth,sharedDepth=null) {
  const frame=gl.createFramebuffer();
  const color=targetTexture();
  const depth=hasDepth?targetTexture():null;
  let width=0,height=0;
  function resize(w,h) {
    if(w===width && h===height)return;
    width=w;height=h;
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.bindTexture(gl.TEXTURE_2D,color);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);
    if(depth){
      gl.bindTexture(gl.TEXTURE_2D,depth);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
    }
    if(sharedDepth)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,sharedDepth,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("画面缓冲区创建失败");
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,null);
  }
  return {frame,color,depth,resize};
}
// The nearest visible leaf is selected in depth space. This attachment
// never holds paint, so the same buffer serves the reflection and the page.
function frontSheet(){
  const map=targetTexture(),frame=gl.createFramebuffer();
  let width=0,height=0;
  function resize(x,y){
    if(width===x && height===y)return;
    width=x;height=y;
    gl.bindTexture(gl.TEXTURE_2D,map);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,x,y,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);
    gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("树叶深度缓冲创建失败");
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,null);
  }
  return {map,frame,resize};
}
function uploadMesh(mesh) {
  const vao=gl.createVertexArray(),buffer=gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  const packed=staticVertices(mesh);
  const data=packed?.data||mesh.data.subarray(0,mesh.count*STRIDE);
  gl.bufferData(gl.ARRAY_BUFFER,data,mesh.dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
  mesh.uploadBytes=data.byteLength;
  mesh.indexBuffer=null;
  if(packed){
    mesh.indexBuffer=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,mesh.indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,packed.index,gl.STATIC_DRAW);
    mesh.indexType=packed.index.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT;
    mesh.uploadBytes+=packed.index.byteLength;
  }
  for(let i=0;i<4;i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,3,gl.FLOAT,false,4*STRIDE,12*i);
  }
  // A separate attribute keeps the original shape, UVs and base ink untouched.
  if(mesh.sprays){
    let marks=mesh.sprays.subarray(0,mesh.count*4);
    if(packed){
      const dense=new Float32Array(packed.data.length/STRIDE*4);
      for(let i=0;i<mesh.count;i++){
        const j=packed.index[i]*4;
        for(let k=0;k<4;k++)dense[j+k]=marks[i*4+k];
      }
      marks=dense;
    }
    mesh.sprayBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,mesh.sprayBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,marks,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,4,gl.FLOAT,false,16,0);
    mesh.uploadBytes+=marks.byteLength;
  }
  mesh.vao=vao;
  mesh.buffer=buffer;
}
function disposeMesh(mesh) {
  gl.deleteVertexArray(mesh.vao);
  gl.deleteBuffer(mesh.buffer);
  if(mesh.indexBuffer)gl.deleteBuffer(mesh.indexBuffer);
  if(mesh.sprayBuffer)gl.deleteBuffer(mesh.sprayBuffer);
}
function bindTexture(index,tex){
  gl.activeTexture(gl.TEXTURE0+index);
  gl.bindTexture(gl.TEXTURE_2D,tex);
}

function cameraAxes(cam,width,height){
  const cy=cos(cam.yaw),sy=sin(cam.yaw),cp=cos(cam.pitch),sp=sin(cam.pitch);
  const view=[cp*sy,sp,cp*cy];
  const right=[cy,0,-sy],up=cross(view,right);
  const ratio=width/height;
  const page=width>=880 && height>=540;
  const short=height<540 && width>height;
  const x=cam.extent?0:page && !cam.clearPage?.073:0;
  const y=cam.extent?0:page?.007:short?-.023:.018;
  const halfWidth=cam.extent?max(cam.extent[0],ratio*cam.extent[1]):max(cam.span*(page?1.084:1.006),ratio*(page?3.13:short?3.212:2.91))/cam.zoom;
  const halfHeight=halfWidth/ratio;
  const target=cam.center;
  function project(p) {
    const q=subtract(p,target);
    return [(1+x+dot(q,right)/halfWidth)*width*.5,(1-y-dot(q,up)/halfHeight)*height*.5];
  }
  function ray(px,py) {
    const u=(px/width*2-1-x)*halfWidth,v=(1-py/height*2-y)*halfHeight;
    const root=add(target,add(scale(right,u),scale(up,v)));
    return {origin:add(root,scale(view,32)),direction:scale(view,-1)};
  }
  return {view,right,up,extent:[halfWidth,halfHeight],center:[x,y],target,project,ray,halfWidth,halfHeight};
}
function pose(actor) {
  if(actor.rotation)return actor.rotation;
  const sy=sin(actor.yaw*.5),cy=cos(actor.yaw*.5),sx=sin(actor.tilt*.5),cx=cos(actor.tilt*.5);
  const sz=sin(actor.roll*.5),cz=cos(actor.roll*.5);
  return [cy*sx*cz+sy*cx*sz,sy*cx*cz-cy*sx*sz,cy*cx*sz-sy*sx*cz,cy*cx*cz+sy*sx*sz];
}
// Store each nib in a separate layer. Seamless repetition and mipmaps never
// sample a neighbouring swatch, even at a very oblique camera angle.
function inkLayers() {
  const brushes=gl.createTexture();
  const swatchSize=brushResolution;
  gl.bindTexture(gl.TEXTURE_2D_ARRAY,brushes);
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1+floor(Math.log2(swatchSize)),gl.RGBA8,swatchSize,swatchSize,4);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const outline=targetTexture();
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  const proof=targetTexture();
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
  let visibleMark=null;
  const study=targetTexture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,studyImage);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  const animalPigment=targetTexture();
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,faunaStudy);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  const halfTones=new Float32Array(12),angles=new Float32Array(4),transform=new Float32Array(8);
  // Keep just the recently used canvases, never the geometry of past pages.
  const recent=new Map();
  const slots=matchMedia("(pointer:coarse)").matches?2:3;
  function load(w){
    if(w.customInk)recent.delete(w.id);
    const swatches=recent.get(w.id) || studyBrushes(w.id).swatches;
    recent.delete(w.id);
    recent.set(w.id,swatches);
    if(recent.size>slots)recent.delete(recent.keys().next().value);
    w.original=swatches;
    w.swatches=[];
    for(let layer=0;layer<4;layer++)recoat(w,layer,layer===3);
  }
  // Changing one nib rebuilds just its local pigment and direction fields.
  // Keep the neutral mask pristine so repeated wet/dry changes cannot compound.
  function recoat(w,layer,finish=true){
    const water=w.brushFlow[layer],spec=brushSets[w.id][layer];
    const source=w.original[layer];
    let sample=source;
    if(water){
      // Compute each wet/dry end once. The signed slider blends pigment,
      // direction and the silhouette from the same unaffected source.
      const tag=water>0?"wet":"dry";
      const endpoint=source[tag]??=renderBrush(spec,nibSeed(w.id,layer),swatchSize,false,Math.sign(water),source.nib);
      const h=abs(water)*.01;
      if(h>=1)sample=endpoint;
      else{
        const pair=(a,b)=>{
          const c=document.createElement("canvas");c.width=c.height=swatchSize;
          const ctx=c.getContext("2d");ctx.globalAlpha=1-h;ctx.drawImage(a,0,0);
          ctx.globalCompositeOperation="lighter";ctx.globalAlpha=h;ctx.drawImage(b,0,0);
          return c;
        };
        sample=pair(source,endpoint);sample.nib=pair(source.nib,endpoint.nib);
        const l=source.glPigment,r=endpoint.glPigment,data=sample.glPigment=new Uint8Array(l.length);
        for(let i=0;i<l.length;i++)data[i]=Math.round(l[i]+h*(r[i]-l[i]));
      }
    }
    w.swatches[layer]=sample;
    halfTones.set(spec.inks[1],layer*3);
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,brushes);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,layer,swatchSize,swatchSize,1,gl.RGBA,gl.UNSIGNED_BYTE,sample.glPigment);
    if(finish)gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    if(layer===2){
      bindTexture(9,outline);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sample.nib);
      gl.generateMipmap(gl.TEXTURE_2D);
    }
  }
  function activate(view){
    const mark=view.proof?.mark||null;
    for(let k=0;k<4;k++){
      const turn=view.brushTurn[k]*Math.PI/180;
      const inverse=100/view.brushSize[k];
      angles[k]=brushSets[view.id][k].angle+turn;
      transform[k*2]=cos(turn)*inverse;
      transform[k*2+1]=sin(turn)*inverse;
    }
    bindTexture(9,outline);
    bindTexture(8,proof);
    if(visibleMark!==mark){
      if(mark){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,mark);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      visibleMark=mark;
    }
    gl.activeTexture(gl.TEXTURE6);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY,brushes);
    bindTexture(7,study);
  }
  return {load,recoat,activate,halfTones,angles,transform,animalPigment};
}

function createStudio() {
  const solid=shaderProgram(painterVertex,paintFragment);
  const compare=shaderProgram(sheetVertex,InkProof.sheet);
  const original=colorTarget(false),glazed=colorTarget(false),neighbours=gl.createTexture();
  let shown="",tint=[0,0,0,0];
  function present(){
    if(!shown)return;
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);
    gl.useProgram(compare.program);gl.bindVertexArray(blank);
    bindTexture(0,shown==="paint"?glazed.color:original.color);
    bindTexture(1,shown==="base"?original.color:glazed.color);
    gl.uniform1i(compare.u.uLeft,0);gl.uniform1i(compare.u.uRight,1);
    gl.uniform2f(compare.u.uPanel,InkProof.divider*canvas.width,+InkProof.gray);
    gl.drawArrays(gl.TRIANGLES,0,3);
    bindTexture(0,null);bindTexture(1,null);
  }
  const cast=shaderProgram(painterVertex,depthFragment);
  const absorption=shaderProgram(painterVertex,leafAbsorption);
  const flow=shaderProgram(painterVertex,streamFragment);
  const finish=shaderProgram(sheetVertex,sheetFragment),vapourMap=gl.createTexture();
  const diffusion=shaderProgram(sheetVertex,animalEdgeFragment);
  const lights=shaderProgram(glowVertex,glowFragment);
  const emitters=new Float32Array(48*4);
  const contacts=new Float32Array(12*4);
  const blank=gl.createVertexArray();
  const sun=directionalShadow();
  const crown=directionalShadow(1280,false),density=colorTarget(false);
  density.resize(crown.size,crown.size);
  const scene=colorTarget(true), reflection=colorTarget(true), composite=colorTarget(false);
  const reservoir=colorTarget(false);
  const leafStack=colorTarget(false,scene.depth),reflectionStack=colorTarget(false,reflection.depth);
  const front=frontSheet(),massTexture=gl.createTexture(),washLayer=colorTarget(false);
  const blankMass=new Uint8Array([128,128,128,0]),clearLayer=new Float32Array(4);
  const brush=createPaintTexture(183,true),normalMap=createNormalTexture(),ink=inkLayers();
  let cut=null,cutKey=null;
  let items=[],w=null, pixelsW=0,pixelsH=0,smallW=0,smallH=0;
  const feature=new Float32Array(featuredStroke.points.flatMap((p,i)=>[...p,featuredStroke.widths[i]]));
  const stamps=new Float32Array(MAX_MARKS*4),rocks=new Float32Array(MAX_STONES*4);
  const waves=new Float32Array(MAX_SPLASHES*4),levels=new Float32Array(MAX_SPLASHES);
  function show(world){
    items.forEach(disposeMesh);
    if(cut)disposeMesh(cut);cut=null;cutKey=null;
    w=world;
    HiddenColor.prepare(w,neighbours);
    SkyStudy.upload(gl,vapourMap,w);
    ink.load(w);
    const mass=w.leafMass;
    gl.activeTexture(gl.TEXTURE15);
    gl.bindTexture(gl.TEXTURE_3D,massTexture);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])
      gl.texParameteri(gl.TEXTURE_3D,key,gl.CLAMP_TO_EDGE);
    gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,mass?.nx||1,mass?.nz||1,mass?.ny||1,
      0,gl.RGBA,gl.UNSIGNED_BYTE,mass?.volume||blankMass);
    gl.activeTexture(gl.TEXTURE0);
    items=[w.solid,w.land,w.green,w.canopy,w.water,...w.stones.map(s=>s.mesh),...w.actors.map(a=>a.mesh)];
    // Dynamic necks, spines and tails carry their own stable UV grid.
    w.hasAnimals=w.actors.some(a=>{
      if(a.drifting||a.mesh.count===0)return false;
      if(a.lightOnly||a.swimSize||a.insect)return true;
      const data=a.mesh.data;
      for(let j=9;j<a.mesh.count*STRIDE;j+=STRIDE){
        const k=data[j];
        if(k===15||(k>=35&&k<=39)||(k>=42&&k<=45))return true;
      }
      return false;
    });
    items.forEach(uploadMesh);
    gl.bindVertexArray(null);
  }
  function size(proof=false){
    const width=max(1,canvas.clientWidth),height=max(1,canvas.clientHeight);
    const ratio=min(proof?max(2,1750/max(width,height)):min(devicePixelRatio||1,2),sqrt((proof?3_200_000:(w.drawBudget||3_200_000))/(width*height)));
    const x=Math.round(width*ratio),y=Math.round(height*ratio);
    if(canvas.width!==x||canvas.height!==y){canvas.width=x;canvas.height=y;}
    const superSample=w.drawBudget&&!proof?1:min(1.48,max(1,1.43/ratio),sqrt(3_360_000/(x*y)));
    pixelsW=max(2,Math.round(x*superSample));pixelsH=max(2,Math.round(y*superSample));
    smallW=max(2,Math.round(pixelsW*.45));smallH=max(2,Math.round(pixelsH*.45));
    gl.activeTexture(gl.TEXTURE0);
    if(InkProof.mode==="split"||InkProof.gray){
      if(InkProof.mode!=="paint")original.resize(x,y);
      if(InkProof.mode!=="base")glazed.resize(x,y);
    }
    scene.resize(pixelsW,pixelsH);
    if(w.hasAnimals)reservoir.resize(pixelsW,pixelsH);
    if(w.waterTint||w.canopy.count||w.hasAnimals)composite.resize(pixelsW,pixelsH);
    washLayer.resize(pixelsW,pixelsH);
    if(w.canopy.count){
      leafStack.resize(pixelsW,pixelsH);
      front.resize(pixelsW,pixelsH);
    }
    if(w.waterTint){
      reflection.resize(smallW,smallH);
      if(w.canopy.count)reflectionStack.resize(smallW,smallH);
    }
  }
  function frame(cam,evening,hover,print=false) {
    const foliage=!w.bareBranches && !w.hidePlants && w.canopy.count>0;
    size(print);
    const amount=clamp((w.animalInk??1)*w.pigment[3]);
    const charged=!!(w.hasAnimals && !w.hideLife && amount>0.);
    const water=w.animalWater??clamp(w.brushFlow[3]*.01,-1,1);
    const key=w.sliceAt==null?null:[w.sliceAt,w.hideWater,w.hideRock].join("/");
    if(key!==cutKey){
      if(cut)disposeMesh(cut);
      cut=key?sectionMesh(w,w.sliceAt):null;
      if(cut)uploadMesh(cut);
      cutKey=key;
    }
    const eye=cameraAxes(cam,canvas.clientWidth,canvas.clientHeight);
    if(w.reveal)w.reveal(eye);
    const micro=w.lanternStudy?smooth(4.197,8.014,cam.zoom):0;
    for(const a of w.actors) {
      const m=a.mesh;
      if(!m.dirty)continue;
      gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER,0,m.data);
      m.dirty=false;
    }
    const focal=foliageFocus(w,eye);
    const light=normalize(blend3(w.light,w.sunset,evening));
    const across=normalize(cross(UP,light)),vertical=cross(light,across);
    const rings=w.rings.filter(r=>w.now-r.at<2.6);
    rings.forEach((r,i)=>{waves.set([r.x,r.z,r.at,r.size],4*i);levels[i]=r.level;});
    w.stamps.forEach((s,i)=>stamps.set([s.x,s.z,s.r,s.amount],4*i));
    w.stones.forEach((s,i)=>rocks.set([...s.position,s.radius],4*i));

    let shadows=0;
    function contact(p,r){
      if(shadows>=12)return;
      const i=4*shadows++;
      contacts[i]=p[0];contacts[i+1]=p[1];contacts[i+2]=p[2];contacts[i+3]=r;
    }
    if(w.ducks)for(const duck of w.ducks){
      const s=duck.sizeFactor;
      for(const x of [-.161,.093])contact(localPoint(duck,[x,.063,0]),s*.196);
      contact(duck.head.p,s*.114);
      contact(duck.beak,s*.049);
    }
    if(w.animal){
      const a=w.animal;
      if(a.spine){
        for(const i of [1,3,5,7])contact(a.spine[i],i===3?.143:.117);
        for(const i of [3,7,11,15])contact(a.path[i],.062-.00241*i);
      }else contact(a.body.p,.151);
      if(a.step)for(const foot of a.step.feet)contact(foot.p,a.spine?.032:.043);
      if(a.feet)for(const p of a.feet)contact(p,.031);
      if(a.pads)for(const p of a.pads)contact(p,.038);
    }
    function activate(program,pass) {
      gl.useProgram(program.program);
      const u=program.u;
      gl.uniform1f(u.uSliceAt,w.sliceAt??36);
      gl.uniform1f(u.uTime,w.time);
      if(u.uGarden)gl.uniform4fv(u.uGarden,w.washSettings||[0,0,0,0]);
      gl.uniform1i(u.uSilhouette,9);
      gl.uniform1f(u.uGust,w.gust);
      gl.uniform1i(u.uPass,pass);
      gl.uniform3fv(u.uLight,light);
      gl.uniform3fv(u.uAcross,across);
      gl.uniform3fv(u.uVertical,vertical);
      gl.uniform3fv(u.uSunCenter,[0,.85,0]);
      gl.uniform3fv(u.uRight,eye.right);
      gl.uniform3fv(u.uUp,eye.up);
      gl.uniform3fv(u.uView,eye.view);
      gl.uniform3fv(u.uTarget,eye.target);
      gl.uniform2fv(u.uExtent,eye.extent);
      gl.uniform2fv(u.uCenter,eye.center);
      gl.uniform1i(u.uStampCount,w.stamps.length);
      if(w.stamps.length)gl.uniform4fv(u.uStamp,stamps);
      gl.uniform1i(u.uStoneCount,w.stones.length);
      gl.uniform4fv(u.uPebbles,rocks);
      if(program===absorption)gl.uniform1i(u.uCrownFront,10);
      if(program===solid || program===absorption)gl.uniform1i(u.uLeafFront,14);
      if(program===solid){
        gl.uniform4fv(u.uTint,tint);
        if(w.walker){
          const {p,radius}=w.walker;
          gl.uniform4f(u.uWalker,p[0],p[1]+radius*.578,p[2],radius);
        }else gl.uniform4f(u.uWalker,0,0,0,0);
        gl.uniform1i(u.uInterior,w.room?1:0);
        if(w.room){
          gl.uniform1i(u.uApertureCount,w.apertures.length/8);
          gl.uniform1i(u.uFootCount,w.skirts.length/4);
          if(w.apertures.length)gl.uniform4fv(u.uAperture,w.apertures);
          if(w.skirts.length)gl.uniform4fv(u.uFoot,w.skirts);
        }
        gl.uniform1i(u.uLampCount,w.firelight?.length/4||0);
        if(w.firelight?.length)gl.uniform4fv(u.uHearth,w.firelight);
        gl.uniform1i(u.uNearColor,5);
        gl.uniform1i(u.uLeafMass,15);
        gl.uniform1i(u.uWatercolour,3);
        gl.uniform4f(u.uAnimal,0,0,0,0);
        gl.uniform3fv(u.uFocal,focal);
        const m=w.leafMass;
        if(m)gl.uniform4f(u.uMassGrid,m.nx,m.nz,m.ny,m.units);
      }
      if(pass!==1 && program!==absorption && program!==cast){
        gl.uniform1i(u.uBelow,12);gl.uniform1i(u.uLeafStack,13);
        gl.uniform1i(u.uLeaves,0);
        gl.uniform1i(u.uBranches,0);
        gl.uniform1f(u.uEvening,evening);
        gl.uniform1f(u.uTick,w.now);
        gl.uniform1i(u.uWaveCount,rings.length);
        if(rings.length){gl.uniform4fv(u.uWaves,waves);gl.uniform1fv(u.uHeights,levels);}
        gl.uniform1i(u.uShadow,2);
        gl.uniform1i(u.uCrownFront,10);
        gl.uniform1i(u.uCrownWash,11);
        gl.uniform1i(u.uGrove,foliage?1:0);
        gl.uniform1i(u.uPigment,0);
        gl.uniform1i(u.uRelief,1);
        gl.uniform1i(u.uInk,6);
        gl.uniform1i(u.uStudy,7);
        gl.uniform1i(u.uProof,8);
        gl.uniform1i(u.uHasProof,0);
        if(w.proof)gl.uniformMatrix3fv(u.uProofBasis,false,w.proof.axes);
        gl.uniform1i(u.uSceneId,w.id);
        gl.uniform1i(u.uContactCount,shadows);
        if(shadows)gl.uniform4fv(u.uContact,contacts);
        gl.uniform3fv(u.uHalfTones,ink.halfTones);
        gl.uniform4fv(u.uStrength,w.pigment);
        gl.uniform1f(u.uLeafWater,w.brushFlow[2]*.01);
        gl.uniform4fv(u.uNibAngles,ink.angles);
        gl.uniform2fv(u.uNibTransform,ink.transform);
        gl.uniform3fv(u.uFeature,feature);
        gl.uniform1f(u.uMapScale,paintScale);
        gl.uniform1i(u.uWaterOn,w.waterTint?1:0);
        gl.uniform2f(u.uBounds,w.rx,w.rz);
        gl.uniform1f(u.uMist,w.mist||0);
        gl.uniform3fv(u.uSoil,rgb(w.mud));
        gl.uniform2f(u.uResolution,pixelsW,pixelsH);
      }
      gl.uniform3f(u.uSize,1,1,1);
      gl.uniform3fv(u.uTranslate,ORIGIN);
      gl.uniform4fv(u.uQuat,identityRotation);
      gl.uniform4f(u.uMotion,0,1,0,0);
      return u;
    }
    function draw(mesh) {
      if(!mesh.count)return;
      gl.bindVertexArray(mesh.vao);
      if(mesh.indexBuffer)gl.drawElements(gl.TRIANGLES,mesh.count,mesh.indexType,0);
      else gl.drawArrays(gl.TRIANGLES,0,mesh.count);
    }
    function drawFoliage(u){
      draw(w.canopy);
      if(!w.drifting)return;
      // The same motion is used in the sun, reflection, depth and glaze
      // passes. A loose leaf can pass in front of or behind a fixed leaf.
      for(const a of w.drifting){
        if(w.hideLife || a.hidden)continue;
        gl.uniform3fv(u.uTranslate,a.p);
        gl.uniform4fv(u.uQuat,pose(a));
        gl.uniform4f(u.uMotion,0,a.stretch,1,0);
        draw(a.mesh);
      }
      gl.uniform3fv(u.uTranslate,ORIGIN);
      gl.uniform4fv(u.uQuat,identityRotation);
      gl.uniform4f(u.uMotion,0,1,0,0);
    }
    // Transport visible pigment before drawing water. The same buffer is
    // reused by the reflection composite once the dry scene is complete.
    function dissolveAnimals(){
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,composite.frame);
      bindTexture(0,scene.color);bindTexture(4,scene.depth);bindTexture(1,reservoir.color);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      const u=diffusion.u;
      gl.useProgram(diffusion.program);
      gl.uniform1i(u.uPaper,0);gl.uniform1i(u.uLife,1);gl.uniform1i(u.uDepth,4);
      gl.uniform1f(u.uAmount,amount*(w.animalSpread??1));
      gl.uniform1f(u.uReach,clamp(pixelsH*.00344/eye.halfHeight,1.79,8.019));
      gl.bindVertexArray(blank);
      gl.drawArrays(gl.TRIANGLES,0,3);
      bindTexture(4,null);bindTexture(0,null);bindTexture(1,null);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene.frame);
      gl.blitFramebuffer(0,0,pixelsW,pixelsH,0,0,pixelsW,pixelsH,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,scene.frame);
      gl.enable(gl.DEPTH_TEST);
    }
    function finishWash(hasCrown){
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,null,0);
      if(hasCrown)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT2,gl.TEXTURE_2D,null,0);
      if(charged)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT3,gl.TEXTURE_2D,null,0);
      for(const sheet of hasCrown?[leafStack,washLayer]:[washLayer]){
        bindTexture(13,sheet.color);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      }
    }
    function objects(pass) {
      const u=activate(pass===1?cast:solid,pass);
      draw(w.land);if(!w.hideRock)draw(w.solid);
      if(cut&&pass===0)draw(cut);
      // Keep wet wood and wet foliage in the same wash. Animals and the
      // movable stones overwrite its mask wherever they occlude a twig.
      const grade=pass===0;
      if(grade){
        bindTexture(13,null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,washLayer.color,0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
        gl.clearBufferfv(gl.COLOR,1,clearLayer);
      }
      if(pass!==1)gl.uniform1i(u.uBranches,1);
      if(!w.hidePlants)draw(w.green);
      if(pass!==1)gl.uniform1i(u.uBranches,0);
      if(!w.hideRock)for(const stone of w.stones){
        gl.uniform3fv(u.uTranslate,stone.position);
        gl.uniform4fv(u.uQuat,stone.rotation);
        gl.uniform4f(u.uStoneSize,...stone.shape.size,stone.hand);
        gl.uniform1i(u.uHasProof,stone===w.proof?.stone?1:0);
        gl.uniform4f(u.uMotion,0,1,stone===w.tracing?3:2,stone===hover || stone.held?1:0);
        draw(stone.mesh);
      }
      if(grade && charged){
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT3,gl.TEXTURE_2D,reservoir.color,0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.NONE,gl.COLOR_ATTACHMENT3]);
        gl.clearBufferfv(gl.COLOR,3,clearLayer);
      }
      for(const a of w.actors){
        if((w.hideLife&&!a.joinery) || a.hidden || a.drifting || ((a.lightOnly || a.glaze) && pass===1))continue;
        if(a.fireflyPart&&micro<.001)continue;
        if(pass!==1 && charged)gl.uniform4f(u.uAnimal,amount,water,a.bend?1:0,a.lightOnly?1:w.animal?.head===a?-1:0);
        if(a.size)gl.uniform3fv(u.uSize,a.size);
        gl.uniform3fv(u.uTranslate,a.p);
        gl.uniform4fv(u.uQuat,pose(a));
        const growth=a.fireflyPart?micro:a.beetle?1.-micro*.786:1.;
        gl.uniform4f(u.uMotion,a.beat,a.stretch*growth,a.swimSize?.75:1.+(a.rest||0)*.29,a.swimSize||a.rearBeat||0);
        if(a.glaze) {
          gl.enable(gl.BLEND);
          gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
          gl.depthMask(false);
        }
        draw(a.mesh);
        if(a.glaze){gl.depthMask(true);gl.disable(gl.BLEND);}
        if(a.size)gl.uniform3f(u.uSize,1,1,1);
      }
      if(grade&&!foliage){finishWash(false);return;}
      if(grade)gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      if(!foliage || pass===1)return;
      const reflected=pass===2;
      const target=reflected?reflection:scene;
      const stack=reflected?reflectionStack:leafStack;
      // The front two leaves keep independent pigment, light and veins.
      // All more distant layers use one optical accumulation. Opaque depth
      // clips the stack so hidden branches never shine through a wall.
      const width=reflected?smallW:pixelsW,height=reflected?smallH:pixelsH;
      function savePaint(){
        bindTexture(12,composite.color);
        gl.copyTexSubImage2D(gl.TEXTURE_2D,0,0,0,0,0,width,height);
      }
      savePaint();
      bindTexture(14,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,front.frame);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawFoliage(activate(cast,pass));
      bindTexture(14,front.map);
      bindTexture(13,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,stack.frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      gl.depthMask(false);
      drawFoliage(activate(absorption,pass));
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.bindFramebuffer(gl.FRAMEBUFFER,target.frame);
      bindTexture(13,stack.color);
      const top=activate(solid,pass);
      gl.uniform1i(top.uLeaves,2);
      drawFoliage(top);
      savePaint();
      bindTexture(13,null);
      // The absorption sum is no longer needed. Reuse its storage for
      // moisture, grain and the coverage underneath a visible leaf.
      if(grade){
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT2,gl.TEXTURE_2D,stack.color,0);
        gl.drawBuffers(charged?[gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.COLOR_ATTACHMENT2,gl.COLOR_ATTACHMENT3]:
          [gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1,gl.COLOR_ATTACHMENT2]);
        gl.clearBufferfv(gl.COLOR,2,clearLayer);
      }
      gl.uniform1i(top.uLeaves,1);
      drawFoliage(top);
      if(!reflected)finishWash(true);
    }
    gl.clearColor(0,0,0,0);
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    ink.activate(w);
    bindTexture(2,null);
    gl.bindFramebuffer(gl.FRAMEBUFFER,sun.framebuffer);
    gl.viewport(0,0,sun.size,sun.size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.2,1.6);
    objects(1);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if(foliage) {
      bindTexture(10,null);bindTexture(11,null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,crown.framebuffer);
      gl.viewport(0,0,crown.size,crown.size);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      drawFoliage(activate(cast,1));
      gl.bindFramebuffer(gl.FRAMEBUFFER,density.frame);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);
      bindTexture(10,crown.map);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE,gl.ONE);
      drawFoliage(activate(absorption,1));
      gl.disable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
    }
    // Both plates share the exact same geometry, animation time and shadow maps.
    // Reflections, surface pigment and wet edges are rendered independently.
    function colorPlate(values,output){
    tint=values;
    gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
    gl.clearColor(0,0,0,0);
    bindTexture(10,crown.map);bindTexture(11,density.color);
    bindTexture(0,brush);bindTexture(1,normalMap);bindTexture(2,sun.map);
    bindTexture(3,ink.animalPigment);bindTexture(4,null);bindTexture(5,neighbours);
    if(w.waterTint){
      gl.bindFramebuffer(gl.FRAMEBUFFER,reflection.frame);
      gl.viewport(0,0,smallW,smallH);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      objects(2);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,scene.frame);
    gl.viewport(0,0,pixelsW,pixelsH);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    objects(0);
    if(charged && (w.animalSpread??1)>0)dissolveAnimals();
    if(!w.hideLife && evening>.19 && (w.lamps.length || w.actors.some(a=>a.lightOnly))){
      let count=0;
      for(const lamp of w.lamps){
        if(count<48)emitters.set(lamp,count++*4);
      }
      for(const actor of w.actors){
        if(count>=48 || !actor.lightOnly || actor.hidden || actor.p[2]>(w.sliceAt??36))continue;
        emitters.set([...actor.p,actor.stretch*(actor.beetle?1.-.734*micro:1.)],count++*4);
      }
      const u=lights.u;
      gl.useProgram(lights.program);
      gl.uniform3fv(u.uView,eye.view);
      gl.uniform3fv(u.uUp,eye.up);
      gl.uniform3fv(u.uRight,eye.right);
      gl.uniform2fv(u.uExtent,eye.extent);
      gl.uniform2fv(u.uCenter,eye.center);
      gl.uniform3fv(u.uTarget,eye.target);
      gl.uniform1f(u.uTime,w.time);
      gl.uniform1f(u.uScale,pixelsW/eye.halfWidth);
      gl.uniform1f(u.uLampInk,w.id===19?w.pigment[3]:1);
      gl.uniform1f(u.uEvening,evening);
      gl.uniform4fv(u.uEmitters,emitters);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_COLOR,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.bindVertexArray(blank);
      gl.drawArrays(gl.POINTS,0,count);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
    gl.disable(gl.DEPTH_TEST);
    if(w.waterTint){
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,composite.frame);
      gl.blitFramebuffer(0,0,pixelsW,pixelsH,0,0,pixelsW,pixelsH,gl.COLOR_BUFFER_BIT,gl.NEAREST);
      gl.bindFramebuffer(gl.FRAMEBUFFER,composite.frame);
      bindTexture(3,scene.color);bindTexture(4,scene.depth);bindTexture(5,reflection.color);
      const u=activate(flow,3);
      gl.uniform1i(u.uDryColors,3);
      gl.uniform1i(u.uDryDepth,4);
      gl.uniform1i(u.uReflected,5);
      gl.uniform3fv(u.uShallows,w.waterTint[0]);
      gl.uniform3fv(u.uDeep,w.waterTint[1]);
      gl.uniform2f(u.uFlow,w.chop,w.drift);
      const h=w.waterLook;
      const id=h?["mirror","breeze","swell","rain","rapid","pool","current","stained","marsh","thermal","tide","breaker","ice"].indexOf(h.type)+1:0;
      gl.uniform4f(u.uWaters,id,(h?.mirror||0)*.01,(h?.foam||0)*.01,(h?.veil||0)*.01);
      gl.uniform2f(u.uWetPhase,h?(w.natureSeed%1249)*.00321:0,h?(w.natureSeed%2027)*.00306:0);
      gl.uniform1i(u.uCoast,w.building&&!w.building.inside?1:0);
      gl.uniform1i(u.uWetAccent,({plain:0,glint:1,pancake:6,lead:7,polynya:8,frazil:9,vortex:10,pool:12,jet:13})[h?.feature]||0);
      gl.uniform1i(u.uStations,w.flowGuide?.length||0);
      if(w.flowGuide)gl.uniform3fv(u.uGuide,w.flowGuide.flat());
      if(!w.hideWater)draw(w.water);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,output);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.useProgram(finish.program);
    bindTexture(0,w.waterTint?composite.color:scene.color);
    gl.uniform1i(finish.u.uScene,0);
    bindTexture(1,foliage?leafStack.color:null);
    gl.uniform1i(finish.u.uDampMap,1);
    bindTexture(4,scene.depth);
    gl.uniform1i(finish.u.uSurfaceDepth,4);
    gl.uniform1i(finish.u.uWashMap,13);
    gl.uniform1i(finish.u.uGrove,foliage?1:0);
    gl.uniform1f(finish.u.uSpread,clamp(Math.log2(.035*pixelsH/eye.halfHeight),2.8,6.35));
    gl.uniform1f(finish.u.uEvening,evening);
    SkyStudy.bind(gl,finish.u,w,eye,light);
    gl.uniform2f(finish.u.uResolution,canvas.width,canvas.height);
    gl.bindVertexArray(blank);
    gl.drawArrays(gl.TRIANGLES,0,3);
    bindTexture(4,null);
    }
    // In ordinary play render once, directly into the drawing buffer.
    if(InkProof.mode!=="split"&&!InkProof.gray){
      shown="";
      colorPlate(InkProof.mode==="base"?[0,0,0,0]:InkProof.tone(),null);
      return;
    }
    shown=InkProof.mode;
    if(shown!=="paint")colorPlate([0,0,0,0],original.frame);
    if(shown!=="base")colorPlate(InkProof.tone(),glazed.frame);
    present();
  }
  function snapshot(cam,evening) {
    // Render with no hover or tracing symbols and restore a sleeping canvas
    // synchronously. A saved mark on a rolling rock is part of the painting.
    const guide=w.tracing;
    try{
      w.tracing=null;
      frame(cam,evening,null,true);
      return canvas.toDataURL("image/png");
    }finally{
      w.tracing=guide;
      frame(cam,evening,null);
    }
  }
  return {show,frame,present,snapshot,recoat:i=>ink.recoat(w,i)};
}
